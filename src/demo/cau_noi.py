"""The maintained, loopback-only helper lives in the root demo directory."""
from pathlib import Path
import runpy

if __name__ == "__main__":
    helper = Path(__file__).resolve().parents[2] / "demo" / "cau_noi.py"
    if not helper.is_file():
        raise SystemExit("Use the current HealthInfo demo package.")
    runpy.run_path(str(helper), run_name="__main__")
