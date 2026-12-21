"use strict";

(() => {
  const H = PersonalHistory;
  const esc = x => String(x).replace(/[<>&"']/g,c => "&#"+c.charCodeAt(0)+";");
  const date = iso => iso.split("-").reverse().join("/");
  const fmt = n => n.toLocaleString("vi-VN",{maximumSignificantDigits:10});
  const result = k => k.qual || (fmt(k.gt)+" "+k.dv).trim();
  const key = k => k.code+"|"+k.dv;
  const label = k => Lab.byCode.get(k.code).ten;
  const flag = k => `<small class="flag ${k.state}">${Lab.status[k.state]}</small>`;
  const generic = "Kiểm tra lại mã, mật khẩu và trình duyệt đã dùng để tạo tài khoản.";
  const failure = err => err instanceof DOMException ? "Không truy cập được kho trên máy. Kiểm tra quyền lưu trữ." : err.message;
  const sheet = $("sheet"), form = $("fields");
  let mode, session, epoch = 0, deadline, timer;
  let rows = [], metric = "", months = 0, count = 8;

  try {
    if (localStorage.getItem("HI26.theme") === "dark") theme(true);
  } catch {}
  $("closeApp").onclick = () => $("appDialog").close();

  const updates = typeof BroadcastChannel === "function" ? new BroadcastChannel("healthinfo-personal-1") : null;
  async function recheck() {
    const active = session;
    if (!active?.vault) return;
    try { await active.vault.current(); }
    catch { if (active === session) logout("Lịch sử trên máy đã thay đổi. Hãy đăng nhập lại."); }
  }
  if (updates) updates.onmessage = recheck;
  window.addEventListener("focus",recheck);

  function close() {
    sheet.close();
    if ($("chooseFile") && !selecting) fileInput.value = "";
    form.replaceChildren();
    form.onsubmit = null;
    $("sheetTitle").textContent = $("problem").textContent = "";
  }
  function auth(page) {
    mode = page;
    const create = page === "create", restore = page === "restore";
    $("access").reset();
    $("staffHint").hidden = true;
    $("accessError").textContent = "";
    $("authTabs").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed",b.dataset.page === page));
    $("repeatBox").hidden = !create;
    $("repeat").required = create;
    $("fileBox").hidden = !restore;
    $("backupFile").required = restore;
    $("restore").hidden = restore;
    $("userPass").autocomplete = create ? "new-password" : "off";
    $("enter").innerHTML = icon("lock") + (create ? "Tạo tài khoản" : restore ? "Khôi phục và đăng nhập" : "Đăng nhập");
    $("authHint").textContent = create ?
      "Đặt mã 3–24 ký tự bắt đầu bằng chữ A–Z và mật khẩu từ 15 ký tự. Không dùng thông tin định danh." :
      restore ? "Chọn tệp .hibak và dùng mã cá nhân, mật khẩu tại thời điểm sao lưu. Tệp phòng khám .hix được mở sau khi đăng nhập." :
      "Dùng tài khoản đã tạo trên trình duyệt này.";
  }
  const switcher = document.querySelector(".account-switch");
  $("userId").oninput = () => {
    $("staffHint").hidden = !/^(QTV|(?:NV|BS|BN)-\d+)$/i.test($("userId").value.trim());
  };
  function showLogin() {
    const clinic = location.hash === "#clinic";
    if (session) {
      // Navigation cannot grant a role or carry a logged-in session to Mini.
      if (clinic) return logout();
      else return;
    }
    if ($("welcome").inert) {
      epoch++;
      $("welcome").inert = false;
    }
    auth("login");
    switcher.hidden = false;
    $("welcome").hidden = clinic;
    $("clinicAccess").hidden = !clinic;
    $("appState").hidden = clinic;
    $("home").hidden = false;
    for (const [id,on] of [["personalTab",!clinic],["clinicTab",clinic]]) {
      if (on) $(id).setAttribute("aria-current","page");
      else $(id).removeAttribute("aria-current");
    }
    document.title = (clinic ? "Đăng nhập phòng khám" : "Sức khỏe của tôi")+" · HealthInfo V4.6";
    window.scrollTo(0,0);
  }
  window.addEventListener("hashchange",showLogin);

  // A system file picker can hide the tab on mobile. End the session, but let
  // the picker finish choosing an encrypted file for the next sign-in.
  const fileInput = $("reportFile");
  let selecting = false;
  fileInput.onchange = () => {
    selecting = false;
    if ($("chooseFile")) $("chooseFile").textContent = "Đã chọn tệp · Chọn lại";
    if (!session && fileInput.files.length) $("accessError").textContent = "Đã chọn tệp. Đăng nhập rồi chọn Nhận phiếu để tiếp tục.";
  };
  fileInput.oncancel = () => { selecting = false; };
  function logout(note = "", picking = false) {
    if (!picking) { fileInput.value = ""; selecting = false; }
    epoch++;
    clearTimeout(timer);
    session?.vault?.lock();
    session = null;
    deadline = 0;
    rows = [];
    metric = "";
    months = 0;
    count = 8;
    close();
    $("appDialog").close();
    for (const id of ["accountLabel","subhead","notice","measure","metricName","amount","plot","legend",
                      "lastDate","recentItems","year","historyRows"]) $(id).replaceChildren();
    $("dashboard").hidden = $("signOut").hidden = $("lockInfo").hidden = true;
    $("welcome").inert = false;
    showLogin();
    $("accessError").textContent = note;
    window.scrollTo(0,0);
  }
  function touch() {
    if (!session) return;
    if (deadline && Date.now() >= deadline) return logout("Đã hết phiên. Vui lòng đăng nhập lại.");
    deadline = Date.now()+300000;
    clearTimeout(timer);
    timer = setTimeout(() => logout("Đã hết phiên. Vui lòng đăng nhập lại."),300000);
  }
  for (const type of ["pointerdown","keydown","input","wheel","touchstart"]) {
    window.addEventListener(type,touch,{passive:true,capture:true});
  }
  document.addEventListener("visibilitychange",() => {
    if (document.hidden && (session || $("welcome").inert)) logout("Đã khóa khi ẩn trang.",selecting);
    if (document.hidden) {
      $("userPass").value = $("repeat").value = "";
    }
  });
  window.addEventListener("pagehide",() => logout());
  window.addEventListener("pageshow",e => { if (e.persisted) logout(); });
  $("signOut").onclick = () => logout();
  $("authTabs").onclick = e => {
    const b = e.target.closest("[data-page]");
    if (b) auth(b.dataset.page);
  };
  $("restore").onclick = () => auth("restore");

  function enter(data,name,vault) {
    session = {data,name,vault};
    $("access").reset();
    $("welcome").hidden = $("home").hidden = switcher.hidden = true;
    $("dashboard").hidden = $("signOut").hidden = $("lockInfo").hidden = false;
    $("receive").hidden = $("manage").hidden = !vault;
    $("newTest").innerHTML = vault ? icon("plus")+"Thêm phiếu" : "Tạo tài khoản";
    $("signOut").innerHTML = icon("lock")+(vault ? "Đăng xuất" : "Thoát xem thử");
    $("accountLabel").textContent = vault ? "CÁ NHÂN · "+name : "BẢN XEM THỬ · DỮ LIỆU MẪU";
    if (vault && fileInput.files.length) $("notice").textContent = "Chọn Nhận phiếu để tiếp tục với tệp vừa chọn.";
    touch();
    render();
    window.scrollTo(0,0);
  }
  $("access").onsubmit = async e => {
    e.preventDefault();
    if (session || $("welcome").hidden || $("welcome").inert || document.hidden) return;
    const turn = ++epoch;
    const valid = () => turn === epoch && !document.hidden;
    $("welcome").inert = true;
    $("accessError").textContent = "";
    let vault;
    try {
      const name = Clinic.cleanId($("userId").value);
      const password = $("userPass").value;
      if (mode === "create") {
        if (password.trim().length < 15) throw new Error("Dùng mật khẩu từ 15 ký tự.");
        if (password !== $("repeat").value) throw new Error("Hai mật khẩu chưa khớp.");
      }
      vault = await H.account(name);
      if (!valid()) return;
      let data;
      if (mode === "login") {
        try { data = await vault.open(password,false); } catch { throw new Error(generic); }
      } else if (mode === "create") {
        data = await vault.open(password,true,H.fresh());
      } else {
        const backup = await H.unpack("backup",name,password,$("backupFile").files[0]);
        const exists = await vault.exists();
        if (!valid()) return;
        if (exists) {
          const local = await vault.open(password,false);
          if (local.id !== backup.id) throw new Error("Trùng mã với tài khoản khác trên máy. Không thể ghi đè.");
          if (local.report && (backup.report?.link !== local.report.link || backup.report.at < local.report.at) ||
              local.own.some(v => !backup.own.some(x => x.id === v.id))) {
            throw new Error("Máy này có phiếu riêng hoặc bản mới hơn. Giữ nguyên lịch sử trên máy.");
          }
          if (!valid() || !confirm("Khôi phục lịch sử từ bản sao này vào tài khoản hiện có?")) return;
          await vault.save(backup);
          updates?.postMessage("changed");
          data = backup;
        } else data = await vault.open(password,true,backup);
      }
      if (valid()) enter(data,name,vault);
    } catch (err) {
      if (valid()) $("accessError").textContent = failure(err);
    } finally {
      if (vault && session?.vault !== vault) vault.lock();
      if (turn === epoch) {
        $("welcome").inert = false;
        $("userPass").value = $("repeat").value = "";
      }
    }
  };
  $("tour").onclick = () => {
    const data = H.fresh();
    for (const [i,wbc] of [7.2,9.1,8.3,10.8,9.6,8.6].entries()) {
      const d = new Date(Clinic.today());
      d.setUTCDate(d.getUTCDate() - (5-i)*45);
      const text = `WBC ${wbc} G/L\nHGB ${[146,144,137,138,142,145][i]} g/L\nPLT ${[265,238,250,201,194,216][i]} G/L\nRBC ${[4.8,4.7,4.5,5,4.8,4.9][i]} T/L`;
      const row = H.visit(Clinic.save({visits:[]},{date:d.toISOString().slice(0,10),text}));
      data.own.unshift(row);
    }
    enter(data,"",null);
  };
  function modal(title,html,submit) {
    if (!session) return;
    const active = session;
    $("problem").textContent = "";
    $("sheetTitle").textContent = title;
    form.innerHTML = html;
    form.onsubmit = async e => {
      e.preventDefault();
      if (!submit || !active.vault || active !== session || form.inert || document.hidden) return;
      form.inert = true;
      $("problem").textContent = "";
      try { await submit(active); }
      catch (err) { if (session === active && sheet.open) $("problem").textContent = failure(err); }
      finally { form.inert = false; }
    };
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
  }
  $("closeSheet").onclick = () => { if (!form.inert) close(); };
  sheet.oncancel = e => { e.preventDefault(); if (!form.inert) close(); };
  async function save(active,next,note) {
    if (session !== active) return;
    await active.vault.save(next);
    updates?.postMessage("changed");
    if (session !== active) return;
    active.data = next;
    close();
    $("year").value = "";
    count = 8;
    months = 0;
    metric = "";
    render();
    $("notice").textContent = note;
    window.scrollTo(0,0);
  }

  $("newTest").onclick = () => {
    if (!session?.vault) { logout(); return auth("create"); }
    modal("Thêm lần xét nghiệm",`
      <label>Ngày xét nghiệm<input required type="date" max="${Clinic.today()}" id="testDate" value="${Clinic.today()}"></label>
      <div class="row"><strong>Chỉ số trên phiếu</strong><button id="example" class="quiet" type="button">Điền ví dụ</button></div>
      <textarea id="values" maxlength="14000" rows="6" required placeholder="WBC 7.2 G/L&#10;GLU 5,2 mmol/L [4–6]"></textarea>
      <p>Mỗi dòng một chỉ số, giá trị và đơn vị. Ghi khoảng tham chiếu trong [ ] nếu có. Chỉ dùng dữ liệu giả lập, bỏ tên và thông tin nhận dạng.</p>
      <label class="confirm"><input type="checkbox" id="verified" required>Tôi đã đối chiếu số đo, đơn vị và khoảng tham chiếu với phiếu mẫu.</label>
      <button class="primary">Lưu vào lịch sử</button>`,async active => {
      const next = structuredClone(active.data);
      const row = H.visit(Clinic.save({visits:[]},{date:$("testDate").value,text:$("values").value,
        config:{force:true,confirmed:$("verified").checked}}));
      if (rows.some(v => v.date === row.date && JSON.stringify(v.items) === JSON.stringify(row.items))) {
        throw new Error("Đã có phiếu trùng ngày và kết quả.");
      }
      next.own.unshift(row);
      await save(active,next,"Đã thêm phiếu tự nhập.");
    });
    $("example").onclick = () => {
      $("values").value = "WBC 7.2 G/L\nHGB 145 g/L\nGLU 5,2 mmol/L [4–6]\nU-NIT Âm tính";
      $("verified").checked = false;
    };
    $("values").oninput = () => { $("verified").checked = false; };
  };
  $("receive").onclick = () => {
    modal("Nhận phiếu từ phòng khám",`
      <p>Nhận tệp .hix từ mục Hồ sơ hoặc từ tài khoản BN tại trạm Mini. Chỉ mở tệp từ nguồn bạn tin cậy. Bản thử không xác thực người ký.</p>
      <button type="button" id="chooseFile">${fileInput.files.length ? "Đã chọn tệp · Chọn lại" : "Chọn tệp kết quả (.hix)"}</button>
      <label>Mã hồ sơ hoặc mã BN của trạm<input id="reportCode" required maxlength="24" placeholder="Ví dụ BN-003 hoặc MAU-001"></label>
      <label>Mật khẩu tệp .hix do bên xuất cung cấp<input type="password" required id="reportKey" maxlength="64"></label>
      <button class="primary">Kiểm tra tệp</button>`,async active => {
      const report = await H.unpack("report",$("reportCode").value,$("reportKey").value.trim(),$("reportFile").files[0]);
      if (active !== session) return;
      fileInput.value = "";
      $("chooseFile").textContent = "Chọn tệp kết quả (.hix)";
      const old = active.data.report;
      if (old && old.link !== report.link) throw new Error("Tệp thuộc hồ sơ khác. Không gộp hai hồ sơ vào cùng tài khoản.");
      if (old && old.at >= report.at) throw new Error("Đã nhận bản này hoặc có bản mới hơn.");
      const latest = report.visits.map(v => v.date).sort().at(-1);
      modal("Xác nhận lịch sử",`
        <p>Hồ sơ <b>${esc(Clinic.cleanId($("reportCode").value))}</b> · ${report.visits.length} phiếu${latest ? " · Gần nhất "+date(latest) : ""}.</p>
        <p>${old ? "Bản mới thay toàn bộ "+old.visits.length+" phiếu phòng khám đã nhập trước đó." : "Tài khoản này chỉ nhận kết quả từ một hồ sơ."} Các phiếu tự nhập được giữ nguyên.</p>
        <label class="confirm"><input type="checkbox" required id="mine">Tôi đã kiểm tra đúng hồ sơ của mình.</label>
        <button class="primary">Nhận vào lịch sử</button>`,a => save(a,{...a.data,report},"Đã nhận lịch sử từ tệp mã hóa."));
    });
    $("chooseFile").onclick = () => { selecting = true; fileInput.click(); };
  };

  $("manage").onclick = () => {
    modal("Tài khoản cá nhân",`
      <p><b>${esc(session.name)}</b> · Chỉ lưu trên trình duyệt này. Hãy sao lưu sau khi thay đổi để tránh mất lịch sử nếu xóa dữ liệu trình duyệt.</p>
      <p>Trên thiết bị khác, chọn <b>Khôi phục từ tệp sao lưu</b> và nhập mã cá nhân cùng mật khẩu. Cất tệp và mật khẩu riêng.</p>
      <label>Xác nhận mật khẩu<input type="password" id="current" required maxlength="128" autocomplete="off"></label>
      <button class="primary" id="backup">${icon("download")}Tải bản sao mã hóa</button>
      <button type="button" class="danger" id="remove">Xóa tài khoản trên máy này</button>`,async active => {
      const password = $("current").value;
      await active.vault.verify(password);
      const blob = await H.pack("backup",active.name,password,active.data);
      await active.vault.current();
      if (session !== active) return;
      H.download(blob,"HealthInfo.hibak");
      close();
      $("notice").textContent = "Đã yêu cầu tải bản sao. Kiểm tra thư mục tải xuống trước khi đổi thiết bị.";
    });
    $("remove").onclick = () => modal("Xóa tài khoản trên máy",`
      <p>Xóa toàn bộ lịch sử của tài khoản này trong trình duyệt hiện tại. Các tệp đã tải và bản trên thiết bị khác vẫn còn. Không thể hoàn tác.</p>
      <label>Mật khẩu<input id="erasePass" type="password" required maxlength="128"></label>
      <label class="confirm"><input type="checkbox" required>Tôi muốn xóa tài khoản ${esc(session.name)} và lịch sử tại đây.</label>
      <button class="danger">Xóa vĩnh viễn</button>`,async active => {
        await active.vault.erase($("erasePass").value);
        updates?.postMessage("changed");
        if (active === session) logout("Đã xóa tài khoản trên máy này.");
      });
  };

  function origin(row) {
    return !session.vault ? "Mẫu" : row.received ? "Từ tệp" : "Tự nhập";
  }
  function detail(index) {
    const row = rows[index];
    if (!row) return;
    modal("Phiếu ngày "+date(row.date),`
      <p>${origin(row)} · ${row.items.length} chỉ số · Chỉ dùng dữ liệu giả lập</p>
      <div class="measures">${row.items.map((k,i) => `
        <div class="reading">
          <div class="row"><b>${esc(Lab.label(k.code))} · ${esc(label(k))}</b>${flag(k)}</div>
          <span><strong>${esc(result(k))}</strong>${k.ref ? " &nbsp; Tham chiếu "+esc(k.ref+" "+k.dv) : ""}</span>
          ${Number.isFinite(k.gt) ? `<button class="quiet" type="button" data-track="${i}">Xem diễn biến ${icon("trend")}</button>` : ""}
        </div>`).join("")}</div>
      ${row.received ? "<p>Tệp là bản sao tại thời điểm xuất. Kiểm tra lại với bên cấp khi có thay đổi.</p>" : ""}
      ${session.vault && !row.received ? '<button class="danger" id="deleteOwn">Xóa phiếu tự nhập</button>' : ""}`,
      async active => {
        if (!row.received && confirm("Xóa phiếu tự nhập ngày "+date(row.date)+"? Bản sao đã tải không thay đổi.")) {
          await save(active,{...active.data,own:active.data.own.filter(v => v.id !== row.id)},"Đã xóa phiếu.");
        }
      });
    form.querySelectorAll("[data-track]").forEach(b => b.onclick = () => select(row.items[+b.dataset.track]));
  }
  function select(k) {
    close();
    metric = key(k);
    $("measure").value = metric;
    months = 0;
    chart();
    document.querySelector(".graph").scrollIntoView({block:"nearest"});
    $("measure").focus({preventScroll:true});
  }
  function render() {
    const {own,report} = session.data;
    rows = [...own,...(report?.visits || []).map(v => ({...v,received:true}))]
      .sort((a,b) => b.date.localeCompare(a.date));
    const latest = rows[0];
    $("empty").hidden = !!latest;
    $("summaryGrid").hidden = !latest;
    $("subhead").textContent = latest ?
      rows.length+" phiếu · Cập nhật gần nhất "+date(latest.date) : "Chưa có lần xét nghiệm nào.";
    if (!latest) {
      for (const id of ["measure","metricName","amount","plot","legend","lastDate","recentItems","year","historyRows"]) $(id).replaceChildren();
      return;
    }
    const numeric = new Map();
    for (const row of rows) for (const item of row.items) {
      if (Number.isFinite(item.gt) && !numeric.has(key(item))) numeric.set(key(item),item);
    }
    const picker = $("measure");
    picker.replaceChildren(...Array.from(numeric,([id,k]) =>
      new Option([Lab.label(k.code),k.dv].filter(Boolean).join(" · "),id)));
    if (!numeric.has(metric)) metric = picker.value;
    picker.hidden = $("ranges").hidden = !numeric.size;
    picker.value = metric;
    $("lastDate").textContent = date(latest.date);
    $("recentItems").innerHTML = latest.items.slice(0,5).map((k,i) =>
      `<button data-latest="${i}"><span><b>${esc(Lab.label(k.code))}</b><small>${esc(label(k))}</small></span>
       <span><strong>${esc(result(k))}</strong>${flag(k)}</span></button>`).join("");
    const years = [...new Set(rows.map(row => row.date.slice(0,4)))];
    const year = $("year").value;
    $("year").replaceChildren(new Option("Tất cả các năm",""),...years.map(y => new Option(y,y)));
    if (years.includes(year)) $("year").value = year;
    $("year").hidden = years.length < 2;
    timeline();
    chart();
  }
  function timeline() {
    const visible = rows.map((row,i) => ({row,i})).filter(({row}) => row.date.startsWith($("year").value));
    $("historyRows").innerHTML = visible.slice(0,count).map(({row,i}) =>
      `<button data-index="${i}"><span class="stamp">${icon("file")}${date(row.date)}</span>
        <span>${row.items.length} chỉ số</span><small>${origin(row)}</small>${icon("down")}</button>`).join("");
    $("more").hidden = count >= visible.length;
  }
  function chart() {
    if (!session || !rows.length) return;
    const cutoff = new Date(Clinic.today());
    const day = cutoff.getUTCDate();
    cutoff.setUTCMonth(cutoff.getUTCMonth()-months,1);
    const end = new Date(cutoff);
    end.setUTCMonth(end.getUTCMonth()+1,0);
    cutoff.setUTCDate(Math.min(day,end.getUTCDate()));
    const firstDay = cutoff.toISOString().slice(0,10);
    const data = rows.map((v,i) => ({i,date:v.date,k:v.items.find(k => key(k) === metric && Number.isFinite(k.gt))}))
      .filter(p => p.k && (!months || p.date >= firstDay)).reverse();
    $("ranges").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed",+b.dataset.months === months));
    const plot = $("plot");
    for (const id of ["amount","legend","metricName"]) $(id).replaceChildren();
    if (!data.length) {
      plot.innerHTML = `<p class="blank">${metric ? "Chưa có số đo trong khoảng này. Thử chọn Tất cả." :
        "Các phiếu hiện có chỉ chứa kết quả định tính. Mở phiếu để xem chi tiết."}</p>`;
      return;
    }
    const last = data.at(-1).k;
    const delta = last.gt - (data.at(-2)?.k.gt ?? last.gt);
    const change = delta === 0 ? "Không đổi" : (delta > 0 ? "+" : "")+fmt(Number(delta.toPrecision(8)))+" "+last.dv;
    $("metricName").textContent = label(last)+" · "+date(data.at(-1).date);
    $("amount").innerHTML = `<b>${fmt(last.gt)}</b> ${esc(last.dv)}
      <small>${data.length > 1 ? esc(change)+" so với lần trước" : "Có 1 số đo"}</small>`;
    const same = Number.isFinite(last.low) && Number.isFinite(last.high) && last.low < last.high &&
      data.every(({k}) => k.low === last.low && k.high === last.high);
    const values = data.map(p => p.k.gt);
    if (same) values.push(last.low,last.high);
    const min = Math.min(...values), max = Math.max(...values);
    const pad = (max-min)*.12 || Math.abs(max)*.1 || 1;
    const span = Date.parse(data.at(-1).date) - Date.parse(data[0].date);
    const width = Math.max(245,plot.clientWidth);
    const left = 48, right = width-28;
    const y = n => 163-(n-min+pad)/(max-min+pad*2)*146;
    const coords = data.map(p => [span ? left+(Date.parse(p.date)-Date.parse(data[0].date))/span*(right-left) : (left+right)/2,y(p.k.gt)]);
    let axes = "", dots = "", prev = -Infinity;
    for (let tick=0;tick<=3;tick++) {
      const n = min-pad + tick*(max-min+pad*2)/3;
      const label = Math.abs(n) >= 1e5 || Math.abs(n) > 0 && Math.abs(n) < .001 ? n.toExponential(1) : fmt(+n.toPrecision(3));
      axes += `<path d="M${left} ${y(n)}H${right}" stroke="var(--border)" stroke-dasharray="4 4"/>
        <text x="${left-7}" y="${y(n)+4}" text-anchor="end">${label}</text>`;
    }
    const gap = width < 550 ? 64 : 91;
    data.forEach((p,i) => {
      const [x,cy] = coords[i];
      const full = date(p.date);
      if (x-prev >= gap && (right-x >= gap || i === data.length-1 || !span)) {
        const label = width >= 550 ? full : span > 31536000000 ? full.slice(0,6)+full.slice(-2) : full.slice(0,5);
        axes += `<text x="${x}" y="188" text-anchor="middle">${label}</text>`;
        prev = x;
      }
      dots += `<circle cx="${x}" cy="${cy}" r="5" data-index="${p.i}"><title>${full} · ${esc(result(p.k))}</title></circle>`;
    });
    plot.innerHTML = `<svg viewBox="0 0 ${width} 200" role="img" aria-label="Diễn biến theo ngày. Mở phiếu trong danh sách lịch sử để xem từng lần.">
      <defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop stop-color="var(--blue)" stop-opacity=".14"/><stop offset="1" stop-color="var(--blue)" stop-opacity="0"/></linearGradient></defs>
      ${same ? `<rect x="${left}" y="${y(last.high)}" width="${right-left}" height="${y(last.low)-y(last.high)}" fill="var(--mint)"/>` : ""}
      ${axes}<path d="M${coords[0][0]} 166 L${coords.map(p => p.join(",")).join(" ")} V166Z" fill="url(#area)"/>
      <polyline points="${coords.map(p => p.join(",")).join(" ")}" fill="none" stroke-width="3" stroke="var(--blue)" stroke-linejoin="round"/>${dots}</svg>`;
    $("legend").innerHTML = `<span>● &nbsp;${data.length} số đo</span>`+
      (same ? `<span>Tham chiếu ${fmt(last.low)}–${fmt(last.high)} ${esc(last.dv)}</span>` : "");
  }
  $("year").onchange = () => { count = 8; timeline(); };
  $("more").onclick = () => { count += 8; timeline(); };
  $("historyRows").onclick = $("plot").onclick = e => {
    const target = e.target.closest("[data-index]");
    if (target) detail(+target.dataset.index);
  };
  $("lastDetail").onclick = () => detail(0);
  $("recentItems").onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    const k = rows[0].items[+b.dataset.latest];
    if (Number.isFinite(k.gt)) select(k);
    else detail(0);
  };
  $("measure").onchange = () => { metric = $("measure").value; chart(); };
  $("ranges").onclick = e => {
    const b = e.target.closest("button");
    if (b) { months = +b.dataset.months; chart(); }
  };
  if (window.ResizeObserver) new ResizeObserver(chart).observe($("plot"));
  showLogin();
})();
