"use strict";

// Shared browser primitives. Vaults and exported files bind different contexts.
const VaultCodec = (() => {
  const utf8 = new TextEncoder();
  const params = {name:"PBKDF2", hash:"SHA-256", iterations:600000};
  const random = size => crypto.getRandomValues(new Uint8Array(size));
  async function derive(password, salt) {
    const material = await crypto.subtle.importKey("raw",utf8.encode(password),"PBKDF2",false,["deriveKey"]);
    return crypto.subtle.deriveKey({...params,salt},material,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
  }

  return {random,utf8,derive};
})();

// Shared .hix / .hibak container. Callers validate the payload and normalize the code.
const TransferFile = (() => {
  const {random,utf8,derive} = VaultCodec;
  const limit = 8 * 1024 * 1024;
  const fileKey = () => Array.from(random(20),b => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
  const context = (kind,code) => utf8.encode("HealthInfo/1/"+kind+"/"+code);

  async function pack(kind,code,password,data) {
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
      return JSON.parse(new TextDecoder().decode(plain));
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
  return {limit,fileKey,pack,unpack,download};
})();
