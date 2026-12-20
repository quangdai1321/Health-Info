"""Chrome integration test for the V3 workflow. All data and profiles are synthetic."""
from tempfile import TemporaryDirectory
from threading import Thread
from http.server import ThreadingHTTPServer

from playwright.sync_api import sync_playwright

from check_demo_offline import PUBLIC, StaticSite

PASSWORD = "synthetic-only-2026"


def unlock(page, password=PASSWORD, create=False):
    page.click("#vaultAction")
    page.fill("#password", password)
    if create:
        page.fill("#confirmPassword", password)
    page.click("#recButtons .primary")


def workflow(page):
    page.click("#recordsLink")
    page.wait_for_selector("#trend circle")
    assert page.locator("#trend circle").count() == 6
    page.check("#approvedOnly")
    assert page.locator("#trend circle").count() == 5
    page.select_option("#metric", "HGB")
    assert "g/L" in page.inner_text("#trendText")
    page.click("#pendingPatients")
    assert page.locator("#patientList button").count() == 2
    assert page.locator("#visits button").count() == 1
    page.click("#allPatients")
    page.fill("#findPatient", "003")
    assert page.inner_text("#selectedCode") == "MAU-003"
    page.fill("#findPatient", "")
    unlock(page, create=True)
    page.wait_for_selector("#noProfile")
    assert "MAU-" not in page.inner_text("#records")
    page.click("#cbcLink")
    page.fill("#phieu", "HGB 14.6 g/dL\nWBC 7.1 G/L")
    page.click("#savePanel")
    page.select_option("#profilePicker", "+")
    page.fill("#profileCode", "pk-204")
    page.click('button[value="draft"]')
    page.wait_for_selector(".state-draft")
    assert page.inner_text("#selectedCode") == "PK-204"
    page.click("#visits button")
    page.click('button[value="send"]')
    page.click("#visits button")
    assert not page.locator("#printApproved").count()
    page.evaluate("dispatchEvent(new Event('beforeprint'))")
    assert "PK-204" not in page.text_content("#printSheet")
    page.evaluate("dispatchEvent(new Event('afterprint'))")
    page.fill("#reviewer", "BS-01")
    page.click('button[value="approve"]')
    assert "đối chiếu" in page.inner_text("#formError")
    page.fill("#reviewNote", "<img src=x> Kiểm tra đơn vị")
    page.click('button[value="reject"]')
    page.wait_for_selector(".state-returned")
    page.click("#visits button")
    assert not page.locator("#recFields img").count()
    page.click("#editVisit")
    assert "HGB 14.6 g/dL" in page.input_value("#visitInput")
    page.fill("#visitInput", "HGB 142 g/L")
    page.click('button[value="send"]')
    page.wait_for_selector(".state-pending")
    page.click("#visits button")
    assert "14.6 g/dL" in page.text_content(".rec-log")
    page.fill("#reviewer", "BS-02")
    page.check("#verified")
    page.click('button[value="approve"]')
    page.wait_for_selector(".state-approved")
    page.click("#visits button")
    page.evaluate("""() => { window.print = () => {
        dispatchEvent(new Event('beforeprint'));
        window.printed = document.getElementById('printSheet').textContent;
        dispatchEvent(new Event('afterprint'));
    }; }""")
    page.click("#printApproved")
    page.wait_for_function("!!window.printed")
    printed = page.evaluate("window.printed")
    assert all(s in printed for s in ["PK-204", "BS-02", "142 g/L", "ĐÃ DUYỆT"])
    assert all(s not in printed for s in ["14.6 g/dL", "BS-01", "Kiểm tra đơn vị"])
    assert page.text_content("#printSheet") == ""
    page.click("#recClose")
    page.click("#vaultAction")
    assert "PK-204" not in page.text_content("#records")
    assert "PK-204" not in page.text_content("#recDialog")
    assert page.evaluate("""async () => {
        const state = await new Promise((resolve, reject) => {
            const request = indexedDB.open("healthinfo-records-1");
            request.onerror = reject;
            request.onsuccess = () => {
                const read = request.result.transaction("vault").objectStore("vault").get("main");
                read.onsuccess = () => { request.result.close(); resolve(read.result); };
            };
        });
        return state.cipher.byteLength > 200 && !JSON.stringify([localStorage,sessionStorage,state]).includes('PK-204')
            && !new TextDecoder().decode(state.cipher).includes('PK-204');
    }""")


def offline_checks(ctx, url):
    first = ctx.pages[0]
    second = ctx.new_page()
    for page in [first, second]:
        page.set_default_timeout(8000)
        assert page.goto(url + "#records").from_service_worker
        page.wait_for_selector("#records")
        assert "PK-204" not in page.text_content("#records")
        if page == first:
            unlock(page, "wrong password")
            page.wait_for_selector("#formError:not(:empty)")
            assert "PK-204" not in page.text_content("#records")
            page.click("#recClose")
        unlock(page)
        page.wait_for_selector("#recDialog", state="hidden")
        assert page.inner_text("#selectedCode") == "PK-204"
        page.click("#visits button")
        page.wait_for_selector("#printApproved")
    first.bring_to_front()
    first.click("#listenVisit")
    first.wait_for_function("dangDoc && dangDoc.currentTime > 0.05")
    first.click("#listenVisit")
    assert first.evaluate("dangDoc === null")
    first.fill("#reviewer", "BS-03")
    first.fill("#reviewNote", "Thử thu hồi")
    first.click('button[value="revoke"]')
    first.wait_for_selector(".state-returned")
    second.bring_to_front()
    second.click("#printApproved")
    second.wait_for_selector("#formError:not(:empty)")
    assert "thẻ khác" in second.inner_text("#formError")
    second.fill("#reviewer", "BS-04")
    second.fill("#reviewNote", "Ghi từ thẻ cũ")
    second.click('button[value="revoke"]')
    second.wait_for_function("!document.querySelector('#recButtons button').disabled")
    assert "thẻ khác" in second.inner_text("#formError")
    second.click("#recClose")
    second.click("#vaultAction")
    unlock(second)
    second.wait_for_selector(".state-returned")
    second.click("#visits button")
    assert "BS-03" in second.inner_text("#recFields")
    assert "BS-04" not in second.text_content("#recFields")
    # Simulate a browser that suspended timers while the record was open.
    second.evaluate("""() => {
        const now = Date.now;
        Date.now = () => now() + 601000;
        document.dispatchEvent(new Event('visibilitychange'));
        Date.now = now;
    }""")
    assert not second.is_visible("#recDialog")
    assert "PK-204" not in second.text_content("#records")
    unlock(second)
    second.wait_for_selector(".state-returned")
    second.click("#profileActions")
    second.fill("#eraseCode", "PK-204")
    second.click("#recButtons .danger")
    second.wait_for_selector("#noProfile")
    second.click("#vaultAction")
    unlock(second)
    second.wait_for_selector("#noProfile")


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
                    page.set_default_timeout(8000)
                    page.goto(url)
                    page.wait_for_selector('#appState[data-status="ready"]')
                    workflow(page)
            finally:
                server.shutdown()

        with launch(True) as ctx:
            offline_checks(ctx, url)
    print("OK: encrypted records, review, history, print, offline restart, cross-tab conflicts, deletion")


if __name__ == "__main__":
    check()
