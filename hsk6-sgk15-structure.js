// Optional Hán-Việt structural reading for SGK lesson 15.
(() => {
  const source = document.currentScript?.src;
  if (!source) return;

  fetch(new URL('hsk6-sgk15-structure-data.json?v=66c19f7', source))
    .then(response => {
      if (!response.ok) throw new Error('Structure data unavailable');
      return response.json();
    })
    .then(init)
    .catch(error => console.warn('SGK Bài 15: không tải được Cấu trúc.', error));

  function init(data) {
    const reader = document.getElementById('reader');
    const study = document.getElementById('studyLeft');
    const listen = document.getElementById('sl-language-content');
    const menu = document.getElementById('langMenu');
    const listenMenu = document.getElementById('sl-language-menu');
    if (!reader || !study || !listen || !menu || !listenMenu) return;

    const key = text => String(text || '').normalize('NFKC').replace(/[^\p{Script=Han}\p{N}]/gu, '');
    const stripNumber = text => text.replace(/^\s*\d+\.\s*/, '');
    const make = (tag, className) => {
      const el = document.createElement(tag);
      el.className = className;
      return el;
    };
    const escape = text => String(text).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);

    const style = document.createElement('style');
    style.textContent = [
      'html body.hsk6-sgk15-structure-on #reader .para-grid.hsk6-sgk15-original,html body.hsk6-sgk15-structure-on #addonStudy #studyLeft .hsk6-sgk15-original{display:none!important}',
      'html body.hsk6-sgk15-structure-on #reader.hsk6-reader-split .para-grid.hsk6-sgk15-original:has(> .langcol[hidden]){display:none!important}',
      'body.hsk6-sgk15-structure-on #reader .hsk6-sgk15-ready > .para-top{display:none!important}',
      'body.hsk6-sgk15-structure-on #reader .hsk6-sgk15-ready{margin:0!important;padding:0 3px 5px!important;border:0!important}',
      '.hsk6-sgk15-flow{display:block;min-width:0;margin:0 0 7px;padding:0;line-height:var(--hskv19-leading,1.65)}',
      '.hsk6-sgk15-flow > div{min-width:0;white-space:normal!important;overflow-wrap:break-word;line-height:inherit!important}',
      '.hsk6-sgk15-zh{font-size:var(--hs10-zh-size,1.1em)!important}',
      '.hsk6-sgk15-vi,.hsk6-sgk15-en{font-size:var(--hs10-vi-size,.9em)!important;color:inherit;opacity:.86}',
      '.hsk6-sgk15-flow > .hsk6-sgk15-vi{margin-top:2px;padding:0!important}',
      'html body.hsk6-sgk15-structure-on .hsk6-sgk15-flow > .hsk6-sgk15-vi{display:block!important;visibility:visible!important}',
      '.hsk6-sgk15-en{margin-top:2px;opacity:.72}',
      '.hsk6-sgk15-flow.hsk6-sgk15-side{display:grid;grid-template-columns:minmax(0,var(--hsk6-reader-zh-width,40%)) minmax(0,1fr);column-gap:12px}',
      'html body.hsk6-sgk15-structure-on:not(.hsk6-sgk15-structure-side) .hsk6-reader-divider{display:none!important}',
      '.hsk6-sgk15-side > .hsk6-sgk15-vi{margin:0!important;border-inline-start:1px solid #87969d45;padding-inline-start:10px!important}',
      '.hsk6-sgk15-side > .hsk6-sgk15-en{grid-column:1/-1}',
      'html body.hsk6-sgk15-structure-on .hsk6-sgk15-flow strong,html body.hsk6-sgk15-structure-on .hsk6-sgk15-flow strong *,html body.hsk6-sgk15-structure-on :is(#reader,#addonStudy,#sgk-listen-app) .hsk6-sgk15-flow strong,html body.hsk6-sgk15-structure-on :is(#reader,#addonStudy,#sgk-listen-app) .hsk6-sgk15-flow strong *{font-weight:700!important;font-style:normal!important;font-synthesis:weight style!important}',
      'html body.hsk6-sgk15-structure-on #sgk-listen-app .sl-language-content .hsk6-sgk15-flow .hsk6-sgk15-zh strong .sgk-follow-word{font-weight:700!important;font-style:normal!important}',
      'html body.hsk6-sgk15-structure-on .hsk6-sgk15-flow .hsk6-sgk15-context,html body.hsk6-sgk15-structure-on :is(#reader,#addonStudy,#sgk-listen-app) .hsk6-sgk15-flow .hsk6-sgk15-context{font-weight:400!important;font-style:italic!important;opacity:.72!important;font-synthesis:weight style!important}',
      '.hsk6-sgk15-flow .hsk6-sgk15-context-spaced{margin-inline-end:.2em}',
      'html body.hsk6-sgk15-structure-on .hsk6-sgk15-flow .hsk6-sgk15-context *,html body.hsk6-sgk15-structure-on :is(#reader,#addonStudy,#sgk-listen-app) .hsk6-sgk15-flow .hsk6-sgk15-context *{font-weight:inherit!important;font-style:inherit!important;font-synthesis:weight style!important}',
      '#sgk-listen-app .hsk6-sgk15-listen{--hs10-zh-size:calc(15px * var(--sl-trans-scale,1));--hs10-vi-size:calc(12px * var(--sl-trans-scale,1))}',
      '#sgk-listen-app .hsk6-sgk15-flow .sl-zh,#sgk-listen-app .hsk6-sgk15-flow .sl-vi,#sgk-listen-app .hsk6-sgk15-flow .sl-en{padding:0!important;margin:0!important}',
      '.hsk6-sgk15-study{margin:4px 0 9px}',
      '.hsk6-sgk15-layout{display:flex;flex-wrap:wrap;gap:5px;padding:5px 0}',
      '.hsk6-sgk15-layout[hidden],.hsk6-sgk15-flow > [hidden]{display:none!important}',
      '.hsk6-sgk15-layout button{font:inherit;font-size:11px;color:inherit;background:transparent;border:1px solid #87969d70;border-radius:6px;padding:4px 7px;cursor:pointer}',
      '.hsk6-sgk15-layout button[aria-pressed=true]{background:#87969d30;border-color:#87969d}',
      '@media(max-width:620px){.hsk6-sgk15-flow.hsk6-sgk15-side{grid-template-columns:minmax(0,1fr)}.hsk6-sgk15-side > .hsk6-sgk15-vi{border:0;padding:0!important;margin-top:2px!important}}'
    ].join('');
    document.head.append(style);

    let enabled = false, layout = 'below', savedListen = null, frame = 0, changingLanguages = false;
    try {
      enabled = localStorage.getItem('hsk6-sgk15-structure') === 'true';
      if (localStorage.getItem('hsk6-sgk15-structure-layout') === 'side') layout = 'side';
    } catch (_) {}
    const controls = [];
    function addControl(parent, before) {
      const label = make('label', 'hsk6-sgk15-control');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = enabled;
      label.append(input, document.createTextNode(' Cấu trúc'));
      const picker = make('div', 'hsk6-sgk15-layout');
      picker.setAttribute('role', 'group');
      picker.setAttribute('aria-label', 'Vị trí dịch tiếng Việt');
      for (const [value, title] of [['below', 'Bên dưới'], ['side', 'Bên cạnh']]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = title;
        button.dataset.layout = value;
        button.addEventListener('click', () => {
          if (layout === value) return;
          layout = value;
          try { localStorage.setItem('hsk6-sgk15-structure-layout', layout); } catch (_) {}
          reset();
        });
        picker.append(button);
      }
      parent.insertBefore(label, before);
      parent.insertBefore(picker, before);
      input.addEventListener('change', event => {
        event.stopPropagation();
        enabled = input.checked;
        if (enabled) ensureBilingual();
        try { localStorage.setItem('hsk6-sgk15-structure', String(enabled)); } catch (_) {}
        reset();
      });
      controls.push({ input, picker });
    }
    addControl(menu, menu.querySelector('.lang-foot'));
    addControl(listenMenu, listenMenu.querySelector('.sl-language-menu-help'));

    function ensureBilingual() {
      changingLanguages = true;
      try {
        for (const selector of ['#langMenu input[name="lang"][value="zh"]', '#langMenu input[name="lang"][value="vi"]', '#sl-zh', '#sl-vi']) {
          const language = document.querySelector(selector);
          if (language && !language.checked) {
            language.checked = true;
            language.dispatchEvent(new Event('change', { bubbles:true }));
          }
        }
      } finally { changingLanguages = false; }
    }

    function updateControls() {
      document.body.classList.toggle('hsk6-sgk15-structure-on', enabled);
      document.body.classList.toggle('hsk6-sgk15-structure-side', enabled && layout === 'side');
      for (const { input, picker } of controls) {
        input.checked = enabled;
        picker.hidden = !enabled;
        for (const button of picker.children) button.setAttribute('aria-pressed', String(button.dataset.layout === layout));
      }
    }
    function restoreListen() {
      if (listen.querySelector(':scope > .hsk6-sgk15-listen') && savedListen) listen.replaceChildren(savedListen);
      savedListen = null;
    }
    function reset() {
      restoreListen();
      document.querySelectorAll('.hsk6-sgk15-reading, .hsk6-sgk15-flow, .hsk6-sgk15-study').forEach(el => el.remove());
      document.querySelectorAll('.hsk6-sgk15-original, .hsk6-sgk15-ready').forEach(el =>
        el.classList.remove('hsk6-sgk15-original', 'hsk6-sgk15-ready'));
      updateControls();
      render();
    }

    function richParts(raw) {
      const text = stripNumber(raw);
      const tokens = /\(\x60([^\x60]*)\x60\)|\*\(([^)]*)\)\*|\*\*([^*]+)\*\*|\x60([^\x60]+)\x60/gu;
      const parts = [];
      let at = 0;
      for (const match of text.matchAll(tokens)) {
        if (match.index > at) parts.push({ kind:'text', text:text.slice(at, match.index) });
        if (match[1] !== undefined || match[2] !== undefined) {
          parts.push({ kind:'context', text:'(' + (match[1] ?? match[2]) + ')' });
        } else {
          parts.push({ kind:match[3] !== undefined ? 'main' : 'text', text:match[3] ?? match[4] });
        }
        at = match.index + match[0].length;
      }
      if (at < text.length) parts.push({ kind:'text', text:text.slice(at) });
      return parts;
    }
    function richKey(raw) {
      return key(richParts(raw).map(part => part.text).join(''));
    }

    // Keep the original word controls on the visible text, including audio cues.
    function nativeState(root) {
      if (!root) return null;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const chars = [];
      let skip = root.textContent.match(/^\s*(\d+)\.\s*/)?.[1].length || 0;
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const link = node.parentElement?.closest('.reader-audio-word,.sgk-follow-word,.inline-word,[data-word]');
        for (const ch of node.textContent) {
          for (const normalized of key(ch)) {
            if (skip) { skip--; continue; }
            chars.push({ ch:normalized, link:link && root.contains(link) ? link : null });
          }
        }
      }
      return { chars, at:0 };
    }
    function appendValue(target, text, native, blanks) {
      let lastLink = null, holder = target, buffer = '';
      function flush() {
        if (buffer) { holder.append(document.createTextNode(buffer)); buffer = ''; }
      }
      for (let i = 0; i < text.length;) {
        if (blanks && text.slice(i, i + 2) === '＿＿' && blanks.length) {
          flush();
          target.append(blanks.shift().cloneNode(true));
          lastLink = null; holder = target; i += 2;
          continue;
        }
        const ch = String.fromCodePoint(text.codePointAt(i));
        i += ch.length;
        const normalized = key(ch);
        let link = lastLink;
        if (native && normalized) {
          link = native.chars[native.at]?.link || null;
          native.at += Array.from(normalized).length;
        } else if (!native) link = null;
        if (link !== lastLink) {
          flush();
          holder = target;
          if (link) {
            holder = link.cloneNode(false);
            target.append(holder);
          }
          lastLink = link;
        }
        buffer += ch;
      }
      flush();
    }
    function rich(raw, native = null, blanks = null) {
      const fragment = document.createDocumentFragment();
      const parts = richParts(raw);
      for (const [index, part] of parts.entries()) {
        let target = fragment;
        if (part.kind === 'main') target = document.createElement('strong');
        if (part.kind === 'context') {
          target = make('em', 'hsk6-sgk15-context');
          if (['context', 'main'].includes(parts[index + 1]?.kind)) target.classList.add('hsk6-sgk15-context-spaced');
        }
        appendValue(target, part.text, native, blanks);
        if (target !== fragment) fragment.append(target);
      }
      return fragment;
    }
    function flow(row, { native = null, blanks = null, languages = ['zh', 'vi'], listening = false, size = null } = {}) {
      languages = [...new Set(['zh', 'vi', ...languages])];
      const outer = make('div', 'hsk6-sgk15-flow' + (layout === 'side' && languages.includes('zh') && languages.includes('vi') ? ' hsk6-sgk15-side' : ''));
      if (size) {
        if (size.zh) outer.style.setProperty('--hs10-zh-size', size.zh);
        if (size.vi) outer.style.setProperty('--hs10-vi-size', size.vi);
      }
      if (languages.includes('zh')) {
        const zh = make('div', 'hsk6-sgk15-zh' + (listening ? ' sl-zh' : ''));
        zh.lang = 'zh-CN'; zh.dataset.slang = 'zh';
        zh.append(rich(row.zh, native, blanks));
        outer.append(zh);
      }
      if (languages.includes('vi')) {
        const vi = make('div', 'hsk6-sgk15-vi' + (listening ? ' sl-vi' : ''));
        vi.lang = 'vi';
        vi.append(rich(row.vi));
        outer.append(vi);
      }
      if (languages.includes('en') && row.en) {
        const en = make('div', 'hsk6-sgk15-en' + (listening ? ' sl-en' : ''));
        en.lang = 'en'; en.textContent = row.en;
        outer.append(en);
      }
      return outer;
    }
    const readLanguages = () => [...menu.querySelectorAll('input[name="lang"]:checked')].map(el => el.value);
    const listenLanguages = () => ['zh', 'en', 'vi'].filter(l => document.getElementById('sl-' + l)?.checked);
    function renderReading() {
      const languages = readLanguages();
      for (const para of reader.querySelectorAll('.para[data-para]')) {
        const rows = data.reading[Number(para.dataset.para) - 1];
        const grids = [...para.querySelectorAll(':scope > .para-grid')];
        if (!rows || grids.length !== rows.length) continue;
        const sources = grids.map(grid => grid.querySelector('.zh'));
        if (sources.some((el, i) => !el || key(el.textContent) !== richKey(rows[i].zh))) continue;
        for (let i = 0; i < grids.length; i++) {
          const vi = grids[i].querySelector('.vi');
          if (vi && vi.textContent !== rows[i].natural) vi.textContent = rows[i].natural;
        }
        if (!enabled || para.querySelector(':scope > .hsk6-sgk15-reading')) continue;
        const block = make('div', 'hsk6-sgk15-reading');
        rows.forEach((row, i) => {
          const zh = sources[i], vi = grids[i].querySelector('.vi');
          block.append(flow(row, { native:nativeState(zh), languages, size:{
            zh:getComputedStyle(zh).fontSize, vi:vi ? getComputedStyle(vi).fontSize : ''
          } }));
        });
        grids.forEach(grid => grid.classList.add('hsk6-sgk15-original'));
        para.classList.add('hsk6-sgk15-ready');
        para.append(block);
      }
    }
    function renderListen() {
      if (listen.querySelector(':scope > .hsk6-sgk15-listen')) return;
      savedListen = null;
      const tabs = [...document.querySelectorAll('#sl-paging button')];
      const n = tabs.findIndex(el => el.getAttribute('aria-current') === 'true');
      const rows = data.reading[n];
      const grids = [...listen.querySelectorAll(':scope > .sl-parallel-row')];
      if (!rows || grids.length !== rows.length) return;
      grids.forEach((grid, i) => {
        const vi = grid.querySelector('.sl-vi .sl-translation-sentence');
        if (vi && vi.textContent !== rows[i].natural) vi.textContent = rows[i].natural;
      });
      if (!enabled || !window.sgkWordFollow) return;
      const lesson = JSON.parse(document.getElementById('lessonData').textContent).paragraphs[n];
      const holder = document.createElement('div');
      holder.innerHTML = window.sgkWordFollow.render(lesson.zh, n, escape);
      if (key(holder.textContent) !== rows.map(row => richKey(row.zh)).join('')) return;
      const native = nativeState(holder);
      const block = make('div', 'hsk6-sgk15-listen');
      for (const row of rows) block.append(flow(row, { native, languages:listenLanguages(), listening:true }));
      savedListen = document.createDocumentFragment();
      savedListen.append(...listen.childNodes);
      listen.append(block);
    }

    const candidates = [...data.study, ...data.reading.flat()].map(row => ({ ...row, key:richKey(row.zh) }))
      .filter(row => row.key.length >= 2).sort((a, b) => b.key.length - a.key.length);
    function matchStudy(text) {
      const wanted = key(stripNumber(text)), result = [];
      let at = 0;
      while (at < wanted.length) {
        const part = candidates.find(row => wanted.startsWith(row.key, at));
        if (!part) return null;
        result.push(part); at += part.key.length;
      }
      return result.length ? result : null;
    }
    function renderStudy() {
      if (!enabled || (!data.study.length && !Object.keys(data.questions).length)) return;
      for (const question of study.querySelectorAll('.v10-question[data-hsk6-id]')) {
        const rows = data.questions[question.dataset.hsk6Id];
        const original = question.querySelector('.v10-question-text');
        if (!rows || !original || question.querySelector('.hsk6-sgk15-study')) continue;
        const blanks = [...original.querySelectorAll('.study-fill-mark')];
        const block = make('div', 'hsk6-sgk15-study');
        for (const row of rows) block.append(flow(row, { blanks }));
        original.classList.add('hsk6-sgk15-original');
        const next = original.nextElementSibling;
        (next?.matches('.hsk6-answer-after-text') ? next : original).after(block);
      }
      for (const original of study.querySelectorAll('.study-zh,.study-note')) {
        if (original.closest('.v10-question,.hsk6-sgk15-study') || original.classList.contains('hsk6-sgk15-original') ||
            original.nextElementSibling?.classList.contains('hsk6-sgk15-study')) continue;
        if (original.matches('.study-note') && /\p{Script=Latin}/u.test(original.textContent)) continue;
        const rows = matchStudy(original.textContent);
        if (!rows) continue;
        const block = make('div', 'hsk6-sgk15-study');
        const native = nativeState(original);
        for (const row of rows) block.append(flow(row, { native }));
        original.classList.add('hsk6-sgk15-original');
        let next = original.nextElementSibling;
        while (next?.matches('.study-en,.study-vi')) {
          if (next.matches('.study-vi')) next.classList.add('hsk6-sgk15-original');
          next = next.nextElementSibling;
        }
        original.after(block);
      }
    }
    function render() {
      renderReading();
      renderListen();
      renderStudy();
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; render(); });
    }
    if (enabled) ensureBilingual();
    updateControls();
    render();
    const observer = new MutationObserver(schedule);
    for (const root of [reader, study, listen]) observer.observe(root, { childList:true, subtree:true });
    document.addEventListener('change', event => {
      if (!changingLanguages && event.target.matches('input[name="lang"],#sl-zh,#sl-en,#sl-vi')) {
        if (enabled) ensureBilingual();
        reset();
      }
    });
  }
})();
