/* Đọc văn bản tự do qua giọng thiết bị hoặc Gemini Live.
   Tóm tắt Piper dùng các đoạn âm thanh cố định trong player.js. */

const WS_GEMINI = "wss://generativelanguage.googleapis.com/ws/" +
  "google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent";
const MODEL_LIVE = "models/gemini-3.8-live";
const DAN_DOC = "Bạn chỉ đọc lại nguyên văn đoạn văn người dùng gửi, bằng tiếng Việt. " +
  "Không chào hỏi, không bình luận, không tóm tắt, không thêm bớt chữ nào.";

let dangDoc = null;          // doi tuong Audio dang phat
let dangNoi = null;          // ket noi WebSocket dang mo
let luotDoc = 0;             // bam doc lan thu may, de bo qua ket qua cu

let utterance = null;
let stopListener;

function dungDoc() {
  luotDoc++;
  if (utterance) {
    utterance = null;
    window.speechSynthesis.cancel();
  }
  if (dangDoc) {
    const audio = dangDoc;
    dangDoc = null;
    audio.onended = audio.onerror = audio.ontimeupdate = null;
    audio.pause();
    URL.revokeObjectURL(audio.src);
    audio.removeAttribute("src");
  }
  if (dangNoi) { dangNoi.close(); dangNoi = null; }
  const notify = stopListener;
  stopListener = null;
  notify?.();
}

/* Gom ket qua bon tang thanh doan van de doc */
function chuDeDoc(ketQua) {
  const ketCau = (t) => (/[.!?]$/.test(t) ? t : t + ".");
  const cau = ketQua.out.items.map((it) => {
    const k = ketQua.kq.ket.find((x) => x.code === it.code);
    let t = (it.explanation || "").replace(/\s+/g, " ").trim();
    // tranh doc lap ten chi so khi cau giai thich da bat dau bang chinh ten do
    if (k && !t.toLowerCase().startsWith(k.ten.toLowerCase())) t = k.ten + ": " + t;
    return ketCau(t);
  });
  if (ketQua.out.closing) cau.push(ketCau(ketQua.out.closing.trim()));
  return cau.join(" ").replace(/\s*\.\s*\./g, ".");
}

// ---------------------------------------------------------------- giong trinh duyet
function giongViet() {
  return (window.speechSynthesis?.getVoices() || [])
    .filter(v => /^vi(?:[-_]|$)/i.test(v.lang) || /vietnamese/i.test(v.name))
    .sort((a, b) => Number(b.localService) - Number(a.localService));
}

let tocDo = 1;
function datTocDo(v) {
  tocDo = Math.min(1.5, Math.max(0.8, Number(v) || 1));
  if (dangDoc) dangDoc.playbackRate = tocDo;
}

// Đọc từng câu để nút dừng luôn có hiệu lực trên văn bản dài.
function docBangTrinhDuyet(chu, voice, xong) {
  if (!window.speechSynthesis || !voice) throw new Error("Chưa chọn giọng tiếng Việt.");
  const luot = luotDoc;
  const sentences = chu.split(/(?<=[.!?])\s+/).filter(Boolean);
  function next() {
    if (luot !== luotDoc) return;
    if (!sentences.length) { utterance = null; xong(); return; }
    const u = new SpeechSynthesisUtterance(sentences.shift());
    utterance = u;
    u.voice = voice;
    u.lang = voice.lang || "vi-VN";
    u.rate = tocDo;
    u.onend = next;
    u.onerror = e => {
      if (luot !== luotDoc) return;
      utterance = null;
      xong(e.error || "Trình duyệt gặp lỗi khi đọc.");
    };
    window.speechSynthesis.speak(u);
  }
  next();
}

// Dùng một trình phát cho Piper và Gemini. Thu hồi URL khi dừng hoặc đọc xong.
async function phatWav(blob, done, tick) {
  const au = new Audio(URL.createObjectURL(blob));
  dangDoc = au;
  au.preservesPitch = true;
  au.playbackRate = tocDo;
  au.ontimeupdate = () => tick?.(au.currentTime);
  au.onended = () => { if (dangDoc === au) done(); };
  au.onerror = () => { if (dangDoc === au) done("Không phát được âm thanh."); };
  await au.play();
}

// ---------------------------------------------------------------- Gemini Live
/* Ghep cac manh PCM 16 bit 24 kHz thanh mot file WAV phat duoc */
function ghepWav(manh, tanSo = 24000) {
  const tong = manh.reduce((s, x) => s + x.length, 0);
  const buf = new ArrayBuffer(44 + tong);
  const dv = new DataView(buf);
  const chu = (vt, s) => [...s].forEach((c, i) => dv.setUint8(vt + i, c.charCodeAt(0)));
  chu(0, "RIFF"); dv.setUint32(4, 36 + tong, true); chu(8, "WAVEfmt ");
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, tanSo, true); dv.setUint32(28, tanSo * 2, true);
  dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
  chu(36, "data"); dv.setUint32(40, tong, true);
  const ra = new Uint8Array(buf);
  let vt = 44;
  for (const m of manh) { ra.set(m, vt); vt += m.length; }
  return new Blob([buf], { type: "audio/wav" });
}

const giaiMaB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

function docBangGeminiLive(chu, khoa, giong, bao, done) {
  return new Promise((xong, hong) => {
    const luot = luotDoc;                    // dau moc cua lan bam nay
    const ws = new WebSocket(`${WS_GEMINI}?key=${encodeURIComponent(khoa)}`);
    dangNoi = ws;
    const manh = [];
    let loi = null, complete = false;

    const hetGio = setTimeout(() => { loi = loi || new Error("quá lâu không thấy phản hồi"); ws.close(); }, 60000);

    ws.onopen = () => ws.send(JSON.stringify({
      setup: {
        model: MODEL_LIVE,
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: giong || "vi-vn-csagent-4" } },
            languageCode: "vi-VN",
          },
        },
        systemInstruction: { parts: [{ text: DAN_DOC }] },
      },
    }));

    ws.onmessage = async (ev) => {
      let m;
      try {
        m = JSON.parse(typeof ev.data === "string" ? ev.data : await ev.data.text());
      } catch (e) { return; }
      if (luot !== luotDoc || ws.readyState !== WebSocket.OPEN) return;
      if (m.setupComplete) {
        bao && bao("đang tạo giọng đọc…");
        ws.send(JSON.stringify({
          clientContent: { turns: [{ role: "user", parts: [{ text: chu }] }], turnComplete: true },
        }));
        return;
      }
      for (const p of m.serverContent?.modelTurn?.parts || [])
        if (p.inlineData?.data) manh.push(giaiMaB64(p.inlineData.data));
      if (m.serverContent?.turnComplete || m.serverContent?.generationComplete) { complete = true; ws.close(); }
    };

    ws.onerror = () => { loi = loi || new Error("không kết nối được tới Gemini, kiểm tra khóa API và mạng"); };

    ws.onclose = () => {
      clearTimeout(hetGio);
      if (dangNoi === ws) dangNoi = null;
      // nguoi dung da bam doc lan khac trong luc cho, bo ket qua cu di
      if (luot !== luotDoc) return xong({ giay: 0, boQua: true });
      if (loi || !complete || !manh.length) return hong(loi || new Error("Gemini chưa trả về đủ âm thanh."));
      phatWav(ghepWav(manh), done).then(() => xong({boQua: luot !== luotDoc})).catch(hong);
    };
  });
}
