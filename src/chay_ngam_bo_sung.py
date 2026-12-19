# -*- coding: utf-8 -*-
"""Chạy ba cấu hình 7B và bốn lần lặp bổ sung constrained 3B, tiếp tục theo mã phiếu."""
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.stdout.reconfigure(encoding="utf-8", line_buffering=True)

import run_experiment as rx   # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
PANELS = json.loads((ROOT / "data" / "synthetic_panels.json").read_text(encoding="utf-8"))

CLASSIFIED = rx.classify_panels(PANELS)
VIEC = (
    [("qwen2.5:7b", c, None) for c in ("baseline", "constrained", "full")]
    + [("qwen2.5:3b", "constrained", lan) for lan in (2, 3, 4, 5)]
)


def xong_chua(model, config, lan):
    key = (config, model, lan or 1)
    f = rx.RESULTS / rx.log_name(*key)
    if not f.exists():
        return 0
    _, rows = rx.read_log(f, CLASSIFIED, expected=key, replay=True)
    return len(rows)


def main():
    t0 = time.time()
    print(f"Bắt đầu {time.strftime('%d/%m %H:%M')} — {len(VIEC)} việc\n", flush=True)

    for i, (model, config, lan) in enumerate(VIEC, 1):
        nhan = f"{config} / {model}" + (f" / lần {lan}" if lan else "")
        da = xong_chua(model, config, lan)
        if da >= len(PANELS):
            print(f"[{i}/{len(VIEC)}] {nhan}: đã đủ {da} phiếu, bỏ qua", flush=True)
            continue

        print(f"\n[{i}/{len(VIEC)}] {nhan} — còn {len(PANELS) - da} phiếu "
              f"({time.strftime('%H:%M')})", flush=True)

        # rx.run() có thể dừng sớm khi Ollama trục trặc. Lần chạy đầu đã dừng ở
        # phiếu thứ 4 mà vẫn in "xong", nên ở đây phải đếm lại số phiếu thật và
        # gọi tiếp cho tới khi đủ, thay vì tin vào việc hàm đã trả về.
        for vong in range(1, 6):
            try:
                rx.run(config, PANELS, None, model, lan)
            except (OSError, RuntimeError) as e:
                print(f"  HỎNG ở {nhan}: {type(e).__name__}: {e}", flush=True)
            co = xong_chua(model, config, lan)
            if co >= len(PANELS):
                break
            print(f"  mới {co}/{len(PANELS)} phiếu, chạy tiếp (vòng {vong})", flush=True)
            if vong < 5:
                time.sleep(30)

        co = xong_chua(model, config, lan)
        trang_thai = "xong" if co >= len(PANELS) else f"CHƯA ĐỦ, mới {co}/{len(PANELS)}"
        print(f"  {trang_thai} lúc {time.strftime('%H:%M')}, "
              f"tổng đã chạy {(time.time()-t0)/3600:.1f} giờ", flush=True)

    print(f"\nHẾT. Tổng {(time.time()-t0)/3600:.1f} giờ.", flush=True)
    incomplete = False
    for model, config, lan in VIEC:
        count = xong_chua(model, config, lan)
        incomplete |= count < len(PANELS)
        print(f"  {config:14} {model:12} {('lần '+str(lan)) if lan else '':8} "
              f"{count:3}/{len(PANELS)} phiếu", flush=True)

    if incomplete:
        raise SystemExit("Vẫn còn lần chạy chưa đủ phiếu.")


if __name__ == "__main__":
    main()
