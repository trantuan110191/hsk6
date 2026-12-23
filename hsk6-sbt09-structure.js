// Optional interlinear study view for the supplied SBT lesson 9 translation.
(() => {
  const source = document.currentScript?.src;
  const panel = document.getElementById("langPanel");
  if (!source || !panel) return;

  fetch(new URL("hsk6-sbt09-structure.json?v=1", source))
    .then(response => {
      if (!response.ok) throw new Error("Translation data unavailable");
      return response.json();
    })
    .then(init)
    .catch(() => {});

  function init(data) {
    const key = text => (text || "").replace(/[^\p{Script=Han}\p{N}]/gu, "");
    const storageKey = "hsk6-sbt09-structure-visible";
    let enabled = false;
    try { enabled = localStorage.getItem(storageKey) === "true"; } catch (_) {}

    const style = document.createElement("style");
    style.textContent = [
      ".hsk-structure-block{display:block;margin:6px 0 12px;padding:10px 13px;border-inline-start:2px solid #84949b80;border-radius:0 8px 8px 0;background:#87969d0c;color:inherit}",
      "body:not(.hsk-structure-on) .hsk-structure-block{display:none!important}",
      ".hsk-structure-title,.hsk-structure-label{font:600 11px/1.4 system-ui,sans-serif;opacity:.68}",
      ".hsk-structure-title{margin-bottom:6px;letter-spacing:.04em}",
      ".hsk-structure-pair+.hsk-structure-pair{border-top:1px solid #87969d30;margin-top:7px;padding-top:7px}",
      ".hsk-structure-line{display:grid;grid-template-columns:3rem minmax(0,1fr);gap:5px;line-height:1.65;overflow-wrap:anywhere}",
      ".hsk-structure-line[lang=vi]{font-size:.92em}",
      ".hsk-structure-line strong{font-weight:650}",
      ".hsk-structure-context{opacity:.72;font-weight:400;font-style:italic}",
      ".hsk-structure-label{padding-top:3px}",
      ".hsk-structure-option{font:600 11px/1.4 system-ui,sans-serif;opacity:.72;margin:7px 0 2px}",
      "#im-solo-translations .im-solo-trans-row.vi>div{white-space:pre-line}"
    ].join("");
    document.head.append(style);

    const label = document.createElement("label");
    label.className = "lang-check";
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.checked = enabled;
    const caption = document.createElement("strong");
    caption.textContent = "Cấu trúc";
    label.append(toggle, caption);
    panel.insertBefore(label, panel.querySelector(".lang-picker-help"));
    const heading = panel.querySelector(".lang-picker-label");
    if (heading) heading.textContent = "NỘI DUNG HIỂN THỊ";
    const help = panel.querySelector(".lang-picker-help");
    if (help) help.textContent = "Cấu trúc hiển thị từng cụm tiếng Hán và nghĩa tiếng Việt tương ứng.";

    function rich(target, raw) {
      const text = raw.replace(/^[A-E]\.\s*/, "");
      const tokens = /(\(\x60[^\x60]*\x60\)|\*\([^)]*\)\*|\*\*[^*]+\*\*|\x60[^\x60]+\x60)/gu;
      let start = 0;
      for (const match of text.matchAll(tokens)) {
        if (match.index > start) target.append(document.createTextNode(text.slice(start, match.index)));
        const token = match[0];
        const main = token.startsWith("**");
        const el = document.createElement(main ? "strong" : "span");
        if (main) el.textContent = token.slice(2, -2);
        else {
          el.className = "hsk-structure-context";
          el.textContent = token.startsWith("(") ? "(" + token.slice(2, -2) + ")" :
            token.startsWith("*(") ? token.slice(1, -1) : token.slice(1, -1);
        }
        target.append(el);
        start = match.index + token.length;
      }
      if (start < text.length) target.append(document.createTextNode(text.slice(start)));
    }

    function addPair(block, pair) {
      const item = document.createElement("div");
      item.className = "hsk-structure-pair";
      for (const [lang, name, raw] of [["zh-CN", "Hán", pair.zh], ["vi", "Việt", pair.vi]]) {
        const line = document.createElement("div");
        line.className = "hsk-structure-line";
        line.lang = lang;
        const tag = document.createElement("span");
        tag.className = "hsk-structure-label";
        tag.textContent = name;
        const content = document.createElement("span");
        rich(content, raw);
        line.append(tag, content);
        item.append(line);
      }
      block.append(item);
    }

    function newBlock() {
      const block = document.createElement("div");
      block.className = "hsk-structure-block";
      const title = document.createElement("div");
      title.className = "hsk-structure-title";
      title.textContent = "Cấu trúc";
      block.append(title);
      return block;
    }

    function enhance(root) {
      const wraps = root.matches?.(".table-wrap") ? [root] : [];
      wraps.push(...(root.querySelectorAll?.(".table-wrap") || []));
      for (const wrap of wraps) {
        const rows = [...wrap.querySelectorAll("tr.transcript-row, tr.passage-row, tr.question-row, tr.option-row")];
        const entries = [];
        for (const row of rows) {
          const zh = row.querySelector("td.zh"), vi = row.querySelector("td.vi");
          const k = key(zh?.textContent);
          if (!k || !data.structures[k]) continue;
          if (vi && data.translations[k] && vi.textContent !== data.translations[k]) {
            vi.textContent = data.translations[k];
          }
          entries.push({ row, pairs: data.structures[k] });
        }
        if (!enabled || !entries.length || wrap.closest('.qcard[aria-hidden="true"]') ||
            wrap.nextElementSibling?.classList.contains("hsk-structure-block")) continue;
        const block = newBlock();
        for (const { row, pairs } of entries) {
          const letter = row.querySelector("[data-letter]")?.dataset.letter;
          if (letter) {
            const tag = document.createElement("div");
            tag.className = "hsk-structure-option";
            tag.textContent = letter;
            block.append(tag);
          }
          for (const pair of pairs) addPair(block, pair);
        }
        wrap.after(block);
      }
    }

    let transcripts;
    function updateSolo() {
      const panel = document.getElementById("im-solo-translations");
      const n = document.getElementById("im-number")?.textContent.trim();
      if (!panel || !n || !panel.children.length) return;
      if (!transcripts) {
        const raw = document.getElementById("hsk6-replace-text-runtime")?.textContent
          .match(/^const HSK6_DATA=(\{[^\r\n]*\});/m)?.[1];
        try { transcripts = raw ? JSON.parse(raw).transcripts : {}; } catch (_) { transcripts = {}; }
      }
      if (!transcripts[n]) return;
      const template = document.createElement("template");
      template.innerHTML = transcripts[n];
      const keys = [...template.content.querySelectorAll("td.zh")].map(cell => key(cell.textContent));
      const vi = panel.querySelector(".im-solo-trans-row.vi>div");
      const translated = keys.map(k => data.translations[k]).filter(Boolean).join("\n");
      if (vi && translated && vi.textContent !== translated) vi.textContent = translated;
      let block = panel.nextElementSibling;
      if (!block?.classList.contains("hsk-solo-structure")) block = null;
      if (!enabled) return;
      if (block?.dataset.question === n) return;
      block?.remove();
      block = newBlock();
      block.classList.add("hsk-solo-structure");
      block.dataset.question = n;
      for (const k of keys) for (const pair of data.structures[k] || []) addPair(block, pair);
      if (block.children.length > 1) panel.after(block);
    }

    function updateLabel() {
      const names = { zh:"Hán", en:"Anh", vi:"Việt" };
      const selected = [...panel.querySelectorAll("input[data-lang]:checked")].map(el => names[el.dataset.lang]);
      if (enabled) selected.push("Cấu trúc");
      const trigger = document.getElementById("langTriggerLabel");
      if (trigger) trigger.textContent = selected.join(" · ");
    }
    function apply() {
      document.body.classList.toggle("hsk-structure-on", enabled);
      updateLabel();
      enhance(document);
      updateSolo();
    }
    toggle.addEventListener("change", () => {
      enabled = toggle.checked;
      try { localStorage.setItem(storageKey, String(enabled)); } catch (_) {}
      apply();
    });
    panel.addEventListener("change", event => {
      if (event.target.matches("input[data-lang]")) updateLabel();
    });
    apply();

    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === "attributes") {
          if (record.target.matches(".qcard") && record.target.getAttribute("aria-hidden") !== "true") enhance(record.target);
        } else {
          if (record.target.id === "im-solo-translations") updateSolo();
          for (const node of record.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE && !node.classList.contains("hsk-structure-block")) enhance(node);
          }
        }
      }
    });
    observer.observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:["aria-hidden"] });
  }
})();
