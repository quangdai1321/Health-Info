"use strict";

// Status reflects a complete app cache, not just a service-worker registration.
(() => {
  const sw = navigator.serviceWorker;
  const personal = !!document.getElementById('personal');
  let installPrompt, registration, complete = false, installing = false, reload = false;
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  const supported = sw && window.isSecureContext && document.documentElement.dataset.build === "pwa";

  function paint() {
    const offline = !navigator.onLine;
    const pending = !!registration?.waiting && !!registration.active;
    const label = pending ? "Bản mới" : personal && !standalone() ? "Cài ứng dụng" : offline ? "Ngoại tuyến" : complete ? "Sẵn sàng ngoại tuyến" : "Ứng dụng";
    $("appState").dataset.status = complete ? "ready" : "pending";
    $("appState").title = label + " · Cài ứng dụng và kiểm tra ngoại tuyến";
    $("appLabel").textContent = label;
    $("cacheDetails").textContent = !supported
      ? "Mở bản phát hành qua HTTPS hoặc localhost để dùng ngoại tuyến."
      : complete ? "Sẵn sàng ngoại tuyến. Bạn có thể mở lại trang trên trình duyệt này."
      : installing ? "Đang lưu các tệp cần thiết…" : "Chưa có bản ngoại tuyến đầy đủ. Hãy kiểm tra kết nối và dung lượng trống.";
    $("installApp").hidden = !installPrompt || !complete || standalone();
    $("installTitle").textContent = standalone() ? "Đang dùng ứng dụng" : "Cài ứng dụng";
    $("installHelp").hidden = !!standalone();
    $("refreshApp").hidden = !supported || installing || (offline && !pending);
    $("refreshApp").textContent = pending ? "Tải lại để cập nhật" : complete ? "Kiểm tra bản mới" : "Thử tải lại";
    $("pendingNotice").hidden = !pending;
    $("cacheDetails").classList.toggle("unready", !complete);
  }

  async function status() {
    const worker = registration?.active;
    if (!worker) return paint();
    const channel = new MessageChannel();
    complete = await new Promise(resolve => {
      const timeout = setTimeout(() => resolve(false), 4000);
      channel.port1.onmessage = event => {
        clearTimeout(timeout);
        resolve(event.data.ready === true);
      };
      worker.postMessage("status", [channel.port2]);
    });
    channel.port1.close();
    paint();
  }

  function watch() {
    const worker = registration.installing;
    if (!worker) return;
    installing = true;
    paint();
    worker.addEventListener("statechange", () => {
      if (["installed", "activated", "redundant"].includes(worker.state)) {
        installing = false;
        if (worker.state === "redundant") $("upgradeNote").textContent = "Tải chưa xong. Hãy thử lại khi có mạng.";
        status();
      }
    });
  }

  async function register() {
    if (!supported) return paint();
    installing = true;
    paint();
    try {
      registration = await sw.register(personal ? "../sw.js" : "./sw.js", { updateViaCache: "none" });
      installing = !!registration.installing;
      registration.addEventListener("updatefound", watch);
      watch();
      await status();
    } catch {
      installing = false;
      $("upgradeNote").textContent = "Trình duyệt chưa đăng ký được bản ngoại tuyến.";
      paint();
    }
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    paint();
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    $("upgradeNote").textContent = "Đã cài HealthInfo.";
    paint();
  });
  $("installApp").onclick = async () => {
    if (!installPrompt) return;
    const prompt = installPrompt;
    installPrompt = null;
    paint();
    try { await prompt.prompt(); } catch { $("upgradeNote").textContent = "Hãy cài qua trình đơn của trình duyệt."; }
  };
  $("appState").onclick = () => {
    $("appDialog").showModal();
    status();
  };
  $("refreshApp").onclick = async () => {
    if (registration?.waiting) {
      if ((!personal && busy) || !confirm("Tải lại trang và xóa phiếu đang nhập để cập nhật?")) return;
      reload = true;
      registration.waiting.postMessage("activate");
      return;
    }
    $("upgradeNote").textContent = "";
    if (!registration) return register();
    try {
      await registration.update();
      await status();
      if (!complete && !installing && !registration.waiting && registration.active) {
        // Recover after the browser has evicted static files.
        registration.active.postMessage("repair");
        $("upgradeNote").textContent = "Đang tải lại các tệp ngoại tuyến…";
      } else if (!registration.waiting && !installing) {
        $("upgradeNote").textContent = "Đã dùng bản mới nhất.";
      }
    } catch { $("upgradeNote").textContent = "Chưa kiểm tra được phiên bản. Hãy thử lại khi có mạng."; }
  };
  sw?.addEventListener("controllerchange", () => {
    if (reload) location.reload();
    else status();
  });
  sw?.addEventListener("message", event => {
    if (event.data === "repaired") {
      $("upgradeNote").textContent = "";
      status();
    }
  });
  window.addEventListener("online", paint);
  window.addEventListener("offline", () => {
    if (!personal && !busy && !$("options").open && !$("comparison").open && !ketQuaCuoi && !dangDoc && $("rawPanel").hidden) setLocalMode(true);
    paint();
  });
  register();
})();
