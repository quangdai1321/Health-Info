"use strict";

// Personal files never include a directory, login, reviewer, draft, note or AI text.
// Unsealing a file proves possession of its secret, not a clinical signature.
const PersonalHistory = (() => {
  const {utf8} = VaultCodec;
  const {limit,fileKey,download} = TransferFile;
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
  async function pack(kind,code,password,data) {
    if (!(kind === "report" ? validReport(data) : valid(data))) throw new Error("Kiểm tra lại lịch sử trước khi xuất.");
    return TransferFile.pack(kind,Clinic.cleanId(code),password,data);
  }
  async function unpack(kind,code,password,file) {
    const data = await TransferFile.unpack(kind,Clinic.cleanId(code),password,file);
    if (!(kind === "report" ? validReport(data) : valid(data))) throw new Error("Nội dung tệp không hợp lệ.");
    return data;
  }
  async function account(name) {
    if (!crypto.subtle) throw new Error("Mở bằng HTTPS hoặc localhost để dùng tài khoản cá nhân.");
    const hash = await crypto.subtle.digest("SHA-256",utf8.encode(Clinic.cleanId(name)));
    const slot = Array.from(new Uint8Array(hash),b => b.toString(16).padStart(2,"0")).join("");
    return createVault("healthinfo-personal-1",slot,valid);
  }
  return {account,fresh,valid,visit,snapshot,fileKey,pack,unpack,download};
})();
