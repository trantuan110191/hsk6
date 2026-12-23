// Interlinear structure view for the supplied SBT lesson 9 translation.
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
    const layoutKey = "hsk6-sbt09-structure-layout";
    const audioClass = "sbt-bai09-audio-word";
    const audioActive = "sbt-bai09-audio-word-active";
    const managedWords = new Map();
    const optionProxies = new WeakMap();
    let wordGroups = new WeakMap();
    let enabled = false, layout = "below", transcripts;
    try {
      enabled = localStorage.getItem(storageKey) === "true";
      if (localStorage.getItem(layoutKey) === "side") layout = "side";
    } catch (_) {}

    const style = document.createElement("style");
    style.textContent = [
      "body.hsk-structure-on .hsk-structure-source{display:none!important}",
      ".hsk-structure-block{display:block;margin:4px 0 8px;padding:8px 10px;color:inherit;min-width:0}",
      ".hsk-structure-entry+.hsk-structure-entry,.hsk-structure-pair+.hsk-structure-pair{border-top:1px solid #87969d35;margin-top:8px;padding-top:8px}",
      ".hsk-structure-units{display:flex;flex-wrap:wrap;align-items:flex-start;gap:4px 6px}",
      ".hsk-structure-unit{display:grid;grid-template-rows:auto auto;align-content:start;max-width:100%;min-width:0}",
      ".hsk-structure-zh,.hsk-structure-vi,.hsk-structure-en-line{line-height:1.55;overflow-wrap:anywhere;white-space:pre-wrap}",
      ".hsk-structure-zh{font-size:var(--hsk-structure-zh-size,1.1em)}",
      ".hsk-structure-vi{font-size:var(--hsk-structure-vi-size,.9em);opacity:.88}",
      ".hsk-structure-en-line{font-size:var(--hsk-structure-en-size,.9em);opacity:.78;margin-top:5px}",
      "body:not(.hsk-structure-en) .hsk-structure-en-line{display:none}",
      ".hsk-structure-side{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}",
      ".hsk-structure-side .hsk-structure-vi{border-inline-start:1px solid #87969d45;padding-inline-start:10px}",
      ".hsk-structure-context{opacity:.72;font-weight:400;font-style:italic}",
      ".hsk-structure-word-active{text-decoration:underline;text-decoration-thickness:1.5px;text-underline-offset:3px}",
      ".hsk-structure-option{display:inline-flex;align-items:center;justify-content:center;border:1px solid #87969d70;border-radius:50%;background:transparent;color:inherit;min-width:25px;height:25px;margin:0 0 5px;font:600 12px system-ui,sans-serif;cursor:pointer}",
      "body.show-answers .hsk-structure-correct .hsk-structure-option{background:#718e7440;border-color:#718e74}",
      ".hsk-structure-layout{border-top:1px solid #87969d35;margin-top:8px;padding-top:8px;display:flex;flex-wrap:wrap;gap:5px;align-items:center}",
      ".hsk-structure-layout[hidden]{display:none!important}",
      ".hsk-structure-layout>span{width:100%;font:500 11px/1.4 system-ui,sans-serif;opacity:.75}",
      ".hsk-structure-layout button{border:1px solid #87969d65;border-radius:7px;padding:5px 7px;background:transparent;color:inherit;font:500 11px system-ui,sans-serif;cursor:pointer}",
      ".hsk-structure-layout button[aria-pressed=true]{background:#87969d30;border-color:#87969da0}",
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
    if (help) help.textContent = "Cấu trúc thay bản Hán và Việt bằng từng cụm tương ứng.";

    const picker = document.createElement("div");
    picker.className = "hsk-structure-layout";
    picker.setAttribute("role", "group");
    picker.setAttribute("aria-label", "Vị trí dịch cấu trúc");
    const pickerTitle = document.createElement("span");
    pickerTitle.textContent = "Vị trí dịch tiếng Việt";
    picker.append(pickerTitle);
    for (const [value, name] of [["below", "Bên dưới"], ["side", "Bên cạnh"]]) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.layout = value;
      button.textContent = name;
      button.addEventListener("click", () => {
        if (layout === value) return;
        layout = value;
        try { localStorage.setItem(layoutKey, value); } catch (_) {}
        refresh();
      });
      picker.append(button);
    }
    panel.insertBefore(picker, help);

    function pieces(raw) {
      const text = raw.replace(/^[A-E]\.\s*/, "");
      const tokens = /(\(\x60[^\x60]*\x60\)|\*\([^)]*\)\*|\*\*[^*]+\*\*|\x60[^\x60]+\x60)/gu;
      const result = [];
      let end = 0;
      for (const match of text.matchAll(tokens)) {
        const token = match[0], gap = text.slice(end, match.index);
        if (result.length) result.at(-1).tail = gap;
        const main = token.startsWith("**");
        const paren = token.startsWith("(") || token.startsWith("*(");
        const value = main ? token.slice(2, -2) : token.startsWith("(") ? token.slice(2, -2) :
          token.startsWith("*(") ? token.slice(2, -2) : token.slice(1, -1);
        result.push({ value, main, paren, prefix:result.length ? "" : gap, tail:"" });
        end = match.index + token.length;
      }
      if (result.length) result.at(-1).tail = text.slice(end);
      return result;
    }

    // Keep the original timing data on the visible Chinese fragments.
    function timingFor(zh) {
      if (!zh) return null;
      const text = zh.textContent, words = [];
      let cursor = 0;
      for (const word of zh.querySelectorAll("[data-sbt-bai09-word]")) {
        const value = word.textContent, start = text.indexOf(value, cursor);
        if (!value || start < 0) continue;
        const end = start + value.length;
        let group = managedWords.get(word);
        if (!group) {
          group = { word, parts:[], first:null, active:word.classList.contains(audioActive) };
          managedWords.set(word, group);
          word.classList.remove(audioClass, audioActive);
        }
        words.push({ start, end, group });
        cursor = end;
      }
      return words.length ? { text, cursor:0, words } : null;
    }

    function timedText(target, value, timing) {
      if (!timing) { target.append(document.createTextNode(value)); return; }
      const start = timing.text.indexOf(value, timing.cursor);
      if (start < 0) { target.append(document.createTextNode(value)); return; }
      const end = start + value.length;
      let pos = start;
      for (const word of timing.words) {
        if (word.end <= start || word.start >= end) continue;
        const a = Math.max(start, word.start), b = Math.min(end, word.end);
        if (a > pos) target.append(document.createTextNode(timing.text.slice(pos, a)));
        const part = document.createElement("span"), group = word.group;
        part.className = "hanzi-word hsk-structure-word";
        Object.assign(part.dataset, group.word.dataset);
        part.textContent = timing.text.slice(a, b);
        if (!group.first) {
          group.first = part;
          part.classList.add(audioClass);
          if (group.active) part.classList.add(audioActive);
        } else if (group.active) part.classList.add("hsk-structure-word-active");
        group.parts.push(part);
        wordGroups.set(part, group);
        target.append(part);
        pos = b;
      }
      if (pos < end) target.append(document.createTextNode(timing.text.slice(pos, end)));
      timing.cursor = end;
    }

    function appendPiece(target, piece, timing) {
      if (piece.prefix) target.append(document.createTextNode(piece.prefix));
      const el = document.createElement(piece.main ? "strong" : "span");
      if (!piece.main) el.className = "hsk-structure-context";
      if (piece.paren) el.append(document.createTextNode("("));
      timedText(el, piece.value, timing);
      if (piece.paren) el.append(document.createTextNode(")"));
      target.append(el);
      if (piece.tail) target.append(document.createTextNode(piece.tail));
    }

    function addPair(entry, pair, timing) {
      const block = document.createElement("div");
      block.className = "hsk-structure-pair";
      const zh = pieces(pair.zh), vi = pieces(pair.vi);
      if (layout === "below" && zh.length === vi.length) {
        const units = document.createElement("div");
        units.className = "hsk-structure-units";
        units.lang = "zh-CN";
        for (let i = 0; i < zh.length; i++) {
          const unit = document.createElement("div");
          unit.className = "hsk-structure-unit";
          const chinese = document.createElement("div"), vietnamese = document.createElement("div");
          chinese.className = "hsk-structure-zh";
          vietnamese.className = "hsk-structure-vi";
          vietnamese.lang = "vi";
          appendPiece(chinese, zh[i], timing);
          appendPiece(vietnamese, vi[i], null);
          unit.append(chinese, vietnamese);
          units.append(unit);
        }
        block.append(units);
      } else {
        const side = document.createElement("div");
        side.className = "hsk-structure-side";
        const chinese = document.createElement("div"), vietnamese = document.createElement("div");
        chinese.className = "hsk-structure-zh";
        chinese.lang = "zh-CN";
        vietnamese.className = "hsk-structure-vi";
        vietnamese.lang = "vi";
        for (const p of zh) appendPiece(chinese, p, timing);
        for (const p of vi) appendPiece(vietnamese, p, null);
        side.append(chinese, vietnamese);
        block.append(side);
      }
      entry.append(block);
    }

    function sizeBlock(block, wrap) {
      for (const lang of ["zh", "vi", "en"]) {
        const cell = wrap.querySelector("td." + lang);
        if (cell) block.style.setProperty("--hsk-structure-" + lang + "-size", getComputedStyle(cell).fontSize);
      }
    }

    function renderEntry(block, row, pairs, zh) {
      const entry = document.createElement("div");
      entry.className = "hsk-structure-entry";
      const original = row?.querySelector("button[data-letter]");
      if (original) {
        if (row.classList.contains("correct")) entry.classList.add("hsk-structure-correct");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "hsk-structure-option";
        button.textContent = original.dataset.letter;
        button.setAttribute("aria-label", original.getAttribute("aria-label") || "Giải thích đáp án " + original.dataset.letter);
        optionProxies.set(original, button);
        button.addEventListener("click", () => {
          const ownRect = original.getBoundingClientRect;
          original.getBoundingClientRect = () => button.getBoundingClientRect();
          try { original.click(); } finally { original.getBoundingClientRect = ownRect; }
          button.setAttribute("aria-expanded", original.getAttribute("aria-expanded") || "false");
        });
        entry.append(button);
      }
      const timing = timingFor(zh);
      for (const pair of pairs) addPair(entry, pair, timing);
      const english = row?.querySelector("td.en")?.textContent.trim();
      if (english) {
        const line = document.createElement("div");
        line.className = "hsk-structure-en-line";
        line.lang = "en";
        line.textContent = english;
        entry.append(line);
      }
      block.append(entry);
    }

    function enhance(root) {
      for (const word of managedWords.keys()) if (!word.isConnected) managedWords.delete(word);
      const wraps = root.matches?.(".table-wrap") ? [root] : [];
      wraps.push(...(root.querySelectorAll?.(".table-wrap") || []));
      for (const wrap of wraps) {
        const rows = [...wrap.querySelectorAll("tr.transcript-row, tr.passage-row, tr.question-row, tr.option-row")];
        const entries = [];
        for (const row of rows) {
          const zh = row.querySelector("td.zh"), vi = row.querySelector("td.vi");
          const k = key(zh?.textContent);
          if (!k || !data.structures[k]) continue;
          if (vi && data.translations[k] && vi.textContent !== data.translations[k]) vi.textContent = data.translations[k];
          entries.push({ row, zh, pairs:data.structures[k] });
        }
        if (!enabled || !entries.length || entries.length !== rows.length ||
            wrap.closest('.qcard[aria-hidden="true"]') || wrap.nextElementSibling?.classList.contains("hsk-structure-block")) continue;
        const block = document.createElement("div");
        block.className = "hsk-structure-block";
        for (const item of entries) renderEntry(block, item.row, item.pairs, item.zh);
        wrap.after(block);
        sizeBlock(block, wrap);
        wrap.classList.add("hsk-structure-source");
      }
    }

    function clearRendered() {
      document.querySelectorAll(".hsk-structure-block").forEach(el => el.remove());
      document.querySelectorAll(".hsk-structure-source").forEach(el => el.classList.remove("hsk-structure-source"));
      for (const [word, group] of managedWords) {
        if (!word.isConnected) continue;
        const active = group.first?.classList.contains(audioActive);
        word.classList.add(audioClass);
        word.classList.toggle(audioActive, Boolean(active));
      }
      managedWords.clear();
      wordGroups = new WeakMap();
    }

    function updateSolo() {
      const panel = document.getElementById("im-solo-translations");
      const han = document.getElementById("im-solo-han-text");
      const n = document.getElementById("im-number")?.textContent.trim();
      if (!panel || !han || !n || !panel.children.length) return;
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
      let block = han.nextElementSibling;
      if (!block?.classList.contains("hsk-solo-structure")) block = null;
      const revealed = key(han.textContent) && !han.textContent.startsWith("Chữ Hán đang ẩn");
      if (!enabled || !revealed) {
        han.classList.remove("hsk-structure-source");
        vi?.parentElement.classList.remove("hsk-structure-source");
        block?.remove();
        return;
      }
      han.classList.add("hsk-structure-source");
      vi?.parentElement.classList.add("hsk-structure-source");
      if (block?.dataset.question === n) return;
      block?.remove();
      block = document.createElement("div");
      block.className = "hsk-structure-block hsk-solo-structure";
      block.dataset.question = n;
      const entry = document.createElement("div");
      entry.className = "hsk-structure-entry";
      for (const k of keys) for (const pair of data.structures[k] || []) addPair(entry, pair, null);
      if (!entry.children.length) {
        han.classList.remove("hsk-structure-source");
        vi?.parentElement.classList.remove("hsk-structure-source");
        return;
      }
      block.append(entry);
      const sizes = getComputedStyle(han);
      block.style.setProperty("--hsk-structure-zh-size", sizes.fontSize);
      han.after(block);
    }

    function updateLabel() {
      const names = { zh:"Hán", en:"Anh", vi:"Việt" };
      const selected = [...panel.querySelectorAll("input[data-lang]:checked")].map(el => names[el.dataset.lang]);
      if (enabled) selected.push("Cấu trúc");
      const trigger = document.getElementById("langTriggerLabel");
      if (trigger) trigger.textContent = selected.join(" · ");
      document.body.classList.toggle("hsk-structure-en", Boolean(panel.querySelector("input[data-lang=en]")?.checked));
      picker.hidden = !enabled;
      for (const button of picker.querySelectorAll("button")) {
        button.setAttribute("aria-pressed", String(button.dataset.layout === layout));
      }
    }

    function refresh() {
      clearRendered();
      document.body.classList.toggle("hsk-structure-on", enabled);
      updateLabel();
      enhance(document);
      updateSolo();
    }

    toggle.addEventListener("change", () => {
      enabled = toggle.checked;
      try { localStorage.setItem(storageKey, String(enabled)); } catch (_) {}
      refresh();
    });
    panel.addEventListener("change", event => {
      if (event.target.matches("input[data-lang]")) updateLabel();
    });
    refresh();

    const resizeQueue = new Set();
    let resizeFrame = 0;
    const observer = new MutationObserver(records => {
      for (const record of records) {
        const target = record.target;
        if (record.type === "attributes") {
          if (record.attributeName === "class" && target.matches(".hsk-structure-word")) {
            const group = wordGroups.get(target);
            if (group?.first === target) {
              const active = target.classList.contains(audioActive);
              for (const part of group.parts) if (part !== target) part.classList.toggle("hsk-structure-word-active", active);
            }
          } else if (record.attributeName === "aria-expanded") {
            optionProxies.get(target)?.setAttribute("aria-expanded", target.getAttribute("aria-expanded") || "false");
          } else if (record.attributeName === "aria-hidden" && target.matches(".qcard") && target.getAttribute("aria-hidden") !== "true") {
            enhance(target);
          } else if (record.attributeName === "style" && target.matches("td.zh,td.vi,td.en")) {
            const wrap = target.closest(".table-wrap");
            if (wrap?.nextElementSibling?.classList.contains("hsk-structure-block")) {
              resizeQueue.add(wrap);
              if (!resizeFrame) resizeFrame = requestAnimationFrame(() => {
                for (const item of resizeQueue) {
                  const block = item.nextElementSibling;
                  if (block?.classList.contains("hsk-structure-block")) sizeBlock(block, item);
                }
                resizeQueue.clear();
                resizeFrame = 0;
              });
            }
          }
        } else {
          if (target.id === "im-solo-translations" || target.id === "im-solo-han-text") updateSolo();
          for (const node of record.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE && !node.classList.contains("hsk-structure-block")) enhance(node);
          }
        }
      }
    });
    observer.observe(document.body, {
      childList:true, subtree:true, attributes:true, attributeFilter:["aria-hidden", "aria-expanded", "style", "class"]
    });
  }
})();
