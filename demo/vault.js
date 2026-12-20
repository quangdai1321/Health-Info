"use strict";

// One encrypted document per browser profile. A compare-and-swap inside one
// IndexedDB transaction prevents concurrent tabs from overwriting each other.
const RecordVault = (() => {
  const schema = "healthinfo-records-1";
  const utf8 = new TextEncoder();
  const params = {name:"PBKDF2", hash:"SHA-256", iterations:600000};
  const random = size => crypto.getRandomValues(new Uint8Array(size));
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
      const request = store.get("main");
      let result;
      request.onsuccess = () => {
        result = request.result;
        if (!replacement) return;
        if (result?.version !== expectedVersion) {
          reject(new Error(conflict));
          tx.abort();
          return;
        }
        store.put(replacement,"main");
      };
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(new Error("Không đọc hoặc ghi được kho. Kiểm tra dung lượng của trình duyệt."));
    });
  }

  async function derive(password, salt) {
    const material = await crypto.subtle.importKey("raw",utf8.encode(password),"PBKDF2",false,["deriveKey"]);
    return crypto.subtle.deriveKey({...params,salt},material,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
  }

  async function seal(data, key, salt) {
    const iv = random(12);
    const version = crypto.randomUUID();
    const cipher = await crypto.subtle.encrypt(
      {name:"AES-GCM",iv,additionalData:utf8.encode(schema + version)}, key,
      utf8.encode(JSON.stringify(data)));
    return {schema,version,iv,salt,cipher};
  }

  async function open(password, create) {
    const record = await readOrReplace();
    if (create && record) throw new Error("Kho đã tồn tại. Hãy mở bằng mật khẩu đã tạo.");
    if (!create && !record) throw new Error("Không tìm thấy kho trên trình duyệt này.");
    if (create && password.trim().length < 10) throw new Error("Mật khẩu cần ít nhất 10 ký tự.");
    const salt = record?.salt || random(16);
    const key = await derive(password,salt);
    if (create) {
      const fresh = await seal([],key,salt);
      await readOrReplace(fresh,undefined);
      session = {key,salt,version:fresh.version};
      return [];
    }
    try {
      const plain = await crypto.subtle.decrypt(
        {name:"AES-GCM",iv:record.iv,additionalData:utf8.encode(schema + record.version)},key,record.cipher);
      const data = JSON.parse(new TextDecoder().decode(plain));
      if (!Array.isArray(data)) throw new Error();
      session = {key,salt,version:record.version};
      return data;
    } catch {
      throw new Error("Mật khẩu không đúng hoặc dữ liệu không đọc được.");
    }
  }

  async function save(data) {
    const active = session;
    if (!active) throw new Error("Kho đã khóa.");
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

  return { open, save, current, exists: async () => !!(await readOrReplace()),
    unlocked: () => !!session, lock: () => { session = null; } };
})();
