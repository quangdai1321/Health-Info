// This module is only loaded by the loopback service. Nothing in it runs on Vercel.
import {DatabaseSync} from "node:sqlite";
import {randomUUID, randomBytes, scryptSync, createCipheriv, createDecipheriv, timingSafeEqual,
  createHash} from "node:crypto";

const rand = n => randomBytes(n).toString("base64url");
const digest = text => createHash("sha256").update(text).digest();
const derive = (password, salt) => scryptSync(password, salt, 32,
  {N:131072, r:8, p:1, maxmem:192 * 1024 * 1024});
const context = Buffer.from("HealthInfo:mini:1");
export class Failure extends Error {
  constructor(status, text) { super(text); this.status = status; }
}
function check(ok, text = "Dữ liệu chưa hợp lệ.", status = 400) {
  if (!ok) throw new Failure(status,text);
}
function permit(ok) {
  check(ok, "Tài khoản chưa được cấp quyền thực hiện thao tác này.", 403);
}

function encrypt(key, state) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(context);
  const bytes = Buffer.concat([cipher.update(JSON.stringify(state),"utf8"),cipher.final()]);
  return Buffer.concat([iv,cipher.getAuthTag(),bytes]);
}
function decrypt(key, payload) {
  const decipher = createDecipheriv("aes-256-gcm",key,payload.subarray(0,12));
  decipher.setAAD(context);
  decipher.setAuthTag(payload.subarray(12,28));
  return JSON.parse(Buffer.concat([decipher.update(payload.subarray(28)),decipher.final()]).toString());
}

// One small, authenticated document. Check the on-disk revision on every write,
// including audited reads. A second server must never overwrite a newer copy.
export function clinic(file, {Lab, Clinic}, clock = Date.now) {
  const db = new DatabaseSync(file);
  db.exec("PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS vault(id INTEGER PRIMARY KEY CHECK(id=1), salt BLOB NOT NULL, rev INTEGER NOT NULL, data BLOB NOT NULL)");
  const load = () => db.prepare("SELECT * FROM vault WHERE id=1").get();
  const meta = db.prepare("SELECT rev, salt FROM vault WHERE id=1").get();
  let revision = meta?.rev ?? 0, salt = meta?.salt ?? randomBytes(16);
  let bootstrap = revision ? "" : rand(18);
  let key, data, session, lastActive = 0;
  const failures = [], pairingFailures = [];
  const now = () => new Date(clock()).toISOString();
  const stage = () => !revision ? "setup" : key ? "ready" : "locked";
  function seal() {
    key?.fill(0);
    key = data = session = undefined;
  }
  // Replace salt and encrypted contents together so rotation has a single
  // commit point. Never change the in-memory salt before that write succeeds.
  function save(next, writeKey = key, writeSalt = salt) {
    try {
      const payload = encrypt(writeKey,next);
      const result = revision
        ? db.prepare("UPDATE vault SET data=?,salt=?,rev=rev+1 WHERE id=1 AND rev=?").run(payload,writeSalt,revision)
        : db.prepare("INSERT OR IGNORE INTO vault VALUES(1,?,1,?)").run(writeSalt,payload);
      check(result.changes === 1,"Kho đã thay đổi. Dừng và mở lại dịch vụ.",409);
      salt = writeSalt;
      revision++;
      data = next;
    } catch (e) {
      seal();
      throw e;
    }
  }
  // Deliberately closed event vocabulary. No request bodies, measurements,
  // reasons, credentials, submitted account strings or user-supplied labels.
  function audit(state, actor, event, ref = "") {
    state.events.push({at:now(),actor,event,ref});
  }
  function tick() {
    if (session && clock() - session.active >= 300000) {
      const actor = session.id;
      session = undefined;
      audit(data,actor,"timeout");
      save(data);
    }
    if (key && clock() - lastActive >= 1800000) seal();
  }
  function limitAttempts(attempts = failures) {
    while (attempts.length && clock()-attempts[0] >= 60000) attempts.shift();
    check(attempts.length < 5,"Tạm dừng xác thực. Thử lại sau một phút.",429);
  }
  function newPassword(password) {
    check(typeof password === "string" && password.length <= 128 && password.trim().length >= 15,
      "Chọn mật khẩu riêng từ 15 đến 128 ký tự.");
  }
  function login(body) {
    limitAttempts();
    const {id,password,code} = body;
    check(typeof id === "string" && id.length <= 20 && typeof password === "string" && password.length <= 128);
    const fail = () => {
      failures.push(clock());
      if (key) { audit(data,"—","failed"); save(data); }
      throw new Failure(401,"Kiểm tra mã, mật khẩu hoặc trạng thái tài khoản.");
    };
    let event = "login";
    if (!revision) {
      if (id !== "QTV" || code !== bootstrap) fail();
      newPassword(password);
      key = derive(password,salt);
      data = {users:[{id,role:"admin",enabled:true}],cases:[],events:[]};
      event = "setup";
    } else if (id === "QTV") {
      const candidate = derive(password,salt);
      if (key) {
        const matches = timingSafeEqual(candidate,key);
        candidate.fill(0);
        if (!matches) fail();
      } else {
        const record = load();
        check(record?.rev === revision,"Kho đã thay đổi. Dừng và mở lại dịch vụ.",409);
        try { data = decrypt(candidate,record.data); }
        catch { candidate.fill(0); fail(); }
        key = candidate;
      }
    } else {
      if (!key) fail();
      const user = data.users.find(u => u.id === id && u.enabled);
      if (code) {
        if (!user?.invite || user.until <= clock() || typeof code !== "string" ||
            !timingSafeEqual(digest(code),Buffer.from(user.invite,"hex"))) fail();
        newPassword(password);
        user.salt = rand(16);
        user.hash = derive(password,user.salt).toString("hex");
        delete user.invite;
        delete user.until;
        event = "activate";
      } else {
        const candidate = derive(password,user?.salt ?? salt);
        const matches = user?.hash && timingSafeEqual(candidate,Buffer.from(user.hash,"hex"));
        candidate.fill(0);
        if (!matches) fail();
      }
    }
    if (session) audit(data,session.id,"replaced");
    audit(data,id,event);
    save(data);
    bootstrap = "";
    lastActive = clock();
    session = {id,token:rand(32),active:lastActive};
    return {id,role:data.users.find(u => u.id === id).role,token:session.token};
  }
  function profileField(value,limit) {
    check(typeof value === "string" && value.length <= limit,"Kiểm tra độ dài tên hiển thị và tên cơ sở.");
    const clean = value.normalize("NFC").trim().replace(/ +/g," ");
    check(!clean || (/^[\p{L}\p{M}\p{N} .,'’()&–-]+$/u.test(clean) &&
      /\p{L}/u.test(clean) && !Clinic.hasIdentifier(clean)),
      "Chỉ dùng tên giả lập. Bỏ thông tin định danh và ký tự đặc biệt.");
    return clean;
  }
  function rotatePassword(next,user,{currentPassword,password,confirmPassword}) {
    permit(user.role === "admin" && user.id === "QTV");
    limitAttempts();
    check(typeof currentPassword === "string" && currentPassword.length > 0 && currentPassword.length <= 128,
      "Nhập mật khẩu hiện tại.");
    newPassword(password);
    check(password === confirmPassword,"Mật khẩu mới nhập lại chưa khớp.");
    const candidate = derive(currentPassword,salt);
    const valid = timingSafeEqual(candidate,key);
    candidate.fill(0);
    if (!valid) {
      failures.push(clock());
      audit(next,user.id,"reauthFailed");
      save(next);
      throw new Failure(400,"Mật khẩu hiện tại chưa đúng.");
    }
    check(password !== currentPassword,"Mật khẩu mới phải khác mật khẩu hiện tại.");
    const freshSalt = randomBytes(16);
    const freshKey = derive(password,freshSalt);
    try {
      audit(next,user.id,"passwordChanged");
      save(next,freshKey,freshSalt);
      seal();
      return {stage:"locked"};
    } finally {
      freshKey.fill(0);
    }
  }
  const summary = ({id,owner,reviewer,at,status,version,patientId,date}) =>
    ({id,owner,reviewer,at,status,version,patientId,date});
  function rows(body) {
    check(body.confirmed === true,"Hãy đối chiếu từng dòng với phiếu giả lập.");
    const {text} = body;
    check(typeof text === "string" && text.length <= 16000 &&
      text.split("\n").every(line => line.length <= 180 && !Clinic.hasIdentifier(line)),
      "Chỉ nhập số đo giả lập. Loại bỏ dòng định danh hoặc quá dài.");
    const parsed = Lab.parse(text,{confirmed:true});
    check(!parsed.errors.length,parsed.errors[0]);
    check(parsed.items.length > 0 && parsed.items.length <= 200,"Nhập từ 1 đến 200 chỉ số.");
    // Store only parsed values, never the original clipboard or free text.
    return parsed.items.map(({code,ten,goc,ref,chieu,gt,dv,qual,thap,cao}) => ({
      code,name:ten,value:goc,range:ref?.text || "",result:Lab.status[chieu],
      measure:{code,name:ten,gt,dv,qual:qual ?? "",low:thap ?? null,high:cao ?? null,ref:ref?.text || "",state:chieu}
    }));
  }

  function sampleDate(input, fallback) {
    const date = input ?? fallback;
    check(typeof date === "string" && /^\d{4}-\d\d-\d\d$/.test(date) && Number.isFinite(Date.parse(date)) &&
      new Date(date).toISOString().slice(0,10) === date && date <= Clinic.today(),
      "Chọn ngày xét nghiệm hợp lệ, không sau hôm nay.");
    return date;
  }

  // A patient authorizes one attachment. No patient directory or invitation
  // secrets are returned to intake. Consume the grant in the same write as the case.
  function attach(next,c,body) {
    check(body.verifiedPatient === true,"Cần xác nhận đã đối chiếu người nhận.");
    limitAttempts(pairingFailures);
    const account = next.users.find(u => u.id === body.patientId && u.role === "patient" && u.enabled && u.hash);
    const grant = account?.grant;
    if (!grant || grant.until <= clock() || typeof body.pairCode !== "string" ||
        !timingSafeEqual(digest(body.pairCode),Buffer.from(grant.hash,"hex"))) {
      pairingFailures.push(clock());
      throw new Failure(400,"Kiểm tra tài khoản BN và mã nhận phiếu. Mỗi mã chỉ dùng một lần trong 10 phút.");
    }
    delete account.grant;
    c.patientId = account.id;
    c.patientRef = randomUUID();
    c.consent.linkedAt = now();
  }

  // Pre-4.6 cases have only display strings. Reject a conversion if the original
  // codes, units, readings or reference snapshot cannot be preserved verbatim.
  function restoreMeasures(c) {
    if (c.items.every(k => k.measure)) return;
    const lines = c.items.map(k => k.code+" "+k.value+(k.range ? " ["+k.range+"]" : ""));
    const restored = rows({confirmed:true,text:lines.join("\n")});
    check(restored.length === c.items.length && restored.every((k,i) =>
      ["code","value","range","result"].every(field => k[field] === c.items[i][field])),
      "Không thể liên kết phiếu cũ mà vẫn giữ đúng dữ liệu. Hãy đối chiếu lại phiếu gốc.");
    c.items = restored;
  }
  function patientAction(next,user,body,log) {
    const account = next.users.find(u => u.id === user.id);
    const visible = next.cases.filter(c => c.patientId === user.id && c.status === "approved" &&
      c.patientRef && c.decision?.at && !c.consent.withdrawnAt);
    const history = visible.map(c => ({id:c.patientRef,date:c.date,items:c.items.map(k => k.measure)}))
      .sort((a,b) => b.date.localeCompare(a.date));
    if (body.action === "home") {
      log("home");
      return {history,grantUntil:account.grant?.until > clock() ? account.grant.until : null};
    }
    if (body.action === "view") {
      const c = visible.find(v => v.patientRef === body.ref);
      permit(c);
      log("view",c.id);
      return {id:c.patientRef,date:c.date,items:c.items.map(({code,name,value,range,result}) =>
        ({code,name,value,range,result}))};
    }
    if (body.action === "pair") {
      check(body.confirmed === true,"Xác nhận cấp mã nhận một phiếu.");
      const code = randomBytes(8).toString("hex").toUpperCase();
      account.grant = {hash:digest(code).toString("hex"),until:clock()+600000};
      log("pair");
      return {code,until:account.grant.until};
    }
    if (body.action === "cancelPair") {
      delete account.grant;
      log("cancelPair");
      return {};
    }
    if (body.action === "exportHistory") {
      check(body.confirmed === true,"Cần xác nhận tải lịch sử.");
      log("exportHistory");
      return {link:account.link,at:clock(),visits:history.map(v => ({
        id:v.id,date:v.date,items:v.items.map(({code,gt,dv,qual,low,high,ref,state}) =>
          ({code,gt,dv,qual,low,high,ref,state}))
      }))};
    }
    permit(false);
  }

  function command(next,user,body) {
    const {id,role} = user;
    const {action,ref} = body;
    const admin = role === "admin", intake = role === "intake";
    const log = (event,target) => audit(next,id,event,target);
    if (action === "logout" || action === "seal") {
      if (action === "seal") permit(admin);
      log(action);
      return {};
    }
    if (role === "patient") return patientAction(next,user,body,log);
    if (action === "updateProfile") {
      permit(admin && id === "QTV");
      const account = next.users.find(u => u.id === id);
      account.profile = {
        displayName:profileField(body.displayName,48),
        facility:profileField(body.facility,72)
      };
      log("profileUpdated");
      return {};
    }
    if (action === "home") {
      log("home");
      if (admin) return {
        profile:{
          displayName:user.profile?.displayName ?? "",
          facility:user.profile?.facility ?? "",
          createdAt:next.events.find(e => e.actor === id && e.event === "setup")?.at,
          lastLogin:next.events.findLast(e => e.actor === id && ["login","setup"].includes(e.event))?.at,
          passwordChanged:next.events.findLast(e => e.actor === id && e.event === "passwordChanged")?.at
        },
        users:next.users.slice(1).map(u => ({id:u.id,role:u.role,enabled:u.enabled,
          active:!!u.hash,expired:u.until <= clock()})),
        events:next.events.slice(-100).reverse()
      };
      const cases = next.cases.filter(c => c.status !== "withdrawn" &&
        (intake ? c.owner === id : c.reviewer === id)).map(summary);
      const reviewers = intake ? next.users.filter(u => u.role === "review" && u.enabled && u.hash).map(u => u.id) : [];
      return {cases,reviewers};
    }
    if (action === "invite" || action === "renew" || action === "toggle") {
      permit(admin);
      let staff;
      if (action === "invite") {
        check(["intake","review","patient"].includes(body.role));
        if (body.role === "patient") check(body.verified === true,"QTV cần xác nhận đã đối chiếu người nhận giả lập.");
        const prefix = {intake:"NV",review:"BS",patient:"BN"}[body.role];
        staff = {id:prefix+"-"+String(next.users.length).padStart(3,"0"),role:body.role,enabled:true};
        if (staff.role === "patient") {
          staff.link = randomUUID();
          staff.verifiedAt = now();
          log("verified",staff.id);
        }
        next.users.push(staff);
      } else {
        staff = next.users.find(u => u.id === ref && u.role !== "admin");
        permit(staff);
      }
      if (action === "toggle") {
        check(typeof body.enabled === "boolean" && staff.enabled !== body.enabled);
        staff.enabled = body.enabled;
        delete staff.grant;
        delete staff.invite;
        delete staff.until;
        log(staff.enabled ? "enable" : "disable",staff.id);
        return {};
      }
      permit(staff.enabled && !staff.hash);
      const code = rand(18);
      staff.invite = digest(code).toString("hex");
      staff.until = clock() + 600000;
      log(action,staff.id);
      return {code,id:staff.id};
    }
    permit(intake || role === "review");
    if (action === "create") {
      permit(intake);
      check(body.consent === true,"Cần ghi nhận sự đồng ý mô phỏng trước khi lưu.");
      check(next.users.some(u => u.role === "review" && u.enabled && u.hash && u.id === body.reviewer),
        "Chọn tài khoản duyệt đã kích hoạt.");
      const c = {id:"XN-"+randomBytes(8).toString("hex").toUpperCase(),owner:id,
        reviewer:body.reviewer,at:now(),status:"pending",version:1,items:rows(body),
        consent:{by:id,at:now(),purpose:"review-v1"}};
      c.date = sampleDate(body.date,Clinic.today());
      if (body.patientId || body.pairCode || body.verifiedPatient) {
        attach(next,c,body);
        log("link",c.id);
      }
      next.cases.unshift(c);
      log("consent",c.id);
      log("create",c.id);
      return summary(c);
    }
    const c = next.cases.find(c => c.id === ref);
    permit(c && c.status !== "withdrawn" && (intake ? c.owner === id : c.reviewer === id));
    if (action === "view") {
      log("view",c.id);
      return {...summary(c),items:c.items,consent:c.consent,reason:c.reason,decision:c.decision};
    }
    check(c.version === body.version,"Phiếu đã thay đổi. Tải lại trước khi tiếp tục.",409);
    switch (action) {
      case "link":
        permit(intake && !c.patientId);
        restoreMeasures(c);
        c.date = sampleDate(body.date,c.date || c.at.slice(0,10));
        attach(next,c,body);
        if (c.status === "approved") {
          c.status = "pending";
          delete c.decision;
        }
        break;
      case "unlink":
        permit(intake && c.patientId);
        check(body.confirmed === true,"Xác nhận ngắt liên kết.");
        delete c.patientId;
        delete c.patientRef;
        delete c.consent.linkedAt;
        break;
      case "withdraw":
        permit(intake);
        check(body.confirmed === true,"Cần xác nhận rút lại sự đồng ý mô phỏng.");
        c.status = "withdrawn";
        c.consent.withdrawnAt = now();
        // Synthetic workflow only. Discard the measurement payload on withdrawal.
        delete c.patientId;
        delete c.patientRef;
        delete c.items;
        delete c.decision;
        delete c.reason;
        break;
      case "resubmit":
        permit(intake && c.status === "returned");
        c.items = rows(body);
        c.status = "pending";
        delete c.reason;
        delete c.decision;
        break;
      case "approve":
      case "return":
        permit(!intake && c.status === "pending");
        if (action === "approve") {
          check(body.confirmed === true,"Hãy xác nhận đối chiếu phiếu.");
          if (c.patientId) {
            check(body.recipient === c.patientId,"Nhập lại đúng mã BN để xác nhận người nhận.");
            check(next.users.some(u => u.id === c.patientId && u.role === "patient" && u.enabled && u.hash),
              "Tài khoản nhận đã khóa. Hãy trả lại phiếu để kiểm tra.");
          }
          c.status = "approved";
        } else {
          check(["value","unit","range"].includes(body.reason),"Chọn mục cần kiểm tra lại.");
          c.reason = body.reason;
          c.status = "returned";
        }
        c.decision = {by:id,at:now()};
        break;
      default: throw new Failure(403,"Thao tác chưa được cấp quyền.");
    }
    c.version++;
    log(action,c.id);
    return summary(c);
  }

  function run(body, token) {
    tick();
    check(body && typeof body === "object" && !Array.isArray(body));
    if (body.action === "stage") return {stage:stage()};
    if (body.action === "login") return login(body);
    check(session && typeof token === "string" && token === session.token,"Phiên đã khóa. Hãy đăng nhập lại.",401);
    const user = data.users.find(u => u.enabled && u.id === session.id);
    permit(user);
    // Polls do not renew the session, refresh the vault or record a view.
    if (body.action === "session") return {live:true};
    const next = structuredClone(data);
    let result;
    try {
      if (body.action === "changePassword") return rotatePassword(next,user,body);
      result = command(next,user,body);
    }
    catch (error) {
      if (error.status === 403) { audit(data,user.id,"denied"); save(data); }
      throw error;
    }
    save(next);
    session.active = lastActive = clock();
    if (body.action === "logout") session = undefined;
    if (body.action === "seal") seal();
    return result;
  }
  return {run, tick, bootstrap:() => bootstrap, close() { seal(); db.close(); }};
}
