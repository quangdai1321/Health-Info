"""Policy checks for the optional loopback helper and published settings."""
import json
from pathlib import Path
import runpy

import pytest

DEMO = Path(__file__).resolve().parents[1] / "demo"
relay = runpy.run_path(str(DEMO / "cau_noi.py"))


def test_only_expected_origins_and_routes():
    valid = relay["valid_request"]
    origin = "https://health-info-demo.vercel.app"
    host = "127.0.0.1:11435"
    assert valid(origin, host, "POST", "/api/generate")
    assert valid("http://127.0.0.1:8000", host, "GET", "/api/tags")
    assert not valid("https://other.invalid", host, "POST", "/api/generate")
    assert not valid(None, host, "POST", "/api/generate")
    assert not valid(origin, "other.invalid", "GET", "/api/tags")
    assert not valid(origin, host, "GET", "/api/generate")
    assert not valid(origin, host, "POST", "/api/other")
    assert not valid(origin, host, "GET", "/api/tags?value=1")


def test_only_minimal_local_request_fields():
    sample = {"model": "qwen2.5:3b", "prompt": "sample", "extra": "omit"}
    result = json.loads(relay["generation"](json.dumps(sample)))
    assert "extra" not in result
    assert result["stream"] is False
    with pytest.raises(ValueError):
        relay["generation"](json.dumps({**sample, "model": "sample:cloud"}))


def test_privacy_headers_and_published_policy_match():
    config = json.loads((DEMO / "vercel.json").read_text(encoding="utf8"))
    policies = {e["source"]: {h["key"]: h["value"] for h in e["headers"]} for e in config["headers"]}
    assert "microphone=()" in policies["/(.*)"]["Permissions-Policy"]
    assert policies["/(.*)"]["Referrer-Policy"] == "no-referrer"
    home = (DEMO / "index.html").read_text(encoding="utf8")
    policy = policies["/"]["Content-Security-Policy"]
    assert policy == policies["/index.html"]["Content-Security-Policy"]
    assert policy.split("; frame-ancestors")[0] in home
    assert "frame-ancestors 'none'" in policy
    assert "https:" not in policy and "'unsafe-eval'" not in policy
    assert "https://" not in home and "khoaGemini" not in home
