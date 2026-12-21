import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { webcrypto } from "node:crypto";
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

test("Chỉ cho phép đúng cổng Ollama trên máy, không chuyển hướng hoặc tự đổi cổng", async () => {
  const calls = [];
  const api = pipeline(async (url,opts) => {
    calls.push(url);
    assert.equal(opts.redirect,"error");
    assert.equal(opts.credentials,"omit");
    assert.equal(opts.cache,"no-store");
    throw new Error("offline");
  });
  for (const host of ["https://remote.invalid","http://127.0.0.1:11434/extra",
    "http://localhost:8000","http://localhost:11434?key","http://localhost:11434@remote.invalid"]) {
    await assert.rejects(api.goiOllama(host,"model","",false),/trên máy/);
  }
  await assert.rejects(api.goiOllama("http://127.0.0.1:11434","demo:cloud","",false),/mô hình/);
  assert.equal(calls.length,0);
  await assert.rejects(api.goiOllama("http://localhost:11434","model","",false),/offline/);
  assert.deepEqual(calls,["http://127.0.0.1:11434/api/generate"]);
});

test("Phân biệt mất kết nối và lỗi định dạng khi hiển thị bản mẫu", async () => {
  for (const received of [false, true]) {
    const api = pipeline(async () => {
      if (!received) throw new Error("offline");
      return { ok: true, json: async () => ({ response: "null" }) };
    });
    const result = await api.chayPipeline("WBC 7 G/L", "http://127.0.0.1:11434", "model", 1, () => {});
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
  const result = await api.chayPipeline("NEUT% 50 %", "http://127.0.0.1:11434", "model", 1, () => {});
  assert.equal(result.dungBanMau, false);
  assert.equal(result.out.items[0].code, result.kq.ket[0].code);
});

function voiceEngine() {
  return runInNewContext(
    [demo("_chiso.js"), demo("pipeline.js"), demo("giong_doc.js"), demo("player.js"), demo("reading.js"),
      "({ summaryClips, clipMap, joinClips, CHI_SO, tang1, tang2, giongViet, readingMap })"].join("\n"),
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

test("Đủ 22 lời giải thích Piper, ba hướng so sánh và các đoạn liên tiếp", () => {
  const { CHI_SO, readingMap } = voiceEngine();
  assert.equal(Object.keys(readingMap).length,CHI_SO.length + 3);
  for (const k of CHI_SO) {
    assert.equal(readingMap[k.code][2].toLowerCase(), k.congdung.toLowerCase() + ".");
  }
  for (const direction of ["cao","thap","trong_khoang"]) assert.ok(readingMap[direction]);
  let cursor = 0;
  for (const [offset, samples] of Object.values(readingMap)) {
    assert.equal(offset,cursor);
    assert.ok(samples > 0);
    cursor += samples;
  }
  assert.ok(readFileSync(new URL("../demo/reading-vi.mp3",import.meta.url)).length < 500000);
});

test("Loại giọng trực tuyến khỏi danh sách giọng đọc", () => {
  assert.deepEqual(Array.from(voiceEngine().giongViet(), v => v.name), ["local"]);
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
  const rows = await compareModels(["invalid","valid"],"http://127.0.0.1:11434",new AbortController().signal, () => {});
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

function recordOperations() {
  return runInNewContext(
    [demo("_chiso.js"),demo("pipeline.js"),demo("clinic.js"),"Clinic"].join("\n"),
    {crypto:webcrypto, structuredClone}
  );
}

const panel = {date:"2025-05-20", text:"HGB 14.6 g/dL\nWBC 7.2 G/L", rule:"CBC-test"};
const reviewer = {reviewer:"bs-02",checked:true};

test("Tách hồ sơ và từ chối mã trùng, dòng lỗi, giá trị âm, ngày sai và phiếu trùng sau quy đổi", () => {
  const api = recordOperations();
  const data = [];
  const p = api.createProfile(data," a-01 ");
  assert.equal(p.code,"A-01");
  assert.throws(() => api.createProfile(data,"a-01"), /đã tồn tại/);
  assert.throws(() => api.createProfile(data,"<alert>"));
  for (const text of ["","HGB 14","PLT -1 G/L","WBC 1 G/L\nWBC 2 G/L","WBC 8 G/L\nchưa rõ"]) {
    assert.throws(() => api.save(p,{...panel,text}));
  }
  for (const date of ["2025-02-29","2999-01-01","02/01/25"]) assert.throws(() => api.save(p,{...panel,date}));
  assert.equal(p.visits.length,0);
  const v = api.save(p,panel);
  assert.equal(v.items[0].gt,146);
  assert.equal(v.items[0].goc,"14.6 g/dL");
  assert.throws(() => api.save(p,{...panel,text:"WBC 7.2 G/L\nHGB 146 g/L"}), /trùng/);
  api.save(api.createProfile(data,"A-02"),panel);
  assert.equal(p.visits.length,1);
});

test("Cần đối chiếu để duyệt, cần lý do để thu hồi và giữ phiên bản gốc khi sửa", () => {
  const api = recordOperations();
  const p = api.createProfile([],"A-01");
  const v = api.save(p,panel);
  const update = {...panel, id:v.id, text:"HGB 142 g/L", submit:true, rule:"CBC-new"};
  assert.equal(api.printable(v),false);
  assert.throws(() => api.transition(v,"approve",reviewer));
  api.transition(v,"send");
  assert.throws(() => api.save(p,update));
  assert.throws(() => api.transition(v,"reject",reviewer));
  assert.throws(() => api.transition(v,"approve",{checked:true}));
  assert.throws(() => api.transition(v,"approve",{reviewer:"BS-02"}));
  api.transition(v,"approve",reviewer);
  assert.equal(v.decision.reviewer,"BS-02");
  assert.equal(api.printable(v),true);
  assert.equal(api.printable({...v,revision:90}),false);
  assert.throws(() => api.save(p,update));
  assert.throws(() => api.transition(v,"revoke",reviewer));
  api.transition(v,"revoke",{...reviewer,note:"Đổi số liệu"});
  assert.equal(api.printable(v),false);
  assert.throws(() => api.transition(v,"send"));
  api.save(p,update);
  assert.equal(v.revision,2);
  assert.equal(v.status,"pending");
  const before = v.history.find(e => e.action === "edit").before;
  assert.equal(before.items[0].gt,146);
  assert.equal(before.decision.note,"Đổi số liệu");
  assert.equal(before.rule,panel.rule);
  assert.equal(v.rule,"CBC-new");
  assert.equal(v.decision,null);
  api.transition(v,"reject",{...reviewer,note:"Đối chiếu đơn vị"});
  assert.equal(v.status,"returned");
  assert.equal(p.visits.length,1);
});

test("Đồ thị theo ngày bỏ qua chỉ số thiếu, lọc được các phiếu đã duyệt", () => {
  const api = recordOperations();
  const p = api.createProfile([],"A-01");
  const v = api.save(p,{...panel,submit:true});
  api.transition(v,"approve",reviewer);
  api.save(p,{...panel,date:"2025-04-10",text:"HGB 132 g/L"});
  api.save(p,{...panel,date:"2025-04-05",text:"WBC 6 G/L"});
  assert.deepEqual(Array.from(api.series(p,"HGB"),r => r.item.gt),[132,146]);
  assert.deepEqual(Array.from(api.series(p,"HGB",true),r => r.item.gt),[146]);
  assert.equal(api.series(p,"PLT").length,0);
});

test("Diễn giải AI phải qua kiểm tra lại trước khi lưu, bản sửa quay về mẫu theo luật", () => {
  const api = recordOperations();
  const p = api.createProfile([],"A-01");
  const answer = {items:[{code:"WBC",explanation:"Trong khoảng tham chiếu."}],closing:"Kết quả nằm trong khoảng."};
  const ai = {model:"mock",out:answer};
  assert.throws(() => api.save(p,{...panel,ai}),/chưa qua kiểm tra/);
  const v = api.save(p,{...panel,ai,text:"WBC 7.2 G/L"});
  answer.items[0].explanation = "Đã thay đổi";
  assert.equal(v.items[0].sentence,"Trong khoảng tham chiếu.");
  assert.equal(v.source,"AI · mock");
  api.save(p,{...panel,id:v.id});
  assert.equal(v.source,"Mẫu theo luật");
  assert.equal(v.closing,"");
});

function labTools() {
  return runInNewContext(
    ["_chiso.js","pipeline.js","labs.js","clinic.js","compare.js","export.js"]
      .map(demo).concat("({Lab,Clinic,LabExport,comparePanels})").join("\n"),
    {crypto:webcrypto, structuredClone}
  );
}

test("200 mã độc lập trong 18 nhóm, nhận diện bí danh và đơn vị, đọc lại được dòng đã lưu", () => {
  const {Lab} = labTools();
  assert.equal(Lab.byCode.size,200);
  assert.equal(Lab.catalog.filter(k => k.group === "cbc").length,22);
  assert.equal(new Set(Lab.catalog.map(k => k.group)).size,18);
  for (const k of Lab.catalog) {
    assert.ok(Lab.groups[k.group]);
    for (const name of [k.ten,k.code,Lab.label(k.code),...k.aliases]) {
      for (const u of k.units) {
        const text = name + " " + (u === "Q" ? "Âm tính" : "3 " + (u === "1" ? "" : u));
        const r = Lab.parse(text);
        assert.equal(r.items[0]?.code,k.code,text);
        if (k.group !== "cbc") assert.equal(Lab.extended(text),true,text);
        assert.deepEqual(Lab.parse(Lab.lineFor(r.items[0])).items,r.items,text);
      }
    }
  }
});

test("Chỉ đối chiếu số đo với khoảng đã xác nhận, giữ đúng dấu ở giới hạn một phía", () => {
  const {Lab,Clinic} = labTools();
  const text = "Glucose 5,2 mmol/L [4–6]\nAST 40 U/L [<40]\nALT 40 U/L <=40\nHDL 1 mmol/L [>1]\nU-NIT Âm tính\nU-PRO ++\nCreatinin 78 umol/L";
  assert.throws(() => Clinic.parse(text), /xác nhận/);
  const states = config => Array.from(Lab.parse(text,config).items,k => k.chieu);
  assert.deepEqual(states(),["none","none","none","none","qual","qual","none"]);
  assert.deepEqual(states({confirmed:true}),["within","high","within","low","qual","qual","none"]);
  assert.equal(Clinic.parse(text,{confirmed:true}).items.at(-1).dv,"µmol/L");
  assert.equal(Clinic.parse("HGB 14.6 g/dL").items[0].gt,146);
  assert.equal(Lab.parse("INR 1.1").items[0].dv,"");
});

test("Không gộp mã, đơn vị hay mẫu khác nhau và không tự chuyển định tính thành số", () => {
  const {Lab,Clinic,comparePanels} = labTools();
  for (const text of ["GLU 23","PCT 1 ng/mL","PCT 0.2","TSH 2 MIU/L","ALT -1 U/L","ALT xyz U/L",
    "GLU 3 mmol/L [6-4]","GLU 3 mmol/L [4-4]","GLU 5 mmol/L\nGlucose 90 mg/dL",
    "D-Dimer 110 ng/mL","HBsAg 2","U-NIT 5","GLU 2 mmol/L\nunknown 5"]) {
    assert.throws(() => Clinic.parse(text,{confirmed:true}),undefined,text);
  }
  const a = "U-GLU 9 mmol/L\nGLU 4 mmol/L\nU-PRO +\nCREA 1 mg/dL";
  const b = "GLU 5 mmol/L\nU-PRO ++\nCREA 85 µmol/L";
  const pairs = comparePanels(a,b);
  assert.deepEqual(Array.from(pairs.incompatible),["U-PRO","CREA"]);
  assert.deepEqual(Array.from(pairs.missing),["U-GLU"]);
  assert.deepEqual(Array.from(pairs.rows,r => [r.code,r.delta]),[["GLU",1]]);
  assert.equal(Lab.parse("Procalcitonin 1 ng/mL").items[0].code,"PROCAL");
  assert.equal(Lab.parse("PCT 0.2 %").items[0].code,"PCT");
});

test("Chọn khoảng theo cơ sở, giới, tuổi, đơn vị, ưu tiên khoảng trên phiếu và từ chối cấu hình chồng lấn", () => {
  const {Lab} = labTools();
  const config = {site:"PK01",sex:"F",age:"25",confirmed:true,rules:"PK01|F|18|40|GLU|mmol/L|4-6"};
  const measure = (extra,text="GLU 5 mmol/L") => Lab.parse(text,{...config,...extra}).items[0];
  assert.equal(measure({}).chieu,"within");
  assert.equal(measure({},"GLU 5 mmol/L [6-8]").chieu,"low");
  for (const v of [{site:"PK02"},{sex:"M"},{age:"41"},{confirmed:false}]) assert.equal(measure(v).chieu,"none");
  assert.equal(measure({},"GLU 5 mg/dL").chieu,"none");
  assert.equal(measure({rules:config.rules+"\n"+config.rules}),undefined);
  assert.equal(measure({age:""}),undefined);
});

test("Phiếu đa nhóm qua duyệt, giữ giá trị định tính, xuất FHIR giới hạn theo mẫu và đơn vị", () => {
  const {Lab,Clinic,LabExport} = labTools();
  const profile = Clinic.createProfile([],"PK-002");
  const v = Clinic.save(profile,{...panel,submit:true,text:"GLU 5 mmol/L [4-6]\nU-NIT Âm tính\nHbA1c 6 %",config:{confirmed:true}});
  assert.equal(v.level,"multi");
  assert.equal(Clinic.series(profile,"U-NIT").length,0);
  assert.throws(() => LabExport.bundle(v,"plasma"),/duyệt/);
  Clinic.transition(v,"approve",reviewer);
  const fhir = LabExport.bundle(v,"plasma");
  assert.equal(fhir.entry.length,3);
  assert.equal(fhir.entry[0].resource.code.coding[1].code,"14749-6");
  assert.equal(fhir.entry[0].resource.referenceRange[0].low.value,4);
  assert.equal(fhir.entry[1].resource.valueString,"Âm tính");
  assert.equal(fhir.entry[2].resource.code.coding.length,1);
  assert.equal(LabExport.bundle(v,"blood").entry[2].resource.code.coding[1].code,"4548-4");
  assert.ok(LabExport.bundle(v,"").entry.every(e => e.resource.code.coding.length === 1));
  assert.doesNotMatch(JSON.stringify(fhir),/PK-002|BS-02|2025-05-20|effectiveDateTime/);
  const rows = v.items.map(Lab.lineFor).join("\n");
  assert.equal(Lab.parse(rows,{confirmed:true}).items[0].ref.low,4);
  Clinic.transition(v,"revoke",{...reviewer,note:"Kiểm tra"});
  assert.throws(() => LabExport.bundle(v,"plasma"));
});

test("OCR giữ tên và khoảng trên dòng đa nhóm, không lấy ngày hay mã người bệnh", () => {
  const {Lab} = labTools();
  const parsed = Lab.fromOCR("Tên mẫu TEST\n01. ALT 22 U/L <40\nGLU 5,4 mmol/L 4 - 6\nU-NIT Âm tính");
  assert.equal(parsed.omitted,1);
  assert.equal(Lab.parse(parsed.dong.join("\n")).items.length,3);
  assert.equal(Lab.fromOCR("WBC 7.8 G/L"),null);
});

test("Chặn một số định danh phổ biến trong mã, phiếu và ghi chú duyệt", () => {
  const api = recordOperations();
  const p = api.createProfile([],"PK-101");
  assert.throws(() => api.cleanId("PK-010203040506"));
  for (const line of ["Họ và tên: TEST","Địa chỉ: PLACEHOLDER","0901 234 567","test@sample.invalid","CCCD: 010203040506"]) {
    assert.equal(api.hasIdentifier(line),true,line);
    assert.throws(() => api.save(p,{...panel,text:panel.text+"\n"+line}),/định danh/);
  }
  const visit = api.save(p,{...panel, submit:true});
  assert.throws(() => api.transition(visit,"approve",{...reviewer,note:"test@sample.invalid"}),/định danh/);
  assert.equal(visit.status,"pending");
  assert.equal(api.hasIdentifier("HGB 14.6 g/dL"),false);
});
