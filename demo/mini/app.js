"use strict";

(() => {
  const $ = id => document.getElementById(id);
  const roles = {admin:"Quản trị",intake:"Nhập liệu",review:"Duyệt phiếu"};
  const states = {pending:"Chờ duyệt",approved:"Đã duyệt",returned:"Cần sửa"};
  const events = {
    setup:"Tạo kho",login:"Đăng nhập",failed:"Đăng nhập không thành công",activate:"Kích hoạt",logout:"Đăng xuất",
    timeout:"Hết phiên",replaced:"Đổi phiên",seal:"Khóa kho",invite:"Cấp lời mời",renew:"Cấp lại lời mời",
    disable:"Tạm khóa tài khoản",enable:"Mở lại tài khoản",denied:"Từ chối truy cập",home:"Xem danh sách",
    view:"Mở phiếu",create:"Chuyển phiếu",consent:"Ghi nhận đồng ý mô phỏng",withdraw:"Rút đồng ý mô phỏng",
    approve:"Duyệt",return:"Yêu cầu sửa",resubmit:"Sửa và gửi lại"
  };
  const reasons = {unit:"Đơn vị",value:"Giá trị",range:"Khoảng tham chiếu"};
  const time = value => new Date(value).toLocaleString("vi-VN");
  const esc = value => String(value).replaceAll("&","&amp;").replaceAll("<","&lt;")
    .replaceAll(">","&gt;").replaceAll('"',"&quot;");
  const badge = state => `<span class="pill ${state}">${states[state]}</span>`;
  const btn = (op,name,ref="",style="") =>
    `<button type="button" data-op="${op}" data-ref="${esc(ref)}" class="${style}">${name}</button>`;
  const sample = "GLU 5,2 mmol/L [4–6]\nAST 36 U/L [<40]\nHbA1c 5.6 %\nU-NIT Âm tính";
  const modal = $("modal");
  let me, list, visit, timer, epoch = 0, busy = false;

  function notice(text="",error=false) {
    $("notice").classList.toggle("bad",error);
    $("notice").textContent = text;
  }
  function close() {
    modal.close();
    visit = null;
    $("detail").replaceChildren();
    $("error").textContent = $("title").textContent = "";
  }
  function show(title,html) {
    $("title").textContent = title;
    $("detail").innerHTML = html;
    $("error").textContent = "";
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
  }
  function post(body,token,signal) {
    return fetch("/api",{method:"POST",mode:"same-origin",credentials:"omit",cache:"no-store",
      signal,redirect:"error",referrerPolicy:"no-referrer",keepalive:body.action === "logout",
      headers:{"Content-Type":"application/json",...(token ? {Authorization:"Bearer "+token} : {})},
      body:JSON.stringify(body)});
  }
  function revoke(token) {
    if (token) post({action:"logout"},token).catch(() => {});
  }
  function wipe() {
    ++epoch;
    clearTimeout(timer);
    close();
    me = list = null;
    $("screen").replaceChildren();
    $("logout").hidden = true;
    $("account").textContent = "Trạm nội bộ · V4.2";
    notice();
  }
  function leave() {
    revoke(me?.token);
    wipe();
    if (!document.hidden) location.reload();
  }
  // Drop a stale view even when another window replaced this session or the
  // operator stopped the service. This check must never keep a session open.
  async function verify() {
    const current = me;
    if (!current || document.hidden) return;
    try {
      const res = await post({action:"session"},current.token,AbortSignal.timeout(5000));
      if (!res.ok || !(await res.json()).live) throw new Error();
    } catch {
      if (me === current) {
        wipe();
        notice("Phiên đã đóng hoặc không kết nối được. Tải lại để đăng nhập.",true);
        $("screen").innerHTML = btn("reload","Tải lại trang");
      }
    }
  }
  setInterval(verify,10000);
  window.addEventListener("focus",verify);
  async function api(action,params={}) {
    const current = epoch;
    const res = await post({action,...params},me?.token);
    const out = await res.json();
    if (current !== epoch || document.hidden) {
      revoke(out.token);
      throw new Error();
    }
    if (!res.ok) {
      if (me && [401,409,500].includes(res.status)) { leave(); throw new Error(); }
      throw new Error(out.error);
    }
    if (me || out.token) {
      clearTimeout(timer);
      timer = setTimeout(leave,300000);
    }
    return out;
  }
  function login(stage,join=false) {
    const setup = stage === "setup", locked = stage === "locked", admin = setup || locked;
    const title = setup ? "Tạo kho tại máy" : locked ? "Mở kho tại máy" : join ? "Kích hoạt tài khoản" : "Đăng nhập";
    $("screen").innerHTML = `<div class="card login">
      <div class="intro">
        <svg viewBox="0 0 160 144" aria-hidden="true" fill="none">
          <circle cx="72" cy="72" r="69" stroke="#badbff" opacity=".25"/>
          <circle cx="72" cy="72" r="56" fill="#88b6ff" opacity=".17"/>
          <path d="M72 19Q94 35 116 36V73Q111 108 72 125Q33 108 28 73V36Q50 35 72 19Z" fill="#c3dfff" stroke="#fff" stroke-width="3"/>
          <rect x="49" y="60" width="46" height="38" rx="9" fill="#254ca4"/>
          <path d="M59 60V52a13 13 0 0 1 26 0V60" stroke="#254ca4" stroke-width="6"/>
          <circle cx="72" cy="76" r="5" fill="white"/><path d="M72 77V85" stroke="white" stroke-width="4"/>
          <circle cx="114" cy="100" r="19" fill="#0e9579" stroke="#e4fff7" stroke-width="3"/>
          <path d="m104 100 7 7 13-15" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <small class="eyebrow">PHÒNG KHÁM MINI</small>
        <h1>Trạm xét nghiệm</h1>
        <p>Mỗi người dùng một tài khoản. Chỉ mở những phiếu được giao và theo dõi từng lần truy cập trên máy này.</p>
        <small>200 chỉ số · 18 nhóm · Kho mã hóa tại máy</small>
      </div>
      <form id="login" autocomplete="off">
        <h2>${title}</h2>
        <p>${setup ? "Dùng mã một lần trong cửa sổ chạy dịch vụ. Giữ kỹ mật khẩu quản trị vì không có chức năng khôi phục." :
          locked ? "Quản trị viên mở kho trước, sau đó đăng xuất để nhân viên dùng tài khoản riêng." :
          join ? "Nhận mã riêng có hiệu lực 10 phút từ quản trị viên." : "Dùng mã do quản trị viên cấp. Mỗi lần đăng nhập sẽ thay thế phiên trước."}</p>
        <label>Mã tài khoản<input id="user" required maxlength="20" autocapitalize="characters" ${admin ? 'value="QTV" readonly' : 'placeholder="NV-001, BS-002 hoặc QTV"'}></label>
        ${setup || join ? '<label>Mã một lần<input id="invite" type="password" required autocomplete="off"></label>' : ""}
        <label>${setup || join ? "Đặt mật khẩu riêng" : "Mật khẩu"}<input id="password" type="password" required maxlength="128" minlength="15" placeholder="Tối thiểu 15 ký tự" autocomplete="off"></label>
        ${setup || join ? '<label>Nhập lại mật khẩu<input id="repeat" type="password" required autocomplete="off"></label>' : ""}
        <button class="primary">${title}</button>
        ${admin ? "" : btn(join ? "back" : "join",join ? "Đã có tài khoản" : "Tôi có mã kích hoạt")}
      </form></div>`;
  }

  function admin() {
    return `<section class="card stack">
      <div class="row"><h2>Tài khoản nhân viên</h2><div class="inline">
        ${btn("invite","Cấp quyền nhập liệu","intake")}${btn("invite","Cấp quyền duyệt","review","primary")}</div></div>
      <p>Quản trị viên quản lý tài khoản và xem nhật ký. Màn hình này không hiển thị các kết quả xét nghiệm.</p>
      <div>${list.users.map(u => `<div class="line row"><div><b>${u.id} · ${roles[u.role]}</b>
        <small>${!u.enabled ? "Đã khóa" : u.active ? "Đã kích hoạt" : u.expired ? "Mã đã hết hạn" : "Chờ kích hoạt"}</small></div>
        <div class="inline">${u.enabled && !u.active ? btn("renew","Cấp lại mã",u.id) : ""}
          ${btn(u.enabled ? "disable" : "enable",u.enabled ? "Tạm khóa" : "Mở lại",u.id)}</div></div>`).join("") ||
        '<p class="empty">Cấp một tài khoản nhập liệu và một tài khoản duyệt để bắt đầu.</p>'}</div>
      </section><section class="card stack"><h2>Nhật ký truy cập</h2>
      <small>100 sự kiện gần nhất · Giờ trên thiết bị · Không ghi giá trị xét nghiệm</small>
      <div class="table"><table><thead><tr><th>Thời gian</th><th>Tài khoản</th><th>Thao tác</th><th>Mã liên quan</th></tr></thead>
      <tbody>${list.events.map(e => `<tr><td>${time(e.at)}</td><td>${esc(e.actor)}</td><td>${events[e.event]}</td><td>${esc(e.ref)}</td></tr>`).join("")}</tbody></table></div></section>`;
  }
  function queue() {
    return `<div class="stats">${Object.entries(states).map(([s,label]) =>
      `<div class="card"><small>${label}</small><strong>${list.cases.filter(c => c.status === s).length}</strong></div>`).join("")}</div>
      <section class="card stack"><h2>Phiếu của tôi</h2>
      ${me.role === "intake" && !list.reviewers.length ? '<p class="tip">Cần một tài khoản duyệt đã kích hoạt để gửi phiếu.</p>' : ""}
      <div>${list.cases.map(c => `<div class="line row"><div><b>${c.id}</b>
        <small>${time(c.at)} · ${c.owner} → ${c.reviewer}</small></div>
        <div class="inline">${badge(c.status)}${btn("view","Xem phiếu",c.id)}</div></div>`).join("") ||
        '<p class="empty">Chưa có phiếu được phân công.</p>'}</div></section>`;
  }
  async function home(message) {
    list = await api("home");
    close();
    notice(message);
    $("account").textContent = me.id+" · "+roles[me.role];
    $("logout").hidden = false;
    const isAdmin = me.role === "admin";
    $("screen").innerHTML = `<div class="row panel"><div><div class="eyebrow">PHÒNG KHÁM MINI</div>
      <h1>${isAdmin ? "Quản lý truy cập" : me.role === "intake" ? "Nhập phiếu xét nghiệm" : "Duyệt phiếu xét nghiệm"}</h1></div>
      <div class="inline">${btn("refresh","Tải lại")}${isAdmin ? btn("seal","Khóa kho") :
        me.role === "intake" && list.reviewers.length ? btn("new","＋ Tạo phiếu","","primary") : ""}</div></div>
      ${isAdmin ? admin() : queue()}`;
  }
  function edit(c) {
    show(c ? "Sửa phiếu · "+c.id : "Tạo phiếu giả lập",`<form id="edit" autocomplete="off">
      ${c ? "" : `<label class="check"><input id="consent" type="checkbox" required>Tôi đã mô phỏng việc thông báo và nhận đồng ý lưu, đối chiếu và duyệt phiếu tại máy. Có thể rút lại trong chi tiết phiếu.</label>
      <label>Giao người duyệt<select id="reviewer" required><option value="">Chọn tài khoản</option>
      ${list.reviewers.map(r => `<option>${r}</option>`).join("")}</select></label>`}
      <label>Chỉ số · giá trị · đơn vị · [khoảng nếu có]<textarea id="values" rows="6" maxlength="16000" required placeholder="${sample}" ${c ? "" : "disabled"}></textarea></label>
      <div class="row"><small>Chỉ nhập số đo. Bỏ tên, số điện thoại và mã định danh.</small>${c ? "" : btn("sample","Điền ví dụ")}</div>
      <label class="check"><input type="checkbox" required id="confirmed">Tôi đã đối chiếu giá trị, đơn vị và khoảng tham chiếu với phiếu giả lập.</label>
      <button class="primary">${c ? "Gửi lại" : "Chuyển duyệt"}</button></form>`);
    if (c) $("values").value = c.items.map(k => k.code+" "+k.value+(k.range ? " ["+k.range+"]" : "")).join("\n");
    else $("consent").onchange = () => {
      $("values").disabled = !$("consent").checked;
      if ($("values").disabled) $("values").value = "";
      $("confirmed").checked = false;
    };
    $("values").oninput = () => { $("confirmed").checked = false; };
  }
  function view(c) {
    const intake = me.role === "intake";
    show("Phiếu "+c.id,`<div class="stack">
      <div class="row">${badge(c.status)}<small>${c.owner} → ${c.reviewer} · ${time(c.at)}</small></div>
      <div class="table"><table><thead><tr><th>Chỉ số</th><th>Giá trị</th><th>Tham chiếu</th><th>Đối chiếu</th></tr></thead>
      <tbody>${c.items.map(k => `<tr><td><b>${esc(k.code)}</b><small>${esc(k.name)}</small></td>
        <td>${esc(k.value)}</td><td>${esc(k.range || "—")}</td><td>${esc(k.result)}</td></tr>`).join("")}</tbody></table></div>
      <small>Đồng ý mô phỏng · ${c.consent.by} · ${time(c.consent.at)} · Lưu, đối chiếu và duyệt tại máy.</small>
      ${c.decision ? `<p>${c.decision.by} · ${time(c.decision.at)} · ${c.reason ? "Cần kiểm tra lại "+reasons[c.reason].toLowerCase() : "Đã duyệt mô phỏng"}</p>` : ""}
      ${intake ? `<div class="row">${btn("withdraw","Rút đồng ý",c.id,"danger")}${c.status === "returned" ? btn("edit","Sửa phiếu",c.id,"primary") : ""}</div>` :
      c.status === "pending" ? `<label class="check"><input type="checkbox" id="confirmed">Tôi đã kiểm tra dữ liệu và đơn vị với phiếu giả lập.</label>
      <div class="row"><div class="inline"><select id="reason" aria-label="Mục cần sửa"><option value="">Chọn mục cần sửa</option>
        ${Object.entries(reasons).map(([key,name]) => `<option value="${key}">${name}</option>`).join("")}</select>
        ${btn("return","Trả lại")}</div>${btn("approve","Duyệt phiếu","","primary")}</div>` : ""}
      </div>`);
  }
  const target = () => ({ref:visit.id,version:visit.version});
  async function operate(op,ref) {
    switch(op) {
      case "reload": return location.reload();
      case "login":
        if ($("repeat") && $("repeat").value !== $("password").value) throw new Error("Mật khẩu chưa khớp.");
        me = await api("login",{id:$("user").value.trim().toUpperCase(),password:$("password").value,code:$("invite")?.value.trim()});
        $("screen").replaceChildren();
        return home();
      case "back": case "join": return login("ready",op === "join");
      case "seal": await api("seal"); wipe(); return login("locked");
      case "refresh": return home();
      case "invite": case "renew": {
        const info = await api(op,op === "invite" ? {role:ref} : {ref});
        await home();
        return show("Kích hoạt · "+info.id,`<p>Chỉ đưa mã này cho người được phân công. Mã dùng một lần trong 10 phút.</p>
          <p class="tip"><code id="inviteCode">${esc(info.code)}</code></p><p>Đóng, đăng xuất và chọn <b>Tôi có mã kích hoạt</b>. Nhân viên tự đặt mật khẩu riêng.</p>`);
      }
      case "disable": case "enable":
        await api("toggle",{ref,enabled:op === "enable"});
        return home("Đã cập nhật quyền truy cập.");
      case "new": return edit();
      case "sample":
        if (!$("consent").checked) throw new Error("Ghi nhận đồng ý mô phỏng trước khi điền.");
        $("values").value = sample;
        $("confirmed").checked = false;
        return;
      case "view": visit = await api("view",{ref}); return view(visit);
      case "edit": return edit(visit);
      case "save":
        await api(visit ? "resubmit" : "create",{...(visit ? target() :
          {consent:$("consent").checked,reviewer:$("reviewer").value}),text:$("values").value,confirmed:$("confirmed").checked});
        return home("Đã chuyển phiếu cho người duyệt.");
      case "approve": case "return":
        await api(op,{...target(),confirmed:$("confirmed").checked,reason:$("reason").value});
        return home(op === "approve" ? "Đã duyệt phiếu." : "Đã trả lại phiếu để kiểm tra.");
      case "withdraw":
        if (!confirm("Rút đồng ý sẽ gỡ kết quả giả lập khỏi kho đang dùng và dừng truy cập. Nhật ký và mã phiếu được giữ lại. Tiếp tục?")) return;
        await api("withdraw",{...target(),confirmed:true});
        return home("Đã rút đồng ý mô phỏng và gỡ các số đo.");
    }
  }
  async function task(fn) {
    if (busy) return;
    busy = true;
    const current = epoch;
    notice();
    $("error").textContent = "";
    try { await fn(); }
    catch (error) {
      if (current !== epoch) return;
      const message = error instanceof TypeError ? "Không kết nối được. Mở dịch vụ và tải lại trang." : error.message;
      if (modal.open) $("error").textContent = message;
      else notice(message,true);
    } finally { busy = false; }
  }
  document.addEventListener("submit",event => {
    event.preventDefault();
    task(() => operate(event.target.id === "edit" ? "save" : "login"));
  });
  document.addEventListener("click",event => {
    const button = event.target.closest("[data-op]");
    if (button) task(() => operate(button.dataset.op,button.dataset.ref));
  });
  $("logout").onclick = leave;
  $("close").onclick = () => { if (!busy) close(); };
  modal.oncancel = e => { e.preventDefault(); if (!busy) close(); };
  document.addEventListener("visibilitychange",() => {
    if (document.hidden) leave();
    else if (!$("screen").childElementCount) location.reload();
  });
  window.addEventListener("pagehide",() => { revoke(me?.token); wipe(); });
  window.addEventListener("pageshow",e => { if (e.persisted) location.reload(); });
  task(async () => login((await api("stage")).stage));
})();
