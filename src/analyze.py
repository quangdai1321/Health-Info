"""Tổng hợp từng lần chạy. Tạo báo cáo tách riêng khỏi nhật ký bài báo."""

import argparse
import base64
import csv
import gzip
import json
import sys
from collections import Counter
from pathlib import Path
from statistics import mean

from study import CONFIG_NAMES, ERRORS, LARGE, MODEL, NO_MODEL, REPORTS, RESULTS, load_all
from thong_ke_tin_cay import phan_vi, wilson

WEB = Path(__file__).with_name("web")


def summarize(records):
    n = len(records)
    if not n:
        raise ValueError("Không có kết quả để tổng hợp")
    errors = Counter()
    for row in records:
        errors.update({v["type"] for v in row["validation"]["violations"]})
    passed = sum(r["validation"]["passed"] for r in records)
    templates = sum(bool(r.get("used_fallback")) for r in records)
    generated = sum(r["validation"]["passed"] and not r.get("used_fallback") for r in records)
    low, high = wilson(passed, n)
    secs = [r["seconds"] for r in records]
    return {
        "n": n, "passed": passed, "validator_pass_rate": passed / n,
        "wilson_low": low / 100, "wilson_high": high / 100,
        "llm_pass_rate": generated / n, "template_rate": templates / n,
        "mean_sec": mean(secs), "p50_sec": phan_vi(secs, .5), "p95_sec": phan_vi(secs, .95),
        "mean_attempts": mean(r["attempts"] for r in records),
        **{key: errors[key] / n for key in ERRORS},
    }


def summary_rows(runs):
    order = list(CONFIG_NAMES)
    for config, model, repeat in sorted(runs, key=lambda k: (k[1], k[2], order.index(k[0]))):
        records = runs[config, model, repeat].values()
        yield {"config": config, "model": model, "run": repeat, **summarize(records)}


def write_tables(rows, directory):
    directory.mkdir(parents=True, exist_ok=True)
    with (directory / "summary.csv").open("w", encoding="utf-8-sig", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    header = [
        r"\begin{tabular}{llrrrrrr}",
        r"\hline",
        r"Cấu hình & Mô hình & Lần & $n$ & Qua KC (\%) & LLM đạt (\%) & Mẫu (\%) & Giây \\",
        r"\hline",
    ]
    for r in rows:
        label = r["config"].replace("_", r"\_")
        model = r["model"].replace("_", r"\_")
        header.append(f"{label} & {model} & {r['run']} & {r['n']} & "
                      f"{100*r['validator_pass_rate']:.1f} & {100*r['llm_pass_rate']:.1f} & "
                      f"{100*r['template_rate']:.1f} & {r['mean_sec']:.3f} " + r"\\")
    header.extend([r"\hline", r"\end{tabular}"])
    (directory / "summary.tex").write_text("\n".join(header) + "\n", encoding="utf-8")


def paper_runs():
    for config in CONFIG_NAMES:
        yield config, NO_MODEL if config == "chi_mau" else MODEL, 1
    for config in ("baseline", "constrained", "full"):
        yield config, LARGE, 1
    for repeat in range(2, 6):
        yield "constrained", MODEL, repeat


def dashboard_data(classified, runs):
    """Chỉ dùng các lần chạy đã định trước, ghép theo panel_id, bất kể thứ tự dòng."""
    selected = []
    for key in paper_runs():
        if key not in runs or runs[key].keys() != classified.keys():
            raise ValueError(f"Thiếu dữ liệu {key}. Dùng --summary-only cho bộ chưa đủ.")
        config, model, repeat = key
        records = {}
        for pid, r in runs[key].items():
            records[pid] = {
                "pass": r["validation"]["passed"],
                "template": r.get("used_fallback", False),
                "errors": r["validation"]["violations"],
                "seconds": r["seconds"], "attempts": r["attempts"],
                "output": r["output"], "rejected": r.get("last_rejected"),
            }
        selected.append({"config": config, "model": model, "repeat": repeat, "records": records})
    return {"names": CONFIG_NAMES, "errors": ERRORS, "panels": classified, "runs": selected}


def render_page(name, data, *, compress=False):
    page = (WEB / f"{name}.html").read_text(encoding="utf-8")
    css = (WEB / "base.css").read_text(encoding="utf-8")
    js = (WEB / f"{name}.js").read_text(encoding="utf-8")
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    if compress:
        payload = base64.b64encode(gzip.compress(payload.encode(), compresslevel=6, mtime=0)).decode()
    else:
        payload = payload.replace("<", r"\u003c")
    return page.replace("/* BASE */", css).replace("/* SCRIPT */", js).replace("<!-- DATA -->", payload)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--results-dir", type=Path, default=RESULTS)
    parser.add_argument("--output-dir", type=Path, default=REPORTS)
    parser.add_argument("--summary-only", action="store_true", help="chỉ xuất bảng cho mẻ đang chạy")
    args = parser.parse_args()
    try:
        classified, runs = load_all(args.results_dir, complete=not args.summary_only, replay=True)
        rows = list(summary_rows(runs))
        if not args.summary_only:
            data = dashboard_data(classified, runs)
            page = render_page("dashboard", data, compress=True)
        write_tables(rows, args.output_dir)
        if not args.summary_only:
            (args.output_dir / "index.html").write_text(page, encoding="utf-8", newline="\n")
    except (ValueError, OSError) as exc:
        parser.exit(1, f"{exc}\n")
    print(f"{'Cấu hình':18} {'Mô hình':16} {'Lần':>4} {'n':>4} {'Qua KC':>8} {'LLM đạt':>8} {'Mẫu':>8}")
    for r in rows:
        print(f"{r['config']:18} {r['model']:16} {r['run']:4} {r['n']:4} "
              f"{r['validator_pass_rate']:8.1%} {r['llm_pass_rate']:8.1%} {r['template_rate']:8.1%}")
    print(f"Đã đối chiếu {sum(r['n'] for r in rows)} bản ghi. Báo cáo ở {args.output_dir}")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
