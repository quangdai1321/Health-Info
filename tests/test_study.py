"""Đối chiếu dữ liệu công bố và kiểm thử runner mà không kết nối Ollama."""

import csv
import json
import subprocess
import sys
from pathlib import Path
from unittest.mock import Mock

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
import analyze
import run_experiment as runner
from generate_data import generate
from prompt_builder import fallback
from study import (MODEL, LARGE, NO_MODEL, PANELS, ROOT, RESULTS, classify_panels,
                   load_all, log_name, read_log)
from thong_ke_tin_cay import mcnemar


@pytest.fixture(scope="module")
def archive():
    return load_all(complete=True, replay=True)


@pytest.fixture
def panels():
    return json.loads(PANELS.read_text(encoding="utf-8"))[:2]


def test_reproduce_dataset():
    text = json.dumps(generate(), ensure_ascii=False, indent=2)
    assert text == PANELS.read_text(encoding="utf-8")


def test_replay_and_separate_repeats(archive, tmp_path):
    classified, runs = archive
    assert len(classified) == 150
    assert sum(len(c["findings"]) for c in classified.values()) == 2118
    assert sum(c["converted_count"] for c in classified.values()) == 143
    selected = {key: runs[key] for key in analyze.paper_runs()}
    assert len(selected) == 14
    assert all(len(r) == 150 for r in selected.values())
    rows = list(analyze.summary_rows(selected))
    repeats = [r for r in rows if r["config"] == "constrained" and r["model"] == MODEL]
    assert [r["passed"] for r in repeats] == [72, 80, 78, 75, 72]
    for model, expected in ((MODEL, .64), (LARGE, .96)):
        row = next(r for r in rows if r["config"] == "full" and r["model"] == model)
        assert row["llm_pass_rate"] == expected
        assert row["template_rate"] == pytest.approx(1 - expected)
        assert row["validator_pass_rate"] == 1
    template = next(r for r in rows if r["model"] == NO_MODEL)
    assert template["llm_pass_rate"] == 0 and template["template_rate"] == 1
    analyze.write_tables(rows, tmp_path)
    with (tmp_path / "summary.csv").open(encoding="utf-8-sig") as stream:
        assert len(list(csv.DictReader(stream))) == 14
    assert r"chi\_mau" in (tmp_path / "summary.tex").read_text(encoding="utf-8")
    data = analyze.dashboard_data(classified, selected)
    assert len(data["runs"]) == 14
    selected.pop(("constrained", MODEL, 3))
    with pytest.raises(ValueError, match="Thiếu dữ liệu"):
        analyze.dashboard_data(classified, selected)


def test_per_panel_error_rate(archive):
    _, runs = archive
    summary = analyze.summarize(runs["baseline", MODEL, 1].values())
    assert summary["false_reassurance"] == .32
    assert summary["status_mismatch"] == pytest.approx(137/150)
    assert summary["unparseable"] == .02


def test_mcnemar_checks_pairs():
    assert mcnemar([True, False], [False, True]) == (1, 1, 0, 1)
    with pytest.raises(ValueError):
        mcnemar([True], [])
    with pytest.raises(ValueError):
        mcnemar([], [])


@pytest.mark.parametrize("raw", [
    {}, {"HGB": [14, ""]}, {"WBC": [5, "xyz"]}, {"X": [1, "%"]},
    {"WBC": [float("nan"), "G/L"]}, {"WBC": [float("inf"), "G/L"]},
    {"WBC": [True, "G/L"]}, {"WBC": [-1, "G/L"]}, {"WBC": [1]},
    {"WBC": [5, "G/L"], "SLBC": [5, "G/L"]},
])
def test_invalid_panel_not_sent(raw, monkeypatch, tmp_path):
    api = Mock()
    monkeypatch.setattr(runner, "call_ollama", api)
    with pytest.raises(ValueError):
        runner.run("full", [{"panel_id": "X", "results": raw, "target_label": "binh_thuong"}],
                   results_dir=tmp_path)
    api.assert_not_called()
    assert not list(tmp_path.iterdir())


def test_resume_no_newline_and_model(panels, monkeypatch, tmp_path):
    api = Mock(return_value=('{"items": []}', .25))
    monkeypatch.setattr(runner, "call_ollama", api)
    path = runner.run("baseline", panels, limit=1, model=LARGE, results_dir=tmp_path)
    path.write_bytes(path.read_bytes().rstrip())
    runner.run("baseline", panels, model=LARGE, results_dir=tmp_path)
    runner.run("baseline", panels, model=LARGE, results_dir=tmp_path)
    assert [c.kwargs["model"] for c in api.call_args_list] == [LARGE, LARGE]
    assert path.name == "baseline_qwen2.5-7b.jsonl"
    key, rows = read_log(path, classify_panels(panels), complete=True, replay=True)
    assert key == ("baseline", LARGE, 1) and len(rows) == 2


@pytest.mark.parametrize("damage", ["duplicate", "json", "wrong_model", "unknown_id",
                                     "wrong_score", "wrong_count", "bad_time", "wrong_template"])
def test_corrupt_log_not_appended(damage, panels, tmp_path, monkeypatch):
    name = log_name("full", MODEL)
    raw = (RESULTS / name).read_text(encoding="utf-8").splitlines()[0]
    row = json.loads(raw)
    if damage == "duplicate":
        raw += "\n" + raw
    elif damage == "json":
        raw += '\n{"panel_id":'
    else:
        if damage == "wrong_score":
            row["validation"] = {"passed": False, "violations": [{"type": "schema"}]}
        elif damage == "wrong_count":
            row["n_analytes"] += 1
        elif damage == "bad_time":
            row["seconds"] = -1
        elif damage == "wrong_model":
            row["model"] = LARGE
        elif damage == "wrong_template":
            row["used_fallback"] = True
            row["output"]["closing"] = "Changed"
        else:
            row["panel_id"] = "SYN-9999"
        raw = json.dumps(row)
    path = tmp_path / name
    path.write_bytes(raw.encode())
    api = Mock()
    monkeypatch.setattr(runner, "call_ollama", api)
    with pytest.raises(ValueError, match="dòng"):
        runner.run("full", panels, results_dir=tmp_path)
    api.assert_not_called()
    assert path.read_bytes() == raw.encode()


@pytest.mark.parametrize("name", list(runner.CONFIGS))
def test_malformed_model_output(name, panels, monkeypatch):
    api = Mock(return_value=('{"items":[null]}', .25))
    monkeypatch.setattr(runner, "call_ollama", api)
    p = panels[0]
    classified = classify_panels(panels)[p["panel_id"]]
    row = runner.CONFIGS[name](p, classified, model=LARGE)
    if name in ("full", "chi_kiem_chung"):
        assert row["output"] == fallback(classified)
        assert row["validation"]["passed"] and row["used_fallback"]
        assert row["last_rejected"] == {"items": [None]}
        assert row["attempts"] == 3 and row["seconds"] == .75
    else:
        assert row["validation"]["violations"][0]["type"] == "malformed_structure"
        assert not row["validation"]["passed"] and row["attempts"] == 1
    assert all(c.kwargs["model"] == LARGE for c in api.call_args_list)


def test_retry_success(panels, monkeypatch):
    item = classify_panels(panels)[panels[0]["panel_id"]]
    out = fallback(item)
    del out["_source"]
    api = Mock(side_effect=[("invalid", .1), (json.dumps(out), .5)])
    monkeypatch.setattr(runner, "call_ollama", api)
    row = runner.run_full(panels[0], item)
    assert row["validation"]["passed"] and not row["used_fallback"]
    assert row["attempts"] == 2 and row["seconds"] == .6


def test_changed_input_same_label_cannot_resume(tmp_path, monkeypatch):
    api = Mock(return_value=('{"items":[]}', .1))
    monkeypatch.setattr(runner, "call_ollama", api)
    panel = {"panel_id": "X", "target_label": "binh_thuong", "results": {"WBC": [5, "G/L"]}}
    runner.run("baseline", [panel], results_dir=tmp_path)
    panel["results"]["WBC"][0] = 6
    with pytest.raises(ValueError, match="đã thay đổi"):
        runner.run("baseline", [panel], results_dir=tmp_path)
    assert api.call_count == 1


def test_offline_not_success(panels, tmp_path, monkeypatch):
    api = Mock(side_effect=OSError("offline"))
    monkeypatch.setattr(runner, "call_ollama", api)
    monkeypatch.setattr(runner.time, "sleep", lambda _: None)
    with pytest.raises(RuntimeError, match="Chưa hoàn tất"):
        runner.run("constrained", panels, results_dir=tmp_path)
    assert api.call_count == 6
    assert next(tmp_path.glob("*.jsonl")).stat().st_size == 0


def test_templates_cli_does_not_overwrite(tmp_path):
    cmd = [sys.executable, str(ROOT/"src"/"chay_chi_mau.py"), "--results-dir", str(tmp_path)]
    subprocess.run(cmd, cwd=tmp_path, check=True, capture_output=True)
    _, runs = load_all(tmp_path, complete=True, replay=True)
    assert len(runs["chi_mau", NO_MODEL, 1]) == 150
    before = next(tmp_path.glob("*.jsonl")).read_bytes()
    assert subprocess.run(cmd, cwd=tmp_path, capture_output=True).returncode != 0
    assert next(tmp_path.glob("*.jsonl")).read_bytes() == before
