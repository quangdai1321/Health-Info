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
