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
      segments = timeline();
      index = [...nav.querySelectorAll("button")].findIndex(b => b.getAttribute("aria-current") === "true");
      if (!segments || index < 0) { cancel(); return; }
      following = true;
      if (!frame) frame = requestAnimationFrame(tick);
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

  let audio, control, label, frame = 0, end = null, request = 0, active = false;
  let readerSegments, readerIndex = -1;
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
    `;
    document.head.append(style);
    control = document.createElement("div");
    control.className = "hsk6-reader-audio";
    control.hidden = true;
    label = document.createElement("span");
    label.setAttribute("role", "status");
    const stopButton = document.createElement("button");
    stopButton.type = "button";
    stopButton.textContent = "Dừng";
    stopButton.addEventListener("click", stop);
    control.append(label, stopButton);
    document.body.append(control);
  }
  function stop() {
    request++;
    active = false;
    end = null;
    readerIndex = -1;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    audio?.pause();
    if (control) control.hidden = true;
  }
  function showReaderParagraph(i) {
    const step = document.querySelector(`#steps [data-step="${i + 1}"]`);
    if (step && step.getAttribute("aria-current") !== "step") step.click();
  }
  function advanceReader() {
    if (audio.ended) { stop(); return; }
    if (end === null || audio.currentTime < end) return;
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
    const position = offset === null ? -1 : offset + index;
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
    }
    stop();
    const ticket = request;
    readerSegments = savedSegments;
    readerIndex = i;
    showReaderParagraph(i);
    makeControl();
    label.textContent = validCue ? `Đang phát từ ${cue.text}` : timed ?
      `Phát từ đầu khổ ${i + 1} (chưa có mốc từng từ)` : "Phát từ đầu MP3 (chưa có mốc)";
    control.hidden = false;
    active = true;
    end = timed ? segment.end : null;
    const src = new URL(path, location.href).href;
    if (audio.src !== src) audio.src = src;
    audio.onloadedmetadata = () => {
      if (ticket === request && Math.abs(audio.currentTime - start) > 0.08) audio.currentTime = start;
    };
    try {
      audio.currentTime = start;
      Promise.resolve(audio.play()).then(() => {
        if (ticket === request && active && !frame) frame = requestAnimationFrame(checkEnd);
      }).catch(() => fail(ticket));
    } catch (_) { fail(ticket); }
  };
  document.addEventListener("play", event => {
    if (active && event.target instanceof HTMLMediaElement && event.target !== audio) stop();
  }, true);
  document.addEventListener("click", event => {
    if (active && event.isTrusted && event.target instanceof Element &&
        event.target.closest("button, a") && !control?.contains(event.target)) stop();
  }, true);
  document.addEventListener("keydown", event => { if (active && event.key === "Escape") stop(); });
  window.addEventListener("pagehide", stop);
})();
