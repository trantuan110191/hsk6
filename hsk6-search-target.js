// Resolve Home from the site script, not from the nested lesson directory.
(() => {
  const source = document.currentScript?.src;
  if (!source) return;
  const homeLinks = document.querySelectorAll("a.sgk-site-home, a.sbt-site-home, a#sbtSiteHome");
  for (const link of homeLinks) {
    const url = new URL("index.html", source);
    url.searchParams.set("book", link.matches(".sbt-site-home, #sbtSiteHome") ? "SBT" : "SGK");
    url.hash = "tocWorkspace";
    link.href = url.href;
    link.title = "Về mục lục chọn bài";
    link.setAttribute("aria-label", "Về mục lục chọn bài");
  }
})();

// Copy source Chinese in lesson order, without translations or repeated shared passages.
(() => {
  const homes = [...document.querySelectorAll("a.sgk-site-home, a.sbt-site-home, a#sbtSiteHome")];
  if (!homes.length) return;
  const hasHan = text => /\p{Script=Han}/u.test(text || "");
  const clean = text => String(text || "").replace(/\s+/g, " ").trim();
  function cellText(cell) {
    const copy = cell.cloneNode(true);
    copy.querySelectorAll("button, input, select, script, .en, .vi").forEach(el => el.remove());
    return clean(copy.textContent);
  }
  function sgkText() {
    const read = id => JSON.parse(document.getElementById(id)?.textContent || "null");
    const lesson = read("lessonData"), study = read("studyData");
    if (!lesson?.paragraphs) return "";
    const blocks = [], seen = new Set();
    const add = text => {
      const value = String(text || "").trim(), key = clean(value);
      if (hasHan(value) && !seen.has(key)) { blocks.push(value); seen.add(key); }
    };
    for (const p of lesson.paragraphs) add(p.zh);
    if (lesson.vocabulary?.length) add(lesson.vocabulary.map(w => w.zh).filter(hasHan).join("、"));
    for (const line of study?.warmup || []) {
      if (/\bZIP\b/i.test(line)) continue;
      const text = line.replace(/[（(][^（）()]*[A-Za-zÀ-ỹ][^（）()]*[）)]/gu, "");
      if (/[A-Za-zÀ-ỹ]/u.test(text)) {
        for (const part of text.match(/[\p{Script=Han}，。！？；：、…“”‘’《》]+/gu) || []) add(part);
      } else add(text);
    }
    for (const g of study?.grammar || []) {
      add(String(g.term || "").replace(/[（(][^（）()]*\p{Script=Latin}[^（）()]*[）)]/gu, ""));
      if (hasHan(g.tip) && !/[A-Za-zÀ-ỹ]/u.test(g.tip)) add(g.tip);
      for (const ex of g.examples || []) add(ex.zh);
    }
    for (const c of study?.collocations || []) {
      add([c.term, c.uses].filter(Boolean).join(" ↔ "));
      if (c.exampleSentence && !/\p{Script=Latin}/u.test(c.exampleSentence)) add(c.exampleSentence);
      for (const ex of c.translatedExamples || []) add(ex.zh);
    }
    const groups = study?.practice?.length ? study.practice.map(g => g.items || []) :
      [study?.comparison, study?.ex1, study?.ex2, study?.ex3, study?.expand].filter(Array.isArray);
    for (const group of groups) {
      for (const q of group) {
        const lines = [q.zh || q.sentence, q.term, ...(q.words || []),
          ...(q.options || []).map(o => typeof o === "string" ? o : o.value)].filter(hasHan);
        if (lines.length) {
          add(`${q.n}. ${[...new Set(lines)].join("\n")}`);
          for (const line of lines) seen.add(clean(line));
        }
      }
      blocks.push("");
    }
    const apply = study?.apply;
    if (apply) {
      add(apply.zh);
      for (const r of apply.retellTranslated || []) add(r.zh);
      add(apply.writing);
    }
    return blocks.join("\n\n").trim();
  }
  function sbtText() {
    const script = document.getElementById("hsk6-replace-text-runtime");
    const raw = script?.textContent.match(/^const HSK6_DATA=(\{[^\r\n]*\});\s*$/m)?.[1];
    let data;
    try { data = raw ? JSON.parse(raw) : null; } catch (_) { return ""; }
    if (!data?.transcripts) return "";
    const cards = [...document.querySelectorAll(".qcard[id^=q]")]
      .map(el => ({ el, n: Number(el.id.slice(1)) })).filter(q => q.n > 0).sort((a, b) => a.n - b.n);
    const blocks = [], passages = new Set();
    for (const { el, n } of cards) {
      const lines = [...el.querySelectorAll(".zh")].map(cell => {
        const letter = cell.closest(".option-row")?.querySelector("[data-letter]")?.dataset.letter;
        const text = cellText(cell);
        return text ? (letter ? `${letter}. ${text}` : text) : "";
      }).filter(Boolean);
      const template = document.createElement("template");
      template.innerHTML = data?.transcripts?.[n] || "";
      const passage = [...template.content.querySelectorAll(".zh")].map(cellText).filter(Boolean).join("\n");
      const fresh = passage && !passages.has(passage) && !lines.includes(passage);
      if (passage) passages.add(passage);
      const parts = [`${n}.`];
      if (fresh && n < 37) parts.push(passage);
      parts.push(...lines);
      if (fresh && n >= 37) parts.push(passage);
      if (parts.length > 1) blocks.push(parts.join("\n"));
    }
    return blocks.join("\n\n");
  }
  async function copyText(text) {
    if (navigator.clipboard?.writeText) {
      try { await navigator.clipboard.writeText(text); return; } catch (_) {}
    }
    const focused = document.activeElement, field = document.createElement("textarea");
    field.value = text; field.setAttribute("readonly", "");
    field.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
    document.body.append(field);
    try {
      field.select();
      if (!document.execCommand("copy")) throw new Error("Copy failed");
    } finally {
      field.remove(); focused?.focus?.({ preventScroll:true });
    }
  }
  const style = document.createElement("style");
  style.textContent = `
    html body .hsk6-copy-han { display:inline-flex; align-items:center; justify-content:center; flex:none;
      border:1px solid #89959a55; border-radius:9px; background:transparent; color:inherit;
      padding:6px 9px; min-height:31px; font:500 12px/1.2 system-ui,sans-serif; cursor:pointer; white-space:nowrap; }
    html body .hsk6-copy-han:hover, html body .hsk6-copy-han:focus-visible { background:#89959a20; }
  `;
  document.head.append(style);
  for (const home of homes) {
    const button = document.createElement("button");
    button.type = "button"; button.className = "hsk6-copy-han";
    button.textContent = "Copy chữ Hán";
    button.title = "Sao chép toàn bộ chữ Hán theo thứ tự bài";
    button.setAttribute("aria-label", button.title);
    let timer;
    button.addEventListener("click", async () => {
      try {
        const text = document.getElementById("reader") ? sgkText() : sbtText();
        if (!text) throw new Error("No Chinese text");
        await copyText(text);
        button.textContent = "Đã copy";
      } catch (_) { button.textContent = "Không copy được"; }
      clearTimeout(timer);
      timer = setTimeout(() => { button.textContent = "Copy chữ Hán"; }, 2000);
    });
    home.after(button);
  }
})();

// Load the optional structure view only for SBT lesson 9.
(() => {
  const source = document.currentScript?.src;
  let path;
  try { path = decodeURIComponent(location.pathname); } catch (_) { return; }
  if (!source || !/\/SBT\/[^/]+\/Bài 09\//u.test(path)) return;
  const script = document.createElement("script");
  script.src = new URL("hsk6-sbt09-structure.js?v=4", source).href;
  document.head.append(script);
})();

// Load structural translations for SGK lesson 14 without editing lesson HTML.
(() => {
  const source = document.currentScript?.src;
  let path;
  try { path = decodeURIComponent(location.pathname); } catch (_) { return; }
  if (!source || !/\/SGK\/[^/]+\/Bài 14\//u.test(path)) return;
  const script = document.createElement("script");
  script.src = new URL("hsk6-sgk14-structure.js?v=1", source).href;
  document.head.append(script);
})();

// Load the optional structure view only for SBT lesson 14.
(() => {
  const source = document.currentScript?.src;
  let path;
  try { path = decodeURIComponent(location.pathname); } catch (_) { return; }
  if (!source || !/\/SBT\/[^/]+\/Bài 14\//u.test(path)) return;
  const script = document.createElement("script");
  script.src = new URL("hsk6-sbt14-structure.js?v=3", source).href;
  document.head.append(script);
})();

// Load the optional structure view only for SBT lesson 15.
(() => {
  const source = document.currentScript?.src;
  let path;
  try { path = decodeURIComponent(location.pathname); } catch (_) { return; }
  if (!source || !/\/SBT\/[^/]+\/Bài 15\//u.test(path)) return;
  const script = document.createElement("script");
  script.src = new URL("hsk6-sbt15-structure.js?v=sbt15-1", source).href;
  document.head.append(script);
})();

// Load the optional structure view only for SBT lesson 16.
(() => {
  const source = document.currentScript?.src;
  let path;
  try { path = decodeURIComponent(location.pathname); } catch (_) { return; }
  if (!source || !/\/SBT\/[^/]+\/Bài 16\//u.test(path)) return;
  const script = document.createElement("script");
  script.src = new URL("hsk6-sbt16-structure.js?v=sbt16-1", source).href;
  document.head.append(script);
})();

// Load the optional structure view only for SGK lesson 15.
(() => {
  const source = document.currentScript?.src;
  let path;
  try { path = decodeURIComponent(location.pathname); } catch (_) { return; }
  if (!source || !/\/SGK\/[^/]+\/Bài 15\//u.test(path)) return;
  const script = document.createElement("script");
  script.src = new URL("hsk6-sgk15-structure.js?v=66c19f7", source).href;
  document.head.append(script);
})();

// Load the optional structure view only for SGK lesson 16.
(() => {
  const source = document.currentScript?.src;
  let path;
  try { path = decodeURIComponent(location.pathname); } catch (_) { return; }
  if (!source || !/\/SGK\/[^/]+\/Bài 16\//u.test(path)) return;
  const script = document.createElement("script");
  script.src = new URL("hsk6-sgk16-structure.js?v=1", source).href;
  document.head.append(script);
})();

// Load the optional structure view only for SGK lesson 17.
(() => {
  const source = document.currentScript?.src;
  let path;
  try { path = decodeURIComponent(location.pathname); } catch (_) { return; }
  if (!source || !/\/SGK\/[^/]+\/Bài 17\//u.test(path)) return;
  const script = document.createElement("script");
  script.src = new URL("hsk6-sgk17-structure.js?v=sgk17-1", source).href;
  document.head.append(script);
})();

// Load the in-page dictionary control without changing individual lesson HTML.
(() => {
  const source = document.currentScript?.src;
  if (!source) return;
  const script = document.createElement("script");
  script.src = new URL("hsk6-quick-lookup.js?v=8", source).href;
  document.head.append(script);
  if (document.getElementById("reader") && document.getElementById("sgk11-word-cues")) {
    const audio = document.createElement("script");
    audio.src = new URL("hsk6-reading-audio.js?v=6", source).href;
    document.head.append(audio);
  }
})();

// Make playback underlines a little clearer without changing text or layout.
(() => {
  const style = document.createElement("style");
  style.textContent = `
    /* Full-article karaoke marker: override the lesson's original 1px rule. */
    html body #reader .para .para-grid .zh .reader-audio-word.reader-audio-current {
      text-decoration:underline solid currentColor!important;
      text-decoration-thickness:3px!important;
      -webkit-text-decoration-thickness:3px!important;
      text-underline-offset:3px!important;
    }
    html body #sgk-listen-app #sl-language-content .sl-zh .sgk-follow-word.sgk-follow-current,
    html body #reader .para .zh .inline-word.marked,
    html body #reader .reader-audio-word.reader-audio-current,
    html body :is(span,button)[class*="-audio-word-active"],
    html body #v10-fixed-area :is(.sbt11-audio-fallback,.sbt11-long-audio-fallback,.sbt11-long-word-fallback,.sbt11-1522-word.sbt11-1522-lit) {
      text-decoration-thickness:3px!important;
      text-decoration-style:solid!important;
      text-decoration-color:currentColor!important;
    }
    html body ::highlight(sbt11-audio-word), html body ::highlight(sbt11-long-audio-word) {
      text-decoration-thickness:3px!important;
    }
  `;
  document.head.append(style);
})();

// Present the complete SGK reading as prose while keeping paragraph IDs for
// audio, search, and the separate paragraph navigation mode.
(() => {
  if (!document.querySelector("#reader") || !document.getElementById("modeBtn")) return;
  const style = document.createElement("style");
  style.textContent = `
    html body #reader .para-top { display:none!important; }
    html body:has(#modeBtn[aria-pressed="false"]) #readerSubtitle { display:none!important; }
    html body:has(#modeBtn[aria-pressed="false"]) #reader .para {
      margin:0!important; padding:0!important; border:0!important; border-radius:0!important;
      background:transparent!important; box-shadow:none!important; transition:none!important;
    }
    html body:has(#modeBtn[aria-pressed="false"]) #reader .para + .para {
      margin-top:.7em!important;
    }
    html body:has(#modeBtn[aria-pressed="false"]) #reader .para-grid:has(> [data-lang="en"][hidden]):has(> [data-lang="vi"][hidden]) {
      display:inline!important; min-width:0!important; width:auto!important;
      margin:0!important; padding:0!important; border:0!important;
    }
    html body:has(#modeBtn[aria-pressed="false"]) #reader .para-grid:has(> [data-lang="en"][hidden]):has(> [data-lang="vi"][hidden]) > [data-lang="zh"],
    html body:has(#modeBtn[aria-pressed="false"]) #reader .para-grid:has(> [data-lang="en"][hidden]):has(> [data-lang="vi"][hidden]) > [data-lang="zh"] .zh {
      display:inline!important; min-width:0!important; width:auto!important;
      margin:0!important; padding:0!important; border:0!important;
    }
  `;
  document.head.append(style);
})();

// Full-reading controls stay outside the lesson data and preserve word spans.
(() => {
  const reader = document.getElementById("reader");
  const mode = document.getElementById("modeBtn");
  const pane = reader?.closest(".pane-reading");
  const header = pane?.querySelector(".pane-head");
  if (!reader || !mode || !header || !reader.querySelector(".para-grid")) return;

  const style = document.createElement("style");
  style.textContent = `
    html body .hsk6-reader-font-tools { display:inline-flex; align-items:center; gap:4px; flex:none; margin-left:auto; }
    html body .hsk6-reader-font-tools button {
      border:1px solid #89959a55; border-radius:6px; background:transparent; color:inherit;
      font:500 12px/1.2 system-ui,sans-serif; min-height:27px; min-width:27px; padding:3px 7px; cursor:pointer;
    }
    html body .hsk6-reader-font-tools button:disabled { opacity:.4; cursor:default; }
    html body .hsk6-reader-font-tools[hidden], html body .hsk6-reader-divider[hidden] { display:none!important; }
    html body .pane-reading .pane-head:has(.hsk6-reader-font-tools:not([hidden])) { flex-wrap:wrap; }
    html body .pane-reading .pane-head:has(.hsk6-reader-font-tools:not([hidden])) > :is(#vocabOpenBtn,.hskv19-leading-tools) {
      margin-left:0!important;
    }
    html body #reader.hsk6-reader-scaled .para-grid .zh {
      font-size:calc(var(--hsk6-reader-zh-size) * var(--hsk6-reader-scale))!important;
    }
    html body #reader.hsk6-reader-scaled .para-grid .en {
      font-size:calc(var(--hsk6-reader-en-size) * var(--hsk6-reader-scale))!important;
    }
    html body #reader.hsk6-reader-scaled .para-grid .vi {
      font-size:calc(var(--hsk6-reader-vi-size) * var(--hsk6-reader-scale))!important;
    }
    html body #reader.hsk6-reader-scaled :is(.hsk6-sgk10-zh,.hsk6-sgk11-zh,.hsk6-sgk12-zh,.hsk6-sgk13-zh) {
      font-size:calc(var(--hs10-zh-size,1em) * var(--hsk6-reader-scale,1))!important;
    }
    html body #reader.hsk6-reader-scaled :is(.hsk6-sgk10-vi,.hsk6-sgk10-en,.hsk6-sgk11-vi,.hsk6-sgk11-en,.hsk6-sgk12-vi,.hsk6-sgk12-en,.hsk6-sgk13-vi,.hsk6-sgk13-en) {
      font-size:calc(var(--hs10-vi-size,1em) * var(--hsk6-reader-scale,1))!important;
    }
    html body #reader.hsk6-reader-scaled :is(.reader-audio-word,.inline-word) { font-size:inherit!important; }
    html body .pane-reading:has(> .hsk6-reader-divider) { position:relative!important; }
    html body #reader.hsk6-reader-split .para-grid,
    html body #reader.hsk6-reader-split .para-grid:has(> .langcol[hidden]) {
      display:grid!important; width:100%!important; min-width:0!important; box-sizing:border-box;
      grid-template-columns:minmax(0,var(--hsk6-reader-zh-width)) minmax(0,1fr)!important;
      margin:0!important; padding:0!important; border:0!important;
    }
    html body #reader.hsk6-reader-split .para-grid + .para-grid,
    html body #reader.hsk6-reader-stacked .para-grid + .para-grid { margin-top:.18em!important; }
    html body #reader.hsk6-reader-split .para-grid:has(> [data-lang="en"]:not([hidden])):has(> [data-lang="vi"]:not([hidden])) {
      grid-template-columns:minmax(0,var(--hsk6-reader-zh-width)) minmax(0,1fr) minmax(0,1fr)!important;
    }
    html body #reader.hsk6-reader-split .para-grid > .langcol:not([hidden]),
    html body #reader.hsk6-reader-split .para-grid:has(> .langcol[hidden]) > .langcol:not([hidden]) {
      min-width:0!important; width:auto!important; padding:0 12px!important; border:0!important;
    }
    html body #reader.hsk6-reader-split .para-grid > [data-lang="zh"] { padding-left:4px!important; }
    html body #reader.hsk6-reader-split .para-grid > [data-lang="en"]:not([hidden]) + [data-lang="vi"]:not([hidden]) {
      border-left:1px solid rgba(120,120,120,.18)!important;
    }
    html body #reader.hsk6-reader-stacked .para-grid {
      display:block!important; width:100%!important; min-width:0!important; margin:0!important; padding:0!important;
    }
    html body #reader.hsk6-reader-stacked .para-grid > .langcol:not([hidden]) {
      display:block!important; width:auto!important; min-width:0!important; padding:0 4px!important; border:0!important;
    }
    html body .hsk6-reader-divider {
      position:absolute; z-index:5; width:11px; transform:translateX(-50%); cursor:col-resize;
      touch-action:none; outline-offset:1px;
    }
    html body .hsk6-reader-divider::before {
      content:""; position:absolute; top:0; bottom:0; left:5px; width:1px; background:rgba(120,120,120,.38);
    }
    html body .hsk6-reader-divider::after {
      content:""; position:absolute; top:50%; left:4px; width:3px; height:28px; border-radius:3px;
      transform:translateY(-50%); background:#879397;
    }
    html body .hsk6-reader-divider:hover::after, html body .hsk6-reader-divider:focus-visible::after,
    html body .hsk6-reader-divider.is-dragging::after { background:#536b72; }
  `;
  document.head.append(style);

  const readSetting = key => { try { return localStorage.getItem(key); } catch (_) { return null; } };
  const saveSetting = (key, value) => { try { localStorage.setItem(key, String(value)); } catch (_) {} };
  const zoomKey = "hsk6-sgk-reader-zoom-v1", widthKey = "hsk6-sgk-reader-width-v1";
  let zoom = Number(readSetting(zoomKey)) || 100;
  zoom = Math.max(70, Math.min(200, Math.round(zoom / 10) * 10));
  let fraction = Number(readSetting(widthKey)) || 0.4;
  fraction = Math.max(0.22, Math.min(0.76, fraction));
  for (const lang of ["zh", "en", "vi"]) {
    const cell = reader.querySelector(lang === "zh" ? ".para-grid [data-lang=zh] .zh" : `.para-grid [data-lang=${lang}]`);
    const size = cell && parseFloat(getComputedStyle(cell).fontSize);
    reader.style.setProperty(`--hsk6-reader-${lang}-size`, `${Number.isFinite(size) ? size : lang === "zh" ? 15.6 : 12.9}px`);
  }

  const tools = document.createElement("div");
  tools.className = "hsk6-reader-font-tools";
  tools.setAttribute("role", "group");
  tools.setAttribute("aria-label", "Cỡ chữ toàn bài");
  function button(text, label) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = text; b.title = label; b.setAttribute("aria-label", label);
    tools.append(b); return b;
  }
  const minus = button("A−", "Giảm cỡ chữ toàn bài");
  const value = button("100%", "Đặt lại cỡ chữ toàn bài");
  const plus = button("A+", "Tăng cỡ chữ toàn bài");
  header.insertBefore(tools, header.querySelector("#vocabOpenBtn"));
  const full = () => mode.getAttribute("aria-pressed") === "false";
  function setZoom(next, persist = true) {
    zoom = Math.max(70, Math.min(200, next));
    reader.style.setProperty("--hsk6-reader-scale", String(zoom / 100));
    reader.classList.toggle("hsk6-reader-scaled", full() && zoom !== 100);
    value.textContent = `${zoom}%`;
    minus.disabled = zoom <= 70; plus.disabled = zoom >= 200;
    if (persist) saveSetting(zoomKey, zoom);
  }
  minus.addEventListener("click", () => setZoom(zoom - 10));
  plus.addEventListener("click", () => setZoom(zoom + 10));
  value.addEventListener("click", () => setZoom(100));
  setZoom(zoom, false);

  const divider = document.createElement("div");
  divider.className = "hsk6-reader-divider"; divider.hidden = true; divider.tabIndex = 0;
  divider.setAttribute("role", "separator");
  divider.setAttribute("aria-orientation", "vertical");
  divider.setAttribute("aria-label", "Kéo chỉnh độ rộng chữ Hán và bản dịch");
  divider.title = "Kéo để chỉnh độ rộng; nhấp đúp để đặt lại";
  pane.append(divider);
  let geometry = null, frame = 0, pointer = null;
  function sync() {
    frame = 0;
    tools.hidden = !full();
    reader.classList.toggle("hsk6-reader-scaled", full() && zoom !== 100);
    const row = reader.querySelector(".para-grid");
    const zh = row?.querySelector('[data-lang="zh"]:not([hidden])');
    const translations = row?.querySelectorAll('[data-lang="en"]:not([hidden]), [data-lang="vi"]:not([hidden])').length || 0;
    const rect = reader.getBoundingClientRect(), box = pane.getBoundingClientRect();
    const css = getComputedStyle(reader);
    const left = parseFloat(css.paddingLeft) || 0, right = parseFloat(css.paddingRight) || 0;
    const width = reader.clientWidth - left - right;
    const bilingual = full() && !!zh && translations > 0 && width > 0;
    const room = bilingual && width >= 140 + translations * 150;
    reader.classList.toggle("hsk6-reader-split", !!room);
    reader.classList.toggle("hsk6-reader-stacked", !!bilingual && !room);
    divider.hidden = !room;
    geometry = null;
    if (!room) return;
    const min = Math.max(.22, 120 / width), max = Math.min(.76, 1 - 140 * translations / width);
    const actual = Math.max(min, Math.min(max, fraction));
    reader.style.setProperty("--hsk6-reader-zh-width", `${actual * 100}%`);
    const origin = rect.left + reader.clientLeft + left;
    geometry = { origin, width, min, max, actual };
    divider.style.left = `${origin - box.left + width * actual - pane.clientLeft}px`;
    divider.style.top = `${rect.top - box.top - pane.clientTop}px`;
    divider.style.height = `${rect.height}px`;
    divider.setAttribute("aria-valuemin", String(Math.round(min * 100)));
    divider.setAttribute("aria-valuemax", String(Math.round(max * 100)));
    divider.setAttribute("aria-valuenow", String(Math.round(actual * 100)));
    divider.setAttribute("aria-valuetext", `Chữ Hán ${Math.round(actual * 100)}%, bản dịch ${Math.round((1 - actual) * 100)}%`);
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(sync); }
  function setWidth(next) {
    if (!geometry) return;
    fraction = Math.max(geometry.min, Math.min(geometry.max, next));
    sync();
  }
  divider.addEventListener("pointerdown", event => {
    if (!geometry || (event.pointerType === "mouse" && event.button !== 0)) return;
    pointer = event.pointerId; divider.setPointerCapture(pointer);
    divider.classList.add("is-dragging"); event.preventDefault();
  });
  divider.addEventListener("pointermove", event => {
    if (pointer === event.pointerId && geometry) setWidth((event.clientX - geometry.origin) / geometry.width);
  });
  function finish(event) {
    if (pointer !== event.pointerId) return;
    pointer = null; divider.classList.remove("is-dragging"); saveSetting(widthKey, fraction);
    try { divider.releasePointerCapture(event.pointerId); } catch (_) {}
  }
  divider.addEventListener("pointerup", finish); divider.addEventListener("pointercancel", finish);
  divider.addEventListener("dblclick", () => { fraction = .4; saveSetting(widthKey, fraction); sync(); });
  divider.addEventListener("keydown", event => {
    if (!geometry || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    setWidth(event.key === "Home" ? geometry.min : event.key === "End" ? geometry.max :
      geometry.actual + (event.key === "ArrowLeft" ? -.02 : .02));
    saveSetting(widthKey, fraction);
  });
  mode.addEventListener("click", schedule);
  document.addEventListener("change", event => { if (event.target.matches?.('input[name="lang"]')) schedule(); });
  if (window.ResizeObserver) {
    const resize = new ResizeObserver(schedule); resize.observe(reader); resize.observe(pane);
  } else window.addEventListener("resize", schedule);
  sync();
})();

// Start listening with the audio panel collapsed and only Chinese visible.
// Use the lesson's own controls so its layout and playback state stay in sync.
(() => {
  const body = document.body;
  const sgk = document.getElementById("sgk-listen-app");
  if (sgk) {
    let initialized = false;
    function applySgkDefault() {
      if (initialized || !body.classList.contains("sgk-listening-mode")) return;
      initialized = true;
      const zh = document.getElementById("sl-zh");
      const en = document.getElementById("sl-en");
      const vi = document.getElementById("sl-vi");
      if (zh && en && vi) {
        zh.checked = true;
        en.checked = vi.checked = false;
        zh.dispatchEvent(new Event("change", { bubbles: true }));
      }
      document.getElementById("sl-hide-audio")?.click();
    }
    new MutationObserver(applySgkDefault).observe(body, { attributes: true, attributeFilter: ["class"] });
    applySgkDefault();
    return;
  }

  const languages = [...document.querySelectorAll("#langPanel input[data-lang]")];
  if (!document.getElementById("im-pane") || languages.length !== 3) return;

  // Some SBT layouts only collapse Audio through question 14. Keep the same
  // behavior for the shared listening passage in questions 15-17 as well.
  const hide12 = document.getElementById("sbt12-hide-audio");
  const show12 = document.getElementById("sbt12-show-audio");
  const actions = document.querySelector("#im-transcript-pane .im-transcript-actions");
  const nav = document.getElementById("v10-global-nav");
  let syncFallback = () => {};
  if (hide12 && show12 && actions && nav) {
    const style = document.createElement("style");
    style.textContent = `
      body.im-active.im-transcript-open.hsk6-sbt-compact #study23to28 .study-long-source,
      body.im-active.im-transcript-open.hsk6-sbt-compact #study23to28 .im-divide-one { display:none!important; }
      body.im-active.im-transcript-open.hsk6-sbt-compact #v10-fixed-area #study23to28.study-long {
        display:grid!important; grid-template-columns:minmax(0,var(--hsk6-listen-width,50%)) 10px minmax(0,1fr)!important;
        grid-template-rows:minmax(0,1fr)!important;
      }
      body.hsk6-sbt-compact #study23to28 #im-transcript-pane { grid-column:1!important; grid-row:1!important; }
      body.hsk6-sbt-compact #study23to28 .im-divide-two { grid-column:2!important; grid-row:1!important; cursor:col-resize!important; }
      body.hsk6-sbt-compact #study23to28 .study-long-quiz { grid-column:3!important; grid-row:1!important; }
      @media(max-width:620px) {
        body.im-active.im-transcript-open.hsk6-sbt-compact #v10-fixed-area #study23to28.study-long {
          grid-template-columns:minmax(0,1fr)!important;
          grid-template-rows:minmax(0,var(--hsk6-listen-width,50%)) 9px minmax(0,1fr)!important;
        }
        body.hsk6-sbt-compact #study23to28 .im-divide-two { grid-column:1!important; grid-row:2!important; cursor:row-resize!important; }
        body.hsk6-sbt-compact #study23to28 .study-long-quiz { grid-column:1!important; grid-row:3!important; }
      }
      #hsk6-listen-show-audio { display:inline-flex; align-items:center; flex:none; white-space:nowrap;
        padding:4px 7px; border:1px solid var(--hsk-line,#ddd); border-radius:6px;
        background:var(--hsk-paper,#fff); color:var(--hsk-ink,#444); font:inherit; cursor:pointer; }
      #hsk6-listen-show-audio[hidden] { display:none!important; }
    `;
    document.head.append(style);
    const show = document.createElement("button");
    show.id = "hsk6-listen-show-audio";
    show.type = "button";
    show.textContent = "Hiện Audio";
    show.hidden = true;
    actions.prepend(show);
    let collapsed = true;
    syncFallback = () => {
      const question = Number(nav.querySelector('.v10-qbtn[aria-current="true"]')?.dataset.q || 0);
      const compact = collapsed && question >= 15 && question <= 17 &&
        body.classList.contains("im-active") && body.classList.contains("im-transcript-open");
      if (body.classList.contains("hsk6-sbt-compact") !== compact) body.classList.toggle("hsk6-sbt-compact", compact);
      show.hidden = !compact;
    };
    hide12.addEventListener("click", () => { collapsed = true; syncFallback(); });
    show12.addEventListener("click", () => { collapsed = false; syncFallback(); });
    show.addEventListener("click", () => show12.click());
    const desk = document.getElementById("study23to28");
    const divider = desk?.querySelector(".im-transcript-divider.im-divide-two");
    if (divider) {
      let pointer = null, width = 50;
      function resize(value) {
        width = Math.min(76, Math.max(24, value));
        desk.style.setProperty("--hsk6-listen-width", width + "%");
        divider.setAttribute("aria-valuenow", String(Math.round(width)));
      }
      divider.addEventListener("pointerdown", event => {
        if (!body.classList.contains("hsk6-sbt-compact") || (event.pointerType === "mouse" && event.button !== 0)) return;
        event.preventDefault(); event.stopImmediatePropagation();
        pointer = event.pointerId;
        divider.setPointerCapture(pointer);
      }, true);
      divider.addEventListener("pointermove", event => {
        if (pointer !== event.pointerId) return;
        event.preventDefault(); event.stopImmediatePropagation();
        const rect = desk.getBoundingClientRect();
        const fraction = innerWidth <= 620 ? (event.clientY - rect.top) / rect.height : (event.clientX - rect.left) / rect.width;
        resize(fraction * 100);
      }, true);
      const finish = event => {
        if (pointer !== event.pointerId) return;
        event.stopImmediatePropagation();
        pointer = null;
      };
      divider.addEventListener("pointerup", finish, true);
      divider.addEventListener("pointercancel", finish, true);
      divider.addEventListener("keydown", event => {
        if (!body.classList.contains("hsk6-sbt-compact")) return;
        const step = ["ArrowLeft", "ArrowUp"].includes(event.key) ? -2 : ["ArrowRight", "ArrowDown"].includes(event.key) ? 2 : 0;
        if (!step) return;
        event.preventDefault(); event.stopImmediatePropagation();
        resize(width + step);
      }, true);
    }
    new MutationObserver(syncFallback).observe(nav, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
    new MutationObserver(syncFallback).observe(body, { attributes: true, attributeFilter: ["class"] });
    syncFallback();
  }

  let listening = null;
  let listeningLanguages = languages.map(input => input.dataset.lang === "zh");
  let otherLanguages = languages.map(input => input.checked);
  const languageKey = [...document.scripts].map(script =>
    script.textContent.match(/\bconst key\s*=\s*['"]([^'"]+language-choice-v\d+)['"]/)
  ).find(Boolean)?.[1];
  // The native selector saves every change globally. Keep listening changes
  // separate from the reader's saved language preference.
  for (const input of languages) {
    let saved;
    input.addEventListener("change", event => {
      saved = undefined;
      if (languageKey && (listening || !event.isTrusted)) {
        try { saved = localStorage.getItem(languageKey); } catch (_) {}
      }
    }, true);
    input.addEventListener("change", event => {
      if (saved !== undefined) {
        try {
          if (saved === null) localStorage.removeItem(languageKey);
          else localStorage.setItem(languageKey, saved);
        } catch (_) {}
      }
      if (event.isTrusted) {
        const values = languages.map(item => item.checked);
        if (listening) listeningLanguages = values;
        else otherLanguages = values;
      }
    });
  }
  function setLanguages(values) {
    if (languages.every((input, i) => input.checked === values[i])) return;
    languages.forEach((input, i) => { input.checked = values[i]; });
    languages[0].dispatchEvent(new Event("change", { bubbles: true }));
  }
  function syncMode() {
    const next = body.classList.contains("im-active");
    if (next === listening) return;
    listening = next;
    if (!next) {
      setLanguages(otherLanguages);
      return;
    }
    setLanguages(listeningLanguages);
    const hide = document.getElementById("sbt11-hide-audio") || document.getElementById("sbt12-hide-audio");
    if (!hide) return;
    const transcript = document.getElementById("im-transcript-toggle");
    if (transcript && transcript.getAttribute("aria-pressed") !== "true") transcript.click();
    hide.click();
  }
  new MutationObserver(syncMode).observe(body, { attributes: true, attributeFilter: ["class"] });
  syncMode();
})();

// Selecting an SBT question should start that question's MP3, even when the
// previous question was paused or had already ended.
(() => {
  if (!document.getElementById("im-pane") || !document.getElementById("im-audio")) return;
  let lastMedia = null;
  // Older lessons keep preloaded audio elements off the DOM and do not expose
  // the active player. Track only their play calls; leave playback to the lesson.
  if (!window.sbt12NativeAudio?.audio) {
    const nativePlay = HTMLMediaElement.prototype.play;
    const watched = new WeakSet();
    function reflectPlayback(player) {
      if (lastMedia !== player) return;
      const button = document.getElementById("im-play");
      if (!button) return;
      const playing = !player.paused && !player.ended;
      const glyph = playing
        ? '<span class="im-glyph im-pause-glyph" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="6" y="4.6" width="4.2" height="17.8" rx=".6"/><rect x="13.8" y="4.6" width="4.2" height="17.8" rx=".6"/></svg></span>'
        : '<span class="im-glyph im-play-glyph" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6.1 3.7 19.2 12 6.1 20.3Z"/></svg></span>';
      if (!button.querySelector(playing ? ".im-pause-glyph" : ".im-play-glyph")) button.innerHTML = glyph;
      button.setAttribute("aria-label", playing ? "Tạm dừng MP3" : "Phát MP3");
    }
    HTMLMediaElement.prototype.play = function (...args) {
      if (this instanceof HTMLAudioElement && (this.id === "im-audio" || (!this.isConnected && this.src))) {
        lastMedia = this;
        if (!watched.has(this)) {
          watched.add(this);
          for (const event of ["play", "pause", "ended"]) this.addEventListener(event, () => reflectPlayback(this));
        }
      }
      return nativePlay.apply(this, args);
    };
  }
  const media = () => window.sbt12NativeAudio?.audio || lastMedia;
  const navigation = "#v10-global-nav .v10-qbtn, #v13-bottom-dock .v13-num, " +
    "#v13-bottom-dock .v13-arrow, #im-prev, #im-next";
  const requests = new WeakMap();
  let serial = 0, timer = 0, pending = false;

  function resume(ticket) {
    if (!pending || ticket !== serial) return;
    pending = false;
    clearTimeout(timer);
    const button = document.getElementById("im-play");
    if (!document.body.classList.contains("im-active") || !button || button.disabled) return;
    if (media() && !media().paused && !media().ended) return;
    button.click();
  }
  document.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest("#im-play, #im-stop")) {
      pending = false;
      serial++;
      clearTimeout(timer);
      return;
    }
    if (!event.target.closest(navigation)) return;
    pending = true;
    const ticket = ++serial;
    requests.set(event, ticket);
    clearTimeout(timer);
    // Also covers controls whose click handler stops propagation.
    timer = setTimeout(() => resume(ticket), 0);
  }, true);
  document.addEventListener("click", event => {
    const ticket = requests.get(event);
    if (ticket) queueMicrotask(() => resume(ticket));
  });
})();

// Numeric text is not included in the Han-character alignment. Use the gap
// between its adjacent timed words, without changing the saved timeline.
(() => {
  const numbers = /[0-9０-９]+(?:[.,，．:：][0-9０-９]+)*[%％‰]?(?:[~～–—/、-][0-9０-９]+(?:[.,，．:：][0-9０-９]+)*[%％‰]?)*/gu;
  const speech = /[\p{Script=Han}0-9０-９]/u;
  const withoutSpeaker = text => text.replace(/^[男女]\s*[：:]\s*/, "");
  function clock(id) {
    const text = document.getElementById(id)?.textContent.trim();
    if (!text || !/^\d+(?::\d+)*(?:\.\d+)?$/.test(text)) return NaN;
    return text.split(":").reduce((total, part) => total * 60 + Number(part), 0);
  }
  const validGap = (start, end) => Number.isFinite(start) && Number.isFinite(end) &&
    end - start >= 0.04 && end - start <= 4;

  const transcript = document.querySelector("#im-transcript-pane .im-transcript-body");
  if (transcript) {
    function anchor(nodes, index, direction) {
      for (let i = index + direction; i >= 0 && i < nodes.length; i += direction) {
        const node = nodes[i];
        if (node.nodeType === Node.ELEMENT_NODE && node.matches("[data-track][data-start][data-end]")) return node;
        if (speech.test(withoutSpeaker(node.textContent))) return null;
      }
      return null;
    }
    function decorate() {
      const nodes = [...transcript.querySelectorAll("td.zh")].flatMap(cell => [...cell.childNodes]);
      nodes.forEach((node, index) => {
        if (node.nodeType !== Node.TEXT_NODE) return;
        const text = node.textContent;
        const matches = [...text.matchAll(numbers)];
        if (matches.length !== 1) return;
        const match = matches[0];
        if (speech.test(withoutSpeaker(text.slice(0, match.index))) || speech.test(text.slice(match.index + match[0].length))) return;
        const before = anchor(nodes, index, -1), after = anchor(nodes, index, 1);
        const template = before || after;
        if (!template || (before && after && before.dataset.track !== after.dataset.track)) return;
        const start = before ? Number(before.dataset.end) : clock("im-start-time");
        const end = after ? Number(after.dataset.start) : clock("im-end-time");
        if (!validGap(start, end)) return;
        const span = template.cloneNode(false);
        span.className = [...template.classList].filter(name => !name.endsWith("-active")).join(" ");
        for (const attr of [...span.attributes]) {
          if (attr.name !== "class" && !/^data-(?:sbt-bai\d+-word|q|track)$/.test(attr.name)) span.removeAttribute(attr.name);
        }
        span.dataset.start = start.toFixed(3);
        span.dataset.end = end.toFixed(3);
        span.dataset.seekStart = start.toFixed(3);
        if (template.hasAttribute("data-play-end")) span.dataset.playEnd = end.toFixed(3);
        span.textContent = match[0];
        const fragment = document.createDocumentFragment();
        fragment.append(text.slice(0, match.index), span, text.slice(match.index + match[0].length));
        node.replaceWith(fragment);
      });
    }
    new MutationObserver(decorate).observe(transcript, { childList: true, subtree: true });
    decorate();
  }
})();

// Switching questions replaces the transcript table but keeps its zoom label.
// Reapply the displayed scale to the new cells before the next paint.
(() => {
  const pane = document.getElementById("im-transcript-pane");
  const body = pane?.querySelector(".im-transcript-body");
  const label = document.getElementById("im-trans-scale-label");
  if (!body || !label) return;

  function applyTranscriptZoom() {
    const match = label.textContent.trim().match(/^(\d+(?:\.\d+)?)%$/);
    if (!match) return;
    const size = 14.2 * Number(match[1]) / 100 + "px";
    for (const cell of body.querySelectorAll(".tri td")) {
      if (cell.style.getPropertyValue("font-size") !== size ||
          cell.style.getPropertyPriority("font-size") !== "important") {
        cell.style.setProperty("font-size", size, "important");
      }
    }
  }

  const observer = new MutationObserver(applyTranscriptZoom);
  observer.observe(body, { childList: true, subtree: true });
  observer.observe(label, { childList: true, characterData: true, subtree: true });
  applyTranscriptZoom();
})();

// Place each SGK answer toggle immediately after the Chinese question text.
(() => {
  const questions = document.getElementById("studyLeft");
  if (!questions || !document.getElementById("sgk11-word-cues")) return;
  const style = document.createElement("style");
  style.textContent = `
    #addonStudy .hsk6-answer-inline > .v10-question-text {
      display: inline !important;
      margin: 0 !important;
    }
    #addonStudy .hsk6-answer-inline > .hsk6-answer-after-text {
      display: inline-flex !important;
      align-items: center;
      vertical-align: middle;
      margin-inline-start: 10px !important;
      min-width: 0 !important;
      min-height: 30px;
      padding: 5px 11px;
      font: 600 12px/1.3 system-ui, sans-serif;
      white-space: nowrap;
    }
  `;
  document.head.append(style);

  const toggles = new WeakMap();
  function placeToggles() {
    for (const card of questions.querySelectorAll(".v10-question")) {
      const text = card.querySelector(".v10-question-text");
      const headingButton = card.querySelector(".v10-qhead > [data-hsk6-toggle]");
      const button = headingButton || toggles.get(card);
      if (!text || !button) continue;
      toggles.set(card, button);
      text.parentElement.classList.add("hsk6-answer-inline");
      button.classList.add("hsk6-answer-after-text");
      if (button.previousElementSibling !== text) text.after(button);
    }
  }
  placeToggles();
  new MutationObserver(placeToggles).observe(questions, { childList: true, subtree: true });
})();

// The SBT reading pane replaces its content when changing questions. Keep its
// zoom controls visible and reapply the scale to each newly rendered passage.
(() => {
  const reader = document.getElementById("v10CommonReader");
  const tools = document.getElementById("im-source-font-tools");
  if (!reader || !tools) return;

  const buttons = [...tools.querySelectorAll("button[data-zoom]")];
  if (!buttons.length) return;
  const style = document.createElement("style");
  style.textContent = `
    html body.hsk6-reading #v10-fixed-area .study-long-source #im-source-font-tools {
      display: flex !important;
    }
    html body.hsk6-reading #v10-fixed-area #im-source-font-tools button:not([data-zoom]) {
      display: none !important;
    }
    html body.hsk6-reading #v10-fixed-area .study-long-source > .study-source-title {
      padding-right: 130px !important;
    }
  `;
  document.head.append(style);

  // Some lessons initialize a native CSS scale from storage. Measure at 100%
  // before applying our scale so it is never multiplied twice.
  const root = document.documentElement;
  if (root.style.getPropertyValue("--im-source-scale")) {
    root.style.setProperty("--im-source-scale", "1");
  }
  let zoom = 150;
  const sizes = new WeakMap();
  function applyZoom() {
    if (zoom !== 100) {
      for (const cell of reader.querySelectorAll(".tri td")) {
        if (!sizes.has(cell)) {
          sizes.set(cell, {
            size: parseFloat(getComputedStyle(cell).fontSize),
            inline: cell.style.getPropertyValue("font-size"),
            priority: cell.style.getPropertyPriority("font-size")
          });
        }
        const base = sizes.get(cell).size;
        if (Number.isFinite(base)) cell.style.setProperty("font-size", `${base * zoom / 100}px`, "important");
      }
    } else {
      for (const cell of reader.querySelectorAll(".tri td")) {
        const original = sizes.get(cell);
        if (!original) continue;
        if (original.inline) cell.style.setProperty("font-size", original.inline, original.priority);
        else cell.style.removeProperty("font-size");
      }
    }
    for (const button of buttons) {
      if (button.dataset.zoom === "0") button.textContent = `${zoom}%`;
    }
  }
  tools.addEventListener("click", event => {
    const button = event.target.closest("button[data-zoom]");
    if (!button || !tools.contains(button)) return;
    // Prevent the lesson's delegated handler from applying a second scale.
    event.preventDefault();
    event.stopImmediatePropagation();
    const step = Number(button.dataset.zoom);
    zoom = step ? Math.max(70, Math.min(180, zoom + step * 10)) : 100;
    applyZoom();
  }, true);
  new MutationObserver(() => {
    if (zoom !== 100) applyZoom();
  }).observe(reader, { childList: true, subtree: true });
  applyZoom();
})();

// Listening transcripts and answer panes have separate native zoom controls.
// Initialize both once, including lessons that create the controls at runtime.
(() => {
  if (!document.getElementById("im-pane")) return;
  const initialized = new Set();

  function setDefault(name, label, minus, plus) {
    if (initialized.has(name) || !label || !minus || !plus) return;
    const value = () => Number(label.textContent.trim().replace("%", ""));
    for (let i = 0; i < 12 && value() !== 150; i++) {
      const current = value();
      if (!Number.isFinite(current)) break;
      (current < 150 ? plus : minus).click();
      if (value() === current) break;
    }
    if (value() === 150) initialized.add(name);
  }

  function initialize() {
    const transcript = document.getElementById("im-trans-scale-label");
    const actions = transcript?.parentElement;
    setDefault("transcript", transcript,
      actions?.querySelector('[title="Giảm chữ transcript"]'),
      actions?.querySelector('[title="Tăng chữ transcript"]'));
    setDefault("answers", document.getElementById("im-quiz-scale-label"),
      document.getElementById("im-font-down"), document.getElementById("im-font-up"));
    return initialized.size === 2;
  }

  if (initialize()) return;
  const observer = new MutationObserver(() => {
    if (initialize()) observer.disconnect();
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();

(() => {
  const params = new URLSearchParams(location.search);
  if (params.get("hskfind") !== "1") return;

  const targetId = decodeURIComponent(location.hash.slice(1));
  const paraMatch = targetId.match(/^para(\d+)$/);
  const questionMatch = targetId.match(/^q(\d+)$/);
  if (!paraMatch && !questionMatch) return;
  const view = params.get("hskview") || "question";

  let marks = {};
  try {
    marks = JSON.parse(params.get("hskmarks") || "{}");
  } catch (_) {}

  const markTerms = {
    zh: Array.isArray(marks.zh) ? marks.zh : [],
    en: Array.isArray(marks.en) ? marks.en : [],
    vi: Array.isArray(marks.vi) ? marks.vi : []
  };
  const isSbt = !!questionMatch;
  const style = document.createElement("style");
  style.textContent = "::highlight(hsk6-search-hit){background-color:#ffe56b;color:inherit;text-decoration:underline 2px #cf9d18;text-decoration-skip-ink:none}";
  document.head.append(style);

  const compact = value => [...String(value || "").toLowerCase()
    .replace(/đ/g, "d")
    .replace(/[üǖǘǚǜ]/g, "u")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")]
    .filter(char => /[\p{L}\p{N}]/u.test(char))
    .join("");

  function langOf(element) {
    if (element.matches(".zh,.study-zh,[data-slang='zh'],[lang^='zh']")) return "zh";
    if (element.matches(".vi,.study-vi,[data-slang='vi'],[lang^='vi']")) return "vi";
    if (element.matches(".en,.study-en,[data-slang='en'],[lang^='en']")) return "en";
    return "";
  }

  function rangesFor(element, terms) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue.trim() || node.parentElement.closest("script,style,button,textarea")) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let text = "";
    const positions = [];
    const nodeIds = new WeakMap();
    let nextNodeId = 0;
    const nodeId = value => {
      if (!nodeIds.has(value)) nodeIds.set(value, ++nextNodeId);
      return nodeIds.get(value);
    };
    let node;
    while ((node = walker.nextNode())) {
      const value = node.nodeValue;
      for (let offset = 0; offset < value.length;) {
        const raw = String.fromCodePoint(value.codePointAt(offset));
        const end = offset + raw.length;
        for (const char of compact(raw)) {
          text += char;
          positions.push({ node, start: offset, end });
        }
        offset = end;
      }
    }

    const ranges = [];
    const seen = new Set();
    for (const raw of terms) {
      const term = compact(raw);
      if (!term) continue;
      let from = 0, at;
      while ((at = text.indexOf(term, from)) !== -1) {
        const first = positions[at], last = positions[at + term.length - 1];
        if (first && last) {
          const key = `${nodeId(first.node)}:${first.start}:${nodeId(last.node)}:${last.end}`;
          if (!seen.has(key)) {
            const range = document.createRange();
            range.setStart(first.node, first.start);
            range.setEnd(last.node, last.end);
            ranges.push(range);
            seen.add(key);
          }
        }
        from = at + Math.max(1, term.length);
        if (ranges.length >= 30) return ranges;
      }
    }
    return ranges;
  }

  function searchRoots(target) {
    if (!isSbt || view === "question") return [target];
    if (view === "transcript") {
      const transcript = document.querySelector("#im-transcript-pane .im-transcript-body") ||
        document.getElementById("im-transcript");
      return transcript && transcript.getClientRects().length ? [transcript] : [];
    }
    if (view === "reading") {
      const inQuestion = target.querySelector(".reading-in-card,.reading-table");
      return [inQuestion, document.getElementById("v10CommonReader"), target,
        ...document.querySelectorAll("#reading23,#reading26,#study23to28-reader")]
        .filter(element => element && element.getClientRects().length);
    }
    return [target];
  }

  function highlight(roots) {
    if (!window.CSS?.highlights || !window.Highlight) return [];
    const ranges = [];
    for (const root of roots) {
      const cells = root.matches(".zh,.en,.vi,.study-zh,.study-en,.study-vi,[data-slang]")
        ? [root]
        : root.querySelectorAll(".zh,.en,.vi,.study-zh,.study-en,.study-vi,[data-slang]");
      for (const cell of cells) {
        if (!cell.getClientRects().length) continue;
        const language = langOf(cell);
        if (!language) continue;
        ranges.push(...rangesFor(cell, markTerms[language]));
        if (ranges.length >= 30) break;
      }
      if (ranges.length) break;
    }
    if (ranges.length) CSS.highlights.set("hsk6-search-hit", new Highlight(...ranges));
    return ranges;
  }

  let attempts = 0;
  function openTarget() {
    attempts++;
    let target;

    if (isSbt) {
      const number = questionMatch[1];
      const button = document.querySelector(`#v10-global-nav .v10-qbtn[data-q="${number}"]`);
      if (button && button.getAttribute("aria-current") !== "true") button.click();
      if (view === "transcript") {
        const transcriptButton = document.getElementById("im-show") ||
          document.getElementById("im-transcript-toggle");
        if (transcriptButton && transcriptButton.getAttribute("aria-pressed") !== "true") {
          transcriptButton.click();
        }
      }
      target = document.getElementById(targetId);
      if (!target || !target.classList.contains("current") || target.getAttribute("aria-hidden") === "true") {
        return retry();
      }
    } else {
      const number = paraMatch[1];
      if (document.body.classList.contains("sgk-listening-mode")) {
        const original = document.getElementById("sl-original");
        if (original) original.click();
      }
      const readTab = document.querySelector('#tocList [data-open-section="read"]');
      if (readTab && readTab.getAttribute("aria-current") !== "page") readTab.click();
      const step = document.querySelector(`#steps [data-step="${number}"]`);
      if (step && step.getAttribute("aria-current") !== "step") step.click();
      target = document.getElementById(targetId);
      if (!target || !target.getClientRects().length) return retry();
    }

    const roots = searchRoots(target);
    const ranges = highlight(roots);
    if (!ranges.length && (view === "transcript" || view === "reading") && attempts < 30) {
      return retry();
    }
    const firstNode = ranges[0]?.startContainer;
    const focus = firstNode?.nodeType === Node.ELEMENT_NODE ? firstNode : firstNode?.parentElement;
    const scrollTarget = focus || target;
    scrollTarget.style.scrollMarginTop = "72px";
    scrollTarget.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
  }

  function retry() {
    if (attempts < 60) setTimeout(openTarget, 140);
  }

  if (document.readyState === "complete") requestAnimationFrame(openTarget);
  else window.addEventListener("load", () => requestAnimationFrame(openTarget), { once: true });
})();

// SGK keeps per-question answer controls; remove only the section-wide reveal buttons.
(() => {
  let path;
  try { path = decodeURIComponent(location.pathname); } catch (_) { return; }
  if (!/\/SGK\//i.test(path) || !document.body) return;
  const selector = "[data-reveal-all],[data-hsk6-reveal-all]";
  const removeButtons = root => {
    if (root.matches?.(selector)) root.remove();
    root.querySelectorAll?.(selector).forEach(button => button.remove());
  };
  const style = document.createElement("style");
  style.textContent = ".v18-reveal-all[data-reveal-all],.v18-reveal-all[data-hsk6-reveal-all]{display:none!important}";
  document.head.append(style);
  removeButtons(document);
  new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) removeButtons(node);
      }
    }
  }).observe(document.body, { childList:true, subtree:true });
})();
