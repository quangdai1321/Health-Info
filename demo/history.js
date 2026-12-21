"use strict";

// Personal files never include a directory, login, reviewer, draft, note or AI text.
// Unsealing a file proves possession of its secret, not a clinical signature.
const PersonalHistory = (() => {
  const {random,utf8,derive} = VaultCodec;
  const limit = 8 * 1024 * 1024;
  const uuid = x => typeof x === "string" && /^[a-f0-9-]{32,36}$/i.test(x);
  const short = x => typeof x === "string" && x.length <= 80;
  const date = x => typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x) &&
    Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0,10) === x;
  const distinct = (items,key) => new Set(items.map(i => i[key])).size === items.length;
  function validItem(k) {
    return !!k && Lab.byCode.has(k.code) && short(k.dv) && short(k.ref) &&
      [k.low,k.high].every(n => n === null || Number.isFinite(n)) &&
      Object.hasOwn(Lab.status,k.state) &&
      (k.gt === null ? k.state === "qual" && short(k.qual) && !!k.qual :
        k.state !== "qual" && Number.isFinite(k.gt) && !k.qual);
  }
  function validRows(rows) {
    return Array.isArray(rows) && rows.length <= 2000 && rows.every(v =>
      v && uuid(v.id) && date(v.date) && Array.isArray(v.items) && v.items.length > 0 &&
      v.items.length <= Lab.catalog.length && v.items.every(validItem) && distinct(v.items,"code")) && distinct(rows,"id");
  }
  const validReport = r => !!r && uuid(r.link) && Number.isSafeInteger(r.at) && r.at > 0 && validRows(r.visits);
  const valid = data => !!data && uuid(data.id) && validRows(data.own) &&
    (data.report === null || validReport(data.report)) && utf8.encode(JSON.stringify(data)).length < limit - 128;
  const fresh = () => ({id:crypto.randomUUID(),own:[],report:null});

  // Retain the measured value, normalized unit and original reference snapshot.
  function visit({id,date,items}) {
    return {id,date,items:items.map(k => ({
      code:k.code,gt:k.gt,dv:k.dv,qual:k.qual || "",
      low:k.thap ?? null,high:k.cao ?? null,
      ref:k.ref?.text ?? (Number.isFinite(k.thap) && Number.isFinite(k.cao) ? k.thap+"–"+k.cao : ""),
      state:({cao:"high",thap:"low",trong_khoang:"within"})[k.chieu] || k.chieu
    }))};
  }
  const snapshot = profile => ({
    link:profile.personalLink, at:Date.now(),
    visits:profile.visits.filter(Clinic.printable).map(visit)
  });
  const fileKey = () => Array.from(random(20),b => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
  const context = (kind,code) => utf8.encode("HealthInfo/1/"+kind+"/"+Clinic.cleanId(code));

  async function pack(kind,code,password,data) {
    if (!(kind === "report" ? validReport(data) : valid(data))) throw new Error("Kiểm tra lại lịch sử trước khi xuất.");
    const bytes = utf8.encode(JSON.stringify(data));
    if (bytes.length > limit - 128) throw new Error("Tệp quá lớn.");
    const salt = random(16), iv = random(12);
    const key = await derive(password,salt);
    const cipher = await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:context(kind,code)},key,bytes);
    return new Blob([salt,iv,cipher],{type:"application/octet-stream"});
  }
  async function unpack(kind,code,password,file) {
    if (!file || file.size > limit || file.size < 45) throw new Error("Chọn đúng tệp HealthInfo, tối đa 8 MB.");
    try {
      const data = new Uint8Array(await file.arrayBuffer());
      const key = await derive(password,data.subarray(0,16));
      const plain = await crypto.subtle.decrypt({name:"AES-GCM",iv:data.subarray(16,28),
        additionalData:context(kind,code)},key,data.subarray(28));
      const result = JSON.parse(new TextDecoder().decode(plain));
      if (!(kind === "report" ? validReport(result) : valid(result))) throw new Error();
      return result;
    } catch { throw new Error("Chưa mở được tệp. Kiểm tra loại tệp, mã và mật khẩu."); }
  }
  function download(blob,filename) {
    const a = document.createElement("a");
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url),15000);
  }
  async function account(name) {
    if (!crypto.subtle) throw new Error("Mở bằng HTTPS hoặc localhost để dùng tài khoản cá nhân.");
    const hash = await crypto.subtle.digest("SHA-256",utf8.encode(Clinic.cleanId(name)));
    const slot = Array.from(new Uint8Array(hash),b => b.toString(16).padStart(2,"0")).join("");
    return createVault("healthinfo-personal-1",slot,valid);
  }
  return {account,fresh,valid,visit,snapshot,fileKey,pack,unpack,download};
})();
