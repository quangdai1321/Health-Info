"""Test the packaged, loopback-only station in a disposable directory with synthetic records."""
from pathlib import Path
import secrets
import subprocess
import tempfile
import zipfile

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
        expected = {"QTV": "Quản lý truy cập", "NV": "Nhập phiếu xét nghiệm", "BS": "Duyệt phiếu xét nghiệm"}
        page.wait_for_selector("h1")
        assert expected[user.split("-")[0]] == page.inner_text("h1")

    def logout():
        page.click("#logout")
        page.wait_for_selector("#login")
        assert page.is_visible("#personalTab")
        assert page.evaluate("!sessionStorage.length && !localStorage.length")

    def invite(role):
        page.click(f'button[data-ref="{role}"]')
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
    action("approve")
    page.wait_for_selector(".pill.approved")
    logout()
    login(clerk[0])
    action("view")
    page.once("dialog", lambda dialog: dialog.accept())
    action("withdraw")
    page.wait_for_selector(".empty")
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
    print("OK: ZIP, setup, admin profile, password change, activation, correction, approval, withdrawal, audit, seal, loopback, layout")


def check(archive=DEMO / "public/HealthInfo-Mini.zip"):
    with tempfile.TemporaryDirectory() as folder, sync_playwright() as runner:
        with zipfile.ZipFile(archive) as z:
            assert set(z.namelist()) == {"app.css", "app.js", "index.html", "README.md", "QUYEN-RIENG-TU.md",
                                         "engine.cjs", "start.mjs", "store.mjs"}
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
