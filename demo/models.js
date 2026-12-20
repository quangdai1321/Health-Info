"use strict";

// The benchmark never takes a panel as an argument. Use the same inputs for all models.
const labSamples = [
  "WBC 7.2 G/L\nHGB 146 g/L\nPLT 265 G/L",
  "WBC 11.8 G/L\nHGB 145.6 g/L\nPLT 118 G/L",
  "WBC 2.1 G/L\nHGB 9.8 g/dL\nPLT 94 G/L",
];

function checkSample(text, expected) {
  try {
    const answer = JSON.parse(text);
    chuanHoaPhanHoi(answer);
    if (!tang4(answer, expected).dat) return false;
    // A generic explanation with no direction is not a useful speed comparison.
    return expected.ket.every(item => {
      const words = chuan(answer.items.find(it => it.code === item.code).explanation);
      return TU_TRANG_THAI[item.chieu].some(rule => rule.test(words));
    });
  } catch { return false; }
}

function labWinner(rows) {
  return rows.filter(row => row.passed === labSamples.length && row.median !== null)
    .sort((a, b) => a.median - b.median)[0] || null;
}

async function compareModels(names, url, signal, progress) {
  const rows = [];
  for (const model of names) {
    const row = {model, passed: 0, errors: 0, median: null};
    const times = [];
    rows.push(row);
    for (const sample of labSamples) {
      if (signal.aborted) return null;
      const controller = new AbortController();
      const abort = () => controller.abort();
      signal.addEventListener("abort", abort, {once:true});
      const timer = setTimeout(abort, 90000);
      try {
        const expected = tang2(tang1(sample).nhan);
        const reply = await goiMot(url, model, taoPrompt(expected), true, controller.signal);
        if (signal.aborted) return null;
        times.push(reply.giay);
        if (checkSample(reply.text, expected)) row.passed++;
      } catch {
        if (signal.aborted) return null;
        row.errors++;
      } finally {
        clearTimeout(timer);
        signal.removeEventListener("abort", abort);
      }
      if (times.length === labSamples.length) row.median = times.sort((a,b) => a-b)[1];
      progress(rows, (rows.length - 1) * labSamples.length + times.length + row.errors);
    }
  }
  return rows;
}

let labRun = null;
function controlsLab() {
  const count = $("modelChoices").querySelectorAll(":checked").length;
  $("runLab").disabled = !!labRun || count < 2 || count > 4;
  $("stopLab").hidden = !labRun;
  for (const input of $("modelChoices").querySelectorAll("input")) {
    input.disabled = !!labRun || (!input.checked && count >= 4);
  }
}
function cancelLab() {
  if (!labRun) return;
  labRun.abort();
  labRun = null;
  $("labStatus").textContent = "Đã dừng đo. Kết quả chưa đầy đủ.";
  $("benchmark").disabled = false;
  controlsLab();
}
function resetLab() {
  cancelLab();
  $("modelChoices").replaceChildren();
  $("labTable").replaceChildren();
  $("applyModel").hidden = true;
  $("labStatus").textContent = "Bấm Tìm mô hình đã cài để lấy danh sách từ Ollama.";
  controlsLab();
}
function loadModelChoices(models) {
  for (const name of new Set(models.map(m => m.name))) {
    const label = document.createElement("label");
    const check = document.createElement("input");
    check.type = "checkbox";
    check.value = name;
    check.checked = name === $("model").value;
    label.append(check, name);
    $("modelChoices").append(label);
  }
  const count = $("modelChoices").children.length;
  $("labStatus").textContent = count < 2 ? "Cần ít nhất 2 mô hình đã cài." : "Lượt đầu có thể bao gồm thời gian nạp mô hình.";
  controlsLab();
}
function renderLab(rows, count, total) {
  $("labStatus").textContent = `Đã thử ${count}/${total} lượt.`;
  $("labTable").innerHTML = `<table><thead><tr><th>Mô hình</th><th>Đạt</th><th>Trung vị</th><th>Lỗi gọi</th></tr></thead>
    <tbody>${rows.map(r => `<tr><td>${thoat(r.model)}</td><td>${r.passed}/3</td>
       <td>${r.median === null ? "—" : r.median.toFixed(2).replace(".", ",") + " s"}</td>
       <td>${r.errors}</td></tr>`).join("")}</tbody></table>`;
}
function initLab() {
  resetLab();
  $("modelChoices").onchange = () => {
    $("applyModel").hidden = true;
    $("labTable").replaceChildren();
    $("labStatus").textContent = "";
    controlsLab();
  };
  $("stopLab").onclick = cancelLab;
  $("runLab").onclick = async () => {
    if (localMode || labRun) return;
    const names = Array.from($("modelChoices").querySelectorAll(":checked"), e => e.value);
    if (names.length < 2 || names.length > 4) return;
    cancelTest();
    const task = labRun = new AbortController();
    controlsLab();
    $("benchmark").disabled = true;
    $("applyModel").hidden = true;
    const total = names.length * labSamples.length;
    const progress = (rows, count) => renderLab(rows, count, total);
    progress([], 0);
    try {
      const rows = await compareModels(names, $("url").value.trim(), task.signal, progress);
      if (!rows || labRun !== task) return;
      const best = labWinner(rows);
      $("labStatus").textContent = (best
        ? "Gợi ý mô hình có trung vị thấp nhất trong nhóm đạt cả 3 mẫu."
        : "Chưa có mô hình nào đạt cả 3 mẫu.") + " Phép thử tự động này không đánh giá độ chính xác lâm sàng.";
      if (best) {
        $("applyModel").hidden = false;
        $("applyModel").textContent = "Dùng " + best.model;
        $("applyModel").onclick = () => {
          setModel(best.model);
          $("configStatus").textContent = "Đã chọn " + best.model;
        };
      }
    } finally {
      if (labRun === task) {
        labRun = null;
        $("benchmark").disabled = false;
        controlsLab();
      }
    }
  };
}
