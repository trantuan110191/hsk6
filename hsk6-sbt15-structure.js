// Structure view for the supplied SBT lesson 15 translation.
(() => {
  const source = document.currentScript?.src;
  const panel = document.getElementById("langPanel");
  if (!source || !panel) return;

  const load = name => fetch(new URL(name, source)).then(response => {
    if (!response.ok) throw new Error("Translation data unavailable");
    return response.json();
  });
  Promise.all([
    load("hsk6-sbt15-structure-data.json?v=sbt15-1"),
    load("hsk6-sbt15-answer-pairs.json?v=sbt15-1").catch(() => [])
  ]).then(([data, answers]) => init(data, answers)).catch(() => {});

  function init(data, answers) {
    const key = s => (s || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    const answerPairs = new Map(answers.map(pair => [key(pair[0]), pair.slice(1)]));
    const correctAnswers = data.correctAnswers || {};
    const answerSources = new Map();
    for (const [question, letter] of Object.entries(correctAnswers)) {
      const card = document.getElementById("q" + question);
      if (!card) continue;
      for (const row of card.querySelectorAll("tr.option-row")) {
        const option = row.querySelector("button[data-letter]");
        if (option) {
          const isCorrect = (option.dataset.letter || option.textContent).trim().toUpperCase() === letter.toUpperCase();
          row.classList.toggle("correct", isCorrect);
          row.dataset.hskSbt15Correct = String(isCorrect);
        }
      }
    }
    const storageKey = "hsk6-sbt15-structure-visible";
    const layoutKey = "hsk6-sbt15-structure-layout";
    const audioClass = "sbt-bai15-audio-word";
    const activeClass = "sbt-bai15-audio-word-active";
    const words = new Map(), proxies = new WeakMap();
    let wordGroups = new WeakMap(), enabled = false, layout = "below", transcripts, changingLanguages = false;
    try {
      enabled = localStorage.getItem(storageKey) === "true";
      if (localStorage.getItem(layoutKey) === "side") layout = "side";
    } catch (_) {}

    const style = document.createElement("style");
    style.textContent = [
      "html body.hsk-sbt15-on #v10-fixed-area .table-wrap.hsk-sbt15-source,html body.hsk-sbt15-on .hsk-sbt15-source{display:none!important}",
      ".hsk-sbt15-block{display:block;min-width:0;margin:4px 0 8px;padding:6px 10px;color:inherit}",
      ".hsk-sbt15-entry+.hsk-sbt15-entry,.hsk-sbt15-pair+.hsk-sbt15-pair{border-top:1px solid #87969d35;margin-top:7px;padding-top:7px}",
      ".hsk-sbt15-zh,.hsk-sbt15-vi,.hsk-sbt15-en{line-height:1.55;white-space:normal;overflow-wrap:anywhere}",
      ".hsk-sbt15-zh{font-size:var(--sbt15-zh-size,1.1em)!important}",
      ".hsk-sbt15-vi{font-size:var(--sbt15-vi-size,.9em)!important;opacity:.88;margin-top:2px}",
      "html body.hsk-sbt15-on .hsk-sbt15-block .hsk-sbt15-vi{display:block!important;visibility:visible!important}",
      "html body.hsk-sbt15-on .hsk-sbt15-answer-text strong{font-weight:700!important;font-style:normal!important;font-synthesis:weight style!important}",
      "html body.hsk-sbt15-on .hsk-sbt15-answer-text em{font-weight:400!important;font-style:italic!important;opacity:.72!important;font-synthesis:weight style!important}",
      "html body.hsk-sbt15-on .hsk-sbt15-answer-below > td.vi{display:none!important}",
      ".hsk-sbt15-answer-vi{display:block;margin-top:3px;line-height:1.55;opacity:.88}",
      "body.lang-hide-en.hsk-sbt15-on .hsk-sbt15-answer-below > td.zh{width:100%!important}",
      ".hsk-sbt15-en{font-size:var(--sbt15-en-size,.9em)!important;opacity:.78;margin-top:5px}",
      "body:not(.hsk-sbt15-en-on) .hsk-sbt15-en{display:none!important}",
      ".hsk-sbt15-side{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}",
      ".hsk-sbt15-side .hsk-sbt15-vi{border-inline-start:1px solid #87969d45;padding-inline-start:10px;margin-top:0}",
      "html body.hsk-sbt15-on .hsk-sbt15-block strong,html body.hsk-sbt15-on .hsk-sbt15-block strong *{font-weight:700!important;font-style:normal!important;font-synthesis:weight style!important}",
      "html body.hsk-sbt15-on .hsk-sbt15-block .hsk-sbt15-context{opacity:.72!important;font-weight:400!important;font-style:italic!important;font-synthesis:weight style!important}",
      "html body.hsk-sbt15-on .hsk-sbt15-block .hsk-sbt15-context *{font-weight:inherit!important;font-style:inherit!important;font-synthesis:weight style!important}",
      ".hsk-sbt15-word-active{text-decoration:underline;text-decoration-thickness:1.5px;text-underline-offset:3px}",
      ".hsk-sbt15-option{display:inline-flex;align-items:center;justify-content:center;border:1px solid #87969d70;border-radius:50%;background:transparent;color:inherit;min-width:25px;height:25px;margin:0 0 5px;font:600 12px system-ui,sans-serif;cursor:pointer}",
      "body.show-answers .hsk-sbt15-correct .hsk-sbt15-option{background:#fff!important;border:3px solid #53595d!important;color:#30363a!important;font-weight:700!important;box-shadow:none!important}",
      ".hsk-sbt15-option:hover,.hsk-sbt15-option:focus-visible{background:#ffd467!important;border-color:#daa431!important;color:#3b3528!important;outline:0}",
      "html body.show-answers #v10-fixed-area#v10-fixed-area#v10-fixed-area#v10-fixed-area .options-table tr.option-row.correct .letter{border:3px solid #53595d!important;background:#fff!important;color:#30363a!important;font-weight:700!important;box-shadow:none!important}",
      "html body.show-answers #v10-fixed-area#v10-fixed-area#v10-fixed-area#v10-fixed-area .options-table tr.option-row.correct .letter:hover{border:1px solid #d6ac48!important;background:#ffdc76!important;color:#543b0a!important;box-shadow:0 0 8px #ffc94c!important}",
      ".hsk-sbt15-layout{border-top:1px solid #87969d35;margin-top:8px;padding-top:8px;display:flex;flex-wrap:wrap;gap:5px;align-items:center}",
      ".hsk-sbt15-layout[hidden]{display:none!important}",
      ".hsk-sbt15-layout>span{width:100%;font:500 11px/1.4 system-ui,sans-serif;opacity:.75}",
      ".hsk-sbt15-layout button{border:1px solid #87969d65;border-radius:7px;padding:5px 7px;background:transparent;color:inherit;font:500 11px system-ui,sans-serif;cursor:pointer}",
      ".hsk-sbt15-layout button[aria-pressed=true]{background:#87969d30;border-color:#87969da0}"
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
    const help = panel.querySelector(".lang-picker-help");
    panel.insertBefore(label, help);
    const heading = panel.querySelector(".lang-picker-label");
    if (heading) heading.textContent = "NỘI DUNG HIỂN THỊ";
    if (help) help.textContent = "Cấu trúc thay bản Hán và Việt bằng từng cụm tương ứng.";
    const picker = document.createElement("div");
    picker.className = "hsk-sbt15-layout";
    picker.setAttribute("role", "group");
    picker.setAttribute("aria-label", "Vị trí dịch tiếng Việt");
    const title = document.createElement("span");
    title.textContent = "Vị trí dịch tiếng Việt";
    picker.append(title);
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

    function ensureBilingual() {
      changingLanguages = true;
      try {
        for (const lang of ["zh", "vi"]) {
          const input = panel.querySelector('input[data-lang="' + lang + '"]');
          if (input && !input.checked) {
            input.checked = true;
            input.dispatchEvent(new Event("change", { bubbles:true }));
          }
        }
      } finally { changingLanguages = false; }
    }

    function pieces(raw) {
      const tokens = /(\(\x60[^\x60]*\x60\)|\*\([^)]*\)\*|\*\*[^*]+\*\*|\x60[^\x60]+\x60)/gu;
      const result = [];
      let end = 0;
      for (const match of raw.matchAll(tokens)) {
        const token = match[0], gap = raw.slice(end, match.index);
        if (result.length) result.at(-1).tail = gap;
        const main = token.startsWith("**");
        const paren = token.startsWith("(") || token.startsWith("*(");
        const value = main ? token.slice(2, -2) : token.startsWith("(") || token.startsWith("*(")
          ? token.slice(2, -2) : token.slice(1, -1);
        result.push({ value, main, paren, prefix:result.length ? "" : gap, tail:"" });
        end = match.index + token.length;
      }
      if (result.length) result.at(-1).tail = raw.slice(end);
      else result.push({ value:raw, main:false, paren:false, prefix:"", tail:"" });
      return result;
    }

    // Transfer native time ranges to the visible text, including words split by markup.
    function timingFor(zh, speaker) {
      if (!zh) return null;
      const text = zh.textContent, ranges = [];
      let cursor = 0;
      for (const word of zh.querySelectorAll("[data-sbt-bai15-word]")) {
        const value = word.textContent, start = text.indexOf(value, cursor);
        if (!value || start < 0) continue;
        const a = key(text.slice(0, start)).length, b = a + key(value).length;
        let group = words.get(word);
        if (!group) {
          group = { word, parts:[], first:null, active:word.classList.contains(activeClass) };
          words.set(word, group);
          word.classList.remove(audioClass, activeClass);
        }
        ranges.push({ a, b, group });
        cursor = start + value.length;
      }
      return ranges.length ? { ranges, pos:key(speaker).length } : null;
    }

    function appendText(target, value, timing, maskState) {
      if (!timing && !maskState) {
        target.append(document.createTextNode(value));
        return;
      }
      let buffer = "", current = null;
      function flush() {
        if (!buffer) return;
        if (!current) target.append(document.createTextNode(buffer));
        else {
          const part = document.createElement("span");
          part.className = "hanzi-word hsk-sbt15-word";
          Object.assign(part.dataset, current.word.dataset);
          part.textContent = buffer;
          if (!current.first) {
            current.first = part;
            part.classList.add(audioClass);
            if (current.active) part.classList.add(activeClass);
          } else if (current.active) part.classList.add("hsk-sbt15-word-active");
          current.parts.push(part);
          wordGroups.set(part, current);
          target.append(part);
        }
        buffer = "";
      }
      for (const char of value) {
        const length = key(char).length;
        if (maskState && length) {
          const mask = maskState.masks.find(([a,b]) => maskState.pos >= a && maskState.pos < b);
          if (mask) {
            if (maskState.last !== mask) {
              flush();
              target.append(document.createTextNode(mask[2] || "____"));
            }
            maskState.last = mask;
            maskState.pos += length;
            continue;
          }
          maskState.last = null;
          maskState.pos += length;
        }
        if (timing && length) {
          const group = timing.ranges.find(r => timing.pos >= r.a && timing.pos < r.b)?.group || null;
          if (group !== current) { flush(); current = group; }
          timing.pos += length;
        }
        buffer += char;
      }
      flush();
    }

    function addPair(entry, pair, timing, speaker = "") {
      const block = document.createElement("div");
      block.className = "hsk-sbt15-pair";
      const flow = document.createElement("div");
      flow.className = layout === "side" ? "hsk-sbt15-side" : "";
      const zh = document.createElement("div"), vi = document.createElement("div");
      zh.className = "hsk-sbt15-zh";
      zh.lang = "zh-CN";
      vi.className = "hsk-sbt15-vi";
      vi.lang = "vi";
      const z = pieces(pair.zh), v = pieces(pair.vi);
      const mask = pair.masks?.length ? { masks:pair.masks, pos:0, last:null } : null;
      if (speaker) {
        zh.append(document.createTextNode(speaker + "："));
        vi.append(document.createTextNode(speaker === "女" ? "Nữ: " : "Nam: "));
      }
      for (const p of z) {
        appendText(zh, p.prefix, timing, mask);
        const el = document.createElement(p.main ? "strong" : "span");
        if (!p.main) el.className = "hsk-sbt15-context";
        if (p.paren) el.append(document.createTextNode("("));
        appendText(el, p.value, timing, mask);
        if (p.paren) el.append(document.createTextNode(")"));
        zh.append(el);
        appendText(zh, p.tail, timing, mask);
      }
      let position = 0;
      const zPositions = z.map(p => {
        const start = position + key(p.prefix).length;
        position = start + key(p.value).length + key(p.tail).length;
        return [start, start + key(p.value).length];
      });
      const aligned = z.length === v.length;
      if (pair.masks?.length && !aligned) {
        vi.textContent += "____";
      } else {
        for (let i = 0; i < v.length; i++) {
          const p = v[i], range = zPositions[i];
          const masked = aligned && pair.masks?.some(([a,b]) => a < range[1] && b > range[0]);
          vi.append(document.createTextNode(p.prefix));
          const el = document.createElement(p.main ? "strong" : "span");
          if (!p.main) el.className = "hsk-sbt15-context";
          if (masked) el.textContent = "____";
          else el.textContent = p.paren ? "(" + p.value + ")" : p.value;
          vi.append(el, document.createTextNode(p.tail));
        }
      }
      flow.append(zh, vi);
      block.append(flow);
      entry.append(block);
    }

    function chineseCell(row) {
      const cell = row.querySelector("td.zh");
      if (!cell) return null;
      const option = cell.querySelector(".option-zh > span");
      return option || cell;
    }

    function answerText(raw) {
      const text = document.createElement("span");
      text.className = "hsk-sbt15-answer-text";
      for (const part of pieces(raw)) {
        text.append(document.createTextNode(part.prefix));
        if (part.main || part.paren) {
          const el = document.createElement(part.main ? "strong" : "span");
          if (!part.main) el.className = "hsk-sbt15-context";
          if (part.paren) el.append(document.createTextNode("("));
          el.append(document.createTextNode(part.value));
          if (part.paren) el.append(document.createTextNode(")"));
          text.append(el);
        } else {
          text.append(document.createTextNode(part.value));
        }
        text.append(document.createTextNode(part.tail));
      }
      return text;
    }

    function decorateAnswer(row) {
      if (!enabled || answerSources.has(row)) return;
      const zh = chineseCell(row), vi = row.querySelector("td.vi");
      const pair = answerPairs.get(key(zh?.textContent));
      if (!zh || !vi || !pair) return;
      const zhContent = document.createDocumentFragment(), viContent = document.createDocumentFragment();
      zhContent.append(...zh.childNodes);
      viContent.append(...vi.childNodes);
      answerSources.set(row, { zh, vi, zhContent, viContent });
      zh.append(answerText(pair[0]));
      if (layout === "below") {
        const below = document.createElement("span");
        below.className = "hsk-sbt15-answer-vi";
        below.lang = "vi";
        below.append(answerText(pair[1]));
        zh.append(below);
        row.classList.add("hsk-sbt15-answer-below");
      } else vi.append(answerText(pair[1]));
    }

    function sizeBlock(block, wrap) {
      for (const lang of ["zh", "vi", "en"]) {
        const cell = wrap.querySelector("td." + lang);
        if (cell) block.style.setProperty("--sbt15-" + lang + "-size", getComputedStyle(cell).fontSize);
      }
    }

    function renderEntry(block, row, item, zh) {
      const entry = document.createElement("div");
      entry.className = "hsk-sbt15-entry";
      const original = row.querySelector("button[data-letter]");
      if (original) {
        let question = "";
        for (let parent = row; parent && parent !== block; parent = parent.parentElement) {
          const match = parent.id.match(/^q(\d+)$/);
          if (match) { question = match[1]; break; }
        }
        const letter = (original.dataset.letter || original.textContent).trim().toUpperCase();
        if (row.dataset.hskSbt15Correct === "true" || row.classList.contains("correct") ||
            correctAnswers[question]?.toUpperCase() === letter) {
          entry.classList.add("hsk-sbt15-correct");
          original.dataset.isCorrect = "true";
        }
        const button = document.createElement("button");
        button.type = "button";
        button.className = "hsk-sbt15-option";
        button.textContent = original.dataset.letter;
        button.setAttribute("aria-label", original.getAttribute("aria-label") || "Giải thích đáp án");
        proxies.set(original, button);
        button.addEventListener("click", () => {
          const rect = original.getBoundingClientRect;
          original.getBoundingClientRect = () => button.getBoundingClientRect();
          try { original.click(); } finally { original.getBoundingClientRect = rect; }
          button.setAttribute("aria-expanded", original.getAttribute("aria-expanded") || "false");
        });
        entry.append(button);
      }
      const timing = timingFor(zh, item.speaker);
      item.pairs.forEach((pair, i) => addPair(entry, pair, timing, i === 0 ? item.speaker : ""));
      const english = row.querySelector("td.en")?.textContent.trim();
      if (english) {
        const line = document.createElement("div");
        line.className = "hsk-sbt15-en";
        line.lang = "en";
        line.textContent = english;
        entry.append(line);
      }
      block.append(entry);
    }

    function enhance(root) {
      const wraps = root.matches?.(".table-wrap") ? [root] : [];
      wraps.push(...(root.querySelectorAll?.(".table-wrap") || []));
      for (const wrap of wraps) {
        const rows = [...wrap.querySelectorAll("tr.transcript-row,tr.passage-row,tr.question-row,tr.option-row")];
        if (rows.some(row => row.matches(".question-row,.option-row"))) {
          if (!wrap.closest('.qcard[aria-hidden="true"]')) {
            for (const row of rows) if (row.matches(".question-row,.option-row")) decorateAnswer(row);
          }
          continue;
        }
        const entries = [];
        for (const row of rows) {
          const zh = chineseCell(row);
          const item = data.rows[key(zh?.textContent)];
          const vi = row.querySelector("td.vi");
          if (!item) continue;
          if (vi && item.vi && vi.textContent !== item.vi) vi.textContent = item.vi;
          entries.push({ row, zh, item });
        }
        if (!enabled || !entries.length || entries.length !== rows.length ||
            wrap.closest('.qcard[aria-hidden="true"]') ||
            wrap.nextElementSibling?.classList.contains("hsk-sbt15-block")) continue;
        const block = document.createElement("div");
        block.className = "hsk-sbt15-block";
        for (const { row, zh, item } of entries) renderEntry(block, row, item, zh);
        wrap.after(block);
        sizeBlock(block, wrap);
        wrap.classList.add("hsk-sbt15-source");
      }
    }

    function clearRendered() {
      for (const [row, { zh, vi, zhContent, viContent }] of answerSources) {
        zh.replaceChildren(zhContent);
        vi.replaceChildren(viContent);
        row.classList.remove("hsk-sbt15-answer-below");
      }
      answerSources.clear();
      document.querySelectorAll(".hsk-sbt15-block").forEach(el => el.remove());
      document.querySelectorAll(".hsk-sbt15-source").forEach(el => el.classList.remove("hsk-sbt15-source"));
      for (const [word, group] of words) {
        if (!word.isConnected) continue;
        word.classList.add(audioClass);
        word.classList.toggle(activeClass, Boolean(group.first?.classList.contains(activeClass)));
      }
      words.clear();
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
      const items = [...template.content.querySelectorAll("td.zh")].map(cell => data.rows[key(cell.textContent)]);
      const vi = panel.querySelector(".im-solo-trans-row.vi>div");
      if (vi && items.every(item => item?.vi)) {
        const text = items.map(item => item.vi).join("\n");
        if (vi.textContent !== text) vi.textContent = text;
      }
      let block = han.nextElementSibling;
      if (!block?.classList.contains("hsk-sbt15-solo")) block = null;
      if (!enabled || han.textContent.startsWith("Chữ Hán đang ẩn") || items.some(item => !item)) {
        han.classList.remove("hsk-sbt15-source");
        vi?.parentElement.classList.remove("hsk-sbt15-source");
        block?.remove();
        return;
      }
      han.classList.add("hsk-sbt15-source");
      vi?.parentElement.classList.add("hsk-sbt15-source");
      if (block?.dataset.question === n) return;
      block?.remove();
      block = document.createElement("div");
      block.className = "hsk-sbt15-block hsk-sbt15-solo";
      block.dataset.question = n;
      block.style.setProperty("--sbt15-zh-size", getComputedStyle(han).fontSize);
      const entry = document.createElement("div");
      entry.className = "hsk-sbt15-entry";
      for (const item of items) item.pairs.forEach((pair, i) => addPair(entry, pair, null, i === 0 ? item.speaker : ""));
      block.append(entry);
      han.after(block);
    }

    function updateLabel() {
      const names = { zh:"Hán", en:"Anh", vi:"Việt" };
      const selected = [...panel.querySelectorAll("input[data-lang]:checked")].map(el => names[el.dataset.lang]);
      if (enabled) selected.push("Cấu trúc");
      const trigger = document.getElementById("langTriggerLabel");
      if (trigger) trigger.textContent = selected.join(" · ");
      document.body.classList.toggle("hsk-sbt15-en-on", Boolean(panel.querySelector("input[data-lang=en]")?.checked));
      picker.hidden = !enabled;
      for (const button of picker.querySelectorAll("button")) {
        button.setAttribute("aria-pressed", String(button.dataset.layout === layout));
      }
    }

    function refresh() {
      clearRendered();
      document.body.classList.toggle("hsk-sbt15-on", enabled);
      updateLabel();
      enhance(document);
      updateSolo();
    }
    toggle.addEventListener("change", () => {
      enabled = toggle.checked;
      if (enabled) ensureBilingual();
      try { localStorage.setItem(storageKey, String(enabled)); } catch (_) {}
      refresh();
    });
    panel.addEventListener("change", event => {
      if (event.target.matches("input[data-lang]")) {
        if (enabled && !changingLanguages) ensureBilingual();
        updateLabel();
      }
    });
    if (enabled) ensureBilingual();
    refresh();

    const resizeQueue = new Set();
    let resizeFrame = 0;
    const observer = new MutationObserver(records => {
      for (const record of records) {
        const target = record.target;
        if (record.type === "attributes") {
          if (record.attributeName === "class" && target.matches(".hsk-sbt15-word")) {
            const group = wordGroups.get(target);
            if (group?.first === target) {
              const active = target.classList.contains(activeClass);
              for (const part of group.parts) if (part !== target) part.classList.toggle("hsk-sbt15-word-active", active);
            }
          } else if (record.attributeName === "aria-expanded") {
            proxies.get(target)?.setAttribute("aria-expanded", target.getAttribute("aria-expanded") || "false");
          } else if (record.attributeName === "aria-hidden" && target.matches(".qcard") && target.getAttribute("aria-hidden") !== "true") {
            enhance(target);
          } else if (record.attributeName === "style" && target.id === "im-solo-han-text") {
            const block = target.nextElementSibling;
            if (block?.classList.contains("hsk-sbt15-solo")) {
              block.style.setProperty("--sbt15-zh-size", getComputedStyle(target).fontSize);
            }
          } else if (record.attributeName === "style" && target.matches("td.zh,td.vi,td.en")) {
            const wrap = target.closest(".table-wrap");
            if (wrap?.nextElementSibling?.classList.contains("hsk-sbt15-block")) {
              resizeQueue.add(wrap);
              if (!resizeFrame) resizeFrame = requestAnimationFrame(() => {
                for (const item of resizeQueue) {
                  const block = item.nextElementSibling;
                  if (block?.classList.contains("hsk-sbt15-block")) sizeBlock(block, item);
                }
                resizeQueue.clear();
                resizeFrame = 0;
              });
            }
          }
        } else {
          if (target.id === "im-solo-translations" || target.id === "im-solo-han-text" || target.id === "im-number") updateSolo();
          for (const node of record.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE && !node.classList.contains("hsk-sbt15-block")) enhance(node);
          }
        }
      }
    });
    observer.observe(document.body, {
      childList:true, subtree:true, attributes:true, attributeFilter:["aria-hidden", "aria-expanded", "style", "class"]
    });
  }
})();
