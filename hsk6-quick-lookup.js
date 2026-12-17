// In-page access to the shared quick dictionary. Nothing is fetched until opened.
(() => {
  "use strict";
  const script = document.currentScript;
  const dictionary = script && new URL("../chinese-pinyin/tra-tu/", script.src);
  const anchors = [...document.querySelectorAll("#sbtSiteHome, .sgk-site-home, .appbar-left")];
  if (!dictionary || !anchors.length || document.querySelector("hsk6-quick-lookup")) return;

  const host = document.createElement("hsk6-quick-lookup");
  host.style.cssText = "display:inline-flex;align-items:center;flex:none;position:relative;";
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `
    <style>
      :host { --paper:#fbfaf7; --ink:#30363b; --muted:#68737b; --line:#dce0e1; --accent:#596f79; --soft:#e9eef0; }
      :host([data-theme="twilight"]) { --paper:#eae7e1; --ink:#393b3d; --muted:#666963; --line:#d2cec6; --soft:#dedbd4; }
      :host([data-theme="night"]) { color-scheme:dark; --paper:#272c30; --ink:#e0e3e4; --muted:#a5afb5; --line:#41494e; --accent:#a5bdc9; --soft:#364149; }
      * { box-sizing:border-box; }
      button,input { font:inherit; color:inherit; }
      button { cursor:pointer; }
      button:focus-visible,input:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
      #open { display:inline-flex; align-items:center; gap:6px; margin-inline:5px; padding:7px 10px; border:1px solid var(--line); border-radius:9px; background:var(--paper); color:var(--ink); font:500 13px/1.25 system-ui,sans-serif; white-space:nowrap; }
      #open:hover,#open[aria-expanded="true"] { background:var(--soft); }
      #open svg { width:16px; height:16px; }
      #panel { position:fixed; inset:clamp(52px,8vh,88px) 14px auto auto; margin:0; width:min(720px,calc(100vw - 28px)); max-width:none; max-height:min(76vh,690px); padding:0; overflow:hidden; border:1px solid var(--line); border-radius:14px; background:var(--paper); color:var(--ink); box-shadow:0 12px 40px #0003; font:14px/1.45 system-ui,sans-serif; z-index:2147483000; }
      #panel[hidden] { display:none; }
      .header { display:flex; align-items:center; justify-content:space-between; padding:12px 15px 8px; }
      .title { font-size:16px; font-weight:650; }
      .plain { border:0; background:transparent; color:var(--muted); padding:4px 8px; border-radius:7px; }
      .plain:hover { background:var(--soft); color:var(--ink); }
      .controls { padding:0 15px 10px; border-bottom:1px solid var(--line); }
      #query { width:100%; padding:10px 12px; border:1px solid var(--line); border-radius:9px; background:transparent; font-size:16px; }
      .modes { display:flex; gap:5px; margin-top:8px; }
      .mode,#more,#retry { border:1px solid var(--line); background:transparent; border-radius:7px; padding:5px 9px; font-size:12px; }
      .mode[aria-pressed="true"],#more:hover,#retry:hover { background:var(--soft); color:var(--ink); }
      #status { margin-left:auto; align-self:center; color:var(--muted); font-size:12px; text-align:right; }
      #results { max-height:min(51vh,470px); overflow:auto; padding:10px 15px; overscroll-behavior:contain; }
      .grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
      .card { min-width:0; border:1px solid var(--line); border-radius:9px; padding:9px 10px; overflow-wrap:anywhere; }
      .han { font-family:"PingFang SC","Noto Sans CJK SC",sans-serif; font-size:23px; font-weight:400; line-height:1.25; }
      .pin { color:var(--muted); font-size:13px; margin:2px 0 5px; }
      .detail { margin-top:4px; font-size:13px; }
      .label { color:var(--muted); font-size:10px; font-weight:650; margin-right:5px; }
      .group-title { margin:5px 0 7px; color:var(--muted); font-size:12px; font-weight:650; }
      section + section { margin-top:12px; }
      mark { background:#ffe39a; color:#332811; border-radius:2px; }
      .empty { color:var(--muted); padding:12px 0; }
      .footer { display:flex; align-items:center; gap:8px; padding:0 15px 12px; }
      [hidden] { display:none !important; }
      @media (max-width:520px) { .grid { grid-template-columns:repeat(2,minmax(0,1fr)); } #open span { display:none; } }
    </style>
    <button id="open" type="button" aria-label="Mở tra nhanh" aria-expanded="false" aria-controls="panel" title="Tra nhanh">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><span>Tra nhanh</span>
    </button>
    <div id="panel" role="dialog" aria-label="Tra từ nhanh">
      <div class="header"><span class="title">Tra từ nhanh</span><button class="plain" id="close" type="button" aria-label="Đóng">×</button></div>
      <div class="controls">
        <input id="query" type="search" placeholder="Hán, pinyin, Việt hoặc Anh..." autocomplete="off" aria-label="Từ cần tra">
        <div class="modes"><button class="mode" data-mode="exact" aria-pressed="true" type="button">Chính xác</button><button class="mode" data-mode="smart" aria-pressed="false" type="button">Thông minh</button><span id="status" role="status" aria-live="polite">Nhập từ để tra</span></div>
      </div>
      <div id="results"></div>
      <div class="footer"><button id="more" type="button" hidden>Xem thêm</button><button id="retry" type="button" hidden>Thử nạp lại</button></div>
    </div>`;

  const $ = selector => shadow.querySelector(selector);
  const open = $("#open"), panel = $("#panel"), input = $("#query"), results = $("#results");
  const status = $("#status"), more = $("#more"), retry = $("#retry");
  const nativePopover = typeof panel.showPopover === "function";
  if (nativePopover) panel.setAttribute("popover", "manual");
  else panel.hidden = true;
  let opened = false, worker = null, starting = false, initialized = false, loaded = false;
  let mode = "exact", request = 0, groups = [], timer, composing = false, selection = "";

  function syncTheme() {
    const theme = document.documentElement.dataset.hskTheme || document.documentElement.dataset.theme;
    host.dataset.theme = ["day", "twilight", "night"].includes(theme) ? theme : "day";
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
    const item = element("article", "card");
    for (const [cls, value] of [["han",row[1]], ["pin",row[0]]]) {
      if (value) { const line = element("div", cls); line.append(marked(value, query)); item.append(line); }
    }
    for (const [label, value] of [["HV",row[5]], ["Từ loại",row[4]], ["VI",row[2]], ["EN",row[3]]]) {
      if (!value) continue;
      const line = element("div", "detail");
      line.append(element("span", "label", label), marked(value, query));
      item.append(line);
    }
    return item;
  }
  function render() {
    results.replaceChildren();
    const total = groups.reduce((sum, group) => sum + (group.count || 0), 0);
    if (!input.value.trim()) results.append(element("div", "empty", "Nhập từ cần tra, hoặc chọn chữ trong bài rồi bấm Tra nhanh."));
    else if (!total && groups.every(group => group.done)) results.append(element("div", "empty", "Không tìm thấy từ phù hợp."));
    for (const group of groups) {
      if (!group.rows.length) continue;
      const section = element("section");
      if (groups.length > 1) section.append(element("div", "group-title", `${group.query} · ${group.count} kết quả`));
      const grid = element("div", "grid");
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
    const terms = [...new Set(input.value.split(/[,，]/u).map(s => s.trim()).filter(Boolean))];
    groups = terms.slice(0, 10).map((query, i) => ({ id:String(i), query, rows:[], count:0, done:false }));
    results.replaceChildren(); more.hidden = true;
    if (!terms.length) { status.textContent = "Nhập từ để tra"; render(); return; }
    if (terms.length > 10) { groups = []; status.textContent = "Tối đa 10 cụm mỗi lần"; return; }
    status.textContent = "Đang tìm…";
    if (!initialized) return;
    timer = setTimeout(() => worker?.postMessage({ type:"search-batch", groups:groups.map(({id,query})=>({id,query})), mode, request:id }), 100);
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
        if (data.type === "ready") { loaded = true; retry.hidden = true; if (input.value.trim()) search(); else status.textContent = "Sẵn sàng"; }
        if (data.type === "load-error") { status.textContent = "Đang dùng kho cơ bản"; retry.hidden = false; }
        if ((data.type !== "results-batch" && data.type !== "more-batch") || data.request !== request) return;
        for (const result of data.groups) {
          const group = groups.find(g => g.id === result.id);
          if (!group) continue;
          group.rows = data.type === "more-batch" ? [...group.rows, ...result.rows] : result.rows;
          group.count = result.count; group.done = true;
        }
        render();
      };
      worker.onerror = () => {
        worker?.terminate(); worker = null; initialized = false; loaded = false;
        status.textContent = "Không tải được bộ tra"; retry.hidden = false;
      };
      worker.postMessage({ type:"init", rows, hanViet });
      initialized = true;
      if (input.value.trim()) search(); else status.textContent = "Đang nạp từ điển…";
    } catch (_) {
      status.textContent = "Không tải được bộ tra"; retry.hidden = false;
    } finally { starting = false; }
  }
  function setOpen(value) {
    if (opened === value) return;
    opened = value;
    open.setAttribute("aria-expanded", String(value));
    if (nativePopover) value ? panel.showPopover() : panel.hidePopover();
    else panel.hidden = !value;
    if (value) {
      if (selection && selection.length <= 64 && !/[\r\n]/.test(selection)) input.value = selection;
      selection = "";
      input.focus(); input.select();
      if (!worker) ensureWorker();
      else if (!loaded && !initialized) ensureWorker();
      search();
    } else { clearTimeout(timer); open.focus(); }
  }
  open.addEventListener("pointerdown", () => { selection = window.getSelection()?.toString().trim() || ""; });
  open.addEventListener("click", () => setOpen(!opened));
  $("#close").addEventListener("click", () => setOpen(false));
  // Lesson shortcuts must not receive keys typed into the shadow-root search field.
  for (const type of ["keydown", "keyup", "keypress"]) shadow.addEventListener(type, event => event.stopPropagation());
  document.addEventListener("pointerdown", event => { if (opened && !event.composedPath().includes(host)) setOpen(false); }, true);
  document.addEventListener("keydown", event => { if (opened && event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setOpen(false); } }, true);
  input.addEventListener("compositionstart", () => { composing = true; clearTimeout(timer); request++; });
  input.addEventListener("compositionend", () => { composing = false; search(); });
  input.addEventListener("input", event => { if (!composing && !event.isComposing) search(); });
  shadow.querySelectorAll(".mode").forEach(button => button.addEventListener("click", () => {
    mode = button.dataset.mode;
    shadow.querySelectorAll(".mode").forEach(b => b.setAttribute("aria-pressed", String(b === button)));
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
    if (anchor && host.previousElementSibling !== anchor) {
      if (opened) setOpen(false);
      anchor.after(host);
    }
  }
  placeControl();
  new MutationObserver(() => requestAnimationFrame(placeControl))
    .observe(document.body, { attributes:true, attributeFilter:["class"] });
  window.addEventListener("resize", placeControl, { passive:true });
})();
