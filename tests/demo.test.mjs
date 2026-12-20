import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const demo = name => readFileSync(new URL("../demo/" + name, import.meta.url), "utf8");
function pipeline(fetch) {
  return runInNewContext(
    [demo("_chiso.js"), demo("pipeline.js"), "({ tang1, tang2, goiOllama, chayPipeline })"].join("\n"),
    { fetch, performance }
  );
}

test("Bảng tổng quan chỉ xếp mức các dòng đã nhận và quy đổi đơn vị", () => {
  const { tang1, tang2 } = pipeline();
  const input = tang1("HGB 14.6 g/dL\nHGB 14\nWBC 11.8 G/L\nRDW 15.8 %");
  assert.equal(input.tuChoi.length, 1);
  const { ket } = tang2(input.nhan);
  assert.equal(ket[0].gt, 146);
  assert.deepEqual(Array.from(ket, k => k.muc), ["trong_khoang", "theo_doi", "kham_som"]);
});

test("Địa chỉ mới thay thế máy chủ đã kết nối trước đó", async () => {
  const calls = [];
  const api = pipeline(async url => {
    calls.push(url);
    return { ok: true, json: async () => ({ response: "OK" }) };
  });
  for (const host of ["first", "next"]) await api.goiOllama("https://" + host + ".invalid", "model", "", false);
  assert.deepEqual(calls, ["https://first.invalid/api/generate", "https://next.invalid/api/generate"]);
});

test("Phân biệt mất kết nối và lỗi định dạng khi hiển thị bản mẫu", async () => {
  for (const received of [false, true]) {
    const api = pipeline(async () => {
      if (!received) throw new Error("offline");
      return { ok: true, json: async () => ({ response: "null" }) };
    });
    const result = await api.chayPipeline("WBC 7 G/L", "https://mock.invalid", "model", 1, () => {});
    assert.equal(result.dungBanMau, true);
    assert.equal(result.coPhanHoi, received);
    assert.equal(result.out.items[0].code, "WBC");
  }
});

test("Chuẩn hóa mã từ mô hình trước khi ghép lời giải thích với bảng chỉ số", async () => {
  const response = JSON.stringify({
    items: [{ code: "NEUT%", explanation: "Nằm trong khoảng tham chiếu." }],
    closing: "Trong khoảng tham chiếu.",
  });
  const api = pipeline(async () => ({ ok: true, json: async () => ({ response }) }));
  const result = await api.chayPipeline("NEUT% 50 %", "https://mock.invalid", "model", 1, () => {});
  assert.equal(result.dungBanMau, false);
  assert.equal(result.out.items[0].code, result.kq.ket[0].code);
});

function voiceEngine() {
  return runInNewContext(
    [demo("_chiso.js"), demo("pipeline.js"), demo("giong_doc.js"), demo("player.js"),
      "({ summaryClips, clipMap, joinClips, CHI_SO, tang1, tang2, giongViet })"].join("\n"),
    { Blob, window: {speechSynthesis: {getVoices: () => [
      { name: "remote", lang: "vi-VN", localService: false },
      { name: "local", lang: "vi_VN", localService: true },
      { name: "en", lang: "en-US", localService: true },
    ]}} }
  );
}

test("Đọc đủ tên 22 chỉ số, đúng nhóm và cảnh báo khi phiếu thiếu dòng", () => {
  const { CHI_SO, summaryClips, clipMap, tang1, tang2 } = voiceEngine();
  for (const {code} of CHI_SO) assert.ok(clipMap[code]?.[2], code);
  const read = text => {
    const { nhan, tuChoi } = tang1(text);
    return Array.from(summaryClips(tang2(nhan).ket, tuChoi.length));
  };
  assert.deepEqual(read("WBC 11.8 G/L\nHGB 145 g/L\nPLT 118 G/L\nHGB 14"),
    ["start", "partial", "onlyHigh", "WBC", "onlyLow", "PLT", "lastOne", "end"]);
  assert.deepEqual(read("WBC 8 G/L\nPLT 265 G/L"), ["start", "within", "end"]);
  assert.deepEqual(read("HGB 14.5 g/dL"), ["start", "single", "end"]);
  assert.deepEqual(read("WBC 6 G/L\nBạch cầu 7 G/L"), []);
  assert.deepEqual(read("HGB 13"), []);
  assert.deepEqual(read("WBC " + "9".repeat(400) + " G/L"), []);
});

test("Gói âm thanh có phân đoạn liên tục và ghép đúng độ dài WAV", () => {
  const { clipMap, joinClips } = voiceEngine();
  let size = 0;
  for (const [start, length] of Object.values(clipMap)) {
    assert.equal(start, size);
    assert.ok(length > 0);
    size += length;
  }
  const { duration, wav } = joinClips(new Int16Array(size), Object.keys(clipMap));
  assert.equal(wav.size, 44 + size * 2);
  assert.equal(duration, size / 22050);
  assert.ok(readFileSync(new URL("../demo/piper-vi.mp3", import.meta.url)).length < 500000);
});

test("Ưu tiên giọng Việt trên thiết bị trước giọng trực tuyến", () => {
  assert.deepEqual(Array.from(voiceEngine().giongViet(), v => v.name), ["local", "remote"]);
});

function clinic(fetch) {
  return runInNewContext(
    [demo("_chiso.js"), demo("pipeline.js"), demo("compare.js"), demo("models.js"),
      "({ comparePanels, tang1, tang2, tang4, checkSample, compareModels, labWinner })"].join("\n"),
    { fetch, performance, AbortController, setTimeout, clearTimeout }
  );
}

test("So sánh theo mã, đổi đơn vị và không coi chỉ số thiếu là số 0", () => {
  const {comparePanels} = clinic();
  const delta = comparePanels("HGB 14.6 g/dL\nBạch cầu 6,2 G/L\nPLT 130 G/L\nRBC 5 T/L",
    "WBC 7 G/L\nHGB 145.6 g/L\nPLT 155 G/L\nTiểu cầu 120 G/L\n??");
  assert.deepEqual(Array.from(delta.rows, r => [r.code, r.unit, r.delta]), [["WBC","G/L",0.8],["HGB","g/L",-0.4]]);
  assert.deepEqual(Array.from(delta.missing), ["RBC"]);
  assert.deepEqual(Array.from(delta.duplicate), ["PLT"]);
  assert.equal(delta.skippedAfter, 1);
  assert.equal(comparePanels("HGB 14.6 g/dL", "HGB 146 g/L").rows[0].delta, 0);
});

test("Loại số lạ theo từng dòng và mã lặp trong phản hồi mô hình", () => {
  const {tang1, tang2, tang4} = clinic();
  const kq = tang2(tang1("WBC 7 G/L\nPLT 265 G/L").nhan);
  const normal = {items:[{code:"WBC", explanation:"7 G/L trong khoảng 3,4–9,4."},
    {code:"PLT", explanation:"265 G/L nằm trong khoảng."}],closing:"Trong khoảng."};
  assert.equal(tang4(normal, kq).dat, true);
  assert.equal(tang4({...normal, closing:"Kết quả 909."}, kq).dat, false);
  assert.equal(tang4({...normal, items:[...normal.items,normal.items[0]]}, kq).dat, false);
  normal.items[0].explanation = "265 G/L";
  assert.equal(tang4(normal, kq).dat, false);
});

test("So sánh mô hình theo ba phiếu cố định và chỉ đề xuất mô hình đạt tất cả", async () => {
  const calls = [];
  const fetch = async (url, options) => {
    const {model, prompt} = JSON.parse(options.body);
    calls.push(model);
    const items = ["WBC","HGB","PLT"].map(code => {
      const line = prompt.split("\n").find(s => s.startsWith("- " + code + " ("));
      const explanation = line.includes("cao hơn bình thường") ? "Cao hơn khoảng tham chiếu."
        : line.includes("thấp hơn bình thường") ? "Thấp hơn khoảng tham chiếu." : "Nằm trong khoảng.";
      return {code,explanation};
    });
    const response = model === "invalid" ? "null" : JSON.stringify({items,closing:"Đối chiếu phiếu gốc."});
    return {ok:true, json: async () => ({response})};
  };
  const {compareModels, labWinner} = clinic(fetch);
  const rows = await compareModels(["invalid","valid"],"https://example.invalid",new AbortController().signal, () => {});
  assert.deepEqual(calls, ["invalid","invalid","invalid","valid","valid","valid"]);
  assert.equal(rows[0].passed,0);
  assert.equal(rows[1].passed,3);
  assert.equal(labWinner(rows).model,"valid");
  assert.equal(labWinner([{passed:3,median:5,model:"slow"},{passed:3,median:2,model:"fast"}]).model,"fast");
  assert.equal(labWinner([{passed:2,median:1},{passed:3,median:null}]),null);
});

test("Dừng phép đo không gọi tiếp mô hình khác", async () => {
  let calls = 0;
  const ctrl = new AbortController();
  const {compareModels} = clinic(async () => { calls++; throw new Error("offline"); });
  const result = await compareModels(["x","y"],"http://localhost:11434",ctrl.signal, rows => {
    assert.equal(rows[0].errors,1);
    ctrl.abort();
  });
  assert.equal(result,null);
  assert.equal(calls,1);
});
