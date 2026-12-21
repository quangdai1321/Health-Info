"use strict";

// Parse each panel independently. Comparing the typed numbers directly would
// produce wrong differences when the lab switches, for example, g/L to g/dL.
function comparePanels(previous, current) {
  function index(text) {
    const multi = typeof Lab !== "undefined" && Lab.extended(text);
    const {nhan,tuChoi} = multi ? text.split("\n").reduce((acc,line) => {
      const {items,errors} = Lab.parse(line);
      acc.nhan.push(...items);
      acc.tuChoi.push(...errors);
      return acc;
    },{nhan:[],tuChoi:[]}) : tang1(text);
    const values = new Map();
    for (const item of nhan) {
      values.set(item.code, values.has(item.code) ? null : item);
    }
    return { values, skipped: tuChoi.length };
  }
  const a = index(previous), b = index(current);
  const rows = [], missing = [], duplicate = [], incompatible = [];
  for (const code of new Set([...b.values.keys(), ...a.values.keys()])) {
    const first = a.values.get(code), last = b.values.get(code);
    if (first === null || last === null) duplicate.push(code);
    else if (!first || !last) missing.push(code);
    else if (first.dv !== last.dv || first.qual || last.qual) incompatible.push(code);
    else {
      const from = Number(first.gt.toPrecision(12)), to = Number(last.gt.toPrecision(12));
      rows.push({code, name: last.ten, unit: last.dv, from, to,
        delta: Number((to - from).toPrecision(10))});
    }
  }
  return {rows, missing, duplicate, incompatible, skippedBefore: a.skipped, skippedAfter: b.skipped};
}

const displayCode = code => code.replace("_PCT", "%").replace("_ABS", "#");
function pairMarkup(rows) {
  if (!rows.length) return "";
  return `<table class="pairs">
    <thead><tr><th>Chỉ số</th><th>Lần trước</th><th>Lần này</th><th>Thay đổi</th></tr></thead>
    <tbody>${rows.map(r => {
      const sign = r.delta > 0 ? "+" : "";
      const slope = r.delta > 0 ? "up" : r.delta < 0 ? "down" : "flat";
      const mark = r.delta > 0 ? "↗" : r.delta < 0 ? "↘" : "→";
      return `<tr><th scope="row"><b>${thoat(displayCode(r.code))}</b> <small>${thoat(r.unit)}</small>
          <span>${thoat(r.name)}</span></th>
        <td>${r.from}</td><td><b>${r.to}</b></td>
        <td><span class="delta ${slope}"><span aria-hidden="true">${mark}</span> ${sign}${r.delta}</span></td></tr>`;
    }).join("")}</tbody>
  </table>`;
}

function initComparison() {
  const dialog = $("comparison");
  const earlier = $("previous");
  let pair;
  function refresh() {
    pair = comparePanels(earlier.value, $("currentPanel").value);
    const notes = [];
    if (earlier.value.trim()) {
      notes.push(`So sánh được ${pair.rows.length} chỉ số.`);
      if (pair.skippedBefore || pair.skippedAfter) {
        notes.push(`Bỏ qua ${pair.skippedBefore} dòng ở lần trước và ${pair.skippedAfter} dòng ở lần này.`);
      }
      if (pair.duplicate.length) notes.push("Bỏ qua mã trùng " + pair.duplicate.map(displayCode).join(", ") + ".");
      if (pair.incompatible.length) notes.push("Bỏ qua kết quả định tính hoặc khác đơn vị " + pair.incompatible.map(displayCode).join(", ") + ".");
      if (pair.missing.length) notes.push("Chỉ có ở một phiếu gồm " + pair.missing.map(displayCode).join(", ") + ".");
    } else notes.push("Nhập phiếu lần trước để xem chênh lệch.");
    $("pairStatus").textContent = notes.join(" ");
    $("printPair").disabled = !pair.rows.length;
    $("pairTable").innerHTML = pairMarkup(pair.rows);
  }
  $("compare").onclick = () => {
    dungDoc();
    $("currentPanel").value = $("phieu").value;
    // Never mix the synthetic reference panel with an entered panel.
    $("previousSample").hidden = !VI_DU.includes($("phieu").value);
    refresh();
    dialog.showModal();
    dialog.scrollTop = 0;
  };
  earlier.oninput = refresh;
  $("previousSample").onclick = () => {
    earlier.value = $("currentPanel").value === VI_DU[2] ? VI_DU[0] : VI_DU[2];
    refresh();
  };
  dialog.onclose = () => {
    earlier.value = $("currentPanel").value = "";
    $("pairTable").replaceChildren();
    $("pairStatus").textContent = "";
    pair = null;
  };

  // Build a dedicated print view from recognized items only. Never print the
  // raw text, images, model responses, speech keys or connection details.
  let approvedPrint = false;
  window.addEventListener("beforeprint", () => {
    const sheet = $("printSheet");
    if ($("records").hidden === false || $("recDialog").open) return;
    if (!approvedPrint) {
      sheet.textContent = "Dùng nút in trong ứng dụng và xác nhận trước khi in.";
      return;
    }
    approvedPrint = false;
    const comparing = dialog.open && pair;
    const title = comparing ? "So sánh hai phiếu" : LabUI.current() ? "Phiếu xét nghiệm đa nhóm" : "Bảng chỉ số công thức máu";
    let body;
    if (comparing) {
      body = "<p>" + thoat($("pairStatus").textContent) + "</p>" + pairMarkup(pair.rows);
    } else if (LabUI.current()) {
      body = LabUI.print();
    } else if (!$("printPanel").disabled) {
      const skipped = tang1($("phieu").value).tuChoi.length;
      body = (skipped ? `<p>Có ${skipped} dòng chưa nhận diện được.</p>` : "") +
        `<table><thead><tr><th>Chỉ số</th><th>Giá trị quy đổi</th><th>Tham chiếu</th><th>Mức theo luật</th></tr></thead>
        <tbody>${parsed.ket.map(k => `<tr>
          <th scope="row">${thoat(displayCode(k.code))} · ${thoat(k.ten)}</th>
          <td>${Number(k.gt.toPrecision(12))} ${thoat(k.dv)}</td><td>${k.thap}–${k.cao}</td>
          <td>${shortName[k.muc]}</td></tr>`).join("")}</tbody></table>`;
    } else body = "<p>Kiểm tra dữ liệu và các mã trùng trước khi in.</p>";
    sheet.innerHTML = `<b>HealthInfo · DEMO V4.4 · BẢN NHÁP CHƯA DUYỆT</b><h1>${title}</h1>${body}
      <p>Bản minh họa nghiên cứu. Không dùng để chẩn đoán. Đối chiếu với phiếu xét nghiệm gốc.</p>`;
  });
  window.addEventListener("afterprint", () => $("printSheet").replaceChildren());
  $("printPanel").onclick = $("printPair").onclick = () => {
    if (!Privacy.allowOutput("Bản in")) return;
    approvedPrint = true;
    try { window.print(); } finally { approvedPrint = false; }
  };
}
