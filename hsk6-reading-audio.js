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

  let audio, control, label, frame = 0, end = null, request = 0, active = false;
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
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    audio?.pause();
    if (control) control.hidden = true;
  }
  function checkEnd() {
    if (!active) return;
    if (audio.ended || (end !== null && audio.currentTime >= end)) { stop(); return; }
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
    const paragraph = lesson.paragraphs[i], segment = map.segments[i];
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
        if (active && end !== null && audio.currentTime >= end) stop();
      });
      audio.addEventListener("ended", stop);
    }
    stop();
    const ticket = request;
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
    if (active && event.target instanceof Element && event.target.closest("button, a") && !control?.contains(event.target)) stop();
  }, true);
  document.addEventListener("keydown", event => { if (active && event.key === "Escape") stop(); });
  window.addEventListener("pagehide", stop);
})();
