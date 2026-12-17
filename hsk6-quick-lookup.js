// In-page access to the shared quick dictionary. Nothing is fetched until opened.
(() => {
  "use strict";
  const script = document.currentScript;
  const dictionary = script && new URL("../chinese-pinyin/tra-tu/", script.src);
  const anchors = [...document.querySelectorAll("#sbtSiteHome, .sgk-site-home, .appbar-left")];
  if (!dictionary || !anchors.length || document.querySelector("hsk6-quick-lookup")) return;

  const host = document.createElement("hsk6-quick-lookup");
  const open = document.createElement("button");
  open.type = "button";
  open.className = "hsk6-quick-open";
  open.setAttribute("aria-label", "Mở tra nhanh");
  open.setAttribute("aria-expanded", "false");
  open.setAttribute("aria-controls", "hsk6-quick-panel");
  open.title = "Tra nhanh";
  open.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><span>Tra nhanh</span>';
  host.append(open);

  // Keep results in the ordinary document so browser extensions can inspect them.
  const panel = document.createElement("section");
  panel.id = "hsk6-quick-panel";
  panel.className = "hsk6-quick-panel";
  panel.setAttribute("aria-label", "Tra từ nhanh");
  panel.hidden = true;
  panel.innerHTML = [
    '<div class="hq-header"><span class="hq-title">Tra từ nhanh</span><button class="hq-close" type="button" aria-label="Đóng">×</button></div>',
    '<div class="hq-controls"><input class="hq-query" type="search" placeholder="Hán, pinyin, Việt hoặc Anh..." autocomplete="off" aria-label="Từ cần tra">',
    '<div class="hq-modes"><button class="hq-mode" data-mode="exact" aria-pressed="true" type="button">Chính xác</button><button class="hq-mode" data-mode="smart" aria-pressed="false" type="button">Thông minh</button><span class="hq-status" role="status" aria-live="polite">Nhập từ để tra</span></div></div>',
    '<div class="hq-results"></div><div class="hq-footer"><button class="hq-more" type="button" hidden>Xem thêm</button><button class="hq-retry" type="button" hidden>Thử nạp lại</button></div>'
  ].join("");
  const style = document.createElement("style");
  style.textContent = [
    'hsk6-quick-lookup,.hsk6-quick-panel{--hq-paper:#fbfaf7;--hq-ink:#30363b;--hq-muted:#68737b;--hq-line:#dce0e1;--hq-accent:#596f79;--hq-soft:#e9eef0}',
    'hsk6-quick-lookup[data-theme=twilight],.hsk6-quick-panel[data-theme=twilight]{--hq-paper:#eae7e1;--hq-ink:#393b3d;--hq-muted:#666963;--hq-line:#d2cec6;--hq-soft:#dedbd4}',
    'hsk6-quick-lookup[data-theme=night],.hsk6-quick-panel[data-theme=night]{color-scheme:dark;--hq-paper:#272c30;--hq-ink:#e0e3e4;--hq-muted:#a5afb5;--hq-line:#41494e;--hq-accent:#a5bdc9;--hq-soft:#364149}',
    'hsk6-quick-lookup{display:inline-flex;align-items:center;flex:none;order:99!important;margin-inline-start:auto;position:relative}',
    '.hsk6-quick-toolbar{flex-wrap:wrap!important}',
    '#sgk-listen-app .sl-header.hsk6-quick-toolbar{height:auto!important;min-height:56px!important}',
    'hsk6-quick-lookup .hsk6-quick-open{display:inline-flex;align-items:center;gap:6px;margin:0 0 0 6px;padding:7px 10px;border:1px solid var(--hq-line);border-radius:9px;background:var(--hq-paper);color:var(--hq-ink);font:500 13px/1.25 system-ui,sans-serif;white-space:nowrap;cursor:pointer}',
    'hsk6-quick-lookup .hsk6-quick-open svg{width:16px;height:16px}',
    'hsk6-quick-lookup .hsk6-quick-open:hover,hsk6-quick-lookup .hsk6-quick-open[aria-expanded=true]{background:var(--hq-soft)}',
    '.hsk6-quick-panel{box-sizing:border-box;display:flex;flex-direction:column;position:fixed;top:clamp(52px,8vh,88px);right:14px;width:min(720px,calc(100vw - 28px));max-height:min(76vh,690px);padding:0;overflow:hidden;border:1px solid var(--hq-line);border-radius:14px;background:var(--hq-paper);color:var(--hq-ink);box-shadow:0 12px 40px #0003;font:14px/1.45 system-ui,sans-serif;z-index:9000;text-align:left}',
    '.hsk6-quick-panel *{box-sizing:border-box}',
    '.hsk6-quick-panel[hidden],.hsk6-quick-panel [hidden]{display:none!important}',
    '.hsk6-quick-panel button,.hsk6-quick-panel input{font:inherit;color:inherit}',
    '.hsk6-quick-panel button{cursor:pointer}',
    '.hsk6-quick-panel button:focus-visible,.hsk6-quick-panel input:focus-visible,hsk6-quick-lookup button:focus-visible{outline:2px solid var(--hq-accent);outline-offset:2px}',
    '.hsk6-quick-panel .hq-header{display:flex;align-items:center;justify-content:space-between;padding:12px 15px 8px}',
    '.hsk6-quick-panel .hq-title{font-size:16px;font-weight:650}',
    '.hsk6-quick-panel .hq-close{border:0;background:transparent;color:var(--hq-muted);padding:4px 8px;border-radius:7px}',
    '.hsk6-quick-panel .hq-close:hover{background:var(--hq-soft);color:var(--hq-ink)}',
    '.hsk6-quick-panel .hq-controls{padding:0 15px 10px;border-bottom:1px solid var(--hq-line)}',
    '.hsk6-quick-panel .hq-query{width:100%;padding:10px 12px;border:1px solid var(--hq-line);border-radius:9px;background:transparent;font-size:16px}',
    '.hsk6-quick-panel .hq-modes{display:flex;gap:5px;margin-top:8px}',
    '.hsk6-quick-panel .hq-mode,.hsk6-quick-panel .hq-more,.hsk6-quick-panel .hq-retry{border:1px solid var(--hq-line);background:transparent;border-radius:7px;padding:5px 9px;font-size:12px}',
    '.hsk6-quick-panel .hq-mode[aria-pressed=true],.hsk6-quick-panel .hq-more:hover,.hsk6-quick-panel .hq-retry:hover{background:var(--hq-soft)}',
    '.hsk6-quick-panel .hq-status{margin-left:auto;align-self:center;color:var(--hq-muted);font-size:12px;text-align:right}',
    '.hsk6-quick-panel .hq-results{min-height:0;max-height:min(51vh,470px);overflow:auto;padding:10px 15px;overscroll-behavior:contain}',
    '.hsk6-quick-panel .hq-results,.hsk6-quick-panel .hq-results *{user-select:text;-webkit-user-select:text}',
    '.hsk6-quick-panel .hq-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}',
    '.hsk6-quick-panel .hq-card{min-width:0;border:1px solid var(--hq-line);border-radius:9px;padding:9px 10px;overflow-wrap:anywhere}',
    '.hsk6-quick-panel .hq-han{font-family:PingFang SC,Noto Sans CJK SC,sans-serif;font-size:23px;font-weight:400;line-height:1.25}',
    '.hsk6-quick-panel .hq-pin{color:var(--hq-muted);font-size:13px;margin:2px 0 5px}',
    '.hsk6-quick-panel .hq-detail{margin-top:4px;font-size:13px}',
    '.hsk6-quick-panel .hq-label{color:var(--hq-muted);font-size:10px;font-weight:650;margin-right:5px}',
    '.hsk6-quick-panel .hq-group-title{margin:5px 0 7px;color:var(--hq-muted);font-size:12px;font-weight:650}',
    '.hsk6-quick-panel section+section{margin-top:12px}',
    '.hsk6-quick-panel mark{background:#ffe39a;color:#332811;border-radius:2px}',
    '.hsk6-quick-panel .hq-empty{color:var(--hq-muted);padding:12px 0}',
    '.hsk6-quick-panel .hq-footer{display:flex;align-items:center;gap:8px;padding:0 15px 12px}',
    '@media(max-width:520px){.hsk6-quick-panel .hq-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}'
  ].join("\n");
  document.head.append(style);
  document.body.append(panel);

  const $ = selector => panel.querySelector(selector);
  const input = $(".hq-query"), results = $(".hq-results"), status = $(".hq-status");
  const more = $(".hq-more"), retry = $(".hq-retry"), close = $(".hq-close");
  let opened = false, worker = null, starting = false, initialized = false, loaded = false, settled = false;
  let mode = "exact", request = 0, groups = [], timer, composing = false, selection = "", readingCandidates = null;
  let extensionTimer;

  function syncTheme() {
    const theme = document.documentElement.dataset.hskTheme || document.documentElement.dataset.theme;
    host.dataset.theme = panel.dataset.theme = ["day", "twilight", "night"].includes(theme) ? theme : "day";
  }
  syncTheme();
  new MutationObserver(syncTheme).observe(document.documentElement, { attributes:true, attributeFilter:["data-hsk-theme", "data-theme"] });

  function element(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function marked(text, query) {
    const fragment = document.createDocumentFragment();
    const at = String(text).toLocaleLowerCase().indexOf(query.toLocaleLowerCase());
    if (at < 0 || !query) { fragment.append(String(text)); return fragment; }
    fragment.append(String(text).slice(0, at), element("mark", "", String(text).slice(at, at + query.length)), String(text).slice(at + query.length));
    return fragment;
  }
  function card(row, query) {
    const item = element("article", "hq-card");
    for (const [cls, value] of [["hq-han",row[1]], ["hq-pin",row[0]]]) {
      if (value) { const line = element("div", cls); line.append(marked(value, query)); item.append(line); }
    }
    for (const [label, value] of [["HV",row[5]], ["Từ loại",row[4]], ["VI",row[2]], ["EN",row[3]]]) {
      if (!value) continue;
      const line = element("div", "hq-detail");
      line.append(element("span", "hq-label", label), marked(value, query));
      item.append(line);
    }
    return item;
  }
  function render() {
    results.replaceChildren();
    const total = groups.reduce((sum, group) => sum + (group.count || 0), 0);
    if (!input.value.trim()) results.append(element("div", "hq-empty", "Nhập từ cần tra, hoặc chọn chữ trong bài rồi bấm Tra nhanh."));
    else if (!total && groups.every(group => group.done)) results.append(element("div", "hq-empty", "Không tìm thấy từ phù hợp."));
    for (const group of groups) {
      if (!group.rows.length) continue;
      const section = element("section");
      if (groups.length > 1) section.append(element("div", "hq-group-title", `${group.query} · ${group.count} kết quả`));
      const grid = element("div", "hq-grid");
      for (const row of group.rows) grid.append(card(row, group.query));
      section.append(grid); results.append(section);
    }
    more.hidden = !groups.some(group => group.rows.length < group.count);
    if (total) status.textContent = `${total.toLocaleString("vi-VN")} kết quả`;
    else if (groups.length && groups.every(group => group.done)) status.textContent = "Không có kết quả";
  }
  function search() {
    clearTimeout(timer);
    const id = ++request;
    const terms = readingCandidates || [...new Set(input.value.split(/[,，]/u).map(s => s.trim()).filter(Boolean))];
    groups = (readingCandidates ? terms : terms.slice(0, 10)).map((query, i) => ({ id:String(i), query, rows:[], count:0, done:false }));
    results.replaceChildren(); more.hidden = true;
    if (!terms.length) { status.textContent = "Nhập từ để tra"; render(); return; }
    if (!readingCandidates && terms.length > 10) { groups = []; status.textContent = "Tối đa 10 cụm mỗi lần"; return; }
    status.textContent = "Đang tìm…";
    if (!initialized) return;
    timer = setTimeout(() => worker?.postMessage({ type:"search-batch", groups:groups.map(({id,query})=>({id,query})), mode:readingCandidates ? "exact" : mode, request:id }), 100);
  }
  async function getText(name) {
    const response = await fetch(new URL(name, dictionary), { signal:AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.text();
  }
  async function ensureWorker() {
    if (worker || starting) return;
    starting = true; retry.hidden = true;
    status.textContent = "Đang nạp từ điển…";
    try {
      const [html, hvScript] = await Promise.all([getText("index.html"), getText("han-viet-data.js").catch(()=>"")]);
      const data = new DOMParser().parseFromString(html, "text/html").getElementById("data");
      const rows = JSON.parse(data?.textContent || "null");
      if (!Array.isArray(rows)) throw new Error("Invalid dictionary");
      let hanViet = [];
      try {
        const match = hvScript.match(/window\.HSK5_HAN_VIET_DATA\s*=\s*([\s\S]*?);?\s*$/);
        if (match) hanViet = JSON.parse(match[1]).rows || [];
      } catch (_) {}
      worker = new Worker(new URL("lookup-worker.js?v=5", dictionary));
      worker.onmessage = ({ data }) => {
        if (data.type === "ready") { loaded = settled = true; retry.hidden = true; if (input.value.trim()) search(); else status.textContent = "Sẵn sàng"; }
        if (data.type === "load-error") { settled = true; status.textContent = "Đang dùng kho cơ bản"; retry.hidden = false; if (readingCandidates) search(); }
        if ((data.type !== "results-batch" && data.type !== "more-batch") || data.request !== request) return;
        if (readingCandidates && data.type === "results-batch") {
          if (!settled) return;
          const match = data.groups.find(result => result.count > 0);
          const group = groups.find(g => g.id === match?.id) || groups[0];
          input.value = group.query;
          groups = [{ ...group, rows:match?.rows || [], count:match?.count || 0, done:true }];
          readingCandidates = null;
          render();
          return;
        }
        for (const result of data.groups) {
          const group = groups.find(g => g.id === result.id);
          if (!group) continue;
          group.rows = data.type === "more-batch" ? [...group.rows, ...result.rows] : result.rows;
          group.count = result.count; group.done = true;
        }
        render();
      };
      worker.onerror = () => {
        worker?.terminate(); worker = null; initialized = false; loaded = settled = false;
        status.textContent = "Không tải được bộ tra"; retry.hidden = false;
      };
      worker.postMessage({ type:"init", rows, hanViet });
      initialized = true;
      if (input.value.trim()) search(); else status.textContent = "Đang nạp từ điển…";
    } catch (_) {
      status.textContent = "Không tải được bộ tra"; retry.hidden = false;
    } finally { starting = false; }
  }
  function setOpen(value, restoreFocus = true, focusQuery = true) {
    if (opened === value) return;
    opened = value;
    open.setAttribute("aria-expanded", String(value));
    panel.hidden = !value;
    if (value) {
      if (selection && selection.length <= 64 && !/[\r\n]/.test(selection)) input.value = selection;
      selection = "";
      if (focusQuery) { input.focus({ preventScroll:true }); input.select(); }
      if (!worker) ensureWorker();
      else if (!loaded && !initialized) ensureWorker();
      search();
    } else {
      clearTimeout(timer);
      readingCandidates = null;
      request++;
      if (restoreFocus) open.focus({ preventScroll:true });
    }
  }
  open.addEventListener("pointerdown", () => { selection = window.getSelection()?.toString().trim() || ""; });
  open.addEventListener("click", () => setOpen(!opened));
  close.addEventListener("click", () => setOpen(false));
  // Keep lesson shortcuts out of the search field without hiding its DOM from extensions.
  for (const target of [host, panel]) {
    for (const type of ["keydown", "keyup", "keypress"]) target.addEventListener(type, event => {
      if (type === "keydown" && opened && event.key === "Escape") { event.preventDefault(); setOpen(false); }
      event.stopPropagation();
    });
  }
  const insideLookup = event => {
    const path = event.composedPath();
    return path.includes(host) || path.includes(panel);
  };

  // SGK's full reader contains both plain text and audio-follow spans. Resolve
  // the clicked character without replacing either kind of node.
  let readingWords, segmenter;
  function readingOffset(cell, event) {
    let node, offset;
    if (event.detail === 0) {
      const word = event.target.closest(".sgk-follow-word, .reader-audio-word, [data-word]");
      if (!word || !cell.contains(word)) return null;
      node = word; offset = 0;
    } else {
      const caret = document.caretRangeFromPoint?.(event.clientX, event.clientY);
      const position = !caret && document.caretPositionFromPoint?.(event.clientX, event.clientY);
      node = caret?.startContainer || position?.offsetNode;
      offset = caret?.startOffset ?? position?.offset;
    }
    if (!node || !cell.contains(node)) return null;
    const prefix = document.createRange();
    prefix.selectNodeContents(cell);
    prefix.setEnd(node, offset);
    const index = prefix.toString().length;
    if (event.detail === 0) return index;

    // A caret falls between characters; use the glyph actually under the pointer.
    const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
    let textNode, start = 0;
    while ((textNode = walker.nextNode())) {
      const end = start + textNode.length;
      for (const i of [index, index - 1]) {
        if (i < start || i >= end) continue;
        const range = document.createRange();
        range.setStart(textNode, i - start);
        range.setEnd(textNode, i - start + 1);
        for (const rect of range.getClientRects()) {
          if (event.clientX >= rect.left - 0.5 && event.clientX <= rect.right + 0.5 &&
              event.clientY >= rect.top && event.clientY <= rect.bottom) return i;
        }
      }
      start = end;
    }
    return null;
  }
  function readingTerms(event) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || !(event.target instanceof Element)) return null;
    const cell = event.target.closest('#reader.reader .para .langcol[data-lang="zh"] .zh');
    if (!cell || event.target.closest("a, button, input, textarea, select")) return null;
    const selected = window.getSelection();
    if (!selected?.isCollapsed && event.detail < 2) return null;
    const index = readingOffset(cell, event);
    const text = cell.textContent;
    if (index == null || !/\p{Script=Han}/u.test(text[index] || "")) return null;
    const candidates = [];
    const add = word => {
      if (word && /^\p{Script=Han}{1,16}$/u.test(word) && !candidates.includes(word)) candidates.push(word);
    };
    if (!readingWords) {
      try {
        const lesson = JSON.parse(document.getElementById("lessonData")?.textContent || "{}");
        readingWords = [...new Set((lesson.vocabulary || []).map(w => w.zh)
          .filter(w => typeof w === "string" && /^\p{Script=Han}{2,16}$/u.test(w)))]
          .sort((a, b) => b.length - a.length);
      } catch (_) { readingWords = []; }
    }
    for (const word of readingWords) {
      const at = text.lastIndexOf(word, index);
      if (at >= 0 && at + word.length > index) { add(word); break; }
    }
    if (typeof Intl.Segmenter === "function") {
      segmenter ||= new Intl.Segmenter("zh", { granularity:"word" });
      for (const part of segmenter.segment(text)) {
        if (part.index <= index && index < part.index + part.segment.length && part.isWordLike) {
          add(part.segment); break;
        }
      }
    }
    const audioWord = event.target.closest(".sgk-follow-word, .reader-audio-word");
    if (audioWord && cell.contains(audioWord)) add(audioWord.textContent);
    // Audio cues and browser segmentation can split Chinese differently from
    // the dictionary. Try nearby words before falling back to the character.
    for (const length of [2, 3, 4, 5]) {
      for (let start = index; start > index - length && start >= 0; start--) {
        if (start + length <= text.length) add(text.slice(start, start + length));
      }
    }
    add(text[index]);
    return candidates.length ? { candidates, cell, index } : null;
  }

  const hasHanziVoice = () => document.documentElement.hasAttribute("data-hanzi-voice-dictionary-active-instance");
  function openReadingLookup(candidates) {
    selection = "";
    readingCandidates = candidates;
    input.value = candidates[0];
    mode = "exact";
    panel.querySelectorAll(".hq-mode").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
    if (opened) search();
    else setOpen(true, false, false);
  }
  // HanziVoice's click mode ignores role=button. Keep the audio controls and
  // their keyboard behavior, but expose their text during the click dispatch.
  window.addEventListener("click", event => {
    if (!hasHanziVoice() || !(event.target instanceof Element)) return;
    const word = event.target.closest('#reader.reader :is(.sgk-follow-word, .reader-audio-word)[role="button"]');
    if (!word) return;
    word.removeAttribute("role");
    setTimeout(() => { if (word.isConnected && !word.hasAttribute("role")) word.setAttribute("role", "button"); }, 0);
  }, true);

  let outsidePress = false;
  document.addEventListener("pointerdown", event => {
    outsidePress = opened && !insideLookup(event);
  }, true);
  document.addEventListener("pointerup", event => {
    outsidePress = outsidePress && !insideLookup(event);
  }, true);
  document.addEventListener("pointercancel", () => { outsidePress = false; }, true);
  document.addEventListener("click", event => {
    clearTimeout(extensionTimer);
    const hit = readingTerms(event);
    if (hit) {
      const { candidates, cell, index } = hit;
      if (event.isTrusted && event.detail === 1 &&
          !event.target.closest(".sgk-follow-word, .reader-audio-word")) {
        window.hsk6PlayReadingAudio?.(cell, index);
      }
      if (hasHanziVoice() && event.isTrusted && event.detail > 0) {
        if (opened) setOpen(false, false);
        // In hover mode a pointer press dismisses HanziVoice's card. Re-probe
        // the same glyph after the press; click mode handles the click itself.
        event.target.dispatchEvent(new MouseEvent("mousemove", {
          bubbles:true, composed:true, clientX:event.clientX, clientY:event.clientY
        }));
        const target = event.target;
        extensionTimer = setTimeout(() => {
          const popup = document.getElementById("hanzi-voice-dictionary-root")?.shadowRoot?.querySelector(".popup");
          if ((!popup || popup.style.display === "none") && target.isConnected && target.matches(":hover")) {
            openReadingLookup(candidates);
          }
        }, 2200);
      } else openReadingLookup(candidates);
      outsidePress = false;
      return;
    }
    // Selecting a word in the reader should not dismiss the lookup panel.
    if (event.target instanceof Element && event.target.closest('#reader.reader .langcol[data-lang="zh"] .zh') &&
        !window.getSelection()?.isCollapsed) { outsidePress = false; return; }
    // Do not close on text selections dragged out of the results or steal focus.
    if (event.isTrusted && opened && !insideLookup(event) && (outsidePress || event.detail === 0)) {
      setOpen(false, false);
    }
    outsidePress = false;
  }, true);
  input.addEventListener("compositionstart", () => { readingCandidates = null; composing = true; clearTimeout(timer); request++; });
  input.addEventListener("compositionend", () => { readingCandidates = null; composing = false; search(); });
  input.addEventListener("input", event => { readingCandidates = null; if (!composing && !event.isComposing) search(); });
  panel.querySelectorAll(".hq-mode").forEach(button => button.addEventListener("click", () => {
    readingCandidates = null;
    mode = button.dataset.mode;
    panel.querySelectorAll(".hq-mode").forEach(b => b.setAttribute("aria-pressed", String(b === button)));
    search();
  }));
  more.addEventListener("click", () => {
    const pending = groups.filter(g => g.rows.length < g.count).map(g => ({ id:g.id, offset:g.rows.length }));
    if (pending.length) worker?.postMessage({ type:"more-batch", request, groups:pending });
  });
  retry.addEventListener("click", () => {
    retry.hidden = true;
    if (worker) { status.textContent = "Đang nạp từ điển…"; worker.postMessage({ type:"retry" }); }
    else ensureWorker();
  });

  function placeControl() {
    // SGK has separate toolbars for reading and listening modes.
    const anchor = anchors.find(el => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden");
    const toolbar = anchor?.closest(".topnav, .topbar, .sl-header, .appbar");
    if (toolbar && host.parentElement !== toolbar) {
      // Switching to Bài khóa moves the button after the next frame. Keep a
      // lookup opened in that frame visible instead of closing it unexpectedly.
      host.parentElement?.classList.remove("hsk6-quick-toolbar");
      toolbar.classList.add("hsk6-quick-toolbar");
      toolbar.append(host);
    }
  }
  placeControl();
  new MutationObserver(() => requestAnimationFrame(placeControl))
    .observe(document.body, { attributes:true, attributeFilter:["class"] });
  window.addEventListener("resize", placeControl, { passive:true });
})();
