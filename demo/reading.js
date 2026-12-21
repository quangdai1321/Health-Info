"use strict";

// Match the reference band and markers in the overview, using normalized units.
function readingCard(k, explanation) {
  const value = Number(k.gt.toPrecision(12));
  const converted = k.goc !== String(value) && k.goc !== value + " " + k.dv;
  const within = k.chieu === "trong_khoang";
  const meaning = explanation || k.congdung[0].toUpperCase() + k.congdung.slice(1) + ".";
  const glyph = levels.find(([level]) => level === k.muc)[2];
  const position = Math.max(1, Math.min(99, 25 + 50 * (k.gt - k.thap) / (k.cao - k.thap)));
  const limit = k.chieu === "cao" ? "cao hơn giới hạn trên " + k.cao :
    k.chieu === "thap" ? "thấp hơn giới hạn dưới " + k.thap :
    "nằm trong khoảng " + k.thap + "–" + k.cao;
  return `<article class="result-item ${k.muc}" data-code="${k.code}" data-group="${within ? "within" : "outside"}">
    <div class="result-label">
      <span class="result-level">${icon(glyph)}${shortName[k.muc]}</span>
      <h3><strong>${thoat(displayCode(k.code))}</strong> ${thoat(k.ten)}</h3>
    </div>
    <p>${thoat(meaning)}</p>
    <div class="result-reading">
      <span class="result-value"><span><strong>${value}</strong> ${thoat(k.dv)}</span>
        ${within ? "" : `<span class="result-direction">${icon(k.chieu)}${k.chieu === "cao" ? "Cao" : "Thấp"}</span>`}
      </span>
      <span>Tham chiếu <strong>${k.thap}–${k.cao} ${thoat(k.dv)}</strong></span>
    </div>
    <div class="reading-scale" aria-hidden="true" style="--mark:${position}%"><i></i></div>
    <details class="reading-detail">
      <summary><span>Xem chi tiết</span><span>Thu gọn</span>${icon("down")}</summary>
      <div>Giá trị nhập ban đầu là <strong>${thoat(k.goc)}</strong>.
        ${converted ? `Sau quy đổi, giá trị là <strong>${value} ${thoat(k.dv)}</strong>.` : ""}
        Kết quả ${limit} ${thoat(k.dv)}.</div>
      <small>Dải màu xanh ở giữa biểu thị khoảng tham chiếu của bản nghiên cứu.</small>
    </details>
    ${converted ? `<small class="reading-original">Đã nhập ${thoat(k.goc)}</small>` : ""}
  </article>`;
}

// Use the browser's scroll position, including when a second output column
// is open. A manual wheel, touch or navigation key always takes priority.
function initReading() {
  const panel = $("systemPanel"), bar = $("readingBar"), filter = $("resultFilter");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let ordered = [], summary = "", current, following = true, frame, paused = false;
  const groupButtons = [...filter.querySelectorAll("button")];
  const cards = () => $("he").querySelectorAll(".result-item");

  function stopScroll() {
    cancelAnimationFrame(frame);
  }
  function scrollToY(y) {
    stopScroll();
    const start = window.scrollY;
    const end = Math.max(0,Math.min(y,document.documentElement.scrollHeight-innerHeight));
    if (motion.matches || Math.abs(end-start) < 20) return window.scrollTo(0,end);
    const began = performance.now();
    function move(time) {
      const t = Math.min(1,Math.max(0,(time-began)/440));
      window.scrollTo(0,start+(end-start)*t*t*(3-2*t));
      if (t < 1) frame = requestAnimationFrame(move);
    }
    frame = requestAnimationFrame(move);
  }
  function reveal() {
    $("readingTitle").focus({preventScroll:true});
    scrollToY(panel.getBoundingClientRect().top + scrollY - 12);
  }
  function clear() {
    stopScroll();
    for (const button of groupButtons) button.setAttribute("aria-pressed","false");
    ordered = [];
    current = null;
    summary = "";
    for (const id of ["resultLevels","ttDoc"]) $(id).replaceChildren();
    for (const id of ["readingState","hangDoc","resultFilter","resultActions"]) $(id).hidden = true;
    for (const button of groupButtons) button.querySelector("span").textContent = "";
  }
  function choose(group) {
    for (const button of groupButtons) button.setAttribute("aria-pressed",button.dataset.result === group);
    for (const card of cards()) card.hidden = group !== "all" && group !== card.dataset.group;
    const toggle = $("withinToggle");
    if (toggle) {
      toggle.hidden = group === "within";
      const expanded = group === "all";
      toggle.setAttribute("aria-expanded",expanded);
      const names = ordered.filter(k => k.muc === MUC.BT).map(k => displayCode(k.code));
      toggle.innerHTML = icon("check") + "<span>" + (expanded ? "Thu gọn" : "Xem thêm") + " " +
        names.length + " chỉ số trong khoảng" + (expanded ? "" : "<small>" + thoat(names.join(" · ")) + "</small>") +
        "</span>" + icon("down");
    }
    $("resultSummary").textContent = group === "within"
      ? "Đang xem các chỉ số trong khoảng tham chiếu." : summary;
  }
  filter.onclick = e => {
    const button = e.target.closest("button[data-result]");
    if (!button) return;
    dungDoc();
    choose(button.dataset.result);
  };
  function render(items, ai = []) {
    const high = items.filter(k => k.chieu === "cao").length;
    const low = items.filter(k => k.chieu === "thap").length;
    const outside = high + low;
    const counts = {all:items.length, outside, within:items.length - outside};
    const parts = [];
    if (high) parts.push(high + " chỉ số cao hơn");
    if (low) parts.push(low + (high ? " thấp hơn" : " chỉ số thấp hơn"));
    summary = (outside ? parts.join(", ") : items.length + " chỉ số trong") + " khoảng tham chiếu.";
    const mixed = outside > 0 && counts.within > 0;
    filter.hidden = !mixed;
    for (const button of groupButtons) button.querySelector("span").textContent = counts[button.dataset.result];

    // The same order is used by both voice engines, without changing the record.
    const priority = levels.slice().reverse();
    ordered = priority.flatMap(([level]) => items.filter(k => k.muc === level));
    $("resultLevels").innerHTML = priority.map(([level,label,glyph]) => {
      const count = items.filter(k => k.muc === level).length;
      return `<span class="${level}">${icon(glyph)}<b>${count}</b> ${label}</span>`;
    }).join("");
    const content = ordered.map(k => readingCard(k,ai.find(it => it.code === k.code)?.explanation));
    const more = mixed ? `<button id="withinToggle" data-fill="${outside % 2 === 1}" aria-controls="readingList"></button>` : "";
    $("he").insertAdjacentHTML("beforeend",`<div id="readingList" class="result-cards">${content.join("")}${more}</div>`);
    if (mixed) $("withinToggle").onclick = () => {
      dungDoc();
      const toggle = $("withinToggle");
      const wasOpen = toggle.getAttribute("aria-expanded") === "true";
      choose(wasOpen ? "outside" : "all");
      if (!wasOpen) {
        const first = $("he").querySelector('[data-group="within"]');
        first.querySelector("summary").focus({preventScroll:true});
        scrollToY(scrollY+first.getBoundingClientRect().top-bar.offsetHeight-20);
      } else if (toggle.getBoundingClientRect().top < bar.offsetHeight) {
        scrollToY(scrollY+toggle.getBoundingClientRect().bottom-innerHeight+110);
      }
    };
    choose(mixed ? "outside" : "all");
    $("resultActions").hidden = $("hangDoc").hidden = false;
  }

  $("largeText").onclick = () => {
    const large = panel.classList.toggle("large-reading");
    $("largeText").setAttribute("aria-pressed",large);
    if (current && following) center(current);
  };
  $("backToPanel").onclick = () => {
    dungDoc();
    $("formHeading").focus({preventScroll:true});
    scrollToY(scrollY+$("formHeading").getBoundingClientRect().top-36);
  };
  for (const [button,target] of [["printResult","printPanel"],["saveResult","savePanel"]]) {
    $(button).onclick = () => { dungDoc(); $(target).click(); };
  }

  const playButton = $("btDoc");
  const follow = $("followVoice");
  const status = $("ttDoc");
  function center(card) {
    const top = getComputedStyle(bar).position === "sticky" ? bar.offsetHeight + 12 : 12;
    const rect = card.getBoundingClientRect();
    if (rect.top >= top && rect.bottom <= innerHeight-14) return;
    const gap = Math.max(0,(innerHeight-top-rect.height)/2);
    scrollToY(scrollY+rect.top-top-gap);
  }
  function setFollowing(enabled) {
    following = enabled;
    follow.setAttribute("aria-pressed",enabled);
    follow.textContent = enabled ? "Tự cuộn" : "Cuộn theo giọng";
    if (enabled && current) center(current);
  }
  function manual() {
    stopScroll();
    if (!follow.hidden && following) setFollowing(false);
  }
  for (const event of ["wheel","touchmove"]) window.addEventListener(event,manual,{passive:true});
  window.addEventListener("keydown",e => {
    if (["ArrowUp","ArrowDown","PageUp","PageDown","Home","End"].includes(e.key) ||
        (e.key === " " && e.target === document.body)) manual();
  });
  window.addEventListener("pointerdown",e => {
    if (e.clientX >= document.documentElement.clientWidth) manual();
    else stopScroll();
  });
  follow.onclick = () => setFollowing(!following);
  function mark(index) {
    if (index >= ordered.length) {
      current?.removeAttribute("aria-current");
      current = null;
      status.textContent = "Lời kết";
      return;
    }
    const card = $("readingList")?.children[index];
    if (card === current) return;
    current?.removeAttribute("aria-current");
    current = card;
    if (card) {
      card.setAttribute("aria-current","true");
      status.textContent = (index+1) + "/" + ordered.length + " · " + displayCode(card.dataset.code);
      if (following) center(card);
    }
  }
  function progress(ratio) {
    $("readingProgress").firstElementChild.style.width = Math.min(100,ratio*100) + "%";
  }
  function playbackButton(state) {
    const label = {idle:"Nghe từng thẻ",play:"Tạm dừng",pause:"Tiếp tục",wait:"Đang chuẩn bị"}[state];
    const glyph = {idle:"sound",play:"pause",pause:"play",wait:"clock"}[state];
    playButton.innerHTML = icon(glyph) + label;
    playButton.disabled = state === "wait";
    paused = state === "pause";
    panel.classList.toggle("reading-paused",paused);
  }
  function resetAudio() {
    stopScroll();
    current?.removeAttribute("aria-current");
    current = null;
    playbackButton("idle");
    $("readingState").hidden = $("btDung").hidden = follow.hidden = $("readingProgress").hidden = true;
    status.textContent = "";
    progress(0);
  }
  function message(text) {
    $("readingState").hidden = false;
    status.textContent = text;
  }

  function readDevice(result, voice, finish, turn) {
    // One utterance sequence per code, not an estimate based on text length.
    let index = 0;
    function next(error) {
      if (turn !== luotDoc) return;
      if (error) return finish(error);
      const row = ordered[index];
      const closing = result.out.closing;
      if (!row && (!closing || index > ordered.length)) return finish();
      const n = index++;
      const text = row ? chuDeDoc({kq:result.kq,out:{items:[result.out.items.find(i => i.code === row.code)]}}) : closing;
      docBangTrinhDuyet(text,voice,next,() => {
        mark(n);
        progress((n+1)/(ordered.length+(closing ? 1 : 0)));
      });
    }
    next();
  }
  async function start() {
    if (!ketQuaCuoi || !ordered.length || document.hidden) return;
    dungDoc();
    const turn = luotDoc;
    choose("all");
    setFollowing(true);
    playbackButton("wait");
    $("btDung").hidden = follow.hidden = $("readingProgress").hidden = false;
    message("Đang chuẩn bị…");
    stopListener = resetAudio;
    function finish(error) {
      if (turn !== luotDoc) return;
      dungDoc();
      message(error || "Đã đọc xong.");
    }
    try {
      if ($("readerMode").value === "full" && currentVoice()) {
        playbackButton("play");
        return readDevice(ketQuaCuoi,currentVoice(),finish,turn);
      }
      const skipped = tang1($("phieu").value).tuChoi.length;
      const clip = await readingAudio(ordered,skipped);
      if (turn !== luotDoc) return;
      function tick(time) {
        if (turn !== luotDoc) return;
        const part = clip.parts.find(p => time < p.until);
        if (!part) return;
        if (part.index < 0) status.textContent = "Tóm tắt từng thẻ";
        else mark(part.index);
        progress(time/clip.duration);
      }
      await phatWav(clip.wav,finish,tick);
      if (turn !== luotDoc) return;
      playbackButton("play");
      tick(0);
    } catch { finish("Không phát được giọng đọc. Hãy thử lại."); }
  }
  playButton.onclick = async () => {
    if (follow.hidden) return start();
    const turn = luotDoc;
    try {
      if (dangDoc) {
        if (paused) await dangDoc.play();
        else dangDoc.pause();
      } else if (paused) window.speechSynthesis.resume();
      else window.speechSynthesis.pause();
      if (turn === luotDoc) playbackButton(paused ? "play" : "pause");
    } catch {
      if (turn === luotDoc) { dungDoc(); message("Hãy bấm nghe lại."); }
    }
  };
  $("btDung").onclick = () => { dungDoc(); message("Đã dừng."); };
  return {clear, render, reveal};
}

// Only static audio fragments are fetched. PCM sample boundaries determine
// which card is active, independent of speed changes, seeking and pauses.
const readingMap = {
  PLT:[0,39178,"Giúp máu đông lại khi bị thương."],
  PDW:[39178,56586,"Cho biết các tiểu cầu có kích thước đồng đều hay không."],
  WBC:[95764,46090,"Tế bào chống lại vi khuẩn và nhiễm trùng."],
  NEUT_PCT:[141854,57610,"Loại bạch cầu phản ứng sớm nhất khi có nhiễm trùng."],
  LYMPH_PCT:[199464,50586,"Loại bạch cầu ghi nhớ và chống lại virus."],
  MONO_PCT:[250050,58378,"Loại bạch cầu dọn dẹp tế bào chết và vi khuẩn."],
  EOS_PCT:[308428,63785,"Loại bạch cầu liên quan đến dị ứng và ký sinh trùng."],
  BASO_PCT:[372213,50186,"Loại bạch cầu tham gia phản ứng dị ứng."],
  NEUT_ABS:[422399,51210,"Số lượng tuyệt đối của bạch cầu chống nhiễm trùng."],
  LYMPH_ABS:[473609,49930,"Số lượng tuyệt đối của bạch cầu chống virus."],
  MONO_ABS:[523539,45578,"Số lượng tuyệt đối của bạch cầu dọn dẹp."],
  EOS_ABS:[569117,45322,"Số lượng tuyệt đối của bạch cầu dị ứng."],
  BASO_ABS:[614439,46346,"Số lượng tuyệt đối của bạch cầu dị ứng."],
  RBC:[660785,41994,"Tế bào mang oxy đi khắp cơ thể."],
  HGB:[702779,55306,"Chất trong hồng cầu giúp giữ và vận chuyển oxy."],
  HCT:[758085,63754,"Tỷ lệ phần trăm thể tích máu do hồng cầu chiếm giữ."],
  MCV:[821839,37898,"Kích thước trung bình của một hồng cầu."],
  MCH:[859737,53770,"Lượng chất mang oxy trung bình trong mỗi hồng cầu."],
  MCHC:[913507,57098,"Mức độ đậm đặc của chất mang oxy trong hồng cầu."],
  RDW:[970605,54794,"Cho biết các hồng cầu có đồng đều kích thước hay không."],
  MPV:[1025399,38666,"Kích thước trung bình của một tiểu cầu."],
  PCT:[1064065,54282,"Tỷ lệ thể tích máu do tiểu cầu chiếm giữ."],
  cao:[1118347,40714,"Kết quả cao hơn khoảng tham chiếu."],
  thap:[1159061,42506,"Kết quả thấp hơn khoảng tham chiếu."],
  trong_khoang:[1201567,39946,"Kết quả nằm trong khoảng tham chiếu."],
};
let readingBank;
async function readingAudio(items,skipped) {
  readingBank ??= loadPiper("reading-vi.mp3",readingMap.trong_khoang)
    .catch(error => { readingBank = null; throw error; });
  const [names,phrases] = await Promise.all([piperBank(),readingBank]);
  const chunks = [], parts = [];
  let samples = 0;
  function append(bank,[start,length]) {
    chunks.push(new Uint8Array(bank.buffer,2*start,2*length));
    samples += length;
  }
  append(names,clipMap.start);
  if (skipped) append(names,clipMap.partial);
  parts.push({index:-1,until:samples/piperRate});
  items.forEach(({code,chieu},index) => {
    append(names,clipMap[code]);
    append(phrases,readingMap[code]);
    append(phrases,readingMap[chieu]);
    parts.push({index,until:samples/piperRate});
  });
  append(names,clipMap.end);
  parts.push({index:items.length,until:samples/piperRate});
  return {wav:ghepWav(chunks,piperRate),parts,duration:samples/piperRate};
}
