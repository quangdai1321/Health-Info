"use strict";
const icons = {
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.3 1.3m11.4 11.4L19 19M19 5l-1.3 1.3M6.3 17.7 5 19"/>',
 moon:'<path d="M20.9 14.3A9 9 0 0 1 9.7 3.1a9.1 9.1 0 1 0 11.2 11.2Z"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 16v-5m0-3h.01"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 layers:'<path d="m12 3-10 5 10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5"/>',
 file:'<path d="M14 2H5v20h14V7l-5-5ZM14 2v6h5M9 12h6M9 16h4"/>',
 pulse:'<path d="M2 12h5l3-8 4 16 3-8h5"/>',
 stars:'<path d="M9 3q0 9-7 9 7 0 7 9 0-9 7-9-7 0-7-9Zm9 0v6m-3-3h6m-2 10v5m-2.5-2.5h5"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M9 4l1-2h4l1 2 2 1 2.5-.3L22 9l-1.6 2v2l1.6 2-2.5 4.3L17 19l-2 1-1 2h-4l-1-2-2-1-2.5.3L2 15l1.6-2v-2L2 9l2.5-4.3L7 5Z"/>',
 external:'<path d="M14 3h7v7M21 3 10 14M10 5H4a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-6"/>',
 shuffle:'<path d="M3 6h3q2 0 4 3l4 6q2 3 4 3h3m-3-3 3 3-3 3M3 18h3q2 0 4-3M14 9q2-3 4-3h3m-3-3 3 3-3 3"/>',
 scan:'<path d="M3 8V4q0-1 1-1h4m8 0h4q1 0 1 1v4m0 8v4q0 1-1 1h-4m-8 0H4q-1 0-1-1v-4m0-4h18M8 8h8m-8 8h5"/>',
 trash:'<path d="M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7"/>',
 cpu:'<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3Zm13-1q4 4 0 8m3-11q7 7 0 14"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 alert:'<path d="M11 4q1-2 2 0l9 16H2ZM12 10v4m0 3v.1"/>',
 cao:'<path d="M12 20V4m-6 6 6-6 6 6"/>',
 thap:'<path d="M12 4v16m-6-6 6 6 6-6"/>'
};
const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${icons[key]}</svg>`;

document.querySelectorAll("[data-icon]").forEach(el => { el.outerHTML = icon(el.dataset.icon); });

const $ = (id) => document.getElementById(id);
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


function theme(dark) {
 document.documentElement.dataset.theme=dark?"dark":"light";
 $("theme").title=dark?"Dùng nền sáng":"Dùng nền tối";
 $("theme").setAttribute("aria-label",$("theme").title);
 $("theme").innerHTML=icon(dark?"sun":"moon");
}
theme(document.documentElement.dataset.theme === "dark");
$("theme").onclick = () => {
  const dark = document.documentElement.dataset.theme !== "dark";
  theme(dark);
  try { localStorage.setItem("HI26.theme", dark ? "dark" : "light"); } catch {}
};
$("settings").onclick = () => {
  $("configStatus").textContent = "";
  $("options").showModal();
};
$("close").onclick = $("done").onclick = () => $("options").close();

// nho dia chi da nhap, de sau khi tai lai trang khong phai go lai
try { const luu = localStorage.getItem("dia_chi_ollama"); if (luu) $("url").value = luu; } catch (e) {}
$("url").addEventListener("change", () => {
  try { localStorage.setItem("dia_chi_ollama", $("url").value.trim()); } catch (e) {}
});

const dat = (el, html) => { el.innerHTML = html; };
const thoat = (s) => String(s).replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]));


function connection() {
  let host;
  try { host = new URL($("url").value).hostname; } catch {}
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(host);
  $("modelName").textContent = "Ollama · " + $("model").value.trim();
  $("destination").textContent = local ? "" : host
    ? "Khi dùng AI, phiếu sẽ được gửi đến " + host + "."
    : "Kiểm tra địa chỉ Ollama trong Cài đặt.";
}
$("options").onclose = connection;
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
  ["btVd", "btAnh", "settings", "clear", "btHoi", "btMic"].forEach(id => { $(id).disabled = tat; });
  $("phieu").readOnly = tat;
  $("btHe").disabled = tat || !parsed.ket.length;
  $("btRaw").disabled = tat || !$("phieu").value.trim();
}

function resetResults() {
  if (ketQuaCuoi) dungDoc();
  ketQuaCuoi = null;
  lichSuHoi = [];
  traLoiBangGiong = false;
  if (dangNghe) dangNghe.abort();
  ["rawPanel", "systemPanel", "hangDoc", "khungHoi"].forEach(id => { $(id).hidden = true; });
  ["raw", "he", "baocao", "tt", "tinNhan", "ttDoc", "ttHoi"].forEach(id => { $(id).textContent = ""; });
  $("cauHoi").value = "";
}

function preview() {
  resetResults();
  const value = $("phieu").value;
  const { nhan, tuChoi } = tang1(value);
  parsed = tang2(nhan);
  $("lines").textContent = value.split("\n").map((_, i) => i + 1).join("\n");
  $("lines").scrollTop = $("phieu").scrollTop;
  const i = VI_DU.indexOf(value);
  $("sample").textContent = (i < 0 ? "Tự nhập" : "Phiếu mẫu 0" + (i + 1)) + " · " + nhan.length + " chỉ số";
  dat($("stats"), levels.map(([key, label, glyph]) =>
    `<div class="stat ${key}">${icon(glyph)}<b>${parsed.ket.filter(k => k.muc === key).length}</b><span>${label}</span></div>`
  ).join(""));
  dat($("rejected"), tuChoi.length
    ? `<details class="canh" open><summary>Bỏ qua ${tuChoi.length} dòng khi xếp mức</summary>` +
      tuChoi.map(x => `<div>${thoat(x.dong)} — ${thoat(x.ly_do)}</div>`).join("") + "</details>" : "");
  drawTable();
  khoa(false);
}
$("phieu").oninput = preview;
$("phieu").onscroll = () => { $("lines").scrollTop = $("phieu").scrollTop; };
function changeSample(value) {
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
  khoa(true);
  $("rawPanel").hidden = false;
  dat($("raw"), "Đang hỏi mô hình…");
  $("rawPanel").scrollIntoView({block:"nearest"});
  const h = dongHo("Mô hình đang trả lời:");
  try {
    const p = `Đây là kết quả xét nghiệm máu của tôi. Giải thích giúp tôi với:\n\n${$("phieu").value}`;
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
$("btHe").onclick = async () => {
  if (ketQuaCuoi) dungDoc();
  ketQuaCuoi = null;
  khoa(true);
  $("systemPanel").hidden = false;
  $("hangDoc").hidden = $("khungHoi").hidden = true;
  dat($("he"), "Đang gọi Ollama…");
  dat($("baocao"), "");
  $("systemPanel").scrollIntoView({block:"nearest"});
  const h = dongHo("Hệ thống đang chạy:");
  const nhatKy = [];
  try {
    const r = await chayPipeline($("phieu").value, $("url").value, $("model").value,
      attempts(), (b, d) => nhatKy.push([b, d]));
    if (r.loi) { $("tt").textContent = ""; dat($("he"), `<div class="loi">${thoat(r.loi)}</div>`); return; }
    $("tt").textContent = r.dungBanMau ? "Đang hiển thị bản mẫu theo luật." : "Đã kiểm tra câu trả lời của mô hình.";
    dat($("he"), r.dungBanMau
      ? '<div class="canh">Bản mẫu theo luật · Không có phản hồi AI đạt yêu cầu.</div>' : "");
    if (r.dungBanMau && !r.coPhanHoi) {
      dat($("he"), '<div class="canh">Chưa nhận được phản hồi từ Ollama. Hệ thống đang dùng bản mẫu theo luật. Bạn có thể kiểm tra mô hình và địa chỉ trong Cài đặt.</div>');
    }
    const dong = r.out.items.map((it) => {
      const k = r.kq.ket.find((x) => x.code === it.code);
      if (r.dungBanMau) return `<div class="${k.muc}">${thoat(it.explanation)}</div>`;
      return `<div class="${k.muc}"><b>${thoat(k.ten)}</b> — ${thoat(it.explanation)}</div>`;
    }).join("");
    const mucChung = TEN_MUC[r.kq.nhanPhieu];
    dat($("he"), $("he").innerHTML + dong + `<div class="${r.kq.nhanPhieu === "kham_som" ? "loi" : r.kq.nhanPhieu === "theo_doi" ? "canh" : "ok"}"
         style="margin-top:12px"><b>${thoat(r.out.closing)}</b></div>`);
    veBaoCao(r, nhatKy, mucChung);
    ketQuaCuoi = r;
    $("hangDoc").hidden = false;
    $("ttDoc").textContent = "";
    lichSuHoi = [];
    dat($("tinNhan"), "");
    $("khungHoi").hidden = r.dungBanMau && !r.coPhanHoi;
    $("ttHoi").textContent = "";
    $("systemPanel").scrollIntoView({block:"start"});
  } catch (e) {
    $("tt").textContent = "";
    dat($("he"), `<div class="loi">Lỗi: ${thoat(e.message || e)}</div>`);
  } finally { clearInterval(h); khoa(false); }
};

// ---------------------------------------------------- quet anh phieu
const TESS = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
let napTess = null;

function napThuVien() {
  if (napTess) return napTess;
  napTess = new Promise((ok, loi) => {
    const s = document.createElement("script");
    s.src = TESS;
    s.onload = ok;
    s.onerror = () => loi(new Error("không tải được thư viện đọc ảnh, máy cần có mạng"));
    document.head.appendChild(s);
  });
  return napTess;
}

let previewUrl;
function clearImage() {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = null;
  dat($("xemAnh"), "");
}
async function quetAnh(file) {
  if (busy || !file) return;
  khoa(true);
  clearImage();
  $("ttAnh").textContent = "Đang tải thư viện đọc ảnh…";
  try {
    await napThuVien();
    const url = previewUrl = URL.createObjectURL(file);
    dat($("xemAnh"), `<img src="${url}" alt="ảnh phiếu" style="max-width:100%;max-height:230px;
         border:1px solid var(--line);border-radius:7px;margin-top:10px">`);
    const r = await Tesseract.recognize(url, "vie+eng", {
      logger: (m) => {
        if (m.status === "recognizing text")
          $("ttAnh").textContent = `Đang đọc chữ trong ảnh… ${Math.round(m.progress * 100)}%`;
      },
    });
    const doc = docAnhSangPhieu(r.data.text);
    let them = "";
    if (!doc.dong.length) {
      $("ttAnh").textContent = "Không tìm thấy chỉ số nào trong ảnh, bạn gõ tay giúp.";
    } else {
      $("phieu").value = doc.dong.join("\n");
      filtered = false;
      preview();
      $("ttAnh").textContent = `Đọc được ${doc.dong.length} chỉ số.`;
      them += `<div class="canh"><b>Máy đọc ảnh có thể sai số.</b> Hãy đối chiếu ô bên trên với
        phiếu gốc trước khi bấm chạy, nhất là dấu chấm thập phân.</div>`;
    }
    if (doc.ngo.length) {
      them += `<div class="loi"><b>${doc.ngo.length} dòng nhiều khả năng bị đọc sai,
        vì lệch quá xa khoảng tham chiếu:</b><br>` +
        doc.ngo.map((n) => `· <b>${n.code} = ${n.gt}</b> (khoảng ${thoat(n.khoang)})`).join("<br>") +
        `<br>Sửa lại trong ô phiếu cho đúng với ảnh.</div>`;
    }
    dat($("xemAnh"), $("xemAnh").innerHTML + them +
      `<details><summary>Chữ thô mà máy đọc được từ ảnh</summary>
       <pre class="nho" style="white-space:pre-wrap">${thoat(r.data.text)}</pre></details>`);
  } catch (e) {
    napTess = null;
    $("ttAnh").textContent = "Lỗi khi đọc ảnh: " + (e.message || e);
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
  if ($("options").open || e.target.tagName === "INPUT") return;
  const image = [...(e.clipboardData?.items || [])].find(item => item.type.startsWith("image/"));
  if (image) { e.preventDefault(); quetAnh(image.getAsFile()); }
});

// ---------------------------------------------------- doc ket qua thanh tieng
let ketQuaCuoi = null;

try {
  const k = localStorage.getItem("khoa_gemini"); if (k) $("khoaGemini").value = k;
  const g = localStorage.getItem("chon_giong"); if (g) $("giong").value = g;
  const gg = localStorage.getItem("giong_gemini"); if (gg) $("giongGemini").value = gg;
  const td = localStorage.getItem("toc_do"); if (td) $("tocDo").value = td;
} catch (e) {}
// Chỉ đọc tệp tùy chọn trên máy phát triển, không yêu cầu khóa trên Vercel.
if (location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname)) {
  const script = document.createElement("script");
  script.src = "khoa.js";
  script.onload = () => {
    if (typeof KHOA_GEMINI === "string" && KHOA_GEMINI.trim()) {
      $("khoaGemini").value = KHOA_GEMINI.trim();
      $("ghiChuKhoa").textContent = "Đã lấy khóa từ file khoa.js trên máy.";
    }
  };
  document.head.appendChild(script);
}
$("khoaGemini").addEventListener("change", () => {
  try { localStorage.setItem("khoa_gemini", $("khoaGemini").value.trim()); } catch (e) {}
});
$("giong").addEventListener("change", () => {
  try { localStorage.setItem("chon_giong", $("giong").value); } catch (e) {}
});

// ---------------------------------------------------- hoi dap sau khi co ket qua
let lichSuHoi = [];
let traLoiBangGiong = false;      // cau hoi den tu micro thi doc cau tra loi len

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
  const h = $("cauHoi").value.trim();
  if (!h || !ketQuaCuoi || busy) return;
  $("cauHoi").value = "";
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
    if (traLoiBangGiong) { traLoiBangGiong = false; docChu(r.chu); }
  } catch (e) {
    $("ttHoi").textContent = "Lỗi: " + (e.message || e);
  } finally { traLoiBangGiong = false; khoa(false); }
}

$("btHoi").onclick = guiCauHoi;

// ---------------------------------------------------- hoi bang giong noi
// Tieng noi duoc chuyen thanh chu ngay trong trinh duyet, roi di qua dung
// duong hoi dap co rang buoc o tren. Khong giao cau tra loi cho mo hinh ngoai.
const MayNghe = window.SpeechRecognition || window.webkitSpeechRecognition;
let dangNghe = null;

$("btMic").onclick = () => {
  if (dangNghe) { dangNghe.stop(); return; }
  if (!MayNghe) {
    $("ttHoi").textContent = "Trình duyệt này không nghe được giọng nói. Dùng Chrome hoặc Edge.";
    return;
  }
  const r = new MayNghe();
  dangNghe = r;
  r.lang = "vi-VN";
  r.interimResults = true;
  r.maxAlternatives = 1;
  $("btMic").textContent = "Đang nghe, bấm để dừng";
  $("ttHoi").textContent = "Mời bạn nói câu hỏi…";
  r.onresult = (e) => {
    const chu = [...e.results].map((x) => x[0].transcript).join(" ").trim();
    $("cauHoi").value = chu;
    if (e.results[e.results.length - 1].isFinal) {
      $("ttHoi").textContent = "Nghe được: " + chu;
      r.stop();
      traLoiBangGiong = true;
      guiCauHoi();
    }
  };
  r.onerror = (e) => {
    $("ttHoi").textContent = e.error === "not-allowed"
      ? "Trình duyệt chưa được phép dùng micro."
      : "Không nghe được: " + e.error;
  };
  r.onend = () => { dangNghe = null; $("btMic").textContent = "Hỏi bằng giọng nói"; };
  r.start();
};
$("cauHoi").addEventListener("keydown", (e) => { if (e.key === "Enter") guiCauHoi(); });

$("btDung").onclick = () => { dungDoc(); $("ttDoc").textContent = "Đã dừng."; };
datTocDo($("tocDo").value);
$("tocDo").addEventListener("change", () => {
  datTocDo($("tocDo").value);
  try { localStorage.setItem("toc_do", $("tocDo").value); } catch (e) {}
});
$("giongGemini").addEventListener("change", () => {
  try { localStorage.setItem("giong_gemini", $("giongGemini").value); } catch (e) {}
});

async function docChu(chu) {
  if ($("giong").value === "gemini") {
    const khoa = $("khoaGemini").value.trim();
    if (!khoa) { $("ttDoc").textContent = "Chưa nhập khóa API Gemini, mở phần Cài đặt để nhập."; return; }
    $("ttDoc").textContent = "Đang kết nối Gemini Live…";
    try {
      const kq = await docBangGeminiLive(chu, khoa, $("giongGemini").value,
                                         (tin) => ($("ttDoc").textContent = tin));
      if (kq.boQua) return;                 // nguoi dung da bam doc lan khac
      const ten = $("giongGemini").selectedOptions[0].textContent;
      $("ttDoc").textContent = `Đang đọc bằng giọng Gemini (${ten}), ${kq.giay.toFixed(1).replace(".", ",")} giây.`;
      return;
    } catch (e) {
      $("ttDoc").textContent = "Gemini lỗi: " + (e.message || e) + " — chuyển sang giọng trình duyệt.";
    }
  }
  try {
    const v = docBangTrinhDuyet(chu, (ten, loi) => {
      if (loi) $("ttDoc").textContent = "Lỗi khi đọc: " + loi;
      else $("ttDoc").textContent = "Đọc xong.";
    });
    $("ttDoc").textContent = v
      ? `Đang đọc bằng ${v.name}.`
      : "Máy chưa có giọng tiếng Việt, đang đọc bằng giọng mặc định nên có thể khó nghe.";
  } catch (e) {
    $("ttDoc").textContent = "Không đọc được: " + (e.message || e);
  }
}

$("btDoc").onclick = async () => {
  if (!ketQuaCuoi) return;
  $("btDoc").disabled = true;
  try { await docChu(chuDeDoc(ketQuaCuoi)); } finally { $("btDoc").disabled = false; }
};


function attempts() {
  return Math.min(5, Math.max(1, Math.floor(+$("solan").value || 2)));
}
function setUrl(value) {
  $("url").value = value;
  $("url").dispatchEvent(new Event("change"));
  $("configStatus").textContent = "Đã đổi địa chỉ Ollama.";
}
$("btCauNoi").onclick = () => setUrl("http://localhost:11435");
$("btThang").onclick = () => setUrl("http://localhost:11434");
$("btDan").onclick = () => {
  const value = prompt("Dán địa chỉ đường hầm (https://….trycloudflare.com)", "https://");
  if (value) setUrl(value.trim().replace(/\/+$/, ""));
};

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
       Đúng chiều cao thấp · không nói ngược · không từ cấm · không bịa chỉ số · không bỏ sót · câu kết không trấn an sai.</div>`;
  html += `<div class="nho" style="margin-top:8px">Mức chung do luật quyết định: <b>${mucChung}</b>.
     Thời gian gọi mô hình: ${r.giay.toFixed(1).replace(".", ",")} giây.</div></details>`;
  dat($("baocao"), html);
}

preview();
