"""Behavior checks for the privacy defaults, using synthetic data and a local web server."""
from http.server import ThreadingHTTPServer
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

from check_demo_offline import PUBLIC, StaticSite


def check_privacy(page, url):
    page.set_default_timeout(12000)
    page.goto(url)
    page.wait_for_selector('#appState[data-status="ready"]')
    ctx = page.context
    reqs, errors, calls = [], [], []
    ctx.on("request", lambda r: reqs.append((r.method, r.url)))
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.evaluate("""() => {
        localStorage.setItem('dia_chi_ollama','https://custom.invalid');
        localStorage.setItem('HI26.mode','ai');
        localStorage.setItem('khoa_gemini','DUMMY-TEST-KEY');
    }""")
    page.reload()
    assert page.is_visible("#btLocal") and page.is_hidden("#btRaw")
    assert not page.locator("#btMic,#khoaGemini,#btDan").count()
    assert not page.evaluate("localStorage.getItem('khoa_gemini') || localStorage.getItem('dia_chi_ollama')")
    assert page.locator('meta[http-equiv="Content-Security-Policy"]').count() == 1
    page.click("#aiMode")
    page.keyboard.press("Escape")
    assert page.is_hidden("#btRaw")
    page.fill("#phieu", "Họ tên: TEST-MARKER\nCCCD: 010203040506\nWBC 7.123 G/L\nTEST-MARKER@sample.invalid")
    assert page.input_value("#phieu") == "WBC 7.123 G/L"
    assert "TEST-MARKER" not in page.text_content("body")
    assert page.is_disabled("#aiMode")
    page.click("#btLocal")
    page.click("#listen")
    page.click("#halt")
    page.click("#printPanel")
    assert not page.text_content("#printSheet")
    assert not page.evaluate("JSON.stringify(localStorage).includes('7.123')")
    page.click("#btVd")
    page.click("#aiMode")
    page.click("#allowSamples")
    assert page.is_visible("#btRaw")
    for method, target in reqs:
        assert method == "GET" and urlsplit(target).netloc == urlsplit(url).netloc, target
        assert "7.123" not in target and "TEST-MARKER" not in target

    def simulate(route):
        headers = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Private-Network": "true",
                   "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "POST"}
        if route.request.method == "OPTIONS":
            return route.fulfill(status=204, headers=headers)
        calls.append(route.request.post_data_json["prompt"])
        route.fulfill(json={"response": "SAMPLE ONLY"}, headers=headers)

    page.route("http://127.0.0.1:11434/api/generate", simulate)
    page.click("#btRaw")
    page.wait_for_selector("#phieu:not([readonly])")
    assert len(calls) == 1 and "TEST-MARKER" not in calls[0] and "7.123" not in calls[0]
    assert page.input_value("#phieu") in calls[0]
    page.fill("#phieu", "GLU 8 mmol/L")
    assert page.is_disabled("#aiMode") and page.is_hidden("#btRaw")
    page.fill("#phieu", "WBC 7.123 G/L")
    assert page.is_visible("#btLocal") and page.is_disabled("#aiMode")
    page.click("#recordsLink")
    page.wait_for_selector("#records")
    with page.expect_navigation():
        page.click("#quickExit")
    page.wait_for_selector("#workspace")
    page.wait_for_load_state("load")
    assert "7.123" not in page.input_value("#phieu")
    page.fill("#phieu", "WBC 7.123 G/L")
    with page.expect_navigation():
        page.evaluate("""() => {
            const now = Date.now;
            Date.now = () => now() + 301000;
            document.dispatchEvent(new Event('visibilitychange'));
        }""")
    page.wait_for_selector("#workspace")
    assert "7.123" not in page.input_value("#phieu")
    assert not errors, errors
    print("OK: no remote panel requests, no stored endpoint or key, identifiers, fixed samples, print protection, exit, timeout")


def check_ocr(page):
    ctx = page.context
    seen = []
    ctx.on("request", lambda r: seen.append((r.method, r.url)))
    sample = ctx.new_page()
    sample.set_content('<pre style="background:white;font:36px Arial;padding:36px;width:620px">'
                       'CCCD: 010203040506\nWBC 7.1 G/L\nHGB 146 g/L\nPLT 251 G/L</pre>')
    png = sample.locator("pre").screenshot()
    sample.close()
    page.bring_to_front()
    page.set_input_files("#fileAnh", {"name": "test.png", "mimeType": "image/png", "buffer": png})
    page.wait_for_selector("#phieu:not([readonly])", timeout=35000)
    assert "146" in page.input_value("#phieu") and "Đọc được" in page.inner_text("#ttAnh")
    assert "010203040506" not in page.text_content("body")
    assert not page.locator("#xemAnh img, #xemAnh pre").count()
    assert any("/ocr/" in u for _, u in seen)
    assert all(m == "GET" and urlsplit(u).netloc == urlsplit(page.url).netloc for m, u in seen), seen
    print("OK: real OCR, only same-origin asset requests")


def check():
    assert (PUBLIC / "sw.js").is_file(), "Run node demo/build.mjs first"
    with ThreadingHTTPServer(("127.0.0.1", 0), StaticSite) as server, sync_playwright() as runner:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with runner.chromium.launch(channel="chrome", headless=True) as browser:
                page = browser.new_context().new_page()
                check_privacy(page, f"http://127.0.0.1:{server.server_port}/")
                check_ocr(page)
        finally:
            server.shutdown()


if __name__ == "__main__":
    check()
