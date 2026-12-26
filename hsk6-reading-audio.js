// Play packaged SGK audio from the full reader without changing lesson HTML.
(() => {
  const data = id => {
    try { return JSON.parse(document.getElementById(id)?.textContent || "null"); }
    catch (_) { return null; }
  };
  const lesson = data("lessonData");
  const map = data("sl-listen-map");
  const cues = data("sgk11-word-cues");
  if (!lesson?.paragraphs || !map?.segments || !Array.isArray(cues)) return;

  // Use the same edited timeline as the original listening panel, if present.
  const playbackScript = [...document.querySelectorAll("script:not([src]):not([type])")]
    .find(s => s.textContent.includes("window.sgkPlayback="));
  const storageId = playbackScript?.textContent.match(/\bconst storageId\s*=\s*['"]([^'"]+)['"]/u)?.[1];
  function timeline() {
    let segments = map.segments;
    try {
      const saved = storageId && JSON.parse(localStorage.getItem(storageId + "-timeline") || "null");
      if (Array.isArray(saved) && saved.length === segments.length &&
          saved.every(s => Number.isFinite(s.start) && Number.isFinite(s.end) && s.end > s.start)) segments = saved;
    } catch (_) {}
    return segments.length === lesson.paragraphs.length && segments.every((s, i) =>
      Number.isFinite(s.start) && Number.isFinite(s.end) && s.start >= 0 && s.end > s.start &&
      (!i || s.start >= segments[i - 1].end)) ? segments : null;
  }

  // The original word player can continue past a paragraph without selecting
  // the next one. Reuse its own navigation and playback controls to keep them aligned.
  function followListening() {
    const media = document.getElementById("sl-audio");
    const nav = document.getElementById("sl-paging");
    if (!media || !nav) return;
    let segments, index = -1, following = false, advancing = false, frame = 0, transition = 0;
    let autoAdvance = false;
    const playbar = document.querySelector("#sgk-listen-app .sl-playbar");
    if (playbar && !playbar.querySelector(".hsk6-listen-auto-advance")) {
      const style = document.createElement("style");
      style.textContent = `
        #sgk-listen-app .hsk6-listen-auto-advance { border:1px solid #e4e7e7; border-radius:7px;
          background:transparent; color:#707679; padding:5px 8px; min-height:30px; white-space:nowrap;
          font:11px/1.2 system-ui,sans-serif; cursor:pointer; }
        #sgk-listen-app .hsk6-listen-auto-advance[aria-pressed="true"] { background:#e9eeee; border-color:#cbd3d4; color:#4f585b; }
        #sgk-listen-app .hsk6-listen-auto-advance:focus-visible { outline:2px solid currentColor; outline-offset:2px; }
        @media(max-width:560px) { #sgk-listen-app .hsk6-listen-auto-advance { padding-inline:6px; font-size:10px; } }
      `;
      document.head.append(style);
      const autoButton = document.createElement("button");
      autoButton.type = "button";
      autoButton.className = "hsk6-listen-auto-advance";
      autoButton.addEventListener("click", () => {
        autoAdvance = !autoAdvance;
        autoButton.textContent = `Tự sang khổ: ${autoAdvance ? "Bật" : "Tắt"}`;
        autoButton.setAttribute("aria-pressed", String(autoAdvance));
        autoButton.title = autoAdvance ? "Tắt để dừng ở cuối mỗi khổ" : "Bật để tự phát khổ kế tiếp";
        if (!autoAdvance) cancel();
        else if (!media.paused) startFollowing();
      });
      autoButton.textContent = "Tự sang khổ: Tắt";
      autoButton.setAttribute("aria-pressed", "false");
      autoButton.title = "Bật để tự phát khổ kế tiếp";
      playbar.append(autoButton);
    }
    function cancel() {
      transition++;
      following = false;
      advancing = false;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    }
    function tick() {
      frame = 0;
      check();
      if (following && !advancing && !media.paused) frame = requestAnimationFrame(tick);
    }
    function startFollowing() {
      if (!autoAdvance || !document.body.classList.contains("sgk-listening-mode")) { cancel(); return; }
      segments = timeline();
      index = [...nav.querySelectorAll("button")].findIndex(b => b.getAttribute("aria-current") === "true");
      if (!segments || index < 0) { cancel(); return; }
      following = true;
      if (!frame) frame = requestAnimationFrame(tick);
    }
    function check() {
      if (!following || advancing || !document.body.classList.contains("sgk-listening-mode")) return;
      if (document.getElementById("sl-loop")?.checked) { cancel(); return; }
      const part = segments?.[index];
      if (!part || media.currentTime < part.end - 0.015) return;
      const buttons = [...nav.querySelectorAll("button")];
      let next = index + 1;
      // A background tab may have passed more than one boundary.
      while (next < segments.length && segments[next].track === part.track &&
             media.currentTime >= segments[next].end) next++;
      if (next >= segments.length || !buttons[next] || !window.sgkPlayback) {
        cancel();
        window.sgkPlayback?.pause();
        return;
      }
      const target = segments[next];
      const resumeAt = target.track === part.track ? Math.max(target.start, media.currentTime) : target.start;
      advancing = true;
      const ticket = ++transition;
      buttons[next].click();
      index = next;
      Promise.resolve(window.sgkPlayback.seekAndPlay(resumeAt)).then(ok => {
        if (ticket !== transition) return;
        advancing = false;
        if (!ok) { cancel(); return; }
        if (following && !frame) frame = requestAnimationFrame(tick);
      }).catch(() => { if (ticket === transition) cancel(); });
    }
    media.addEventListener("play", () => {
      if (advancing) return;
      if (document.getElementById("sl-loop")?.checked) { cancel(); return; }
      startFollowing();
    });
    media.addEventListener("timeupdate", check);
    media.addEventListener("pause", () => {
      if (!media.paused || advancing || !following) return;
      if (segments?.[index] && media.currentTime >= segments[index].end - 0.06) check();
      else cancel();
    });
    media.addEventListener("ended", cancel);
    media.addEventListener("sgk-audio-stop", () => { if (!advancing) cancel(); });
    document.addEventListener("click", event => {
      if (!event.isTrusted || !(event.target instanceof Element)) return;
      if (event.target.closest("#sl-stop, #sl-prev, #sl-next, #sl-paging button, #sl-original, #sl-study") ||
          (event.target.closest("#sl-play") && !media.paused)) cancel();
    }, true);
    document.addEventListener("change", event => {
      if (event.target.id === "sl-loop" && event.target.checked) cancel();
    });
    window.addEventListener("pagehide", cancel);
  }
  followListening();

  let audio, control, label, toggle, readButton, autoButton, frame = 0, end = null, request = 0;
  let active = false, paused = false, pausedAtEnd = false, autoAdvance = false;
  let pendingSeek = null;
  let readerSegments, readerIndex = -1;
  function syncButtons() {
    const text = paused ? (pausedAtEnd && !autoAdvance ? `Nghe lại khổ ${readerIndex + 1}` : "Phát tiếp") : active ? "Tạm dừng" : "Phát bài";
    if (toggle) toggle.textContent = paused ? (pausedAtEnd && !autoAdvance ? "Nghe lại khổ" : "Phát tiếp") : "Tạm dừng";
    if (readButton) {
      readButton.textContent = text;
      readButton.title = paused ? (pausedAtEnd && !autoAdvance ? `Nghe lại khổ ${readerIndex + 1}` : "Phát tiếp tại vị trí đã dừng") : active ? "Tạm dừng" : "Phát từ khổ đang xem";
    }
    if (autoButton) {
      autoButton.textContent = `Tự sang khổ: ${autoAdvance ? "Bật" : "Tắt"}`;
      autoButton.setAttribute("aria-pressed", String(autoAdvance));
      autoButton.title = autoAdvance ? "Tắt để dừng ở cuối mỗi khổ" : "Bật để tự phát khổ kế tiếp";
    }
  }
  const reader = document.getElementById("reader"), mode = document.getElementById("modeBtn");
  const header = reader?.closest(".pane-reading")?.querySelector(".pane-head");
  if (header && mode) {
    const style = document.createElement("style");
    style.textContent = ".hsk6-reader-play-all[hidden]{display:none!important}";
    document.head.append(style);
    readButton = document.createElement("button");
    readButton.type = "button"; readButton.className = "btn hsk6-reader-play-all";
    autoButton = document.createElement("button");
    autoButton.type = "button"; autoButton.className = "btn hsk6-reader-auto-advance";
    autoButton.addEventListener("click", () => { autoAdvance = !autoAdvance; syncButtons(); });
    const anchor = header.querySelector(".hsk6-reader-font-tools, #vocabOpenBtn");
    header.insertBefore(readButton, anchor);
    header.insertBefore(autoButton, anchor);
    const syncMode = () => {
      const hidden = mode.getAttribute("aria-pressed") !== "false";
      readButton.hidden = hidden;
      autoButton.hidden = hidden;
    };
    new MutationObserver(syncMode).observe(mode, { attributes:true, attributeFilter:["aria-pressed"] });
    syncMode(); syncButtons();
    readButton.addEventListener("click", () => {
      if (paused) { resume(); return; }
      if (active) { pause(); return; }
      const top = reader.getBoundingClientRect().top;
      const para = [...reader.querySelectorAll(".para:not([hidden])")].find(p => p.getBoundingClientRect().bottom > top + 4);
      const cell = para?.querySelector('.para-grid [data-lang="zh"] .zh');
      if (cell) window.hsk6PlayReadingAudio(cell, null);
    });
  }
  function makeControl() {
    if (control) return;
    const style = document.createElement("style");
    style.textContent = `
      .hsk6-reader-audio:not([hidden]) { position:fixed; right:16px; bottom:58px; z-index:10000;
        display:flex; align-items:center; gap:12px; max-width:calc(100vw - 32px); padding:8px 12px;
        border:1px solid #89959a; border-radius:10px; background:Canvas; color:CanvasText;
        box-shadow:0 3px 12px #0002; font:14px/1.4 system-ui,sans-serif; color-scheme:light dark; }
      .hsk6-reader-audio button { border:1px solid #89959a; border-radius:6px; padding:4px 9px;
        background:transparent; color:inherit; cursor:pointer; font:inherit; }
      .hsk6-reader-audio button[hidden] { display:none; }
    `;
    document.head.append(style);
    control = document.createElement("div");
    control.className = "hsk6-reader-audio";
    control.hidden = true;
    label = document.createElement("span");
    label.setAttribute("role", "status");
    toggle = document.createElement("button");
    toggle.type = "button";
    toggle.textContent = "Tạm dừng";
    toggle.addEventListener("click", () => paused ? resume() : pause());
    const close = document.createElement("button");
    close.type = "button"; close.textContent = "×";
    close.setAttribute("aria-label", "Dừng và đóng trình phát");
    close.addEventListener("click", stop);
    control.append(label, toggle, close);
    document.body.append(control);
  }
  function stop() {
    request++;
    active = false;
    paused = false;
    pausedAtEnd = false;
    pendingSeek = null;
    end = null;
    readerIndex = -1;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    audio?.pause();
    if (control) control.hidden = true;
    syncButtons();
  }
  function pause() {
    if (!active) return;
    request++;
    active = false;
    paused = true;
    pausedAtEnd = false;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    audio.pause();
    label.textContent = end === null ? "Đã tạm dừng MP3" : `Đã tạm dừng khổ ${readerIndex + 1}`;
    syncButtons();
  }
  function playCurrent(ticket) {
    try {
      Promise.resolve(audio.play()).then(() => {
        if (ticket === request && active && !frame) frame = requestAnimationFrame(checkEnd);
      }).catch(() => { if (active) fail(ticket); });
    } catch (_) { if (active) fail(ticket); }
  }
  function resume() {
    if (!paused || !audio) return;
    if (pausedAtEnd) {
      const current = readerSegments?.[readerIndex];
      if (autoAdvance) {
        const nextIndex = readerIndex + 1;
        const next = readerSegments?.[nextIndex];
        if (!next || !current || next.track !== current.track) { stop(); return; }
        readerIndex = nextIndex;
        end = next.end;
        showReaderParagraph(nextIndex);
        audio.currentTime = next.start;
      } else if (current) {
        audio.currentTime = current.start;
      }
      pausedAtEnd = false;
    }
    paused = false;
    active = true;
    syncButtons();
    label.textContent = end === null ? "Đang phát MP3" : `Đang phát khổ ${readerIndex + 1}`;
    playCurrent(++request);
  }
  function showReaderParagraph(i) {
    const step = document.querySelector(`#steps [data-step="${i + 1}"]`);
    if (step && step.getAttribute("aria-current") !== "step") step.click();
  }
  function advanceReader() {
    if (audio.ended) { stop(); return; }
    if (end === null || audio.currentTime < end) return;
    if (!autoAdvance) {
      active = false;
      paused = true;
      pausedAtEnd = true;
      audio.pause();
      label.textContent = `Đã dừng ở cuối khổ ${readerIndex + 1}`;
      syncButtons();
      return;
    }
    let next = readerIndex + 1;
    while (readerSegments?.[next] && audio.currentTime >= readerSegments[next].end) next++;
    const part = readerSegments?.[next];
    const current = readerSegments?.[readerIndex];
    if (!part || !current || part.track !== current.track) { stop(); return; }
    readerIndex = next;
    end = part.end;
    showReaderParagraph(next);
    label.textContent = `Đang phát khổ ${next + 1}`;
  }
  function checkEnd() {
    frame = 0;
    if (!active) return;
    advanceReader();
    if (!active) return;
    frame = requestAnimationFrame(checkEnd);
  }
  function fail(ticket) {
    if (ticket !== request) return;
    stop();
    makeControl();
    label.textContent = "Không phát được MP3 của bài này.";
    toggle.hidden = true;
    control.hidden = false;
  }
  function paragraphOffset(cell, paragraph) {
    const cells = cell.closest(".para")?.querySelectorAll('.para-grid .langcol[data-lang="zh"] .zh');
    if (!cells) return null;
    let offset = 0;
    for (const part of cells) {
      const text = part.textContent;
      const at = paragraph.zh.indexOf(text, offset);
      if (at < 0) return null;
      if (part === cell) return at;
      offset = at + text.length;
    }
    return null;
  }
  window.hsk6PlayReadingAudio = (cell, index) => {
    const para = cell.closest(".para");
    const i = Number(para?.dataset.para) - 1;
    const paragraph = lesson.paragraphs[i], savedSegments = timeline();
    const segment = (savedSegments || map.segments)[i];
    if (!paragraph || !segment) return;
    const offset = paragraphOffset(cell, paragraph);
    const position = offset === null || !Number.isInteger(index) ? -1 : offset + index;
    const cue = (cues[i] || []).find(w => w.at <= position && position < w.at + w.text.length &&
      paragraph.zh.slice(w.at, w.at + w.text.length) === w.text);
    const timed = Number.isFinite(segment.start) && Number.isFinite(segment.end) && segment.end > segment.start;
    const validCue = timed && cue && Number.isFinite(cue.start) && Number.isFinite(cue.end) &&
      cue.start >= segment.start && cue.end <= segment.end;
    const start = validCue ? Math.max(segment.start, cue.playAt ?? cue.start) : timed ? segment.start : 0;
    const track = map.tracks?.find(t => t.id === segment.track);
    const fallback = String(map.lesson).padStart(2, "0") + "-1.mp3";
    const path = track?.path || (segment.track && segment.track !== "none" ? segment.track + ".mp3" : fallback);
    if (!audio) {
      audio = new Audio();
      audio.preload = "none";
      audio.className = "hsk6-reader-media";
      audio.hidden = true;
      document.body.append(audio);
      audio.addEventListener("timeupdate", () => {
        if (active) advanceReader();
      });
      audio.addEventListener("ended", stop);
      audio.addEventListener("loadedmetadata", () => {
        if (pendingSeek !== null) { audio.currentTime = pendingSeek; pendingSeek = null; }
      });
    }
    stop();
    const ticket = request;
    readerSegments = savedSegments;
    readerIndex = i;
    showReaderParagraph(i);
    makeControl();
    toggle.hidden = false;
    toggle.textContent = "Tạm dừng";
    label.textContent = validCue ? `Đang phát từ ${cue.text}` : timed ?
      `Phát từ đầu khổ ${i + 1} (chưa có mốc từng từ)` : "Phát từ đầu MP3 (chưa có mốc)";
    control.hidden = false;
    active = true;
    syncButtons();
    end = timed ? segment.end : null;
    const src = new URL(path, location.href).href;
    if (audio.src !== src) audio.src = src;
    pendingSeek = audio.readyState < 1 ? start : null;
    try {
      audio.currentTime = start;
      playCurrent(ticket);
    } catch (_) { fail(ticket); }
  };
  document.addEventListener("play", event => {
    if ((active || paused) && event.target instanceof HTMLMediaElement && event.target !== audio) stop();
  }, true);
  document.addEventListener("click", event => {
    if ((active || paused) && event.isTrusted && event.target instanceof Element &&
        event.target.closest("button, a") && !event.target.closest(".hsk6-copy-han") &&
        !control?.contains(event.target) && !readButton?.contains(event.target)) stop();
  }, true);
  document.addEventListener("keydown", event => { if ((active || paused) && event.key === "Escape") stop(); });
  window.addEventListener("pagehide", stop);
})();
