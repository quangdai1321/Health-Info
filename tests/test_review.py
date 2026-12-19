import json
import sys
from collections import Counter
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
import review


@pytest.fixture(scope="module")
def sources():
    return review.load_pairs()


@pytest.fixture(scope="module")
def prepared(sources):
    return review.prepare(*sources)


def fake_submission(key, reviewer):
    """Điểm nhân tạo chỉ dùng trong kiểm thử, không ghi vào báo cáo."""
    p = key["packets"][reviewer]
    scores = {}
    for code, pair in p["mapping"].items():
        scores[code] = {}
        for side in "AB":
            high = 3 if pair["llm"] == side else 1
            scores[code][side] = {"accuracy": high, "risk": high,
                                  "clarity": 1 + int(pair["panel_id"][-1]) % 3}
    return {"reviewer": reviewer, "packet_id": p["packet_id"], "version": 1, "scores": scores}


def test_sample_and_blinding(sources, prepared, tmp_path):
    key, packets = prepared
    assert review.prepare(*sources) == prepared
    assert sum(key["eligible"].values()) == 96
    classified, full, templates = sources
    seen = []
    for packet in packets:
        mapping = key["packets"][packet["reviewer"]]["mapping"]
        ids = [row["panel_id"] for row in mapping.values()]
        assert len(set(ids)) == 36
        if seen:
            assert set(ids) == set(seen[0]) and ids not in seen
        seen.append(ids)
        for label in key["eligible"]:
            sides = [row["llm"] for row in mapping.values()
                     if classified[row["panel_id"]]["overall_label"] == label]
            assert Counter(sides) == {"A": 6, "B": 6}
        for c in packet["cases"]:
            m = mapping[c["id"]]
            pid = m["panel_id"]
            assert not full[pid]["used_fallback"]
            assert c[m["llm"]] == review.visible_text(full[pid]["output"])
            side = "B" if m["llm"] == "A" else "A"
            assert c[side] == review.visible_text(templates[pid]["output"])
    review.write_packets(tmp_path, key, packets)
    assert json.loads((tmp_path/"private"/"key.json").read_text(encoding="utf-8")) == key
    for page in tmp_path.glob("*.html"):
        text = page.read_text(encoding="utf-8")
        assert all(s not in text for s in ("SYN-", "qwen", "_source", "used_fallback", '"mapping"'))
    with pytest.raises(ValueError, match="đã có dữ liệu"):
        review.write_packets(tmp_path, key, packets)
    with pytest.raises(ValueError, match="cặp hợp lệ"):
        review.prepare(*sources, per_group=25)


@pytest.mark.parametrize("count", [2, 3])
def test_decode_order_and_inverse_risk(prepared, count):
    key, packets = prepared
    forms = [fake_submission(key, p["reviewer"]) for p in packets[:count]]
    report = review.score(key, forms)
    assert report["panels"] == 36
    c = report["criteria"]
    assert c["accuracy"]["paired_preferences"]["llm"] == 36*count
    assert c["risk"]["paired_preferences"]["template"] == 36*count
    assert c["clarity"]["paired_preferences"]["tie"] == 36*count
    for source in review.SOURCES:
        pairs = c["clarity"][source]["pairs"]
        assert len(pairs) == (1 if count == 2 else 3)
        assert all(v["cohen_kappa"] == v["agreement"] == 1 for v in pairs.values())
        assert c["risk"][source]["pairs"]["R01-R02"]["cohen_kappa"] is None


@pytest.mark.parametrize("issue", ["missing", "wrong_packet", "duplicate", "unknown",
                                    "partial", "bad_side", "bool", "out_of_range"])
def test_reject_mistakes(issue, prepared):
    key, _ = prepared
    a, b = (fake_submission(key, name) for name in ("R01", "R02"))
    if issue == "missing":
        del b["scores"]["P001"]
    elif issue == "wrong_packet":
        b["packet_id"] = a["packet_id"]
    elif issue == "duplicate":
        b = a
    elif issue == "unknown":
        b["reviewer"] = "R05"
    elif issue == "partial":
        del b["scores"]["P001"]["A"]["accuracy"]
    elif issue == "bad_side":
        del b["scores"]["P002"]["B"]
    elif issue == "bool":
        b["scores"]["P003"]["A"]["accuracy"] = True
    else:
        b["scores"]["P004"]["B"]["risk"] = 4
    with pytest.raises(ValueError):
        review.score(key, [a, b])


def test_kappa_known_examples():
    assert review.agreement([1, 2], [2, 1])["cohen_kappa"] == -1
    result = review.agreement([1, 1, 2, 2], [1, 2, 1, 2])
    assert result == {"n": 4, "agreement": .5, "cohen_kappa": 0}
