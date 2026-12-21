"use strict";

// Load before any preferences. Older demos persisted keys and remote endpoints.
try {
  for (const key of ["khoa_gemini","giong_gemini","dia_chi_ollama","HI26.mode","HI26.model"]) {
    localStorage.removeItem(key);
  }
  document.documentElement.dataset.theme = localStorage.getItem("HI26.theme") === "dark" ? "dark" : "light";
} catch {}

const Privacy = (() => {
  const idle = 5 * 60 * 1000;
  let deadline = 0, timer, exiting = false;
  function endSession() {
    if (exiting) return;
    exiting = true;
    document.documentElement.classList.add("concealed");
    clearTimeout(timer);
    window.dispatchEvent(new Event("private-end"));
    // Discard in-memory drafts, pending OCR/AI callbacks, images and object URLs.
    // Never delete a saved vault when ending a session.
    // Replacing a fragment alone would keep the same document alive.
    if (location.hash || location.search) history.replaceState(null,"",location.pathname);
    location.reload();
  }
  function track() {
    if (deadline && Date.now() >= deadline) return endSession();
    clearTimeout(timer);
    deadline = Date.now() + idle;
    timer = setTimeout(endSession,idle);
  }
  function allowOutput(kind) {
    return !document.hidden && !exiting && confirm(
      kind + " có chứa kết quả xét nghiệm và không được kho mã hóa bảo vệ. Chỉ tiếp tục với dữ liệu giả lập trên thiết bị riêng. Tiếp tục?"
    );
  }
  function init() {
    $("miniOpen").onclick = () => { dungDoc(); $("miniInfo").showModal(); };
    $("privacyButton").onclick = () => $("privacyInfo").showModal();
    $("quickExit").onclick = $("endSession").onclick = endSession;
    for (const type of ["pointerdown","keydown","input","wheel","touchstart"]) {
      window.addEventListener(type,track,{passive:true,capture:true});
    }
    document.addEventListener("visibilitychange",() => {
      if (document.hidden) {
        document.documentElement.classList.add("concealed");
        dungDoc();
        return;
      }
      if (deadline && Date.now() >= deadline) return endSession();
      if (!exiting) document.documentElement.classList.remove("concealed");
    });
    window.addEventListener("pagehide",() => {
      document.documentElement.classList.add("concealed");
      RecordVault.lock();
      dungDoc();
    });
    window.addEventListener("pageshow",e => { if (e.persisted) endSession(); });
    // Do not keep reloading unattended pages with the initial public sample.
    if (RecordVault.unlocked() || !sampleText()) track();
  }
  document.addEventListener("DOMContentLoaded",init);
  return {allowOutput};
})();
