"""Test the packaged, loopback-only station in a disposable directory with synthetic records."""
from pathlib import Path
import secrets
import subprocess
import tempfile
import zipfile
from threading import Thread
from http.server import ThreadingHTTPServer
from check_demo_offline import StaticSite

from playwright.sync_api import sync_playwright

DEMO = Path(__file__).resolve().parents[1] / "demo"


def workflow(page, code, origin):
    errors, requests = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: requests.append(r.url))
    page.set_default_timeout(9000)
    page.goto(origin)
    page.wait_for_selector("#login")
    passwords = {}
    assert page.get_attribute("#clinicTab", "aria-current") == "page"
    assert page.get_attribute("#personalTab", "href") == "https://health-info-demo.vercel.app/me/"
    page.once("dialog", lambda d: d.dismiss())
    page.click("#personalTab")
    assert page.is_visible("#login") and page.url == origin + "/"

    def layout():
        for w in [320, 390, 768, 1366]:
            page.set_viewport_size({"width": w, "height": 880})
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), w

    def action(name):
        page.locator(f'[data-op="{name}"]').first.click()

    def login(user, invite=None):
        page.wait_for_selector("#login")
        if user != "QTV" and invite:
            action("join")
        if page.is_editable("#user"):
            page.fill("#user", user)
        if invite:
            page.fill("#invite", invite)
            passwords[user] = secrets.token_urlsafe(24)
            page.fill("#repeat", passwords[user])
        page.fill("#password", passwords[user])
        page.click("#login button.primary")
        page.wait_for_selector("#logout")
        assert page.is_hidden(".account-switch")
        expected = {"BN": "Sức khỏe của tôi", "QTV": "Quản lý truy cập", "NV": "Nhập phiếu xét nghiệm", "BS": "Duyệt phiếu xét nghiệm"}
        page.wait_for_selector("h1")
        assert expected[user.split("-")[0]] == page.inner_text("h1")

    def logout():
        page.click("#logout")
        page.wait_for_selector("#login")
        assert page.is_visible("#personalTab")
        assert page.evaluate("!sessionStorage.length && !localStorage.length")

    def invite(role):
        page.click(f'button[data-ref="{role}"]')
        if role == "patient":
            page.check("#patientVerified")
            action("confirmPatient")
        page.wait_for_selector("#inviteCode")
        user = page.inner_text("#title").split(" · ")[-1]
        value = page.inner_text("#inviteCode")
        page.click("#close")
        return user, value

    layout()
    login("QTV", code)
    action("profile")
    layout()
    page.fill("#displayName", "Quản trị Mẫu")
    page.fill("#facility", "Trạm A & B")
    page.click("#profile .primary")
    page.wait_for_selector(".identity:has-text('Quản trị Mẫu')")
    assert "Trạm A & B" in page.inner_text(".identity")
    action("profile")
    action("password")
    layout()
    new_password = secrets.token_urlsafe(24)
    page.fill("#currentPassword", passwords["QTV"])
    page.fill("#newPassword", new_password)
    page.fill("#confirmPassword", secrets.token_urlsafe(24))
    page.click("#security .primary")
    assert "khớp" in page.inner_text("#error")
    page.fill("#confirmPassword", new_password)
    page.click("#security .primary")
    page.wait_for_selector("#login")
    assert "Mở kho" in page.inner_text("#login")
    assert "Quản trị Mẫu" not in page.inner_text("body")
    passwords["QTV"] = new_password
    login("QTV")
    assert "Quản trị Mẫu" in page.inner_text(".identity")
    clerk = invite("intake")
    reviewer = invite("review")
    patient = invite("patient")
    layout()
    logout()
    login(*patient)
    assert not page.locator('[data-op="view"]').count()
    page.once("dialog", lambda dialog: dialog.accept())
    action("pair")
    pairing = page.inner_text("#pairCode")
    page.click("#close")
    assert pairing not in page.inner_text("body")
    layout()
    logout()
    login(*reviewer)
    assert not page.locator('[data-op="profile"]').count()
    assert "Quản trị Mẫu" not in page.inner_text("body")
    logout()
    login(*clerk)
    action("new")
    assert page.is_disabled("#values")
    page.check("#consent")
    page.select_option("#reviewer", reviewer[0])
    page.check("#connect")
    page.fill("#patientId", patient[0])
    page.fill("#pairCodeInput", pairing)
    page.check("#verifiedPatient")
    action("sample")
    page.check("#confirmed")
    page.click("#edit button.primary")
    page.wait_for_selector(".pill.pending")
    layout()
    logout()
    login(reviewer[0])
    action("view")
    page.wait_for_selector("#reason")
    assert "5,2" in page.inner_text("#detail")
    layout()
    page.select_option("#reason", "unit")
    action("return")
    page.wait_for_selector(".pill.returned")
    logout()
    login(clerk[0])
    action("view")
    action("edit")
    page.check("#confirmed")
    page.click("#edit button.primary")
    page.wait_for_selector(".pill.pending")
    logout()
    login(reviewer[0])
    action("view")
    page.check("#confirmed")
    page.fill("#recipient", "BN-000")
    action("approve")
    page.wait_for_selector("#error:not(:empty)")
    page.fill("#recipient", patient[0])
    action("approve")
    page.wait_for_selector(".pill.approved")
    logout()
    login(patient[0])
    assert "5,2" in page.inner_text("#chart")
    assert page.locator("#metric option").count() == 3
    page.select_option("#metric", index=1)
    assert "36" in page.inner_text("#chart")
    layout()
    page.click('.past [data-op="view"]')
    page.wait_for_selector("#detail table")
    assert "Âm tính" in page.inner_text("#detail")
    for text in (clerk[0], reviewer[0], "XN-", "Rút đồng ý"):
        assert text not in page.inner_text("#detail")
    layout()
    page.click("#close")
    page.once("dialog", lambda dialog: dialog.accept())
    with page.expect_download() as download:
        action("exportHistory")
    secret = page.inner_text("#fileSecret")
    path = download.value.path()
    assert all(x.encode() not in path.read_bytes() for x in (secret, patient[0], "U-NIT"))
    page.click("#close")
    assert secret not in page.inner_text("body")
    logout()
    login(clerk[0])
    action("view")
    page.once("dialog", lambda dialog: dialog.accept())
    action("withdraw")
    page.wait_for_selector(".empty")
    logout()
    login(patient[0])
    assert not page.locator('[data-op="view"]').count() and not page.locator("#chart").count()
    logout()
    login("QTV")
    assert "Rút đồng ý" in page.inner_text("#screen") and "5,2" not in page.inner_text("#screen")
    # Another login invalidates the old session. A check on focus clears its DOM.
    prior = page
    page = prior.context.new_page()
    page.set_default_timeout(9000)
    page.goto(origin)
    login("QTV")
    prior.evaluate("dispatchEvent(new Event('focus'))")
    prior.wait_for_selector("#logout",state="hidden")
    assert "Rút đồng ý" not in prior.inner_text("#screen")
    prior.close()
    action("seal")
    page.wait_for_selector("#login")
    assert "Mở kho" in page.inner_text("#login")
    assert not errors, errors
    assert all(r.startswith(origin + "/") for r in requests)
    import_snapshot(page.context.browser, path, patient[0], secret)
    print("OK: BN activation, linking, approved history, .hix handoff, ZIP, setup, admin profile, password change, activation, correction, approval, withdrawal, audit, seal, loopback, layout")


def import_snapshot(browser, path, code, secret):
    # Separate origin and browser profile, just like moving the file to another device.
    web = ThreadingHTTPServer(("127.0.0.1", 0), StaticSite)
    Thread(target=web.serve_forever, daemon=True).start()
    context = browser.new_context(viewport={"width": 390, "height": 844})
    try:
        page = context.new_page()
        page.set_default_timeout(12000)
        page.goto(f"http://127.0.0.1:{web.server_port}/me/")
        page.wait_for_selector("#appState[data-status=ready]")
        context.set_offline(True)
        page.click('[data-page="create"]')
        password = secrets.token_urlsafe(24)
        page.fill("#userId", "LOCAL-TEST")
        page.fill("#userPass", password)
        page.fill("#repeat", password)
        page.click("#enter")
        page.click("#receive")
        page.set_input_files("#reportFile", path)
        page.fill("#reportCode", code)
        page.fill("#reportKey", secret)
        page.click("#fields .primary")
        page.wait_for_selector("#mine,#problem:not(:empty)")
        assert page.is_visible("#mine"), page.inner_text("#problem")
        page.check("#mine")
        page.click("#fields .primary")
        page.wait_for_selector("#sheet", state="hidden")
        assert page.locator("#historyRows button").count() == 1
        assert "Âm tính" in page.inner_text("#recentItems")
    finally:
        context.close()
        web.shutdown()
        web.server_close()


def check(archive=DEMO / "public/HealthInfo-Mini.zip"):
    with tempfile.TemporaryDirectory() as folder, sync_playwright() as runner:
        with zipfile.ZipFile(archive) as z:
            assert set(z.namelist()) == {"app.css", "app.js", "index.html", "README.md", "QUYEN-RIENG-TU.md",
                                         "engine.cjs", "start.mjs", "store.mjs", "transfer.js"}
            z.extractall(folder)
        # Use a dedicated data directory, random port, no user credentials or existing vault.
        script = """import {station} from './start.mjs';
        const {server,bootstrap}=station('test-mini.sqlite');
        server.listen(0,'127.0.0.1',()=>console.log(server.address().port,bootstrap()));"""
        proc = subprocess.Popen(["node", "--input-type=module", "-e", script], cwd=folder,
                                stdout=subprocess.PIPE, text=True, encoding="utf-8")
        try:
            port, code = proc.stdout.readline().strip().split()
            with runner.chromium.launch(channel="chrome", headless=True) as browser:
                page = browser.new_context().new_page()
                workflow(page, code, "http://127.0.0.1:" + port)
        finally:
            proc.terminate()
            proc.wait(timeout=5)
            proc.stdout.close()


if __name__ == "__main__":
    check()
