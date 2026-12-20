/* Piper vi_VN-vais1000-medium. Start and length in PCM samples at 22,050 Hz.
   One static file for the entire vocabulary, independent of the user's data. */
const clipMap = {
  start: [0, 43687, "Mời bạn nghe tóm tắt kết quả xét nghiệm."],
  partial: [43687, 80551, "Một số dòng chưa đọc được. Bản tóm tắt chỉ gồm các chỉ số đã nhận diện."],
  cao: [124238, 51623, "Các chỉ số cao hơn khoảng tham chiếu gồm."],
  thap: [175861, 48551, "Các chỉ số thấp hơn khoảng tham chiếu gồm."],
  onlyHigh: [224412, 50087, "Có một chỉ số cao hơn khoảng tham chiếu."],
  onlyLow: [274499, 45735, "Có một chỉ số thấp hơn khoảng tham chiếu."],
  within: [320234, 61607, "Các chỉ số đã đọc được đều nằm trong khoảng tham chiếu."],
  single: [381841, 42919, "Chỉ số này nằm trong khoảng tham chiếu."],
  remaining: [424760, 51623, "Các chỉ số còn lại nằm trong khoảng tham chiếu."],
  lastOne: [476383, 47271, "Chỉ số còn lại nằm trong khoảng tham chiếu."],
  end: [523654, 59815, "Bạn hãy đối chiếu với phiếu gốc và trao đổi với bác sĩ."],
  PLT: [583469, 23207, "Số lượng tiểu cầu."],
  PDW: [606676, 38823, "Độ phân bố kích thước tiểu cầu."],
  WBC: [645499, 23463, "Số lượng bạch cầu."],
  NEUT_PCT: [668962, 37287, "Tỷ lệ bạch cầu trung tính."],
  LYMPH_PCT: [706249, 29863, "Tỷ lệ bạch cầu lim phô."],
  MONO_PCT: [736112, 30887, "Tỷ lệ bạch cầu mô nô."],
  EOS_PCT: [766999, 34727, "Tỷ lệ bạch cầu ưa a xít."],
  BASO_PCT: [801726, 34215, "Tỷ lệ bạch cầu ưa ba zơ."],
  NEUT_ABS: [835941, 31399, "Số lượng bạch cầu trung tính."],
  LYMPH_ABS: [867340, 33191, "Số lượng bạch cầu lim phô."],
  MONO_ABS: [900531, 31655, "Số lượng bạch cầu mô nô."],
  EOS_ABS: [932186, 36775, "Số lượng bạch cầu ưa a xít."],
  BASO_ABS: [968961, 34727, "Số lượng bạch cầu ưa ba zơ."],
  RBC: [1003688, 23975, "Số lượng hồng cầu."],
  HGB: [1027663, 24487, "Lượng huyết sắc tố."],
  HCT: [1052150, 24999, "Dung tích hồng cầu."],
  MCV: [1077149, 30119, "Thể tích trung bình hồng cầu."],
  MCH: [1107268, 37799, "Lượng huyết sắc tố trung bình hồng cầu."],
  MCHC: [1145067, 32679, "Nồng độ huyết sắc tố trung bình."],
  RDW: [1177746, 35495, "Độ phân bố kích thước hồng cầu."],
  MPV: [1213241, 30119, "Thể tích trung bình tiểu cầu."],
  PCT: [1243360, 28327, "Thể tích khối tiểu cầu."],
};

function summaryClips(items, skipped) {
  if (!items.length || new Set(items.map(k => k.code)).size !== items.length) return [];
  const keys = ["start"];
  if (skipped) keys.push("partial");
  for (const dir of ["cao", "thap"]) {
    const group = items.filter(k => k.chieu === dir);
    if (!group.length) continue;
    keys.push(group.length > 1 ? dir : dir === "cao" ? "onlyHigh" : "onlyLow");
    for (const k of group) keys.push(k.code);
  }
  const normal = items.filter(k => k.chieu === "trong_khoang").length;
  if (normal === items.length) keys.push(normal === 1 ? "single" : "within");
  else if (normal) keys.push(normal === 1 ? "lastOne" : "remaining");
  keys.push("end");
  return keys;
}

const piperRate = 22050;
let audioBank;
function piperBank() {
  audioBank ??= loadPiper().catch(error => { audioBank = null; throw error; });
  return audioBank;
}
async function loadPiper(file = "piper-vi.mp3", lastClip = clipMap.PCT) {
  if (location.protocol === "file:") {
    throw new Error("Mở bản web hoặc localhost để nghe Piper.");
  }
  const response = await fetch(file, { credentials: "omit" });
  if (!response.ok) throw new Error("Chưa tải được giọng Piper. Hãy thử lại.");
  const decoder = new OfflineAudioContext(1, 1, piperRate);
  const buffer = await decoder.decodeAudioData(await response.arrayBuffer());
  const samples = buffer.getChannelData(0);
  const [start, length] = lastClip;
  if (Math.abs(samples.length - start - length) > piperRate * 0.08) {
    throw new Error("Gói giọng đọc chưa khớp. Hãy tải lại trang.");
  }
  const aligned = new Int16Array(start + length);
  aligned.set(Int16Array.from(samples.subarray(0, aligned.length), x => Math.round(Math.max(-1, Math.min(1, x)) * 32767)));
  return aligned;
}

function joinClips(samples, keys, clips = clipMap) {
  let size = 0;
  const segments = keys.map(key => {
    const [start, length, caption] = clips[key];
    size += length;
    return { key, caption, until: size / piperRate,
      data: new Uint8Array(samples.buffer, start * 2, length * 2) };
  });
  return { segments, duration: size / piperRate, wav: ghepWav(segments.map(s => s.data), piperRate) };
}

function initPlayer() {
  let keys = [];
  const signal = $("signal");
  for (let i = 0; i < 76; i++) {
    const bar = document.createElement("i");
    bar.style.height = (4 + Math.abs(Math.sin(i * 1.7) * Math.cos(i / 7)) * 23) + "px";
    signal.appendChild(bar);
  }
  function showButton(label, glyph) {
    $("listen").setAttribute("aria-label", label);
    $("listen").title = label;
    $("listen").innerHTML = icon(glyph);
  }
  function state(playing) {
    showButton(playing ? "Tạm dừng" : "Tiếp tục", playing ? "pause" : "play");
    $("now").textContent = playing ? "Đang đọc tóm tắt" : "Đã tạm dừng";
  }
  function idle(message) {
    $("player").classList.remove("active");
    $("progress").style.width = "0";
    $("halt").hidden = $("elapsed").hidden = true;
    $("elapsed").textContent = "";
    $("listen").disabled = !keys.length;
    showButton("Nghe tóm tắt", "play");
    $("now").textContent = "Nghe tóm tắt";
    $("caption").textContent = message || "Piper · Giọng nữ tiếng Việt";
  }
  function time(s) {
    return Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  }
  async function play(sample) {
    dungDoc();
    const id = luotDoc;
    const selected = sample ? ["start", "end"] : keys;
    if (!selected.length) return;
    function finish(error) {
      if (id !== luotDoc) return;
      dungDoc();
      const message = error || "Đã đọc xong.";
      if (sample) $("testStatus").textContent = message;
      else idle(message);
    }
    if (sample) {
      $("stopTest").hidden = false;
      $("testStatus").textContent = "Đang chuẩn bị giọng Piper…";
      stopListener = () => { $("stopTest").hidden = true; $("testStatus").textContent = ""; };
    } else {
      $("player").classList.add("active");
      $("halt").hidden = false;
      $("listen").disabled = true;
      $("caption").textContent = "Đang chuẩn bị âm thanh…";
      stopListener = () => idle();
    }
    try {
      const bank = await piperBank();
      if (id !== luotDoc) return;
      const { segments, duration, wav } = joinClips(bank, selected);
      function tick(current) {
        if (id !== luotDoc || sample) return;
        const part = segments.find(s => current < s.until);
        if (part && $("caption").textContent !== part.caption) $("caption").textContent = part.caption;
        $("progress").style.width = Math.min(100, current * 100 / duration) + "%";
        $("elapsed").textContent = time(current) + " / " + time(duration);
      }
      await phatWav(wav, finish, tick);
      if (id !== luotDoc) return;
      if (sample) $("testStatus").textContent = "Đang nghe thử Piper…";
      else {
        state(true);
        tick(0);
        $("elapsed").hidden = $("listen").disabled = false;
      }
    } catch (e) { finish(e.message || "Không phát được âm thanh."); }
  }
  $("listen").onclick = async () => {
    if (!$("player").classList.contains("active") || !dangDoc) return play(false);
    const current = dangDoc;
    if (!current.paused) { current.pause(); state(false); return; }
    try {
      await current.play();
      if (current === dangDoc) state(true);
    } catch {
      if (current === dangDoc) { dungDoc(); idle("Hãy bấm nghe lại."); }
    }
  };
  $("halt").onclick = dungDoc;
  $("samplePiper").onclick = () => play(true);
  return (items, skipped) => {
    keys = summaryClips(items, skipped);
    const duplicate = items.length && !keys.length;
    idle(duplicate ? "Kiểm tra chỉ số trùng trước khi nghe." :
      !keys.length ? "Nhập phiếu để nghe." : "");
  };
}
