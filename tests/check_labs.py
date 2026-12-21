"""Chrome smoke test for the V4 catalog, grouped results, audio and export."""
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json

from playwright.sync_api import sync_playwright

from check_demo_offline import PUBLIC, StaticSite, wait_js, print_preview


def check_panel(page):
    page.set_default_timeout(10000)
    page.click("#catalogOpen")
    assert "200 / 200" in page.inner_text("#catalogCount")
    page.select_option("#catalogGroup", "urine")
    page.fill("#catalogFind", "duong nieu")
    assert page.locator("#catalogList button").count() == 1
    page.click("#catalogList button")
    assert page.input_value("#phieu").splitlines()[-1].startswith("U-GLU ")
    assert page.is_disabled("#savePanel")
    page.click("#clear")
    page.click("#mixedSample")
    assert page.locator("#labItems details").count() == 8
    assert page.locator("#labItems section").count() == 5
    assert page.is_hidden("#btHe") and page.is_disabled("#savePanel")
    page.check("#rangeConfirmed")
    assert page.locator("#labStats b").all_text_contents() == ["8", "3", "1"]
    page.select_option("#labFilter", "liver")
    assert page.locator("#labItems details").count() == 2
    page.click("#labListen")
    wait_js(page, "dangDoc && dangDoc.currentTime > 0.1")
    page.click("#labListen")
    assert page.evaluate("dangDoc === null")
    page.evaluate("dispatchEvent(new Event('beforeprint'))")
    assert "U-NIT" not in page.text_content("#printSheet")
    page.evaluate("dispatchEvent(new Event('afterprint'))")
    assert "U-NIT" in print_preview(page, "#printPanel")
    page.click("#compare")
    page.fill("#previous", "GLU 4.9 mmol/L\nU-NIT Dương tính\nCREA 0.9 mg/dL")
    assert "+0.4" in page.inner_text("#pairTable")
    assert "CREA" in page.inner_text("#pairStatus")
    page.keyboard.press("Escape")
    page.click("#savePanel")
    page.select_option("#profilePicker", "+")
    page.fill("#profileCode", "LAB-456")
    page.click('#recButtons [value="send"]')
    page.wait_for_selector("#visits .state-pending")
    page.click("#visits button")
    assert "Âm tính" in page.inner_text("#recFields")
    assert not page.locator("#exportFHIR").count()
    page.fill("#reviewer", "BS-MAU")
    page.fill("#reviewNote", "NO-EXPORT")
    page.check("#verified")
    page.click('button[value="approve"]')
    page.wait_for_selector("#visits .state-approved")
    page.click("#visits button")
    page.click("#listenVisit")
    wait_js(page, "dangDoc && dangDoc.currentTime > 0.1")
    page.click("#listenVisit")
    page.locator("#recFields summary").filter(has_text="FHIR").click()
    page.select_option("#fhirSpecimen", "plasma")
    page.click("#exportFHIR")  # auto-dismiss confirmation
    assert not page.inner_text("#exportMsg")
    page.once("dialog", lambda d: d.accept())
    with page.expect_download() as downloaded:
        page.click("#exportFHIR")
    data = Path(downloaded.value.path()).read_text(encoding="utf-8")
    for marker in ["LAB-456", "BS-MAU", "NO-EXPORT", "effectiveDateTime"]:
        assert marker not in data
    bundle = json.loads(data)
    assert bundle["type"] == "collection" and len(bundle["entry"]) == 8
    assert bundle["entry"][0]["resource"]["code"]["coding"][1]["code"] == "14749-6"
    assert bundle["entry"][-1]["resource"]["valueString"] == "+"
    page.click("#recClose")
    page.select_option("#metric", "CREA")
    assert "80" in page.inner_text("#trendText")
    assert not page.locator("#trend rect").count()
    page.click("#cbcLink")
    page.fill("#phieu", "Glucose 5.1 mmol/L")
    assert not page.is_checked("#rangeConfirmed")
    page.click("#rangeOptions summary")
    page.fill("#labSite", "PK01")
    page.fill("#labAge", "25")
    page.select_option("#labSex", "F")
    page.fill("#labRanges", "PK01|F|18|40|GLU|mmol/L|4-6")
    page.check("#rangeConfirmed")
    assert page.locator("#labItems .within").count() == 1
    page.fill("#labAge", "45")
    assert page.locator("#labItems .within").count() == 0
    page.click("#clear")
    assert page.input_value("#labRanges") == ""
    page.fill("#phieu", "WBC 7 G/L")
    assert page.is_hidden("#labView") and page.locator(".measure").count() == 1
    return bundle


def check():
    assert (PUBLIC / "sw.js").is_file(), "Run node demo/build.mjs first"
    with ThreadingHTTPServer(("127.0.0.1", 0), StaticSite) as server, sync_playwright() as runner:
        url = f"http://127.0.0.1:{server.server_port}/"
        Thread(target=server.serve_forever, daemon=True).start()
        with runner.chromium.launch(channel="chrome", headless=True) as browser:
            ctx = browser.new_context()
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda err: errors.append(str(err)))
            try:
                page.goto(url)
                page.wait_for_selector('#appState[data-status="ready"]')
            finally:
                server.shutdown()
            ctx.set_offline(True)
            assert page.reload().from_service_worker
            check_panel(page)
            assert not errors, errors
    print("OK: V4 offline, catalog, confirmation, review, FHIR download, Piper, CBC")


if __name__ == "__main__":
    check()
