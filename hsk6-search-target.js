// Load the in-page dictionary control without changing individual lesson HTML.
(() => {
  const source = document.currentScript?.src;
  if (!source) return;
  const script = document.createElement("script");
  script.src = new URL("hsk6-quick-lookup.js?v=8", source).href;
  document.head.append(script);
  if (document.getElementById("reader") && document.getElementById("sgk11-word-cues")) {
    const audio = document.createElement("script");
    audio.src = new URL("hsk6-reading-audio.js?v=2", source).href;
    document.head.append(audio);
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

  let zoom = 100;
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
  for (const button of buttons) {
    button.onclick = () => {
      const step = Number(button.dataset.zoom);
      zoom = step ? Math.max(70, Math.min(180, zoom + step * 10)) : 100;
      applyZoom();
    };
  }
  new MutationObserver(() => {
    if (zoom !== 100) applyZoom();
  }).observe(reader, { childList: true, subtree: true });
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
