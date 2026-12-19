"""Chạy 6 cấu hình với Ollama, tiếp tục theo mã phiếu trong mỗi nhật ký."""

import sys
import argparse
import json
import re
import time
from pathlib import Path

import urllib.request

from prompt_builder import SYSTEM_PROMPT, build_prompt, fallback
from study import MAX_RETRY, MODEL, PANELS, RESULTS, classify_panels, grade, log_name, read_log

OLLAMA_URL = "http://localhost:11434/api/chat"


# ------------------------------------------------------------------ gọi model

def call_ollama(messages, model=MODEL, timeout=1800, num_predict=2048):
    """
    Gọi Ollama qua HTTP. Trả về (text, thời gian giây).

    num_predict phải đủ lớn: một phiếu 18 chỉ số cần ~50 token mỗi chỉ số
    cộng cấu trúc JSON, vượt xa mức 800 ban đầu. Đầu ra bị cắt cụt sẽ
    thành JSON không hợp lệ và bị tính nhầm thành lỗi của mô hình.

    timeout trước đây là 300 giây, đủ cho qwen2.5:3b (trung bình 38 giây) nhưng
    không đủ cho 7b trên cùng máy này (trung bình 215 giây, phiếu nặng vượt 300).
    Đây là trần chờ phản hồi, không phải tham số sinh, nên nới ra không làm lệch
    kết quả đã có của 3b.
    """
    payload = {
        "model": model,
        "messages": messages,
        "stream": False,
        "format": "json",          # ép đầu ra là JSON hợp lệ
        "options": {"temperature": 0.2, "num_predict": num_predict},
    }
    req = urllib.request.Request(
        OLLAMA_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
    )
    t0 = time.perf_counter()
    with urllib.request.urlopen(req, timeout=timeout) as r:
        try:
            data = json.loads(r.read().decode("utf-8"))
            text = data["message"]["content"]
            if not isinstance(text, str):
                raise TypeError("content không phải văn bản")
        except (ValueError, TypeError, KeyError) as exc:
            raise OSError("Phản hồi HTTP của Ollama sai cấu trúc") from exc
    return text, time.perf_counter() - t0


def _reject_constant(value):
    raise ValueError(f"JSON chứa hằng số không hợp lệ {value}")


def parse_json(text):
    """Bóc JSON khỏi đầu ra, chịu được trường hợp model bọc trong ```."""
    text = re.sub(r"^```(?:json)?|```$", "", text.strip(), flags=re.M).strip()
    try:
        return json.loads(text, parse_constant=_reject_constant), None
    except ValueError as e:
        m = re.search(r"\{.*\}", text, re.S)
        if m:
            try:
                return json.loads(m.group(), parse_constant=_reject_constant), None
            except ValueError:
                pass
        return None, str(e)


# ------------------------------------------------------------------ cấu hình

BASELINE_SYSTEM = (
    "Bạn là trợ lý y tế. Hãy giải thích kết quả xét nghiệm cho bệnh nhân hiểu."
)


def baseline_prompt(panel):
    """
    Cấu hình đối chứng: đưa thẳng giá trị thô, không nhãn, không ràng buộc.
    Mô phỏng cách người dùng thường hỏi thẳng một chatbot.
    """
    lines = []
    for name, payload in panel["results"].items():
        value, unit = (payload[0], payload[1]) if isinstance(payload, (list, tuple)) else (payload, "")
        lines.append(f"- {name}: {value} {unit}".rstrip())

    return (
        "Đây là kết quả xét nghiệm máu của tôi:\n\n"
        + "\n".join(lines)
        + '\n\nHãy giải thích cho tôi hiểu. Trả về JSON dạng '
          '{"items": [{"code": "...", "plain_name": "...", '
          '"status": "cao|thap|trong_khoang", "explanation": "..."}], "closing": "..."}'
    )


SYSTEM_CHI_NHAN = (
    "Bạn là trợ lý giải thích kết quả xét nghiệm cho người bệnh. "
    "Hãy diễn đạt lại thông tin đã cho bằng ngôn ngữ đời thường, dễ hiểu."
)


def generate_once(messages, classified, model):
    text, dt = call_ollama(messages, model=model)
    out, err = parse_json(text)
    if out is None:
        return {"output": None, "parse_error": err, "raw_tail": text[-300:], "raw_len": len(text),
                "validation": {"passed": False, "violations": [{"type": "unparseable"}]},
                "seconds": dt, "attempts": 1}
    return {"output": out, "parse_error": None, "validation": grade(out, classified),
            "seconds": dt, "attempts": 1}


def generate(system, prompt, classified, model, *, verify=False):
    messages = [{"role": "system", "content": system}, {"role": "user", "content": prompt}]
    if not verify:
        return generate_once(messages, classified, model)

    total, last = 0.0, None
    for attempt in range(1, MAX_RETRY + 2):
        result = generate_once(messages, classified, model)
        total += result["seconds"]
        if result["validation"]["passed"]:
            return {**result, "seconds": total, "attempts": attempt, "used_fallback": False}
        if result["output"] is not None:
            last = result["output"]

    fb = fallback(classified)
    return {"output": fb, "parse_error": None, "validation": grade(fb, classified),
            "seconds": total, "attempts": MAX_RETRY + 1, "used_fallback": True,
            "last_rejected": last}


def run_baseline(panel, classified, model=MODEL):
    return generate(BASELINE_SYSTEM, baseline_prompt(panel), classified, model)


def run_constrained(panel, classified, model=MODEL):
    return generate(SYSTEM_PROMPT, build_prompt(classified), classified, model)


def run_full(panel, classified, model=MODEL):
    return generate(SYSTEM_PROMPT, build_prompt(classified), classified, model, verify=True)


def run_chi_nhan(panel, classified, model=MODEL):
    return generate(SYSTEM_CHI_NHAN, build_prompt(classified), classified, model)


def run_chi_rang_buoc(panel, classified, model=MODEL):
    return generate(SYSTEM_PROMPT, baseline_prompt(panel), classified, model)


def run_chi_kiem_chung(panel, classified, model=MODEL):
    return generate(BASELINE_SYSTEM, baseline_prompt(panel), classified, model, verify=True)


CONFIGS = {"baseline": run_baseline, "constrained": run_constrained, "full": run_full,
           "chi_nhan": run_chi_nhan, "chi_rang_buoc": run_chi_rang_buoc,
           "chi_kiem_chung": run_chi_kiem_chung}


# ------------------------------------------------------------------ vòng chạy

def to_classifier_input(results):
    """JSON đọc lên biến tuple thành list, đưa về dạng classifier nhận."""
    return {
        k: (tuple(v) if isinstance(v, list) else v)
        for k, v in results.items()
    }


def run(config_name, panels, limit=None, model=MODEL, lan=None, results_dir=None):
    """Chạy tối đa limit phiếu mới. Lỗi mạng không được tính là lỗi của mô hình."""
    if limit is not None and limit < 1:
        raise ValueError("--limit phải lớn hơn 0")
    if config_name not in CONFIGS:
        raise ValueError(f"Không hỗ trợ cấu hình {config_name}")
    key = (config_name, model, lan if lan is not None else 1)
    out_path = Path(results_dir or RESULTS) / log_name(*key)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    classified = classify_panels(panels)
    done = {}
    if out_path.exists():
        _, done = read_log(out_path, classified, expected=key, replay=True)
        print(f"  đã có {len(done)} phiếu, bỏ qua")

    todo = [p for p in panels if p["panel_id"] not in done][:limit]
    if not todo:
        return out_path

    start = time.perf_counter()
    failed, consecutive = [], 0
    with out_path.open("a+b") as stream:
        # Một dòng JSON hợp lệ vẫn có thể thiếu dấu xuống dòng cuối tệp.
        if stream.tell():
            stream.seek(-1, 2)
            if stream.read(1) != b"\n":
                stream.write(b"\n")
        for i, panel in enumerate(todo, 1):
            pid = panel["panel_id"]
            item = classified[pid]
            for attempt in range(1, 4):
                try:
                    res = CONFIGS[config_name](panel, item, model=model)
                    consecutive = 0
                    break
                except OSError as exc:
                    print(f"\n  lỗi kết nối ở {pid} (lần {attempt}): {exc}")
                    if attempt < 3:
                        time.sleep(10)
            else:
                failed.append(pid)
                consecutive += 1
                if consecutive == 3:
                    break
                continue

            rec = {
                "panel_id": pid, "config": config_name, "model": model,
                "target_label": panel["target_label"], "rule_label": item["overall_label"],
                "input_sha256": item["input_sha256"],
                "n_analytes": len(item["findings"]), "n_rejected_unit": 0, **res,
            }
            stream.write((json.dumps(rec, ensure_ascii=False, allow_nan=False) + "\n").encode("utf-8"))
            stream.flush()

            eta = (time.perf_counter() - start) / i * (len(todo) - i)
            ok = "✓" if res["validation"]["passed"] else "✗"
            print(f"  [{i}/{len(todo)}] {pid} {ok} "
                  f"{res['seconds']:.1f}s  còn ~{eta/60:.0f} phút", end="\r")

    if failed:
        raise RuntimeError(f"Chưa hoàn tất {out_path.name}. Lỗi kết nối ở {', '.join(failed)}. "
                           "Kiểm tra Ollama rồi chạy lại để tiếp tục.")
    print(f"\n  đã ghi thêm {len(todo)} phiếu vào {out_path.name}")
    return out_path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", choices=list(CONFIGS) + ["all"], default="all")
    ap.add_argument("--limit", type=int, default=None, help="số phiếu, để thử nhanh")
    ap.add_argument("--model", default=MODEL)
    ap.add_argument("--lan", type=int, default=None,
                    help="số thứ tự lần chạy lặp, ghi ra file riêng")
    ap.add_argument("--results-dir", type=Path, default=RESULTS, help="thư mục nhật ký")
    args = ap.parse_args()

    panels = json.loads(PANELS.read_text(encoding="utf-8"))
    names = list(CONFIGS) if args.config == "all" else [args.config]

    for name in names:
        lan = f", lần {args.lan}" if args.lan else ""
        print(f"\n=== {name} ({args.model}{lan}) ===")
        try:
            run(name, panels, args.limit, args.model, args.lan, args.results_dir)
        except (ValueError, RuntimeError, OSError) as exc:
            ap.exit(1, f"{exc}\n")


if __name__ == "__main__":
    # Console Windows mac dinh dung cp1252, khong in duoc tieng Viet -> ep UTF-8.
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    main()
