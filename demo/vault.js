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

// Keep the original schema, slot and authenticated context for existing clinic vaults.
function createVault(schema, slot, validate = Array.isArray) {
  const {random,utf8,derive} = VaultCodec;
  const context = slot === "main" ? schema : schema + "/" + slot + "/";
  let db, session;
  const conflict = "Kho đã đổi ở thẻ khác. Hãy khóa và mở lại để nhận phiên bản mới.";

  async function connect() {
    if (!globalThis.indexedDB || !globalThis.crypto?.subtle) throw new Error("Mở trang bằng HTTPS hoặc localhost và cho phép lưu trữ.");
    if (!db) db = await new Promise((resolve,reject) => {
      const request = indexedDB.open(schema,1);
      request.onupgradeneeded = () => request.result.createObjectStore("vault");
      request.onsuccess = () => {
        request.result.onversionchange = () => { db?.close(); db = null; };
        resolve(request.result);
      };
      request.onerror = () => reject(new Error("Trình duyệt chưa cho phép dùng kho trên máy."));
    });
    return db;
  }

  async function readOrReplace(replacement, expectedVersion) {
    const database = await connect();
    return new Promise((resolve,reject) => {
      const tx = database.transaction("vault", replacement ? "readwrite" : "readonly");
      const store = tx.objectStore("vault");
      const request = store.get(slot);
      let result;
      request.onsuccess = () => {
        result = request.result;
        if (!replacement) return;
        if (result?.version !== expectedVersion) {
          reject(new Error(conflict));
          tx.abort();
          return;
        }
        if (replacement === "delete") store.delete(slot);
        else store.put(replacement,slot);
      };
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(new Error("Không đọc hoặc ghi được kho. Kiểm tra dung lượng của trình duyệt."));
    });
  }

  async function seal(data, key, salt) {
    const iv = random(12);
    const version = crypto.randomUUID();
    const cipher = await crypto.subtle.encrypt(
      {name:"AES-GCM",iv,additionalData:utf8.encode(context + version)}, key,
      utf8.encode(JSON.stringify(data)));
    return {schema,version,iv,salt,cipher};
  }

  async function open(password, create, initial = []) {
    const record = await readOrReplace();
    if (create && record) throw new Error("Kho đã tồn tại. Hãy mở bằng mật khẩu đã tạo.");
    if (!create && !record) throw new Error("Không tìm thấy kho trên trình duyệt này.");
    if (create && password.trim().length < 14) throw new Error("Mật khẩu cần ít nhất 14 ký tự.");
    const salt = record?.salt || random(16);
    const key = await derive(password,salt);
    if (create) {
      if (!validate(initial)) throw new Error("Dữ liệu khởi tạo không hợp lệ.");
      const fresh = await seal(initial,key,salt);
      await readOrReplace(fresh,undefined);
      session = {key,salt,version:fresh.version};
      return initial;
    }
    try {
      const plain = await crypto.subtle.decrypt(
        {name:"AES-GCM",iv:record.iv,additionalData:utf8.encode(context + record.version)},key,record.cipher);
      const data = JSON.parse(new TextDecoder().decode(plain));
      if (!validate(data)) throw new Error();
      session = {key,salt,version:record.version};
      return data;
    } catch {
      throw new Error("Mật khẩu không đúng hoặc dữ liệu không đọc được.");
    }
  }

  async function save(data) {
    const active = session;
    if (!active) throw new Error("Kho đã khóa.");
    if (!validate(data)) throw new Error("Dữ liệu không hợp lệ.");
    const next = await seal(data,active.key,active.salt);
    if (session !== active) throw new Error("Kho đã khóa.");
    await readOrReplace(next,active.version);
    active.version = next.version;
  }

  async function current() {
    const record = await readOrReplace();
    if (!session || !record || session.version !== record.version) throw new Error(conflict);
    return record;
  }

  async function verify(password) {
    const active = session;
    const record = await current();
    const key = await derive(password,record.salt);
    try {
      await crypto.subtle.decrypt(
        {name:"AES-GCM",iv:record.iv,additionalData:utf8.encode(context + record.version)},key,record.cipher);
    } catch { throw new Error("Mật khẩu không đúng."); }
    if (!active || active !== session) throw new Error(conflict);
    return active.version;
  }

  async function erase(password) {
    const version = await verify(password);
    if (session?.version !== version) throw new Error(conflict);
    await readOrReplace("delete",version);
    session = null;
  }
  return { open, save, current, verify, erase, exists: async () => !!(await readOrReplace()),
    unlocked: () => !!session, lock: () => { session = null; db?.close(); db = null; } };
}
const RecordVault = createVault("healthinfo-records-1","main");
