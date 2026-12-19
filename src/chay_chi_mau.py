# -*- coding: utf-8 -*-
"""Cấu hình "chỉ mẫu cố định": bỏ hẳn mô hình ngôn ngữ, chỉ render bản mẫu của tầng 2.

Phản biện 1, ý 4: baseline hiện tại (paste thẳng vào chatbot) là kịch bản rủi ro chứ
không phải đối chứng kỹ thuật mạnh. Muốn biết mô hình ngôn ngữ thật sự thêm được gì,
phải so với bản mà luật tự viết ra, không có mô hình nào tham gia.

Cấu hình này tất định: cùng phiếu thì cùng kết quả, không gọi Ollama, chạy trong vài giây.
Nó đặt trần dưới cho mọi cấu hình có mô hình: bất cứ cấu hình nào không hơn được nó thì
mô hình không đóng góp gì ngoài thời gian chạy.
"""
import argparse
import json
import sys
import time
from pathlib import Path

from classifier import RuleClassifier
from prompt_builder import fallback, validate
from study import NO_MODEL, REPORTS, PANELS, classify_checked, log_name


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--results-dir", type=Path, default=REPORTS / "runs")
    args = parser.parse_args()
    panels = json.loads(PANELS.read_text(encoding="utf-8"))
    clf = RuleClassifier()
    args.results_dir.mkdir(parents=True, exist_ok=True)
    ra = args.results_dir / log_name("chi_mau", NO_MODEL)
    if ra.exists():
        parser.exit(1, f"Đã có {ra}. Chọn --results-dir khác để giữ nguyên nhật ký.\n")

    with open(ra, "x", encoding="utf-8") as f:
        for p in panels:
            t0 = time.perf_counter()
            cls = classify_checked(p, clf)
            out = fallback(cls)
            v = validate(out, cls)
            dt = time.perf_counter() - t0
            f.write(json.dumps({
                "panel_id": p["panel_id"], "config": "chi_mau", "model": "khong_dung",
                "rule_label": cls["overall_label"], "target_label": p.get("target_label"),
                "input_sha256": cls["input_sha256"],
                "n_analytes": len(cls["findings"]),
                "output": out, "parse_error": None, "validation": v,
                "seconds": dt, "attempts": 0, "used_fallback": True,
            }, ensure_ascii=False) + "\n")

    ds = [json.loads(line) for line in ra.read_text(encoding="utf-8").splitlines()]
    dat = sum(1 for x in ds if x["validation"]["passed"])
    print(f"{len(ds)} phiếu, qua kiểm chứng {dat} ({100.0*dat/len(ds):.1f}%), "
          f"{sum(x['seconds'] for x in ds):.2f}s tổng")
    print("Đã ghi:", ra)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
