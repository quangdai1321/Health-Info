"use strict";

(() => {
  const rule = document.documentElement.dataset.rules;
  const dateLabel = date => date.split("-").reverse().join("/");
  const timeLabel = iso => new Date(iso).toLocaleString("vi-VN",{dateStyle:"short",timeStyle:"short"});
  const badge = v => `<span class="pill state-${v.status}">${Clinic.labels[v.status]}</span>`;
  const number = n => Number(n.toPrecision(6)).toLocaleString("vi-VN",{maximumSignificantDigits:6});
  const ordered = p => [...p.visits].sort((a,b) => b.date.localeCompare(a.date) ||
    b.history[0].at.localeCompare(a.history[0].at));
  const pending = p => p.visits.filter(v => v.status === "pending").length;

  function examples() {
    const data = [];
    const add = (profile, days, text, status) => {
      const d = new Date();
      d.setDate(d.getDate() - days);
      const date = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0,10);
      const visit = Clinic.save(profile, {date, text, rule, submit:status !== "draft"}, d.toISOString());
      if (status === "approved") Clinic.transition(visit,"approve",{reviewer:"BS-MAU",checked:true},d.toISOString());
      if (status === "returned") Clinic.transition(visit,"reject",{reviewer:"BS-MAU",note:"Đối chiếu lại đơn vị HGB trên phiếu mẫu."},d.toISOString());
    };
    const c = Clinic.createProfile(data,"MAU-003");
    add(c,1,VI_DU[1],"returned");
    const b = Clinic.createProfile(data,"MAU-002");
    add(b,30,VI_DU[2],"approved");
    add(b,12,VI_DU[0],"pending");
    add(b,2,VI_DU[1],"draft");
    const a = Clinic.createProfile(data,"MAU-001");
    for (const [days,wbc,hgb,plt] of [[75,7.2,146,265],[60,9.1,144,238],[45,8.3,137,250],[30,10.8,138,201],[15,9.6,142,194]]) {
      add(a,days,`WBC ${wbc} G/L\nHGB ${hgb} g/L\nPLT ${plt} G/L`,"approved");
    }
    add(a,0,VI_DU[0],"pending");
    return data;
  }

  let temporary = examples();
  let profiles = temporary;
  let selected = profiles[0].code;
  let queueOnly = false;
  let working = false;
  let trialChanged = false;
  let printPermit;
  const active = () => profiles.find(p => p.code === selected);
  const message = text => { $("recMessage").textContent = text; };
  const dialog = $("recDialog");
  const form = $("recForm");

  function resetFilters() {
    $("findPatient").value = "";
    $("statusFilter").value = "";
    $("approvedOnly").checked = queueOnly = false;
    $("metric").replaceChildren();
  }

  function render() {
    const persistent = RecordVault.unlocked();
    $("storageLabel").textContent = persistent
      ? "Kho trên máy đã mở · Tự khóa sau 5 phút không hoạt động hoặc khi ẩn thẻ."
      : "Phiên thử với dữ liệu mẫu · Thay đổi sẽ mất khi tải lại trang.";
    $("vaultLabel").textContent = persistent ? "Khóa kho" : "Kho trên máy";
    const search = $("findPatient").value.trim().toUpperCase();
    const list = profiles.filter(p => p.code.includes(search) && (!queueOnly || pending(p)));
    if (!list.some(p => p.code === selected)) selected = list[0]?.code;
    $("allPatients").setAttribute("aria-pressed",String(!queueOnly));
    $("pendingPatients").setAttribute("aria-pressed",String(queueOnly));
    $("queueCount").textContent = profiles.filter(p => pending(p)).length;
    $("patientCount").textContent = list.length + " hồ sơ";
    $("patientList").innerHTML = list.map(p => {
      const last = ordered(p)[0];
      return `<button data-profile="${p.code}" aria-pressed="${selected === p.code}">
        <span><strong>${p.code}</strong><small>${p.visits.length} phiếu${last ? " · " + dateLabel(last.date) : ""}</small></span>
        ${pending(p) ? `<span class="waiting">${pending(p)} chờ</span>` : icon("down")}</button>`;
    }).join("");
    const profile = active();
    $("recordDetail").hidden = !profile;
    $("noProfile").hidden = !!profile;
    if (!profile) {
      $("noProfile").textContent = profiles.length ? "Không có hồ sơ khớp với bộ lọc." : "Kho trống. Chọn Tạo hồ sơ để bắt đầu.";
      for (const id of ["selectedCode","profileSummary","metric","trend","trendFooter","trendText","visits"]) $(id).replaceChildren();
      return;
    }
    $("selectedCode").textContent = profile.code;
    $("profileSummary").textContent = `${profile.visits.length} phiếu · ${pending(profile)} chờ duyệt`;
    const codes = [...new Set(ordered(profile).flatMap(v => v.items.filter(k => Number.isFinite(k.gt)).map(k => k.code)))];
    const metric = $("metric").value;
    $("metric").innerHTML = codes.map(code => `<option value="${code}">${thoat(displayCode(code))}</option>`).join("");
    $("metric").disabled = !codes.length;
    if (codes.includes(metric)) $("metric").value = metric;
    drawChart();
    showVisits();
  }

  function showVisits() {
    const profile = active();
    if (!profile) return;
    const status = $("statusFilter").value;
    const rows = ordered(profile).filter(v => !status || v.status === status);
    $("visits").innerHTML = rows.length ? rows.map(v => `<button data-visit="${v.id}">
      <span class="rec-date">${icon("file")} ${dateLabel(v.date)}</span>
      <span class="rec-count">${v.items.length} chỉ số</span>
      <span class="${v.level}"><span class="pill">${shortName[v.level]}</span></span>
      ${badge(v)}<span class="rec-more">${v.status === "pending" ? "Xem & duyệt" : "Chi tiết"} ${icon("down")}</span>
      </button>`).join("") : `<p class="rec-empty">${profile.visits.length ? "Không có phiếu ở trạng thái này." : "Chọn Thêm phiếu để nhập kết quả đầu tiên."}</p>`;
  }

  // Position points by elapsed days. Equal dates share one x coordinate.
  // The list below the plot is also a keyboard-accessible route to each visit.
  function drawChart() {
    const profile = active();
    if (!profile) return;
    const data = Clinic.series(profile,$("metric").value,$("approvedOnly").checked);
    const last = data.at(-1)?.item;
    const plot = $("trend");
    $("trendFooter").replaceChildren();
    $("trendText").replaceChildren();
    if (!last || data.some(({item}) => item.dv !== last.dv)) {
      plot.innerHTML = `<p class="rec-empty">${last ? "Các đơn vị không đồng nhất." : "Chưa có dữ liệu phù hợp."}</p>`;
      return;
    }
    const delta = last.gt - (data.at(-2)?.item.gt ?? last.gt);
    $("trendText").innerHTML = `${thoat(last.ten)} · <strong>${number(last.gt)} ${thoat(last.dv)}</strong>` +
      (data.length > 1 ? ` · ${delta > 0 ? "+" : ""}${number(delta)} so với lần trước` : "");
    const reference = Number.isFinite(last.thap) && Number.isFinite(last.cao) && data.every(({item}) => item.thap === last.thap && item.cao === last.cao);
    const vals = data.map(p => p.item.gt);
    if (reference) vals.push(last.thap,last.cao);
    const min = Math.min(...vals), max = Math.max(...vals), range = max-min || 1;
    const width = Math.max(260,plot.clientWidth);
    const left = width < 400 ? 35 : 50, right = width - 29;
    const y = n => 164 - (n-min)/range * 134;
    const first = Date.parse(data[0].visit.date);
    const span = Date.parse(data.at(-1).visit.date) - first;
    const coords = data.map(({visit,item}) => [
      span ? left + (Date.parse(visit.date) - first)/span*(right-left) : (left+right)/2, y(item.gt)
    ]);
    let axis = "", points = "", prev = -Infinity;
    for (let i = 0; i <= 4; ++i) {
      const n = min + range * i / 4;
      axis += `<path d="M${left} ${y(n)}H${right}" stroke="var(--line)" stroke-dasharray="4 4"/>
        <text x="${left-9}" y="${y(n)+4}" text-anchor="end">${number(Number(n.toPrecision(3)))}</text>`;
    }
    const space = width > 580 ? 96 : 66;
    const longSpan = span >= 365 * 86400000;
    data.forEach(({visit,item},i) => {
      const [x,cy] = coords[i];
      const label = dateLabel(visit.date);
      if (x-prev >= space && (right-x >= space || i === data.length-1 || !span)) {
        axis += `<text x="${x}" y="195" text-anchor="middle">${width > 580 ? label : longSpan ? label.slice(0,6) + label.slice(-2) : label.slice(0,5)}</text>`;
        prev = x;
      }
      points += `<circle cx="${x}" cy="${cy}" r="5.5" stroke="var(--blue)" stroke-width="2.6"
        fill="${Clinic.printable(visit) ? "var(--blue)" : "var(--paper)"}" data-visit="${visit.id}">
        <title>${label} · ${number(item.gt)} ${thoat(item.dv)} · ${Clinic.labels[visit.status]}</title></circle>`;
    });
    plot.innerHTML = `<svg viewBox="0 0 ${width} 210" role="img" aria-label="Diễn biến theo ngày xét nghiệm">
      ${reference ? `<rect x="${left}" y="${y(last.cao)}" width="${right-left}" height="${y(last.thap)-y(last.cao)}" fill="var(--mint)" opacity=".74"/>` : ""}
      ${axis}<polyline points="${coords.map(p => p.join(",")).join(" ")}" stroke="var(--blue)" stroke-width="3" stroke-linejoin="round" fill="none"/>
      ${points}</svg>`;
    $("trendFooter").innerHTML = `<span>● Đã duyệt</span><span>○ Chưa duyệt</span>` +
      (reference ? `<span>Tham chiếu ${last.thap}–${last.cao} ${thoat(last.dv)}</span>` : "") +
      `<details><summary>${data.length} số đo</summary>${data.map(({visit,item}) =>
        `<button class="quiet" data-visit="${visit.id}">${dateLabel(visit.date)} · ${number(item.gt)} ${thoat(item.dv)} · ${Clinic.labels[visit.status]}</button>`).join("")}</details>`;
  }

  // All changes go through a private copy. Nothing appears committed in the
  // UI until the encrypted write (including the version check) succeeds.
  async function commit(change, notice) {
    const next = structuredClone(profiles);
    const code = change(next);
    if (RecordVault.unlocked()) {
      await RecordVault.save(next);
      if (!RecordVault.unlocked()) return;
    } else {
      temporary = next;
      trialChanged = true;
    }
    profiles = next;
    selected = code;
    resetFilters();
    message(notice);
    render();
    closeForm();
    if (location.hash !== "#records") location.hash = "records";
  }

  function closeForm() {
    if ($("listenVisit")) dungDoc();
    dialog.close();
    form.onsubmit = null;
    for (const id of ["recFields","recButtons","formError","recDialogTitle"]) $(id).replaceChildren();
  }
  $("recClose").onclick = closeForm;
  dialog.oncancel = e => { e.preventDefault(); if (!working) closeForm(); };

  function showForm(title, fields, buttons, save) {
    $("recDialogTitle").textContent = title;
    $("recFields").innerHTML = fields;
    $("recButtons").innerHTML = buttons;
    $("formError").textContent = "";
    form.onsubmit = async e => {
      e.preventDefault();
      if (working || !e.submitter) return;
      working = true;
      $("formError").textContent = "";
      dialog.querySelectorAll("button").forEach(b => b.disabled = true);
      try {
        await save(e.submitter.value);
      } catch (err) {
        $("formError").textContent = err.message;
        $("formError").scrollIntoView({block:"nearest"});
      } finally {
        working = false;
        dialog.querySelectorAll("button").forEach(b => b.disabled = false);
      }
    };
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }

  function resetSession(data, notice) {
    closeForm();
    printPermit = null;
    $("printSheet").replaceChildren();
    profiles = data;
    selected = data[0]?.code;
    resetFilters();
    message(notice);
    render();
    if (RecordVault.unlocked() && !localMode) setLocalMode(true);
    khoa(false);
  }

  function lock() {
    if (!RecordVault.unlocked()) return;
    RecordVault.lock();
    changeSample("");
    resetSession(temporary,"Kho đã khóa. Bạn đang ở phiên thử.");
  }

  function finishSession() {
    RecordVault.lock();
    closeForm();
    printPermit = null;
    $("printSheet").replaceChildren();
  }
  document.addEventListener("visibilitychange",() => {
    if (!document.hidden) return;
    lock();
    if ($("password") || $("shareCheck") || $("shareSecret")) closeForm();
  });
  window.addEventListener("private-end", finishSession);
  window.addEventListener("pagehide", finishSession);

  $("vaultAction").onclick = async () => {
    if (RecordVault.unlocked()) return lock();
    try {
      const create = !(await RecordVault.exists());
      if (dialog.open || $("records").hidden) return;
      const action = create ? "Tạo kho" : "Mở kho";
      showForm(action + " trên máy",`
        <p class="rec-tip">Kho mã hóa chỉ có trong trình duyệt này. Ẩn thẻ sẽ khóa kho và xóa phiếu đang soạn. Không đồng bộ, không khôi phục mật khẩu. Xóa dữ liệu trang có thể làm mất cả kho. Chỉ nhập dữ liệu giả lập.</p>
        <p>Kho tách riêng với phiên thử. Hồ sơ mẫu và thay đổi trong phiên thử sẽ không được chép sang kho.</p>
        <label>Mật khẩu<input id="password" required type="password" autocomplete="off" placeholder="Tối thiểu ${create ? 14 : 10} ký tự"></label>
        ${create ? '<label>Nhập lại mật khẩu<input type="password" required id="confirmPassword" autocomplete="new-password"></label>' : ""}`,
        `<button class="primary">${icon("lock")}${action}</button>`,async () => {
          const password = $("password").value;
          if (create && password !== $("confirmPassword").value) throw new Error("Hai mật khẩu không khớp.");
          const data = await RecordVault.open(password,create);
          if (!dialog.open || document.hidden) return RecordVault.lock();
          resetSession(data,"Đã mở kho riêng trên máy.");
        });
    } catch (err) { message(err.message); }
  };

  const where = () => RecordVault.unlocked()
    ? "Đang lưu trong kho mã hóa trên trình duyệt này."
    : "Đang ở phiên thử. Thay đổi sẽ mất khi tải lại. Để lưu lâu hơn, mở Kho trên máy trước.";
  const codeField = `<label id="codeField">Mã hồ sơ mới<input id="profileCode" placeholder="VD. PK-104" maxlength="24" required></label>`;
  $("newProfile").onclick = () => {
    showForm("Tạo hồ sơ",`<p class="rec-tip">${where()}</p>${codeField}
      <p>Chỉ dùng mã giả lập. Không nhập tên, số điện thoại hay thông tin nhận dạng.</p>`,
      '<button class="primary">Tạo hồ sơ</button>',() =>
        commit(list => Clinic.createProfile(list,$("profileCode").value).code,"Đã tạo hồ sơ."));
    $("profileCode").focus();
  };

  // A recipient gets one snapshot of one profile. Never include the vault,
  // approval notes, account list or unapproved rows in the handoff.
  $("shareHistory").onclick = () => {
    const profile = active();
    if (!profile) return;
    const count = profile.visits.filter(Clinic.printable).length;
    if (!count && !profile.personalLink) return message("Cần ít nhất một phiếu đã duyệt để xuất lần đầu.");
    showForm("Xuất cho cá nhân",`<p class="rec-tip">Hồ sơ <b>${profile.code}</b> · ${count} phiếu đã duyệt mô phỏng. Chỉ dùng dữ liệu giả lập.</p>
      <p>Người nhận đăng nhập ở <b>Sức khỏe của tôi</b> và chọn <b>Nhận phiếu</b>. Mỗi tệp là một bản chụp. Thu hồi sau này không tự xóa các bản đã tải.</p>
      <label>Nhập lại mã hồ sơ để xác nhận<input required id="shareCheck" autocomplete="off" maxlength="24"></label>`,
      `<button class="primary">${icon("download")}Tải tệp mã hóa</button>`,async () => {
        if ($("shareCheck").value.trim().toUpperCase() !== profile.code) throw new Error("Mã chưa khớp với hồ sơ đang chọn.");
        const persistent = RecordVault.unlocked();
        const valid = () => dialog.open && !document.hidden && !!$("shareCheck") && active() === profile &&
          persistent === RecordVault.unlocked();
        if (persistent) await RecordVault.current();
        if (!valid()) return;
        const link = profile.personalLink || crypto.randomUUID();
        const secret = PersonalHistory.fileKey();
        const data = PersonalHistory.snapshot({...profile,personalLink:link});
        const blob = await PersonalHistory.pack("report",profile.code,secret,data);
        if (!valid()) return;
        if (!profile.personalLink) {
          if (persistent) {
            const next = structuredClone(profiles);
            next.find(p => p.code === profile.code).personalLink = link;
            await RecordVault.save(next);
          }
          if (!valid()) return;
          profile.personalLink = link;
        }
        if (persistent) await RecordVault.current();
        if (!valid()) return;
        showForm("Mật khẩu tệp cá nhân",`<p>Mã hồ sơ <b>${profile.code}</b> · ${count} phiếu. Chuyển mật khẩu qua kênh riêng cho đúng người nhận.</p>
          <p class="rec-tip"><code id="shareSecret">${secret}</code></p>
          <p>Mật khẩu chỉ hiển thị ở đây. Ai có tệp, mã hồ sơ và mật khẩu đều có thể mở bản sao. Sau khi đóng, bạn có thể xuất lại với mật khẩu khác.</p>`,
          '<button class="primary">Đã ghi lại</button>',closeForm);
        PersonalHistory.download(blob,"HealthInfo.hix");
      });
  };

  $("profileActions").onclick = () => {
    const profile = active();
    showForm("Quản lý " + profile.code,`<p class="rec-tip">Mã hồ sơ được giữ cố định để tránh gán nhầm lịch sử.</p>
      <p>Xóa hồ sơ sẽ xóa vĩnh viễn cả ${profile.visits.length} phiếu, các phiên bản và nhật ký duyệt trong hồ sơ này.</p>
      <label>Nhập đúng mã ${profile.code} để xóa<input id="eraseCode" required></label>`,
      '<button class="danger">Xóa toàn bộ hồ sơ này</button>',() => {
        if ($("eraseCode").value !== profile.code) throw new Error("Mã xác nhận chưa khớp.");
        return commit(list => {
          list.splice(list.findIndex(p => p.code === profile.code),1);
          return list[0]?.code;
        },"Đã xóa hồ sơ và toàn bộ phiếu liên quan.");
      });
  };

  function editVisit(profile, visit) {
    const fromPanel = !profile;
    const settings = fromPanel && LabUI.current() ? {...LabUI.config(),force:true} : null;
    const ai = !settings && fromPanel && ketQuaCuoi?.model && !ketQuaCuoi.dungBanMau ? ketQuaCuoi : null;
    const picker = `<label>Chọn hồ sơ<select id="profilePicker" required>
      <option value="">Chọn mã hoặc tạo mới</option><option value="+">+ Tạo hồ sơ mới</option>
      ${profiles.map(p => `<option>${p.code}</option>`).join("")}</select></label>${codeField}`;
    showForm(fromPanel ? "Lưu vào hồ sơ" : (visit ? "Sửa phiếu" : "Thêm phiếu") + " · " + profile.code,`
      <p class="rec-tip">${where()}</p>
      ${fromPanel ? picker : ""}
      <label>Ngày xét nghiệm<input type="date" required id="visitDate" max="${Clinic.today()}" value="${visit?.date || Clinic.today()}"></label>
      <label>Chỉ số xét nghiệm<textarea id="visitInput" spellcheck="false" rows="6" placeholder="WBC 7.2 G/L&#10;HGB 146 g/L" required ${fromPanel ? "readonly" : ""}></textarea></label>
      <p>Cần nhận diện được mọi dòng để lưu. Với phiếu đa nhóm, có thể thêm khoảng trong ngoặc vuông. Hãy đối chiếu từng dòng với phiếu gốc.</p>
      <label id="visitConfirm" class="rec-check" hidden><input type="checkbox" id="visitRanges">Tôi đã kiểm tra đơn vị và các khoảng tham chiếu của bản này.</label>
      ${ai ? '<label class="rec-check"><input type="checkbox" id="keepAI">Lưu cả diễn giải AI đã qua kiểm tra tự động</label>' : ""}
      ${visit?.decision?.note ? `<p class="rec-tip">${thoat(visit.decision.note)}</p>` : ""}`,
      '<button value="draft">Lưu nháp</button><button value="send" class="primary">Chuyển duyệt</button>',
      action => commit(list => {
        const code = profile?.code || $("profilePicker").value;
        const p = code === "+" ? Clinic.createProfile(list,$("profileCode").value) : list.find(p => p.code === code);
        if (!p) throw new Error("Chọn một hồ sơ.");
        const config = settings || {force:visit?.level === "multi",confirmed:$("visitRanges").checked};
        const multi = config.force || Lab.extended($("visitInput").value);
        Clinic.save(p,{id:visit?.id, date:$("visitDate").value, text:$("visitInput").value,
          rule:multi ? document.documentElement.dataset.labs : rule, config, submit:action === "send", ai:$("keepAI")?.checked ? ai : null});
        return p.code;
      },action === "send" ? "Phiếu đã chuyển sang Chờ duyệt." : "Đã lưu bản nháp."));
    $("visitInput").value = fromPanel ? $("phieu").value : visit?.items.map(Lab.lineFor).join("\n") || "";
    $("visitInput").oninput = () => {
      $("visitRanges").checked = false;
      $("visitConfirm").hidden = fromPanel || !(visit?.level === "multi" || Lab.extended($("visitInput").value));
    };
    $("visitInput").oninput();
    if (fromPanel) {
      const select = $("profilePicker");
      select.onchange = () => {
        $("codeField").hidden = $("profileCode").disabled = select.value !== "+";
      };
      select.onchange();
      select.focus();
    }
  }

  $("savePanel").onclick = () => { stopAudio(); editVisit(); };
  $("newVisit").onclick = () => editVisit(active());

  function summary(v) {
    if (v.level === "multi") return `<p>${dateLabel(v.date)} · Bản ${v.revision} · ${thoat(v.rule)}</p>
      <div class="rec-table"><table><thead><tr><th>Chỉ số</th><th>Giá trị</th><th>Tham chiếu</th><th>Đối chiếu</th></tr></thead>
      <tbody>${v.items.map(k => `<tr><th>${thoat(displayCode(k.code))}</th><td>${thoat(k.goc)}</td>
        <td>${thoat(k.ref?.text || "—")}</td><td>${Lab.status[k.chieu]}</td></tr>
        <tr><td colspan="4">${thoat(k.ten)} · ${thoat(k.sentence)} ${thoat(k.origin || "")}</td></tr>`).join("")}</tbody></table></div>`;
    return `<p>${dateLabel(v.date)} · Bản ${v.revision} · ${thoat(v.source)} · ${thoat(v.rule)}</p>
      <div class="rec-table"><table><thead><tr><th>Chỉ số</th><th>Gốc</th><th>Quy đổi</th><th>Tham chiếu</th></tr></thead>
      <tbody>${v.items.map(k => `<tr><th>${thoat(displayCode(k.code))}</th><td>${thoat(k.goc)}</td>
        <td>${k.gt} ${thoat(k.dv)}</td><td>${k.thap}–${k.cao}</td></tr>
        <tr><td colspan="4">${thoat(k.sentence)}</td></tr>`).join("")}</tbody></table></div>
      ${v.closing ? `<p>${thoat(v.closing)}</p>` : ""}`;
  }

  function entry(e) {
    return `<b>${Clinic.actions[e.action]}</b> · Bản ${e.revision} · ${timeLabel(e.at)}
      ${e.reviewer ? " · " + thoat(e.reviewer) : ""}${e.note ? `<p>${thoat(e.note)}</p>` : ""}`;
  }

  function openVisit(id) {
    const profile = active();
    const v = profile?.visits.find(v => v.id === id);
    if (!v) return;
    const review = v.status === "pending";
    const approved = Clinic.printable(v);
    const controls = {
      pending:'<button value="reject">Yêu cầu sửa</button><button class="primary" value="approve">Duyệt phiếu</button>',
      approved:`<button value="revoke" class="danger">Thu hồi duyệt</button>
        <button type="button" class="primary" id="printApproved">${icon("print")}In bản đã duyệt</button>`,
      draft:'<button type="button" id="editVisit">Sửa phiếu</button><button value="send" class="primary">Chuyển duyệt</button>',
      returned:'<button type="button" class="primary" id="editVisit">Sửa phiếu</button>'
    };
    showForm("Phiếu xét nghiệm · " + profile.code,`
      <div class="inline">${badge(v)}<span class="${v.level}"><span class="pill">${shortName[v.level]}</span></span></div>
      ${v.decision ? `<div class="rec-tip">${entry(v.decision)}</div>` : ""}
      ${approved ? `<div class="inline visit-voice">
        <button type="button" id="listenVisit" class="quiet">${icon("play")}Nghe tóm tắt</button>
        <small id="visitCaption" role="status">Piper · Tiếng Việt tại máy</small></div>` : ""}
      ${summary(v)}
      ${approved ? `<details class="rec-log"><summary>Xuất FHIR R4 · JSON</summary>
        <p>Tệp chứa kết quả mô phỏng, không kèm ngày xét nghiệm, mã hồ sơ, người duyệt hay ghi chú. Tệp đã tải không được kho mã hóa bảo vệ.</p>
        <label>Chỉ chọn loại mẫu khi đã đối chiếu cho các chỉ số cần gắn mã LOINC
          <select id="fhirSpecimen"><option value="">Chưa xác nhận · chỉ dùng mã nội bộ</option>
            <option value="plasma">Huyết thanh hoặc huyết tương · sinh hóa</option>
            <option value="blood">Máu toàn phần · HbA1c</option></select></label>
        <button id="exportFHIR" type="button">Tải tệp JSON</button><p role="status" id="exportMsg"></p></details>` : ""}
      <details class="rec-log"><summary>Nhật ký và phiên bản (${v.history.length})</summary>
        ${v.history.map(e => `<div>${entry(e)}
          ${e.before ? `<details><summary>Xem bản ${e.before.revision} trước khi sửa</summary>${summary(e.before)}</details>` : ""}</div>`).join("")}
      </details>
      ${review || approved ? `<div class="review-box">
        <h3>${review ? "Duyệt phiếu" : "Thông tin khi cần thu hồi"}</h3>
        <p>Quy trình mô phỏng. Mã người duyệt do người dùng tự nhập, chưa xác minh danh tính.</p>
        <label>Mã người duyệt<input id="reviewer" required maxlength="24" placeholder="VD. BS-01"></label>
        <label>Ghi chú · bắt buộc khi ${review ? "yêu cầu sửa" : "thu hồi"}
          <textarea id="reviewNote" spellcheck="false" rows="2" maxlength="600" placeholder="Không ghi thông tin cá nhân"></textarea></label>
        ${review ? '<label class="rec-check"><input type="checkbox" id="verified">Tôi đã đối chiếu số liệu, đơn vị và diễn giải với phiếu gốc.</label>' : ""}
        </div>` : ""}`,controls[v.status], action => commit(list => {
        const target = list.find(p => p.code === profile.code).visits.find(x => x.id === id);
        Clinic.transition(target,action,{reviewer:$("reviewer")?.value,checked:$("verified")?.checked,note:$("reviewNote")?.value});
        return profile.code;
      },`${profile.code} · ${Clinic.actions[action]} thành công.`));
    if ($("editVisit")) $("editVisit").onclick = () => editVisit(profile,v);
    if (approved) $("listenVisit").onclick = () => playVisit(profile,v);
    if (approved) $("exportFHIR").onclick = async e => {
      const button = e.currentTarget;
      try {
        if (RecordVault.unlocked()) await RecordVault.current();
        if (!button.isConnected || active() !== profile) return;
        if (!Privacy.allowOutput("Tệp JSON")) return;
        if (RecordVault.unlocked()) await RecordVault.current();
        if (!button.isConnected || active() !== profile) return;
        const count = LabExport.download(v,$("fhirSpecimen").value);
        $("exportMsg").textContent = `Đã xuất ${v.items.length} kết quả. Có ${count} kết quả kèm mã LOINC.`;
      } catch (err) {
        if (button.isConnected) $("exportMsg").textContent = err.message;
      }
    };
    if (approved) $("printApproved").onclick = async () => {
      try {
        if (RecordVault.unlocked()) await RecordVault.current();
        if (!dialog.open || active() !== profile || !Clinic.printable(v) || !$("printApproved")) return;
        if (!Privacy.allowOutput("Bản in")) return;
        if (RecordVault.unlocked()) await RecordVault.current();
        if (!dialog.open || active() !== profile || !Clinic.printable(v)) return;
        printPermit = {v};
        window.print();
      } catch (err) {
        $("formError").textContent = err.message;
      } finally { printPermit = null; }
    };
  }

  // Only pre-recorded audio for stored visits.
  async function playVisit(profile, v) {
    const button = $("listenVisit"), caption = $("visitCaption");
    if (button.dataset.playing) return dungDoc();
    dungDoc();
    const turn = luotDoc;
    button.dataset.playing = "yes";
    button.innerHTML = icon("stop") + "Dừng";
    caption.textContent = "Đang chuẩn bị âm thanh…";
    stopListener = () => {
      delete button.dataset.playing;
      button.innerHTML = icon("play") + "Nghe tóm tắt";
      caption.textContent = "Piper · Tiếng Việt tại máy";
    };
    function finish(error) {
      if (turn !== luotDoc) return;
      dungDoc();
      caption.textContent = error || "Đã đọc xong.";
    }
    try {
      const clip = v.level === "multi" ? await LabUI.speech(v.items) :
        joinClips(await piperBank(),summaryClips(v.items,0));
      if (turn !== luotDoc) return;
      if (RecordVault.unlocked()) await RecordVault.current();
      if (turn !== luotDoc || active() !== profile || !Clinic.printable(v)) return;
      const {wav,segments} = clip;
      await phatWav(wav,finish,time => {
        const segment = segments.find(s => time < s.until);
        if (segment && turn === luotDoc) caption.textContent = segment.caption;
      });
    } catch (err) { finish(err.message || "Không phát được âm thanh."); }
  }

  window.addEventListener("beforeprint",() => {
    if ($("records").hidden && !dialog.open) return;
    const sheet = $("printSheet");
    if (!Clinic.printable(printPermit?.v)) {
      sheet.textContent = "Mở một phiếu đã duyệt và chọn In bản đã duyệt.";
      return;
    }
    const {v} = printPermit;
    sheet.innerHTML = `<b>HealthInfo · DEMO V4.5 · ĐÃ DUYỆT MÔ PHỎNG</b>
      <h1>Phiếu xét nghiệm · Bản ${v.revision}</h1>
      <table><thead><tr><th>Chỉ số</th><th>Kết quả</th><th>Tham chiếu</th><th>Đối chiếu</th></tr></thead>
      <tbody>${v.items.map(k => {
        const reference = k.ref?.text ?? (Number.isFinite(k.thap) ? k.thap+"–"+k.cao : "—");
        const result = k.qual ?? (k.gt + " " + k.dv);
        return `<tr><th>${thoat(displayCode(k.code))}</th><td>${thoat(result)}</td>
          <td>${thoat(reference)}</td><td>${thoat(k.muc ? shortName[k.muc] : Lab.status[k.chieu])}</td></tr>`;
      }).join("")}</tbody></table>
      <p>Chỉ dùng để nghiên cứu. Mã người duyệt chưa xác minh. Không dùng để chẩn đoán.</p>`;
    printPermit = null;
  });

  $("records").addEventListener("click",e => {
    const profile = e.target.closest("[data-profile]");
    const visit = e.target.closest("[data-visit]");
    if (profile) {
      selected = profile.dataset.profile;
      $("statusFilter").value = queueOnly ? "pending" : "";
      message("");
      render();
    } else if (visit) openVisit(visit.dataset.visit);
  });
  $("findPatient").oninput = render;
  $("allPatients").onclick = $("pendingPatients").onclick = e => {
    queueOnly = e.currentTarget.id === "pendingPatients";
    $("statusFilter").value = queueOnly ? "pending" : "";
    render();
  };
  $("statusFilter").onchange = showVisits;
  $("metric").onchange = $("approvedOnly").onchange = drawChart;
  if (window.ResizeObserver) new ResizeObserver(() => {
    if (!$("records").hidden) drawChart();
  }).observe($("trend"));

  function stopAudio() {
    dungDoc();
  }

  function navigate() {
    const vault = location.hash === "#vault";
    const records = location.hash === "#records" || vault;
    if (records && busy) {
      history.replaceState(null,"",location.pathname + location.search);
      return;
    }
    if (records) stopAudio();
    if (dialog.open && !working) closeForm();
    $("workspace").hidden = $("compare").hidden = records;
    $("records").hidden = !records;
    $(records ? "cbcLink" : "recordsLink").removeAttribute("aria-current");
    $(records ? "recordsLink" : "cbcLink").setAttribute("aria-current","page");
    if (records) render();
    if (vault) {
      history.replaceState(null,"",location.pathname + location.search + "#records");
      if (!RecordVault.unlocked()) $("vaultAction").click();
    }
    if (records || location.hash === "#phieu") window.scrollTo(0,0);
  }
  for (const id of ["myHealthLink","loginLink","miniOpen"]) {
    $(id).onclick = e => {
      if (busy || working || !confirmIfLeaving()) return e.preventDefault();
      dungDoc();
    };
  }
  function confirmIfLeaving() {
    if (sampleText() && !trialChanged && !$("labRanges").value.trim() && !temporary.some(p => p.personalLink)) return true;
    return confirm("Mở Sức khỏe của tôi? Trang sẽ đóng phiên này. Phiếu chưa lưu và thay đổi ở phiên thử sẽ mất.");
  }
  $("recordsLink").onclick = e => { if (busy) e.preventDefault(); };
  window.addEventListener("hashchange",navigate);
  navigate();
})();
