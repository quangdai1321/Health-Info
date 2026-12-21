"""Optional Chrome smoke test. Run node demo/build.mjs before this script."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from time import monotonic

from playwright.sync_api import sync_playwright

PUBLIC = Path(__file__).resolve().parents[1] / "demo" / "public"


class StaticSite(SimpleHTTPRequestHandler):
    def __init__(self, *args):
        super().__init__(*args, directory=str(PUBLIC))

    def log_message(self, *args):
        pass


def wait_js(page, expression, timeout=8):
    # Check state without enabling unsafe-eval in the page policy.
    start = monotonic()
    while not page.evaluate(expression):
        if monotonic() - start > timeout:
            raise AssertionError(expression)
        page.wait_for_timeout(60)


def print_preview(page, button):
    page.evaluate("""() => {window.print = () => {
        dispatchEvent(new Event('beforeprint'));
        window.printed = document.getElementById('printSheet').textContent;
        dispatchEvent(new Event('afterprint'));
    };}""")
    page.once("dialog", lambda d: d.accept())
    page.click(button)
    wait_js(page, "!!window.printed")
    return page.evaluate("window.printed")


def check_explanations(page):
    page.click("#btLocal")
    cards = page.locator("#he .result-item:visible")
    assert cards.count() == 8
    assert cards.first.locator("h3 strong").inner_text() == "RDW"
    assert cards.first.locator(".result-direction").inner_text() == "Cao"
    assert page.locator("#resultFilter span").all_inner_texts() == ["8", "5", "3"]
    assert "3 chỉ số cao hơn" in page.inner_text("#resultSummary")
    assert "2 thấp hơn" in page.inner_text("#resultSummary")
    wbc = cards.filter(has_text="WBC")
    assert "11.8" in wbc.inner_text() and "3.4–9.4 G/L" in wbc.inner_text()
    assert "vi khuẩn" in wbc.locator("p").inner_text()
    spoken = page.evaluate("ketQuaCuoi.out.items.map(item => item.explanation)")
    page.click('[data-result="outside"] span')
    assert cards.count() == 5 and cards.locator(".result-direction").count() == 5
    assert cards.filter(has_text="PLT").locator(".result-direction").inner_text() == "Thấp"
    page.locator('[data-result="within"]').press("Enter")
    assert cards.count() == 3 and cards.locator(".result-direction").count() == 0
    assert page.locator('[data-result="within"]').get_attribute("aria-pressed") == "true"
    assert page.evaluate("ketQuaCuoi.out.items.map(item => item.explanation)") == spoken
    page.click('[data-result="all"]')
    assert cards.count() == 8
    page.fill("#phieu", "HGB 14.6 g/dL\nTEST_INPUT")
    assert page.is_hidden("#systemPanel") and not page.text_content("#he")
    page.click("#btLocal")
    assert page.is_hidden("#resultFilter") and cards.count() == 1
    assert cards.locator(".result-value").text_content().strip() == "146 g/L"
    assert "Đã nhập 14.6 g/dL" in cards.inner_text()
    assert "bỏ qua 1 dòng" in page.inner_text("#he .canh")
    assert "TEST_INPUT" not in page.inner_text("#systemPanel")
    for width in [320, 390, 900, 1280]:
        page.set_viewport_size({"width": width, "height": 820})
        assert page.evaluate("""[...document.querySelectorAll('#systemPanel, .result-item, .result-reading')]
            .every(el => el.scrollWidth <= el.clientWidth + 1)""")


def check():
    assert (PUBLIC / "sw.js").is_file(), "Run node demo/build.mjs first"
    with TemporaryDirectory() as profile, sync_playwright() as runner:
        def launch(offline):
            return runner.chromium.launch_persistent_context(
                profile, channel="chrome", headless=True, offline=offline
            )

        with ThreadingHTTPServer(("127.0.0.1", 0), StaticSite) as server:
            url = f"http://127.0.0.1:{server.server_port}/"
            Thread(target=server.serve_forever, daemon=True).start()
            try:
                with launch(False) as ctx:
                    page = ctx.pages[0]
                    page.goto(url)
                    page.wait_for_selector('#appState[data-status="ready"]')
                    page.fill("#phieu", "TEST_INPUT\nHGB 14 g/dL")
                    cached = page.evaluate("""async () => {
                        const names = await caches.keys();
                        const cache = await caches.open(names.find(n => n.startsWith("healthinfo-v2:")));
                        return (await cache.keys()).map(r => new URL(r.url).pathname);
                    }""")
                    assert "/piper-vi.mp3" in cached and "/reports/index.html" in cached
                    assert "/khoa.js" not in cached and "/api/generate" not in cached
                    assert page.evaluate("!JSON.stringify(localStorage).includes('TEST_INPUT')")
            finally:
                server.shutdown()

        # A new browser process with the same profile and a stopped HTTP server.
        with launch(True) as ctx:
            page = ctx.pages[0]
            errors = []
            page.on("pageerror", lambda err: errors.append(str(err)))
            page.on("requestfailed", lambda req: errors.append(req.url))
            assert page.goto(url).from_service_worker
            assert page.is_visible("#btLocal") and page.is_hidden("#btRaw")
            assert "TEST_INPUT" not in page.input_value("#phieu")
            page.click("#listen")
            wait_js(page, "dangDoc && dangDoc.currentTime > 0.05")
            page.click("#halt")
            check_explanations(page)
            page.fill("#phieu", "TEST_INPUT\nHGB 145.6 g/L")
            page.click("#compare")
            page.fill("#previous", "HGB 14.6 g/dL")
            assert "-0.4" in page.inner_text("#pairTable")
            page.evaluate("dispatchEvent(new Event('beforeprint'))")
            assert "-0.4" not in page.text_content("#printSheet")
            page.evaluate("dispatchEvent(new Event('afterprint'))")
            printed = print_preview(page, "#printPair")
            assert "-0.4" in printed and "TEST_INPUT" not in printed
            page.keyboard.press("Escape")
            wait_js(page, "document.getElementById('previous').value === ''")
            with page.expect_popup() as report:
                page.click("nav a[target]")
            report.value.wait_for_selector("#download:enabled")
            assert not errors, errors
    print("OK: offline cold start, Piper, explanations and filters, comparison, print, report")


if __name__ == "__main__":
    check()
