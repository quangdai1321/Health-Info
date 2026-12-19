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
