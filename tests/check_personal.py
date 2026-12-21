"""Browser integration for personal accounts, clinic handoffs and offline transfers."""
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from http.server import ThreadingHTTPServer
import secrets
from playwright.sync_api import sync_playwright
from check_demo_offline import StaticSite


def check_personal(browser, url, folder):
    errors = []
    password = secrets.token_urlsafe(24)
    login = "TEST-USER"

    def page_for(context):
        page = context.new_page()
        page.set_default_timeout(12000)
        page.on("pageerror", lambda e: errors.append(str(e)))
        return page

    clinic = browser.new_context()
    page = page_for(clinic)
    page.goto(url+"#records")
    page.wait_for_selector("#appState[data-status=ready]")

    def export(patient, name):
        page.click(f'[data-profile="{patient}"]')
        page.click("#shareHistory")
        page.fill("#shareCheck", patient)
        with page.expect_download() as download:
            page.click("#recButtons button")
        path = folder / (name + ".hix")
        download.value.save_as(path)
        secret = page.inner_text("#shareSecret")
        assert not any(x.encode() in path.read_bytes() for x in [patient, secret, "WBC", "BS-MAU"])
        page.click("#recButtons button")
        assert not page.locator("#shareSecret").count()
        return path, patient, secret

    # Every route has a distinct destination. Never forward any credentials.
    page.click("#loginLink")
    page.wait_for_selector("#access")
    assert page.get_attribute("#personalTab", "aria-current") == "page"
    page.click("#patientEntry")
    page.wait_for_selector("#clinicAccess")
    assert "Bệnh nhân" in page.inner_text("#clinicAccess")
    page.click("#personalTab")
    page.fill("#userId", "BN-003")
    assert page.is_visible("#staffHint")
    page.fill("#userId", "NV-001")
    page.fill("#userPass", "synthetic-input")
    page.click("#staffHint a")
    page.wait_for_selector("#clinicAccess")
    assert page.get_attribute("#clinicTab", "aria-current") == "page"
    assert page.input_value("#userPass") == "" and page.input_value("#userId") == ""
    assert page.get_attribute("#stationLogin", "href") == "http://127.0.0.1:8174/"
    assert "noreferrer" in page.get_attribute("#stationLogin", "rel")
    page.click("#personalTab")
    page.wait_for_selector("#access")
    page.click("#browserVault")
    page.wait_for_selector("#password")
    page.click("#recClose")
    page.click("#miniOpen")
    page.wait_for_selector("#clinicAccess")
    page.click("#stationHelp summary")
    assert page.is_visible("#downloadMini")
    page.goto(url+"#records")
    page.wait_for_selector("#shareHistory")
    report = export("MAU-001", "first")
    fresh = export("MAU-001", "next")
    other = export("MAU-002", "different")
    page.once("dialog", lambda d: d.accept())
    page.click("#myHealthLink")
    page.wait_for_selector("#access")
    assert not page.locator("#patientList").count()
    page.click("#tour")
    assert page.locator("#plot circle").count() == 6
    page.click("[data-months='3']")
    assert 1 <= page.locator("#plot circle").count() < 6
    page.click("#historyRows button")
    page.click("[data-track='1']")
    assert "HGB" in page.locator("#measure").input_value()
    page.click("#signOut")
    clinic.close()

    def account(mode="login", user=login, key=password):
        if mode == "restore":
            page.click('[data-page="login"]')
            page.click("#restore")
            page.set_input_files("#backupFile", folder/"save.hibak")
        else:
            page.click(f'[data-page="{mode}"]')
        page.fill("#userId", user)
        page.fill("#userPass", key)
        if mode == "create":
            page.fill("#repeat", key)
        page.click("#enter")
        page.wait_for_selector("#dashboard, #accessError:not(:empty)")
        if key == password:
            assert page.is_visible("#dashboard"), page.inner_text("#accessError")
        else:
            assert not page.is_visible("#dashboard")

    def receive(file, code, secret, error=""):
        page.click("#receive")
        page.set_input_files("#reportFile", file)
        page.fill("#reportCode", code)
        page.fill("#reportKey", secret)
        page.click("#fields .primary")
        page.wait_for_selector("#mine,#problem:not(:empty)")
        if error:
            assert error in page.inner_text("#problem")
            page.click("#closeSheet")
            return
        assert page.is_visible("#mine"), page.inner_text("#problem")
        page.check("#mine")
        page.click("#fields .primary")
        page.wait_for_selector("#sheet", state="hidden")

    def history():
        return page.locator("#historyRows button").count()

    personal = browser.new_context(viewport={"width": 390, "height": 850})
    page = page_for(personal)
    page.goto(url+"me/")
    page.wait_for_selector("#appState[data-status=ready]")
    page.click("#appState")
    assert page.is_visible("#appDialog")
    page.click("#closeApp")
    requests = []
    page.on("request", lambda r: requests.append((r.method, r.url)))
    account("create")
    assert page.is_visible("#empty") and page.is_hidden(".account-switch")
    receive(report[0], "TEST-X", report[2], "Chưa mở")
    receive(*report)
    assert history() == 5 and page.locator("#plot circle").count() == 5
    assert "11,8" not in page.inner_text("#recentItems")
    receive(*other, "hồ sơ khác")
    page.click("#newTest")
    page.click("#example")
    page.check("#verified")
    page.click("#fields .primary")
    page.wait_for_selector("#sheet", state="hidden")
    assert history() == 6 and "Âm tính" in page.inner_text("#recentItems")
    receive(*fresh)
    receive(*report, "mới hơn")
    assert history() == 6
    page.click("#manage")
    page.fill("#current", password)
    with page.expect_download() as download:
        page.click("#backup")
    path = folder / "save.hibak"
    download.value.save_as(path)
    assert not any(s.encode() in path.read_bytes() for s in [login, password, "MAU-001", "WBC"])
    assert not requests, requests
    page.click("#signOut")
    assert not page.inner_text("#historyRows") and not page.text_content("#accountLabel")
    account("create", "TEST-B")
    assert history() == 0
    page.click("#signOut")
    personal.set_offline(True)
    assert page.reload().from_service_worker
    account(key="wrong-password")
    account()
    assert history() == 6
    assert page.evaluate("!localStorage.length && !sessionStorage.length")
    page.evaluate("""() => {
        Object.defineProperty(document,'hidden',{value:true,configurable:true});
        document.dispatchEvent(new Event('visibilitychange'));
    }""")
    assert page.is_visible("#access") and history() == 0
    personal.close()

    second = browser.new_context()
    page = page_for(second)
    page.goto(url+"me/")
    account("restore", key="wrong-password")
    account("restore")
    assert history() == 6
    page.click("#historyRows button")
    assert "Âm tính" in page.inner_text("#fields")
    page.once("dialog", lambda d: d.accept())
    page.click("#deleteOwn")
    page.wait_for_selector("#sheet", state="hidden")
    assert history() == 5
    page.click("#manage")
    page.click("#remove")
    page.fill("#erasePass", password)
    page.check("#fields [type=checkbox]")
    page.click("#fields .danger")
    page.wait_for_selector("#access")
    assert not errors, errors
    second.close()
    print("OK: personal portal, isolation, approved snapshots, timeline, local login, backup, second device, deletion")


if __name__ == "__main__":
    with TemporaryDirectory() as tmp, sync_playwright() as runner:
        web = ThreadingHTTPServer(("127.0.0.1", 0), StaticSite)
        Thread(target=web.serve_forever, daemon=True).start()
        try:
            with runner.chromium.launch(channel="chrome", headless=True) as browser:
                check_personal(browser, f"http://127.0.0.1:{web.server_port}/", Path(tmp))
        finally:
            web.shutdown()
            web.server_close()
