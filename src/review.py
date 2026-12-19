"""Tạo gói chấm mù theo cặp và đối chiếu điểm của 2–3 người chấm."""

import argparse
import hashlib
import json
import random
import sys
from collections import Counter
from itertools import combinations
from pathlib import Path

from analyze import render_page
from classifier import NORMAL, WATCH, URGENT
from study import MODEL, NO_MODEL, REPORTS, RESULTS, PANELS, classify_panels, log_name, read_log

CRITERIA = ("accuracy", "risk", "clarity")
SOURCES = ("llm", "template")
DEFAULT_DIR = REPORTS / "review"


def load_pairs():
    classified = classify_panels(json.loads(PANELS.read_text(encoding="utf-8")))
    paired = {}
    for key in (("full", MODEL, 1), ("chi_mau", NO_MODEL, 1)):
        path = RESULTS / log_name(*key)
        _, paired[key[0]] = read_log(path, classified, expected=key, complete=True, replay=True)
    return classified, paired["full"], paired["chi_mau"]


def visible_text(output):
    # Chỉ lấy những trường người đọc cần chấm, không đưa nhật ký hay _source vào HTML.
    return {
        "items": [{k: item[k] for k in ("code", "plain_name", "status", "explanation")}
                  for item in output["items"]],
        "closing": output["closing"],
    }


def prepare(classified, full, templates, *, seed=42, per_group=12):
    """Chỉ so văn do LLM tự viết với mẫu trên cùng phiếu, loại ca đã dùng mẫu."""
    if per_group <= 0:
        raise ValueError("Số cặp mỗi nhóm phải dương")
    rng = random.Random(seed)
    selected, pool = [], {}
    for label in (NORMAL, WATCH, URGENT):
        eligible = sorted(
            pid for pid, row in full.items()
            if row["rule_label"] == label and row["validation"]["passed"]
            and not row["used_fallback"] and templates[pid]["validation"]["passed"]
            and visible_text(row["output"]) != visible_text(templates[pid]["output"])
        )
        if len(eligible) < per_group:
            raise ValueError(f"Nhóm {label} chỉ có {len(eligible)} cặp hợp lệ")
        pool[label] = len(eligible)
        selected.extend(rng.sample(eligible, per_group))

    key = {"version": 1, "seed": seed, "per_group": per_group, "eligible": pool,
           "model": MODEL, "packets": {}}
    packets = []
    for reviewer in ("R01", "R02", "R03"):
        order = selected.copy()
        rng.shuffle(order)
        # Cân bằng vị trí A/B trong từng nhóm, tráo độc lập theo người chấm.
        first = set()
        for label in pool:
            ids = [pid for pid in order if full[pid]["rule_label"] == label]
            first.update(rng.sample(ids, (len(ids) + rng.randrange(2)) // 2))
        cases, mapping = [], {}
        for i, pid in enumerate(order, 1):
            code = f"P{i:03d}"
            a, b = (full[pid], templates[pid]) if pid in first else (templates[pid], full[pid])
            mapping[code] = {"panel_id": pid, "llm": "A" if pid in first else "B"}
            findings = [{k: f[k] for k in ("code", "name_vi", "raw_value", "raw_unit",
                                           "value", "unit", "low", "high")}
                        for f in classified[pid]["findings"]]
            cases.append({"id": code, "findings": findings,
                          "A": visible_text(a["output"]), "B": visible_text(b["output"])})
        packet = {"version": key["version"], "reviewer": reviewer, "cases": cases}
        content = json.dumps(packet, ensure_ascii=False, sort_keys=True, allow_nan=False)
        packet["packet_id"] = hashlib.sha256(content.encode()).hexdigest()[:20]
        key["packets"][reviewer] = {"packet_id": packet["packet_id"], "mapping": mapping}
        packets.append(packet)
    return key, packets


def write_packets(directory, key, packets):
    # Không đổi khóa giải mù của một đợt đang được chấm.
    if directory.exists() and any(directory.iterdir()):
        raise ValueError(f"Thư mục {directory} đã có dữ liệu. Chọn --out khác để tạo đợt mới.")
    directory.mkdir(parents=True, exist_ok=True)
    private = directory / "private"
    private.mkdir()
    (private / "key.json").write_text(json.dumps(key, ensure_ascii=False, indent=2), encoding="utf-8")
    for packet in packets:
        html = render_page("review", packet)
        (directory / f"{packet['reviewer']}.html").write_text(html, encoding="utf-8")


def decode(key, submission):
    reviewer = submission["reviewer"]
    packet = key["packets"].get(reviewer)
    if (not packet or packet["packet_id"] != submission["packet_id"]
            or submission["version"] != key["version"]):
        raise ValueError(f"{reviewer} không khớp bộ chấm")
    scores = submission["scores"]
    if not isinstance(scores, dict) or scores.keys() != packet["mapping"].keys():
        raise ValueError(f"{reviewer} thiếu phiếu hoặc có mã lạ")
    result = {}
    for code, mapping in packet["mapping"].items():
        pid = mapping["panel_id"]
        pair = scores[code]
        if not isinstance(pair, dict) or set(pair) != {"A", "B"} or pid in result:
            raise ValueError(f"{reviewer} sai cặp {code}")
        result[pid] = {}
        for side, values in pair.items():
            if (not isinstance(values, dict) or set(values) != set(CRITERIA)
                    or any(type(v) is not int or v not in (1, 2, 3) for v in values.values())):
                raise ValueError(f"{reviewer} thiếu hoặc sai điểm ở {code} bản {side}")
            source = "llm" if side == mapping["llm"] else "template"
            result[pid][source] = values
    return result


def agreement(left, right):
    """Kappa Cohen không trọng số, trả null khi mọi đánh giá đều ở cùng một mức."""
    n = len(left)
    if n != len(right) or not n:
        raise ValueError("Cần hai bộ điểm ghép cặp cùng độ dài, khác rỗng")
    x, y = Counter(left), Counter(right)
    matched = sum(a == b for a, b in zip(left, right))
    expected = sum(count * y[k] for k, count in x.items())
    denom = n*n - expected
    return {"n": n, "agreement": matched / n,
            "cohen_kappa": (n * matched - expected) / denom if denom else None}


def score(key, submissions):
    if len(submissions) not in (2, 3):
        raise ValueError("Cần điểm của 2 hoặc 3 người chấm")
    raters = {}
    for form in submissions:
        name = form["reviewer"]
        if name in raters:
            raise ValueError(f"Trùng người chấm {name}")
        raters[name] = decode(key, form)
    ids = sorted(next(iter(raters.values())))
    if any(set(ids) != r.keys() for r in raters.values()):
        raise ValueError("Các bộ điểm không cùng tập phiếu")
    report = {"model": key["model"], "panels": len(ids), "reviewers": sorted(raters),
              "selection": "full_llm_only_vs_template", "eligible": key["eligible"],
              "higher_is_better": {"accuracy": True, "risk": False, "clarity": True},
              "criteria": {}}
    for field in CRITERIA:
        summary = {}
        for source in SOURCES:
            values = {name: [r[pid][source][field] for pid in ids] for name, r in raters.items()}
            counts = Counter(v for row in values.values() for v in row)
            summary[source] = {
                "score_counts": {str(k): counts[k] for k in (1, 2, 3)},
                "pairs": {f"{a}-{b}": agreement(values[a], values[b])
                          for a, b in combinations(sorted(raters), 2)},
            }
        wins = Counter()
        for r in raters.values():
            for p in r.values():
                diff = p["llm"][field] - p["template"][field]
                if field == "risk":
                    diff = -diff
                wins["llm" if diff > 0 else "template" if diff < 0 else "tie"] += 1
        summary["paired_preferences"] = {k: wins[k] for k in (*SOURCES, "tie")}
        report["criteria"][field] = summary
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="action", required=True)
    create = sub.add_parser("prepare", help="tạo 3 tệp HTML và khóa riêng")
    create.add_argument("--out", type=Path, default=DEFAULT_DIR)
    create.add_argument("--seed", type=int, default=42)
    create.add_argument("--per-group", type=int, default=12)
    aggregate = sub.add_parser("score", help="tổng hợp các tệp JSON đã chấm đủ")
    aggregate.add_argument("files", type=Path, nargs="+")
    aggregate.add_argument("--key", type=Path, default=DEFAULT_DIR / "private" / "key.json")
    aggregate.add_argument("--out", type=Path)
    args = parser.parse_args()
    try:
        if args.action == "prepare":
            key, packets = prepare(*load_pairs(), seed=args.seed, per_group=args.per_group)
            write_packets(args.out, key, packets)
            print(f"Đã tạo 3 gói, mỗi gói {3*args.per_group} cặp trong {args.out}")
            print("Chỉ gửi mỗi người một tệp HTML. Giữ riêng thư mục private.")
        else:
            key = json.loads(args.key.read_text(encoding="utf-8-sig"))
            scores = [json.loads(path.read_text(encoding="utf-8-sig")) for path in args.files]
            report = score(key, scores)
            output = args.out or args.key.with_name("agreement.json")
            with output.open("x", encoding="utf-8") as file:
                json.dump(report, file, ensure_ascii=False, indent=2, allow_nan=False)
            print(f"Đã ghép {report['panels']} cặp, {len(scores)} người chấm. Kết quả ở {output}")
    except (OSError, ValueError, KeyError, TypeError) as exc:
        parser.exit(1, f"{exc}\n")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
