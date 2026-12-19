"""Đọc, đối chiếu bộ phiếu và nhật ký thí nghiệm. Không gọi mô hình."""

import hashlib
import json
import math
import re
from pathlib import Path

from classifier import RuleClassifier
from prompt_builder import fallback, validate

ROOT = Path(__file__).resolve().parent.parent
PANELS = ROOT / "data" / "synthetic_panels.json"
RESULTS = ROOT / "results"
REPORTS = ROOT / "reports"
MODEL = "qwen2.5:3b"
LARGE = "qwen2.5:7b"
NO_MODEL = "khong_dung"
MAX_RETRY = 2

CONFIG_NAMES = {
    "baseline": "Hỏi trực tiếp",
    "chi_mau": "Chỉ mẫu cố định",
    "chi_nhan": "Chỉ nhãn",
    "chi_rang_buoc": "Chỉ ràng buộc",
    "chi_kiem_chung": "Chỉ kiểm chứng",
    "constrained": "Nhãn + ràng buộc",
    "full": "Đủ bốn tầng",
}
ERRORS = {
    "false_reassurance": "Trấn an sai",
    "status_mismatch": "Sai trạng thái",
    "forbidden_term": "Từ cấm",
    "hallucinated_analyte": "Bịa chỉ số",
    "missing_analyte": "Bỏ sót chỉ số",
    "contradictory_wording": "Câu chữ mâu thuẫn",
    "code_format": "Sai định dạng mã",
    "unparseable": "JSON không đọc được",
    "malformed_structure": "Sai cấu trúc",
    "schema": "Thiếu trường bắt buộc",
}


def log_name(config, model, repeat=1):
    if config not in CONFIG_NAMES or not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.:-]*", model):
        raise ValueError(f"Cấu hình hoặc tên mô hình không hợp lệ ({config}, {model})")
    if type(repeat) is not int or repeat < 1:
        raise ValueError("Số thứ tự lần chạy phải là số nguyên dương")
    if (config == "chi_mau") != (model == NO_MODEL):
        raise ValueError("Chỉ cấu hình chi_mau được dùng khong_dung")
    # Tên tệp lịch sử của mẫu cố định dùng hậu tố 3B dù không gọi mô hình.
    stem = MODEL if config == "chi_mau" else model
    suffix = f"_lan{repeat}" if repeat > 1 else ""
    return f"{config}_{stem.replace(':', '-')}{suffix}.jsonl"


def classify_checked(panel, classifier):
    """Từ chối phiếu thí nghiệm không đủ dữ liệu trước khi dựng prompt."""
    pid = panel["panel_id"]
    raw = panel["results"]
    if not isinstance(raw, dict) or not raw:
        raise ValueError(f"{pid} thiếu chỉ số")
    for name, pair in raw.items():
        if (not isinstance(pair, (list, tuple)) or len(pair) != 2
                or type(pair[0]) not in (float, int) or not math.isfinite(pair[0])
                or pair[0] < 0 or not isinstance(pair[1], str) or not pair[1].strip()):
            raise ValueError(f"{pid} có giá trị hoặc đơn vị không hợp lệ ở {name}")
    result = classifier.classify_panel(raw)
    result["input_sha256"] = input_digest(panel)
    codes = {f["code"] for f in result["findings"] if math.isfinite(f["value"])}
    if len(codes) != len(raw):
        raise ValueError(f"{pid} có tên trùng, chỉ số hoặc đơn vị không nhận diện được")
    if result["overall_label"] != panel["target_label"]:
        raise ValueError(f"{pid} lệch nhãn đích")
    return result


def classify_panels(panels):
    clf = RuleClassifier()
    classified = {}
    for p in panels:
        pid = p["panel_id"]
        if not isinstance(pid, str) or not pid or pid in classified:
            raise ValueError(f"Mã phiếu trống hoặc trùng {pid!r}")
        classified[pid] = classify_checked(p, clf)
    if not classified:
        raise ValueError("Bộ phiếu rỗng")
    return classified


def grade(output, classified):
    """Giữ nguyên cách chấm gốc, ghi nhận cả khi mô hình trả sai kiểu dữ liệu."""
    try:
        return validate(output, classified)
    except (AttributeError, TypeError, KeyError) as exc:
        return {"passed": False, "violations": [
            {"type": "malformed_structure", "detail": f"{type(exc).__name__}: {exc}"}
        ]}


def input_digest(panel):
    # Thứ tự các chỉ số ảnh hưởng đến prompt, nên giữ nguyên khi tính dấu vết.
    text = json.dumps(panel["results"], ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def check_record(row, classified, replay):
    item = classified[row["panel_id"]]
    if (row["rule_label"] != item["overall_label"] or row["target_label"] != item["overall_label"]
            or row["n_analytes"] != len(item["findings"]) or row.get("n_rejected_unit", 0)):
        raise ValueError("Nhãn hoặc số chỉ số không khớp bộ phiếu")
    if "input_sha256" in row and row["input_sha256"] != item["input_sha256"]:
        raise ValueError("Dữ liệu đầu vào đã thay đổi kể từ lần ghi trước")
    score = row["validation"]
    errors = score["violations"]
    if (not isinstance(errors, list) or score["passed"] is not (not errors)
            or any(e["type"] not in ERRORS for e in errors)):
        raise ValueError("Kết quả kiểm chứng không nhất quán")
    template = row["config"] == "chi_mau"
    uses_template = row["config"] in ("chi_mau", "full", "chi_kiem_chung")
    used = row.get("used_fallback", False)
    if (type(used) is not bool or (uses_template and "used_fallback" not in row)
            or (template and not used) or (used and not uses_template)):
        raise ValueError("Thiếu hoặc sai nguồn văn bản")
    if (type(row["seconds"]) not in (float, int) or not math.isfinite(row["seconds"])
            or row["seconds"] < 0 or type(row["attempts"]) is not int
            or (row["attempts"] != 0 if template else row["attempts"] < 1)):
        raise ValueError("Thời gian hoặc số lần sinh không hợp lệ")
    output = row["output"]
    retry = row["config"] in ("full", "chi_kiem_chung")
    if (retry and (row["attempts"] > MAX_RETRY + 1 or (used and row["attempts"] != MAX_RETRY + 1))
            or (not retry and not template and row["attempts"] != 1)):
        raise ValueError("Số lần sinh không khớp cấu hình")
    tagged = isinstance(output, dict) and output.get("_source") == "fallback"
    if used != tagged or (used and output != fallback(item)):
        raise ValueError("Nội dung hoặc nguồn khác bản mẫu cố định")
    if uses_template and not score["passed"]:
        raise ValueError("Đầu ra cuối không đạt dù có bước thay bằng mẫu")
    if replay:
        expected = (grade(output, item) if output is not None else
                    {"passed": False, "violations": [{"type": "unparseable"}]})
        if score != expected:
            raise ValueError("Chấm lại khác nhật ký")


def read_log(path, classified, *, expected=None, complete=False, replay=False):
    """Một tệp là một lần chạy. Dừng tại dòng lỗi thay vì lọc bỏ phiếu."""
    suffix = re.search(r"_lan(\d+)$", path.stem)
    repeat = int(suffix[1]) if suffix else 1
    rows = {}
    key = expected
    with path.open(encoding="utf-8-sig") as stream:
        for number, line in enumerate(stream, 1):
            if not line.strip():
                continue
            try:
                row = json.loads(line)
                pid = row["panel_id"]
                actual = (row["config"], row["model"], repeat)
                if key is None:
                    key = actual
                if key != actual or log_name(*key) != path.name:
                    raise ValueError("Cấu hình, mô hình hoặc lần chạy sai tệp")
                if pid in rows or pid not in classified:
                    raise ValueError(f"Mã phiếu trùng hoặc lạ {pid}")
                check_record(row, classified, replay)
                rows[pid] = row
            except (KeyError, ValueError, TypeError, AttributeError) as exc:
                raise ValueError(f"{path.name}, dòng {number} — {exc}") from exc
    if complete and len(rows) != len(classified):
        raise ValueError(f"{path.name} chỉ có {len(rows)}/{len(classified)} phiếu")
    return key, rows


def load_all(directory=RESULTS, *, complete=False, replay=False):
    panels = json.loads(PANELS.read_text(encoding="utf-8"))
    classified = classify_panels(panels)
    runs = {}
    for path in sorted(directory.glob("*.jsonl")):
        key, rows = read_log(path, classified, complete=complete, replay=replay)
        if rows:
            if key in runs:
                raise ValueError(f"Trùng lần chạy {key}")
            runs[key] = rows
    if not runs:
        raise ValueError(f"Không có nhật ký trong {directory}")
    return classified, runs
