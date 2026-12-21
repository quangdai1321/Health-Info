"use strict";

// Pure record operations. Keep the original value, its normalized equivalent,
// and the rule snapshot together. Never recalculate an approved visit on load.
const Clinic = (() => {
  const labels = {draft:"Bản nháp", pending:"Chờ duyệt", returned:"Cần sửa", approved:"Đã duyệt"};
  const actions = {create:"Tạo phiếu", edit:"Lưu bản sửa", send:"Chuyển duyệt", approve:"Duyệt phiếu", reject:"Yêu cầu sửa", revoke:"Thu hồi duyệt"};
  const today = () => {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0,10);
  };

  // A guardrail for common pasted identifiers, not an anonymization guarantee.
  function hasIdentifier(text) {
    if (/\S+@\S+\.\S+|\d{9,}/.test(text)) return true;
    const normalized = chuan(text);
    return /^(?:ho (?:va )?ten|ten (?:benh nhan|nguoi benh)|dia chi|ngay sinh|nam sinh|ma (?:benh nhan|bn|nguoi benh)|(?:so )?(?:cccd|cmnd|bhyt|dien thoai)|sdt|phone|patient (?:id|name)|dob|email)\s*[:=]?\s+\S|^(?:ho ten|ma bn|cccd|cmnd|sdt|email|dia chi|ngay sinh):/.test(normalized)
      || /(?:^|\D)(?:\+84|0)[ .-]?[35789](?:[ .-]?\d){8}(?:$|\D)/.test(normalized);
  }

  function cleanId(input) {
    const code = input.trim().toUpperCase();
    if (hasIdentifier(code)) throw new Error("Mã không được chứa số điện thoại hoặc giấy tờ cá nhân.");
    if (!/^[A-Z][A-Z0-9_-]{2,23}$/.test(code)) {
      throw new Error("Dùng mã 3–24 ký tự, bắt đầu bằng chữ cái A–Z. Có thể thêm số, dấu gạch ngang và gạch dưới.");
    }
    return code;
  }

  function createProfile(store, input) {
    const code = cleanId(input);
    if (store.some(p => p.code === code)) throw new Error("Mã hồ sơ đã tồn tại.");
    const profile = {code, visits:[]};
    store.unshift(profile);
    return profile;
  }

  function parse(text, config = {}) {
    if (text.split("\n").some(hasIdentifier)) throw new Error("Xóa thông tin định danh trước khi lưu.");
    if (typeof Lab !== "undefined" && (config.force || Lab.extended(text))) {
      const {items,errors} = Lab.parse(text,config);
      if (errors.length) throw new Error(errors[0]);
      if (!items.length) throw new Error("Nhập ít nhất một chỉ số hợp lệ.");
      if (!config.confirmed && items.some(k => k.ref)) throw new Error("Cần xác nhận khoảng tham chiếu trước khi lưu.");
      return {items,level:"multi"};
    }
    const {nhan, tuChoi} = tang1(text);
    if (tuChoi.length) throw new Error(`Cần sửa ${tuChoi.length} dòng chưa nhận diện được trước khi lưu.`);
    if (!nhan.length) throw new Error("Nhập ít nhất một chỉ số hợp lệ.");
    if (new Set(nhan.map(k => k.code)).size !== nhan.length) throw new Error("Chỉ giữ một kết quả cho mỗi mã chỉ số.");
    if (nhan.some(k => k.gt < 0 || !Number.isFinite(k.gt))) throw new Error("Kiểm tra giá trị âm hoặc ngoài giới hạn số.");
    const result = tang2(nhan);
    const explanation = banMau(result);
    return {
      items: result.ket.map(({code, ten, goc, gt, dv, thap, cao, muc, chieu}, i) => ({
        code, ten, goc, gt: Number(gt.toPrecision(12)), dv, thap, cao, muc, chieu,
        sentence: explanation.items[i].explanation
      })),
      level: result.nhanPhieu
    };
  }

  // Allow an in-memory trial on a LAN preview without randomUUID support.
  // The encrypted vault still requires a secure context.
  const visitId = () => crypto.randomUUID?.() ||
    Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2,"0")).join("");

  function save(profile, {id, date, text, rule, submit = false, ai = null, config = {}}, at = new Date().toISOString()) {
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0,10) !== date || date > today()) {
      throw new Error("Chọn ngày xét nghiệm hợp lệ đến hôm nay.");
    }
    const old = id && profile.visits.find(v => v.id === id);
    if (id && !old) throw new Error("Không tìm thấy phiếu cần sửa.");
    if (old && !["draft","returned"].includes(old.status)) throw new Error("Phiếu đang chờ hoặc đã duyệt không thể sửa trực tiếp.");
    const { items, level } = parse(text,config);
    const same = data => JSON.stringify(data.map(i => [i.code,i.qual ?? i.gt,i.dv]).sort());
    if (profile.visits.some(v => v.id !== id && v.date === date && same(v.items) === same(items))) {
      throw new Error("Hồ sơ đã có phiếu trùng ngày và trùng số đo.");
    }
    let source = level === "multi" ? "Phiếu đa nhóm" : "Mẫu theo luật";
    if (level === "multi" && ai) throw new Error("Chỉ dùng AI với công thức máu theo bộ luật nghiên cứu.");
    if (ai) {
      const expected = tang2(tang1(text).nhan);
      const answer = structuredClone(ai.out);
      chuanHoaPhanHoi(answer);
      if (!tang4(answer,expected).dat) throw new Error("Diễn giải AI chưa qua kiểm tra. Hãy dùng mẫu theo luật.");
      for (const k of items) k.sentence = answer.items.find(i => i.code === k.code).explanation;
      source = "AI · " + ai.model;
    }
    const before = old ? snapshot(old) : null;
    const visit = old || {id:visitId(), history:[], revision:0};
    Object.assign(visit, {date, items, level, source, rule, status:"draft",
      revision:visit.revision + 1, closing:ai?.out.closing || "", decision:null});
    visit.history.push({action:old ? "edit" : "create", at, revision:visit.revision, before});
    if (!old) profile.visits.unshift(visit);
    if (submit) transition(visit, "send", {}, at);
    return visit;
  }

  function snapshot({id, date, revision, source, items, level, rule, closing, status, decision}) {
    return structuredClone({id, date, revision, source, items, level, rule, closing, status, decision});
  }

  const routes = {draft:{send:"pending"},pending:{approve:"approved",reject:"returned"},
    approved:{revoke:"returned"},returned:{}};
  function transition(visit, action, input = {}, at = new Date().toISOString()) {
    const from = routes[visit.status];
    if (!from || !Object.hasOwn(from, action)) throw new Error("Trạng thái phiếu đã thay đổi. Hãy kiểm tra lại.");
    const event = {action, at, revision:visit.revision};
    if (action !== "send") {
      event.reviewer = cleanId(input.reviewer || "");
      const note = (input.note || "").trim();
      if (note.split("\n").some(hasIdentifier)) throw new Error("Không ghi thông tin định danh trong ghi chú.");
      if (note.length > 600) throw new Error("Ghi chú tối đa 600 ký tự.");
      if (action === "approve" && input.checked !== true) throw new Error("Cần xác nhận đã đối chiếu với phiếu gốc.");
      if (action !== "approve" && !note) throw new Error("Ghi rõ lý do cần sửa hoặc thu hồi.");
      event.note = note;
    }
    visit.status = from[action];
    visit.decision = action === "send" ? null : event;
    visit.history.push(event);
  }

  function printable(visit) {
    return !!visit && visit.status === "approved" && visit.decision?.action === "approve" &&
      visit.decision.revision === visit.revision;
  }

  function series(profile, code, approvedOnly) {
    return profile.visits
      .filter(v => !approvedOnly || printable(v))
      .map(v => ({ visit:v, item:v.items.find(k => k.code === code) }))
      .filter(p => p.item && Number.isFinite(p.item.gt))
      .sort((a,b) => a.visit.date.localeCompare(b.visit.date) ||
        a.visit.history[0].at.localeCompare(b.visit.history[0].at));
  }
  return {labels, actions, hasIdentifier, today, cleanId, createProfile, parse, save, transition, printable, series};
})();
