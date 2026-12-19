"""Đóng gói mã, dữ liệu tổng hợp và báo cáo để tái lập kết quả HI26-0013."""

import argparse
import hashlib
import sys
import tempfile
import zipfile
from pathlib import Path

from analyze import dashboard_data, paper_runs, render_page, summary_rows, write_tables
from dong_goi_nop_kem import FILE, GOC as PREFIX
from study import ROOT, REPORTS, load_all


def build(path):
    classified, all_runs = load_all(complete=True, replay=True)
    selected = {key: all_runs[key] for key in paper_runs()}
    page = render_page("dashboard", dashboard_data(classified, selected), compress=True)
    files = {name: (ROOT / name).read_bytes() for name in FILE}
    with tempfile.TemporaryDirectory() as temp:
        write_tables(list(summary_rows(selected)), Path(temp))
        for file in Path(temp).iterdir():
            files[f"reports/{file.name}"] = file.read_bytes()
    files["reports/index.html"] = page.encode("utf-8")
    files["SHA256SUMS.txt"] = "".join(
        f"{hashlib.sha256(files[name]).hexdigest()}  {name}\n" for name in sorted(files)
    ).encode("utf-8")
    path.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(path, "x") as archive:
        for name, data in sorted(files.items()):
            info = zipfile.ZipInfo(f"{PREFIX}/{name}")
            archive.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=6)
    return len(files)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=REPORTS / "HI26-0013.zip")
    args = parser.parse_args()
    try:
        count = build(args.out)
        print(f"Đã đóng gói {count} tệp vào {args.out}")
    except (OSError, KeyError, ValueError) as exc:
        parser.exit(1, f"{exc}\n")
