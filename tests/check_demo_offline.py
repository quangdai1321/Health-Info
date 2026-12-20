"""Optional Chrome smoke test. Run node demo/build.mjs before this script."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import sync_playwright

PUBLIC = Path(__file__).resolve().parents[1] / "demo" / "public"


class StaticSite(SimpleHTTPRequestHandler):
    def __init__(self, *args):
        super().__init__(*args, directory=str(PUBLIC))

    def log_message(self, *args):
        pass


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
            page.wait_for_function("dangDoc && dangDoc.currentTime > 0.05")
            page.click("#halt")
            page.click("#btLocal")
            assert "WBC" in page.inner_text("#he")
            page.fill("#phieu", "TEST_INPUT\nHGB 145.6 g/L")
            page.click("#compare")
            page.fill("#previous", "HGB 14.6 g/dL")
            assert "-0.4" in page.inner_text("#pairTable")
            page.emulate_media(media="print")
            page.evaluate("dispatchEvent(new Event('beforeprint'))")
            assert "-0.4" in page.inner_text("body")
            assert "TEST_INPUT" not in page.inner_text("body")
            page.evaluate("dispatchEvent(new Event('afterprint'))")
            page.emulate_media(media="screen")
            page.keyboard.press("Escape")
            page.wait_for_function("document.getElementById('previous').value === ''")
            with page.expect_popup() as report:
                page.click("nav a[target]")
            report.value.wait_for_selector("#download:enabled")
            assert not errors, errors
    print("OK: offline cold start, Piper, local mode, comparison, print, report")


if __name__ == "__main__":
    check()
