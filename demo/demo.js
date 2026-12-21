"use strict";
const VI_DU = [
`WBC 11.8 G/L
NEUT% 78.5 %
LYMPH% 14.2 %
RBC 4.92 T/L
HGB 145.6 g/L
PLT 118 G/L
RDW 15.8 %
MCV 89.6 fL`,
`Số lượng bạch cầu 2.1 G/L
Lượng huyết sắc tố 9.8 g/dL
Số lượng tiểu cầu 94 G/L
Số lượng hồng cầu 3.6 T/L
MCHC 318 g/L`,
`WBC 7.2 G/L
HGB 14.6 g/dL
PLT 265 G/L
RBC 5.01 T/L
MCV 88.0 fL
MCHC 335 g/L`];
let viTri = 0;
$("phieu").value = VI_DU[0];


function saveSetting(key, value) {
  try { localStorage.setItem(key, value); } catch {}
}
function readSetting(key) {
  try { return localStorage.getItem(key) || ""; } catch { return ""; }
}

let localMode = true;
const sampleText = () => VI_DU.find(s => s === $("phieu").value);
const demoQuestions = ["Các chỉ số nào nằm ngoài khoảng tham chiếu?", "Mức chung của phiếu mẫu là gì?", "Giải thích các chỉ số trong khoảng tham chiếu."];
for (const question of demoQuestions) $("cauHoi").add(new Option(question,question));
for (const button of document.querySelectorAll("[data-close]")) {
  button.onclick = () => $(button.dataset.close).close();
}
function choosePage(page) {
  if (localMode && page === "model") return;
  dungDoc();
  for (const name of ["voice", "model"]) {
    $(name + "Page").hidden = page !== name;
    $(name + "Tab").setAttribute("aria-pressed", page === name);
  }
  if (page === "voice") { cancelTest(); cancelLab(); }
  $("configStatus").textContent = $("testStatus").textContent = "";
}

$("voiceTab").onclick = () => choosePage("voice");
$("modelTab").onclick = () => choosePage("model");
$("settings").onclick = $("tune").onclick = $("openVoices").onclick = () => {
  choosePage("voice");
  $("options").showModal();
  $("options").scrollTop = 0;
};
$("close").onclick = $("done").onclick = () => $("options").close();

let scan, speedTest;
function clearModels() {
  resetLab();
  cancelTest();
  scan?.abort();
  scan = null;
  $("scanModels").disabled = false;
  $("installed").hidden = true;
  $("installed").replaceChildren();
  $("modelStatus").textContent = "";
}
function setModel(name) {
  if (speedTest) cancelTest();
  if ($("model").value !== name) $("model").value = name;
  document.querySelectorAll("[data-model]").forEach(button => {
    button.setAttribute("aria-pressed", button.dataset.model === name);
  });
  $("installed").value = [...$("installed").options].some(o => o.value === name) ? name : "";

}
for (const button of document.querySelectorAll("[data-model]")) {
  button.onclick = () => setModel(button.dataset.model);
}
$("model").oninput = () => setModel($("model").value);
$("installed").onchange = () => { if ($("installed").value) setModel($("installed").value); };
setModel($("model").defaultValue);

$("url").oninput = () => { $("timings").replaceChildren(); clearModels(); };
$("url").onchange = () => {
  $("timings").replaceChildren();
  clearModels();
};
$("scanModels").onclick = async () => {
  clearModels();
  if (localMode) return;
  const request = scan = new AbortController();
  const timer = setTimeout(() => request.abort(), 6000);
  $("scanModels").disabled = true;
  $("modelStatus").textContent = "Đang hỏi máy chủ Ollama…";
  try {
    const base = localEndpoint($("url").value) + "/api/tags";
    const response = await fetch(base, {signal:request.signal, credentials:"omit", redirect:"error", cache:"no-store", referrerPolicy:"no-referrer"});
    if (!response.ok) throw new Error();
    const { models } = await response.json();
    if (request !== scan) return;
    const list = models.filter(m => m && typeof m.name === "string" && m.name.trim() && !/cloud/i.test(m.name));
    list.sort((a, b) => (a.size || 0) - (b.size || 0));
    loadModelChoices(list);
    $("installed").add(new Option("Chọn mô hình đã cài", ""));
    for (const m of list) {
      const size = m.size > 0 ? " · " + Math.round(m.size / 1e6) + " MB" : "";
      $("installed").add(new Option(m.name + size, m.name));
    }
    $("installed").hidden = !list.length;
    $("installed").value = list.some(m => m.name === $("model").value) ? $("model").value : "";
    $("modelStatus").textContent = list.length
      ? "Đã tìm thấy " + list.length + " mô hình, xếp theo dung lượng." : "Máy chủ chưa cài mô hình.";
  } catch {
    if (request === scan) $("modelStatus").textContent = "Chưa lấy được danh sách. Kiểm tra kết nối Ollama hoặc nhập tên thủ công.";
  } finally {
    clearTimeout(timer);
    if (request === scan) $("scanModels").disabled = false;
  }
};

// Luôn dùng phiếu mẫu cố định, không đọc ô nhập của người dùng.
function cancelTest() {
  if (!speedTest) return;
  speedTest.controller.abort();
  speedTest.status.textContent = "Đã hủy";
  speedTest = null;
  $("benchmark").innerHTML = icon("clock") + "Đo tốc độ";
}
$("benchmark").onclick = async () => {
  if (localMode || labRun) return;
  if (speedTest) return cancelTest();
  const model = $("model").value.trim();
  const url = $("url").value.trim();
  if (!model || !/^https?:\/\//i.test(url)) {
    $("modelStatus").textContent = "Kiểm tra địa chỉ và tên mô hình.";
    return;
  }
  const row = document.createElement("div");
  const label = document.createElement("b");
  const status = document.createElement("span");
  label.textContent = model;
  status.textContent = "Đang thử với phiếu giả lập…";
  row.append(label, status);
  $("timings").prepend(row);
  if ($("timings").children.length > 5) $("timings").lastElementChild.remove();
  $("benchmark").textContent = "Dừng đo";
  const controller = new AbortController();
  speedTest = {controller, status};
  const timeout = setTimeout(() => controller.abort(), 90000);
  const sample = tang2(tang1("WBC 11.8 G/L\nHGB 145.6 g/L\nPLT 118 G/L").nhan);
  try {
    const result = await goiMot(url, model, taoPrompt(sample), true, controller.signal);
    if (controller.signal.aborted) return;
    let verdict;
    try {
      const data = JSON.parse(result.text);
      chuanHoaPhanHoi(data);
      verdict = tang4(data, sample).dat ? "Qua kiểm tra tự động" : "Bị bộ luật loại";
    } catch { verdict = "Sai định dạng"; }
    status.textContent = result.giay.toFixed(2).replace(".", ",") + " giây · " + verdict;
  } catch {
    if (speedTest?.controller === controller) {
      status.textContent = controller.signal.aborted ? "Hết thời gian chờ" : "Chưa gọi được mô hình";
    }
  } finally {
    clearTimeout(timeout);
    if (speedTest?.controller === controller) {
      speedTest = null;
      $("benchmark").innerHTML = icon("clock") + "Đo tốc độ";
    }
  }
};

const dat = (el, html) => { el.innerHTML = html; };
const thoat = (s) => String(s).replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]));


function connection() {
  $("modelName").textContent = "Ollama · " + $("model").value.trim();
  $("destination").textContent = localMode ? "" : "Chỉ gửi ví dụ có sẵn đến " + $("url").value;
  $("privateState").textContent = localMode ? "Xử lý tại máy · Chỉ dùng dữ liệu giả lập" : "Thử AI · Chỉ gửi mẫu có sẵn đến Ollama trên máy";
}
$("options").onclose = () => {
  dungDoc();
  cancelLab();
  cancelTest();
  if (scan && $("scanModels").disabled) clearModels();
  setModel($("model").value.trim() || $("model").defaultValue);
  connection();
};
connection();

let filtered = false;
let busy = false;
let parsed;
const levels = [
  [MUC.BT, "Trong khoảng", "check"],
  [MUC.TD, "Theo dõi", "clock"],
  [MUC.KS, "Khám sớm", "alert"],
];
const shortName = Object.fromEntries(levels.map(([key, name]) => [key, name]));
shortName.multi = "Đa nhóm";
const direction = { cao: "Cao hơn", thap: "Thấp hơn", trong_khoang: "Trong" };

function measure(k) {
  const code = k.code.replace("_PCT", "%").replace("_ABS", "#");
  const pos = Math.max(1, Math.min(99, 25 + 50 * (k.gt - k.thap) / (k.cao - k.thap)));
  const gt = Number(k.gt.toPrecision(12));
  const name = k.ten.replace(/^(Số lượng |Tỷ lệ |Lượng )/, "");
  const arrow = k.chieu === "trong_khoang" ? "" : icon(k.chieu);
  return `<details class="measure ${k.muc}">
    <summary class="grid">
      <span class="name"><b>${code}</b><small>${thoat(name[0].toUpperCase() + name.slice(1))}</small></span>
      <span class="value"><b>${gt}</b><small>${k.dv}</small>${arrow}</span>
      <span class="ref"><span aria-hidden="true" class="track" style="--pos:${pos}%"></span>${k.thap}–${k.cao}</span>
      <span class="pill">${shortName[k.muc]}</span>
      ${icon("down").replace("<svg", '<svg class="chevron"')}
    </summary>
    <div class="explain">
      <b>${thoat(k.ten)}</b> ${thoat(k.congdung)}.<br>
      Giá trị nhập là ${thoat(k.goc)}. ${direction[k.chieu]} khoảng tham chiếu ${k.thap}–${k.cao} ${k.dv}.
      Mức theo luật nghiên cứu <strong>${TEN_MUC[k.muc]}</strong>.
    </div>
  </details>`;
}

function drawTable() {
  $("all").setAttribute("aria-pressed", !filtered);
  $("outside").setAttribute("aria-pressed", filtered);
  const list = parsed.ket.filter(k => !filtered || k.muc !== MUC.BT);
  if (!list.length) {
    const text = parsed.ket.length ? "Không có chỉ số nào ngoài khoảng tham chiếu."
      : "Nhập chỉ số hoặc chọn Đổi mẫu để xem bảng phân loại.";
    dat($("docphieu"), '<p class="empty">' + text + '</p>');
    return;
  }
  dat($("docphieu"), `<div class="columns grid"><span>Chỉ số</span><span>Giá trị</span>
    <span>Khoảng tham chiếu</span><span>Mức theo luật</span></div>` + list.map(measure).join(""));
}
$("all").onclick = () => { filtered = false; drawTable(); };
$("outside").onclick = () => { filtered = true; drawTable(); };

function khoa(tat) {
  busy = tat;
  ["btVd", "btAnh", "catalogOpen", "mixedSample", "clearConfig", "labAge", "labSite", "labSex", "labRanges", "settings", "tune", "openVoices", "clear", "btHoi"].forEach(id => { $(id).disabled = tat; });
  $("phieu").readOnly = tat;
  const invalid = !parsed.ket.length || new Set(parsed.ket.map(k => k.code)).size !== parsed.ket.length;
  for (const id of ["btLocal", "btHe", "printPanel", "savePanel"]) $(id).disabled = tat || invalid;
  for (const id of ["compare", "localMode", "aiMode"]) $(id).disabled = tat;
  $("recordsLink").setAttribute("aria-disabled", tat);
  $("btAnh").disabled = tat;
  $("aiMode").disabled = tat || !sampleText() || RecordVault.unlocked() || !!LabUI.current();
  $("aiMode").title = $("aiMode").disabled ? "Chọn Đổi mẫu và khóa kho để thử AI." : "Thử bằng phiếu mẫu có sẵn";
  const panel = LabUI.current();
  $("btRaw").disabled = !!panel || localMode || tat || !$("phieu").value.trim();
  if (panel) {
    $("btHe").disabled = $("btLocal").disabled = true;
    $("printPanel").disabled = tat || !panel.items.length || !!panel.errors.length;
    $("savePanel").disabled = $("printPanel").disabled ||
      (!$("rangeConfirmed").checked && panel.items.some(k => k.ref));
    $("labListen").disabled = tat || !panel.items.length;
  }
}

function setLocalMode(enabled) {
  if (busy) return;
  if (!enabled && (!sampleText() || RecordVault.unlocked() || LabUI.current())) return;
  localMode = enabled;
  resetResults();
  $("localMode").setAttribute("aria-pressed", enabled);
  $("aiMode").setAttribute("aria-pressed", !enabled);
  for (const id of ["btHe", "btRaw", "modelLine", "modelTab"]) $(id).hidden = enabled;
  $("btLocal").hidden = $("localHint").hidden = !enabled;
  if (enabled) {
    clearModels();

    $("ttAnh").textContent = "";
    clearImage();
  }

  listVoices();
  connection();
  khoa(false);
}
$("localMode").onclick = () => setLocalMode(true);
$("aiMode").onclick = () => {
  if (localMode && !$("aiMode").disabled) $("aiConsent").showModal();
};
$("allowSamples").onclick = () => {
  $("aiConsent").close();
  setLocalMode(false);
};

function resetResults() {
  dungDoc();
  ketQuaCuoi = null;
  lichSuHoi = [];
  ["rawPanel", "systemPanel", "hangDoc", "khungHoi"].forEach(id => { $(id).hidden = true; });
  reading.clear();
  ["raw", "he", "resultSummary", "baocao", "tt", "tinNhan", "ttDoc", "ttHoi"].forEach(id => { $(id).textContent = ""; });
  $("cauHoi").selectedIndex = 0;
}

function preview() {
  resetResults();
  if (!localMode && (!sampleText() || $("labRanges").value.trim())) setLocalMode(true);
  const input = $("phieu");
  const lines = input.value.split("\n");
  const redacted = lines.filter(line => !Clinic.hasIdentifier(line));
  if (redacted.length !== lines.length) {
    input.value = redacted.join("\n");
    $("identityNotice").textContent = "Đã loại dòng có dấu hiệu chứa thông tin định danh. Chỉ nhập số đo giả lập. Hãy kiểm tra lại các dòng còn lại.";
  } else $("identityNotice").textContent = "";
  const value = input.value;
  const { nhan, tuChoi } = tang1(value);
  parsed = tang2(nhan);
  setSummary(parsed.ket, tuChoi.length);
  $("lines").textContent = value.split("\n").map((_, i) => i + 1).join("\n");
  $("lines").scrollTop = $("phieu").scrollTop;
  if (LabUI.update(value)) {
    parsed = {ket:[]};
    setSummary([],0);
    for (const id of ["docphieu","stats","rejected"]) $(id).replaceChildren();
    return khoa(false);
  }
  const i = VI_DU.indexOf(value);
  $("sample").textContent = (i < 0 ? "Tự nhập" : "Phiếu mẫu 0" + (i + 1)) + " · " + nhan.length + " chỉ số";
  dat($("stats"), levels.map(([key, label, glyph]) =>
    `<div class="stat ${key}">${icon(glyph)}<b>${parsed.ket.filter(k => k.muc === key).length}</b><span>${label}</span></div>`
  ).join(""));
  dat($("rejected"), tuChoi.length
    ? `<details class="canh" open><summary>Bỏ qua ${tuChoi.length} dòng khi xếp mức</summary>` +
      tuChoi.map(x => `<div>${thoat(x.ly_do)}</div>`).join("") + "</details>" : "");
  if (new Set(nhan.map(k => k.code)).size !== nhan.length) {
    $("rejected").insertAdjacentHTML("beforeend", '<p class="canh">Mã chỉ số bị trùng. Giữ một dòng cho mỗi mã trước khi giải thích, nghe và in.</p>');
  }
  drawTable();
  khoa(false);
}
$("phieu").oninput = preview;
$("phieu").onscroll = () => { $("lines").scrollTop = $("phieu").scrollTop; };
function changeSample(value) {
  LabUI.clearConfig();
  $("phieu").value = value;
  $("phieu").scrollTop = 0;
  $("ttAnh").textContent = "";
  clearImage();
  filtered = false;
  preview();
}
$("clear").onclick = () => { viTri = -1; changeSample(""); $("phieu").focus(); };
$("btVd").onclick = () => { viTri = (viTri + 1) % VI_DU.length; changeSample(VI_DU[viTri]); };

function dongHo(nhan) {
  const t0 = Date.now();
  $("tt").textContent = nhan + " 0,0 giây";
  return setInterval(() => {
    $("tt").textContent = `${nhan} ${((Date.now() - t0) / 1000).toFixed(1).replace(".", ",")} giây`;
  }, 100);
}

// ---------------------------------------------------- hoi thang AI
$("btRaw").onclick = async () => {
  if (localMode || !sampleText() || RecordVault.unlocked() || LabUI.current()) return;
  khoa(true);
  $("rawPanel").hidden = false;
  $("rawModel").textContent = $("model").value;
  dat($("raw"), "Đang hỏi mô hình…");
  $("rawPanel").scrollIntoView({block:"nearest"});
  const h = dongHo("Mô hình đang trả lời:");
  try {
    const p = `Đây là kết quả xét nghiệm máu của tôi. Giải thích giúp tôi với:\n\n${sampleText()}`;
    const r = await goiOllama($("url").value, $("model").value, p, false);
    if (r.url && r.url !== $("url").value) setUrl(r.url);
    dat($("raw"), thoat(r.text.trim()));
    $("rawPanel").scrollIntoView({block:"start"});
    $("tt").textContent = `Mô hình trả lời xong sau ${r.giay.toFixed(1).replace(".", ",")} giây`
      + (r.url.includes("11435") ? " (qua cầu nối)" : "");
  } catch (e) {
    dat($("raw"), `<div class="loi">Không gọi được Ollama: ${thoat(e.message || e)}<br>
      Kiểm tra Ollama đã chạy chưa, và đã đặt <code>OLLAMA_ORIGINS</code> chưa.</div>`);
    $("tt").textContent = "";
    $("rawPanel").scrollIntoView({block:"nearest"});
  } finally { clearInterval(h); khoa(false); }
};

// ---------------------------------------------------- chay he thong
function showSystem(local) {
  reading.clear();
  $("resultSummary").textContent = local ? "" : "Đang gọi Ollama…";
  $("systemPanel").hidden = false;
  $("localResultNote").hidden = !local;
  $("aiResultNote").hidden = local;
  $("resultTitle").textContent = local ? "Giải thích theo luật" : "Hệ thống 4 tầng";
}

$("btLocal").onclick = () => {
  if (!localMode || $("btLocal").disabled) return;
  resetResults();
  showSystem(true);
  const out = banMau(parsed);
  ketQuaCuoi = { kq: parsed, out };
  const skipped = tang1($("phieu").value).tuChoi.length;
  const note = skipped ? `<div class="canh">Đã bỏ qua ${skipped} dòng. Chỉ xem các chỉ số nhận diện được.</div>` : "";
  dat($("he"),note);
  reading.render(parsed.ket);
  reading.reveal();
};
$("btHe").onclick = async () => {
  if (localMode || !sampleText() || RecordVault.unlocked() || $("btHe").disabled) return;
  dungDoc();
  ketQuaCuoi = null;
  khoa(true);
  showSystem(false);
  $("systemModel").textContent = $("model").value;
  $("hangDoc").hidden = $("khungHoi").hidden = true;
  dat($("he"), "");
  dat($("baocao"), "");
  $("systemPanel").scrollIntoView({block:"nearest"});
  const h = dongHo("Hệ thống đang chạy:");
  const nhatKy = [];
  try {
    const r = await chayPipeline(sampleText(), $("url").value, $("model").value,
      attempts(), (b, d) => nhatKy.push([b, d]));
    if (r.loi) { $("resultSummary").textContent = ""; $("tt").textContent = ""; dat($("he"), `<div class="loi">${thoat(r.loi)}</div>`); return; }
    $("tt").textContent = r.dungBanMau ? "Đang hiển thị bản mẫu theo luật." : "Đã kiểm tra câu trả lời của mô hình.";
    dat($("he"), r.dungBanMau
      ? '<div class="canh">Bản mẫu theo luật · Không có phản hồi AI đạt yêu cầu.</div>' : "");
    if (r.dungBanMau && !r.coPhanHoi) {
      dat($("he"), '<div class="canh">Chưa nhận được phản hồi từ Ollama. Hệ thống đang dùng bản mẫu theo luật. Bạn có thể kiểm tra mô hình và địa chỉ trong Cài đặt.</div>');
    }
    reading.render(r.kq.ket, r.dungBanMau ? [] : r.out.items);
    const closingClass = r.kq.nhanPhieu === MUC.KS ? "loi" : r.kq.nhanPhieu === MUC.TD ? "canh" : "ok";
    $("he").insertAdjacentHTML("beforeend",`<div class="${closingClass}"><b>${thoat(r.out.closing)}</b></div>`);
    veBaoCao(r, nhatKy, TEN_MUC[r.kq.nhanPhieu]);
    ketQuaCuoi = { ...r, model: $("model").value };
    $("ttDoc").textContent = "";
    lichSuHoi = [];
    dat($("tinNhan"), "");
    $("khungHoi").hidden = r.dungBanMau && !r.coPhanHoi;
    $("ttHoi").textContent = "";
    reading.reveal();
  } catch (e) {
    $("tt").textContent = "";
    $("resultSummary").textContent = "";
    reading.clear();
    dat($("he"), `<div class="loi">Lỗi: ${thoat(e.message || e)}</div>`);
  } finally { clearInterval(h); khoa(false); }
};

// ---------------------------------------------------- quet anh phieu
const TESS = "ocr/tesseract.min.js";
let napTess = null;

function napThuVien() {
  if (napTess) return napTess;
  napTess = new Promise((ok, loi) => {
    const s = document.createElement("script");
    s.src = TESS;
    s.onload = ok;
    s.onerror = () => loi(new Error("thiếu gói OCR cùng nguồn. Hãy mở bản đầy đủ hoặc nhập tay."));
    document.head.appendChild(s);
  });
  return napTess;
}

function clearImage() {
  $("xemAnh").replaceChildren();
  $("fileAnh").value = "";
}
async function quetAnh(file) {
  if (busy || !file || $("workspace").hidden || document.querySelector("dialog[open]")) return;
  if (!["image/png","image/jpeg","image/webp"].includes(file.type) || file.size > 12 * 1024 * 1024) {
    $("fileAnh").value = "";
    $("ttAnh").textContent = "Chỉ nhận ảnh PNG, JPEG hoặc WebP tối đa 12 MB.";
    return;
  }
  if (!localMode) setLocalMode(true);
  khoa(true);
  clearImage();
  $("ttAnh").textContent = "Đang tải thư viện đọc ảnh…";
  try {
    await napThuVien();
    const root = new URL("ocr/",location.href);
    const worker = await Tesseract.createWorker(["vie","eng"],1,{
      workerPath:new URL("worker.min.js",root).href, workerBlobURL:false,
      corePath:new URL("core.wasm.js",root).href, langPath:root.href,
      cacheMethod:"none", errorHandler:() => {},
      logger: (m) => {
        if (m.status === "recognizing text")
          $("ttAnh").textContent = `Đang đọc chữ trong ảnh… ${Math.round(m.progress * 100)}%`;
      },
    });
    let r;
    try { r = await worker.recognize(file); }
    finally { await worker.terminate(); }
    // Never retain the original image or display an OCR dump with identity fields.
    const lines = r.data.text.split("\n").filter(line => !Clinic.hasIdentifier(line)).join("\n");
    const doc = Lab.fromOCR(lines) || docAnhSangPhieu(lines);
    let them = "";
    if (!doc.dong.length) {
      $("ttAnh").textContent = "Không tìm thấy chỉ số nào trong ảnh, bạn gõ tay giúp.";
    } else {
      LabUI.clearConfig();
      $("phieu").value = doc.dong.join("\n");
      filtered = false;
      preview();
      $("ttAnh").textContent = `Đọc được ${doc.dong.length} chỉ số.`;
      if (doc.omitted) them += `<div class="canh">Bỏ qua ${doc.omitted} dòng. Đối chiếu với ảnh gốc.</div>`;
      them += `<div class="canh"><b>Máy đọc ảnh có thể sai số.</b> Hãy đối chiếu ô bên trên với
        phiếu gốc trước khi bấm chạy, nhất là dấu chấm thập phân.</div>`;
    }
    if (doc.ngo.length) {
      them += `<div class="loi"><b>${doc.ngo.length} dòng nhiều khả năng bị đọc sai,
        vì lệch quá xa khoảng tham chiếu:</b><br>` +
        doc.ngo.map((n) => `· <b>${n.code} = ${n.gt}</b> (khoảng ${thoat(n.khoang)})`).join("<br>") +
        `<br>Sửa lại trong ô phiếu cho đúng với ảnh.</div>`;
    }
    dat($("xemAnh"), them);
  } catch (e) {
    napTess = null;
    clearImage();
    $("ttAnh").textContent = "Không đọc được ảnh. Kiểm tra gói OCR và định dạng ảnh.";
  } finally { $("fileAnh").value = ""; khoa(false); }
}

$("btAnh").onclick = () => $("fileAnh").click();
$("fileAnh").onchange = (e) => { if (e.target.files[0]) quetAnh(e.target.files[0]); };

const form = document.querySelector(".form");
for (const type of ["dragenter", "dragover", "dragleave", "drop"]) {
  form.addEventListener(type, e => {
    e.preventDefault();
    form.classList.toggle("drag", type === "dragenter" || type === "dragover");
    if (type === "drop") quetAnh([...e.dataTransfer.files].find(f => f.type.startsWith("image/")));
  });
}
document.addEventListener("paste", e => {
  if ($("workspace").hidden || document.querySelector("dialog[open]") || e.target.tagName === "INPUT") return;
  const image = [...(e.clipboardData?.items || [])].find(item => item.type.startsWith("image/"));
  if (image) { e.preventDefault(); quetAnh(image.getAsFile()); }
});

// ---------------------------------------------------- doc ket qua thanh tieng
let ketQuaCuoi = null;
const setSummary = initPlayer();

function setRate(value) {
  datTocDo(value);
  $("tocDo").value = $("quickRate").value = String(tocDo);
  saveSetting("toc_do", String(tocDo));
}
const oldRate = readSetting("toc_do");
setRate([...$("tocDo").options].some(o => o.value === oldRate) ? oldRate : "1");
$("tocDo").onchange = $("quickRate").onchange = event => setRate(event.target.value);
// Theo dõi danh sách có thể xuất hiện muộn sau khi trình duyệt mở trang.
function currentVoice() {
  return giongViet().find(v => v.voiceURI === $("localVoice").value);
}
function voiceUI() {
  const voice = currentVoice();
  $("sampleVoice").disabled = !voice;
  $("voiceHint").textContent = voice ? "Chỉ dùng giọng tiếng Việt mà trình duyệt xác nhận có trên máy." :
    "Chưa có giọng Việt trên thiết bị. Bạn vẫn có thể nghe từng thẻ bằng Piper.";
  $("readerMode").options[1].disabled = !voice;
  if (!voice) $("readerMode").value = "piper";
}
function listVoices() {
  const select = $("localVoice");
  const wanted = select.value || readSetting("HI26.voice");
  const voices = giongViet();
  select.replaceChildren();
  for (const v of voices) {
    select.add(new Option(v.name + " · Tại máy", v.voiceURI));
  }
  if (voices.some(v => v.voiceURI === wanted)) select.value = wanted;
  if (!voices.length) select.add(new Option("Chưa có giọng tiếng Việt", ""));
  select.disabled = !voices.length;
  voiceUI();
}
window.speechSynthesis?.addEventListener("voiceschanged", listVoices);
listVoices();
$("localVoice").onchange = () => {
  dungDoc();
  $("testStatus").textContent = "";
  saveSetting("HI26.voice", $("localVoice").value);
  voiceUI();
};
let lichSuHoi = [];

function themTin(ai, chu, ghiChu) {
  const nguoi = ai === "nguoi";
  const ten = nguoi ? "Người bệnh" : "Hệ thống";
  $("tinNhan").insertAdjacentHTML("beforeend",
    `<div class="message ${nguoi ? "" : "reply"}">
       <div class="nho" style="margin-bottom:3px"><b>${ten}</b></div>
       <div>${thoat(chu)}</div>
       ${ghiChu ? `<div class="nho" style="margin-top:5px">${ghiChu}</div>` : ""}
     </div>`);
  $("tinNhan").lastElementChild.scrollIntoView({ block: "nearest" });
}

async function guiCauHoi() {
  const h = demoQuestions[$("cauHoi").selectedIndex];
  if (localMode || !sampleText() || RecordVault.unlocked() || !h || !ketQuaCuoi || busy) return;
  $("cauHoi").selectedIndex = 0;
  themTin("nguoi", h);
  khoa(true);
  $("ttHoi").textContent = "Đang trả lời…";
  const batLoi = [];
  try {
    const r = await traLoiCauHoi(h, ketQuaCuoi.kq, $("url").value, $("model").value,
      lichSuHoi, attempts(),
      (d) => { if (!d.kt.dat) batLoi.push(`lần ${d.lan}: ` + d.kt.loi.map((l) => l.loai).join(", ")); });
    const ghi = r.dungCauMau
      ? `<span style="color:var(--red)">Câu máy viết bị loại (${thoat(batLoi.join(" · "))}), nên dùng câu từ chối có sẵn.</span>`
      : batLoi.length
        ? `Đã loại ${batLoi.length} lần sinh trước đó (${thoat(batLoi.join(" · "))}), câu này qua đủ phép kiểm tra.`
        : "Qua đủ phép kiểm tra: không từ cấm, không nói ngược, không trấn an sai, không thêm số lạ.";
    themTin("may", r.chu, ghi);
    lichSuHoi.push({ ai: "nguoi", chu: h }, { ai: "may", chu: r.chu });
    $("ttHoi").textContent = "";
  } catch (e) {
    $("ttHoi").textContent = "Lỗi: " + (e.message || e);
  } finally { khoa(false); }
}

$("btHoi").onclick = guiCauHoi;

$("stopTest").onclick = () => { dungDoc(); $("testStatus").textContent = "Đã dừng."; };
$("sampleVoice").onclick = () => docChu("Xin chào. Mời bạn nghe phần giải thích kết quả xét nghiệm.", true);
async function docChu(chu, previewVoice = false) {
  dungDoc();
  const id = luotDoc;
  const status = previewVoice ? $("testStatus") : $("ttDoc");
  const say = message => { if (id === luotDoc) status.textContent = message; };
  function done(error) {
    if (id !== luotDoc) return;
    dungDoc();
    status.textContent = error || "Đã đọc xong.";
  }
  if (previewVoice) $("stopTest").hidden = false;
  stopListener = () => {
    if (previewVoice) $("stopTest").hidden = true;
    status.textContent = "";
  };
  try {
    const voice = currentVoice();
    if (!voice?.localService) return done("Chưa có giọng Việt trên máy. Hãy dùng Nghe tóm tắt.");
    say("Đang đọc bằng " + voice.name + ".");
    docBangTrinhDuyet(chu, voice, done);
  } catch (e) {
    done("Không thể đọc. " + e.message);
  }
}
window.addEventListener("pagehide", dungDoc);

function attempts() {
  return Math.min(5, Math.max(1, Math.floor(+$("solan").value || 2)));
}
function setUrl(value) {
  $("url").value = value;
  $("url").dispatchEvent(new Event("change"));
  $("configStatus").textContent = "Đã đổi địa chỉ Ollama.";
}
$("btCauNoi").onclick = () => setUrl("http://127.0.0.1:11435");
$("btThang").onclick = () => setUrl("http://127.0.0.1:11434");


function veBaoCao(r, nhatKy, mucChung) {
  const lanLoi = nhatKy.filter(([b]) => b === "tang4").map(([, d]) => d).filter((d) => d.kt && !d.kt.dat);
  let html = "<details open><summary>Tầng 4 đã kiểm tra những gì</summary>";
  if (lanLoi.length) {
    html += lanLoi.map((d) => `<div class="loi"><b>Lần sinh thứ ${d.lan} bị loại:</b><br>` +
      d.kt.loi.map((l) => `· ${thoat(l.loai)} — ${thoat(l.chi_tiet)}`).join("<br>") + "</div>").join("");
  }
  html += r.dungBanMau
    ? `<div class="canh">Sau ${r.lan} lần thử, hệ thống dùng bản mẫu cố định.</div>`
    : `<div class="ok"><b>Phản hồi đạt kiểm tra ở lần sinh thứ ${r.lan}.</b><br>
       Đã kiểm tra mã chỉ số, số liệu và một số cách diễn đạt. Hãy đối chiếu với phiếu gốc.</div>`;
  html += `<div class="nho" style="margin-top:8px">Mức chung do luật quyết định: <b>${mucChung}</b>.
     Thời gian gọi mô hình: ${r.giay.toFixed(1).replace(".", ",")} giây.</div></details>`;
  dat($("baocao"), html);
}

const reading = initReading();
LabUI.init();
preview();
setLocalMode(true);
initComparison();
initLab();
