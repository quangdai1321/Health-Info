"use strict";

const LabUI = (() => {
  const clips = {"intro":[0,45991,"Mời bạn nghe tóm tắt theo nhóm xét nghiệm."],
    "cbc":[45991,26023,"Nhóm công thức máu."],
    "hem":[72014,27047,"Nhóm huyết học mở rộng."],
    "sugar":[99061,19111,"Nhóm đường huyết."],
    "liver":[118172,18087,"Nhóm gan mật."],
    "kidney":[136259,30119,"Nhóm thận và chuyển hóa."],
    "lipid":[166378,20391,"Nhóm mỡ máu."],
    "ions":[186769,32935,"Nhóm điện giải và khoáng chất."],
    "urine":[219704,21433,"Nhóm nước tiểu."],
    "thyroid":[241137,21773,"Nhóm tuyến giáp."],
    "coag":[262910,18599,"Nhóm đông máu."],
    "immune":[281509,31422,"Nhóm viêm và miễn dịch."],
    "infection":[312931,28583,"Nhóm sàng lọc nhiễm trùng."],
    "tumor":[341514,28071,"Nhóm dấu ấn ung thư."],
    "vit":[369585,26535,"Nhóm sắt và vitamin."],
    "hormone":[396120,21944,"Nhóm nội tiết."],
    "heart":[418064,18599,"Nhóm tim mạch."],
    "digest":[436663,20903,"Nhóm tiêu hóa."],
    "bloodgas":[457566,21671,"Nhóm khí máu."],
    "high":[479237,42919,"Có kết quả cao hơn khoảng tham chiếu."],
    "low":[522156,42919,"Có kết quả thấp hơn khoảng tham chiếu."],
    "within":[565075,39847,"Có kết quả nằm trong khoảng tham chiếu."],
    "qual":[604922,58279,"Có kết quả định tính, vui lòng đối chiếu với phiếu gốc."],
    "none":[663201,55719,"Có số đo chưa được đối chiếu với khoảng tham chiếu."],
    "partial":[718920,37031,"Một số dòng chưa nhận diện được."],
    "end":[755951,71591,"Bạn hãy xem từng chỉ số trên màn hình và trao đổi với bác sĩ."]};
  const sample = `Glucose 5.3 mmol/L [4–6]
HbA1c 5.6 %
AST 32 U/L [<40]
ALT 46 U/L [<40]
Creatinin 80 µmol/L
HDL-C 1.4 mmol/L
U-NIT Âm tính
U-PRO +`;
  let panel = null, audio;
  const current = () => panel;
  const ids = ["labSite","labSex","labAge","labRanges"];
  function config() {
    return {site:$("labSite").value.trim().toUpperCase(),sex:$("labSex").value,
      age:$("labAge").value,rules:$("labRanges").value,confirmed:$("rangeConfirmed").checked};
  }
  function clearConfig() {
    for (const id of ids) $(id).value = "";
    $("rangeConfirmed").checked = false;
  }
  function groupsOf(items) {
    return [...new Set(items.map(k => k.group))];
  }
  function options(groups) {
    return '<option value="">Tất cả nhóm</option>' + groups.map(id =>
      `<option value="${id}">${Lab.groups[id]}</option>`).join("");
  }

  function catalog() {
    const search = Lab.clean($("catalogFind").value);
    const group = $("catalogGroup").value;
    const rows = Lab.catalog.filter(k => (!group || group === k.group) &&
      [k.ten,k.code,Lab.label(k.code),...k.aliases].some(s => Lab.clean(s).includes(search)));
    $("catalogCount").textContent = `${rows.length} / ${Lab.catalog.length} chỉ số · ${groupsOf(rows).length} nhóm`;
    $("catalogList").innerHTML = rows.map(k => `<button data-code="${k.code}">
      <span><b>${thoat(Lab.label(k.code))}</b> · ${thoat(k.ten)}
        <small>${Lab.groups[k.group]} · ${thoat(Lab.unitLabel(k))}</small></span>${icon("plus")}</button>`).join("") ||
      '<p>Không tìm thấy chỉ số phù hợp.</p>';
    $("catalogList").scrollTop = 0;
  }

  const shown = () => panel.items.filter(k => !$("labFilter").value || k.group === $("labFilter").value);
  const value = k => k.qual ?? k.goc;
  function draw() {
    const items = shown();
    const matched = items.filter(k => ["within","high","low"].includes(k.chieu));
    const count = matched.filter(k => k.chieu !== "within").length;
    $("labStats").innerHTML = `<div><b>${items.length}</b> chỉ số</div><div><b>${matched.length}</b> đã so sánh</div><div><b>${matched.length ? count : "—"}</b> ngoài khoảng</div>`;
    $("labListen").disabled = !items.length;
    $("labItems").innerHTML = groupsOf(items).map(group => {
      const rows = items.filter(k => k.group === group);
      return `<section><h3>${Lab.groups[group]} <span>${rows.length}</span></h3>` +
        rows.map(k => `<details>
          <summary><span><b>${thoat(Lab.label(k.code))}</b><small>${thoat(k.ten)}</small></span>
            <strong>${thoat(value(k))}</strong>
            <span class="lab-ref">${thoat(k.ref?.text || "—")}</span>
            <span class="lab-status ${k.chieu}">${Lab.status[k.chieu]}</span>${icon("down")}</summary>
          <p>${thoat(k.sentence)}${k.ref ? " Tham chiếu " + thoat(k.ref.text + " " + k.dv + " · " + k.origin) : ""}</p>
        </details>`).join("") + "</section>";
    }).join("");
  }

  function update(text,confirming = false) {
    if (!confirming) $("rangeConfirmed").checked = false;
    const settings = config();
    const multi = Lab.extended(text) || !!settings.rules.trim();
    panel = multi ? Lab.parse(text,settings) : null;
    $("workspace").classList.toggle("multi",multi);
    $("labView").hidden = !multi;
    $("summary").setAttribute("aria-labelledby", multi ? "labOverview" : "overview");
    $("aiMode").lastChild.textContent = multi ? "Cho phép quét ảnh" : "Dùng AI";

    if (!multi) return false;
    const {items,errors} = panel;
    $("labErrors").textContent = errors.join("\n");
    $("rangeCheck").hidden = !items.some(k => k.ref);
    $("labNotice").textContent = errors.length ? "Cần sửa các dòng lỗi trước khi lưu." :
      !settings.confirmed && items.some(k => k.ref) ? "Đối chiếu và xác nhận khoảng tham chiếu để lưu." : "";
    $("sample").textContent = (text === sample ? "Mẫu giả lập" : "Đa nhóm") + " · " + items.length + " chỉ số";
    const filter = $("labFilter").value;
    $("labFilter").innerHTML = options(groupsOf(items));
    if (confirming && groupsOf(items).includes(filter)) $("labFilter").value = filter;
    draw();
    return true;
  }

  function print() {
    if (panel.errors.length || !panel.items.length) return "<p>Hãy kiểm tra các dòng chưa nhận diện được trước khi in.</p>";
    return `<table><thead><tr><th>Chỉ số</th><th>Kết quả</th><th>Tham chiếu</th><th>Đối chiếu</th></tr></thead>
      <tbody>${panel.items.map(k => `<tr><th>${thoat(Lab.label(k.code))} · ${thoat(k.ten)}</th>
      <td>${thoat(value(k))}</td><td>${thoat(k.ref ? k.ref.text + " · " + k.origin : "—")}</td>
      <td>${Lab.status[k.chieu]}</td></tr>`).join("")}</tbody></table>`;
  }

  async function speech(items,partial = false) {
    const keys = ["intro"];
    if (partial) keys.push("partial");
    for (const group of groupsOf(items)) {
      keys.push(group);
      const seen = new Set(items.filter(k => k.group === group).map(k => k.chieu));
      for (const name of ["high","low","within","qual","none"]) if (seen.has(name)) keys.push(name);
    }
    keys.push("end");
    audio ??= loadPiper("lab-vi.mp3",clips.end).catch(err => { audio = null; throw err; });
    return joinClips(await audio,keys,clips);
  }
  async function play() {
    const button = $("labListen"), caption = $("labCaption");
    if (button.dataset.playing) return dungDoc();
    dungDoc();
    const turn = luotDoc;
    button.dataset.playing = "yes";
    button.innerHTML = icon("stop")+"Dừng";
    caption.textContent = "Đang chuẩn bị…";
    stopListener = () => {
      delete button.dataset.playing;
      button.innerHTML = icon("play")+"Nghe theo nhóm";
      caption.textContent = "Piper · Tiếng Việt tại máy";
    };
    function finish(error) {
      if (turn !== luotDoc) return;
      dungDoc();
      caption.textContent = error || "Đã đọc xong.";
    }
    try {
      const {wav,segments} = await speech(shown(),panel.errors.length);
      if (turn !== luotDoc) return;
      await phatWav(wav,finish,time => {
        const clip = segments.find(s => time < s.until);
        if (clip && turn === luotDoc) caption.textContent = clip.caption;
      });
    } catch (e) { finish(e.message); }
  }

  function init() {
    const dialog = $("catalogDialog");
    $("catalogGroup").innerHTML = options(Object.keys(Lab.groups));
    $("catalogOpen").onclick = () => {
      dungDoc();
      $("catalogFind").value = $("catalogGroup").value = "";
      catalog();
      dialog.showModal();
      $("catalogFind").focus();
    };
    $("catalogFind").oninput = $("catalogGroup").onchange = catalog;
    $("catalogClose").onclick = () => dialog.close();
    $("catalogList").onclick = e => {
      const code = e.target.closest("[data-code]")?.dataset.code;
      if (!code) return;
      const k = Lab.byCode.get(code);
      dialog.close();
      const input = $("phieu");
      const unit = k.units.find(u => !["Q","1"].includes(u));
      const prefix = input.value.trimEnd() ? input.value.trimEnd() + "\n" : "";
      input.value = prefix + Lab.label(code) + " ";
      const cursor = input.value.length;
      if (unit) input.value += " " + unit;
      input.focus();
      input.setSelectionRange(cursor,cursor);
      input.scrollTop = input.scrollHeight;
      preview();
    };
    $("mixedSample").onclick = () => {
      if ($("phieu").value.trim() && !VI_DU.includes($("phieu").value) && $("phieu").value !== sample &&
          !confirm("Thay nội dung đang nhập bằng phiếu giả lập?")) return;
      changeSample(sample);
    };
    $("labListen").onclick = play;
    $("labFilter").onchange = () => { dungDoc(); draw(); };
    $("rangeConfirmed").onchange = () => { dungDoc(); update($("phieu").value,true); khoa(false); };
    for (const id of ids) $(id).oninput = () => preview();
    $("clearConfig").onclick = () => { clearConfig(); preview(); };
  }
  return {init,update,current,print,speech,config,clearConfig};
})();
