/* ============================================================
   css-lab.js — Interactive visuals สำหรับ css-course
   1) .boxmodel-lab  : diagram 4 ชั้นสไตล์ DevTools + แก้ค่า 4 ด้าน
                       + toggle box-sizing ที่ทำให้ content หด/ขยายให้เห็นภาพ
   2) .flex-lab      : playground บิด direction/justify/align/wrap/gap
                       + เพิ่ม/ลดกล่อง (กล่อง "ไหล" ไปตำแหน่งใหม่) + gen โค้ดคัดลอกได้
   สร้าง DOM จาก JS ทั้งหมด — HTML ใส่แค่ <div class="boxmodel-lab"></div> / flex-lab
   ============================================================ */
(function () {
  'use strict';

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e };
  const clamp0 = (v) => { const n = parseInt(v, 10); return isNaN(n) || n < 0 ? 0 : Math.min(n, 200); };

  function copyText(text, btn) {
    const done = () => { const o = btn.textContent; btn.textContent = 'คัดลอกแล้ว ✓'; setTimeout(() => (btn.textContent = o), 1400); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(done);
    else { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); done(); }
  }

  /* ===================== BOX MODEL ===================== */
  function initBoxModel(lab) {
    const S = { m: [24, 32, 24, 32], b: [5, 5, 5, 5], p: [20, 28, 20, 28], w: 150, h: 72, bb: false };

    const bar = el('div', 'bm-bar', '<span class="bm-title"> Box Model — ลองขยับแต่ละชั้นดู</span>');
    const grid2 = el('div', 'bm-grid2');

    /* เวที + diagram */
    const stage = el('div', 'bm-stage');
    stage.appendChild(el('div', 'bm-legend',
      '<span><i style="background:#f4c08a"></i>margin</span>' +
      '<span><i style="background:#f7e9a0"></i>border</span>' +
      '<span><i style="background:#b6d7a0"></i>padding</span>' +
      '<span><i style="background:#9fc6e8"></i>content</span>'));
    const dia = el('div', 'bm-diagram');
    const layMargin = el('div', 'bm-margin');
    const layBorder = el('div', 'bm-border');
    const layPad = el('div', 'bm-padding');
    const layContent = el('div', 'bm-content');
    const nums = {};
    ['m', 'b', 'p'].forEach((k) => {
      nums[k] = {};
      const host = k === 'm' ? layMargin : k === 'b' ? layBorder : layPad;
      ['t', 'r', 'b', 'l'].forEach((d) => { const n = el('span', 'bm-num ' + d); nums[k][d] = n; host.appendChild(n); });
    });
    layPad.appendChild(layContent); layBorder.appendChild(layPad); layMargin.appendChild(layBorder); dia.appendChild(layMargin);
    stage.appendChild(dia);

    /* แผงควบคุม */
    const ctrls = el('div', 'bm-controls');
    const inputs = { m: {}, b: {}, p: {} };
    const meta = {
      m: { label: 'margin', small: 'ระยะนอก', color: '#f4c08a' },
      b: { label: 'border', small: 'ความหนาขอบ', color: '#f7e9a0' },
      p: { label: 'padding', small: 'ระยะใน', color: '#b6d7a0' },
    };
    function pad3(key) {
      const g = el('div', 'bm-pad3');
      const cells = [
        ['', 't', ''], ['l', 'MID', 'r'], ['', 'b', ''],
      ];
      cells.forEach((row) => row.forEach((c) => {
        if (c === '') { g.appendChild(el('div', 'bm-cell')); return; }
        if (c === 'MID') { g.appendChild(el('div', 'bm-mid', meta[key].label)); return; }
        const inp = el('input', 'bm-in'); inp.type = 'number'; inp.min = '0'; inp.value = S[key][{ t: 0, r: 1, b: 2, l: 3 }[c]];
        inp.setAttribute('aria-label', meta[key].label + ' ' + c);
        inp.addEventListener('input', () => { S[key][{ t: 0, r: 1, b: 2, l: 3 }[c]] = clamp0(inp.value); render(); });
        inputs[key][c] = inp; g.appendChild(inp);
      }));
      return g;
    }
    ['m', 'b', 'p'].forEach((key) => {
      const row = el('div', 'bm-row');
      row.appendChild(el('div', 'bm-rhead', '<span class="bm-dot" style="background:' + meta[key].color + '"></span>' + meta[key].label + ' <small>' + meta[key].small + '</small>'));
      row.appendChild(pad3(key));
      ctrls.appendChild(row);
    });
    /* content w/h */
    const whRow = el('div', 'bm-row');
    whRow.appendChild(el('div', 'bm-rhead', '<span class="bm-dot" style="background:#9fc6e8"></span>content <small>ขนาดที่ตั้งใน CSS</small>'));
    const wh = el('div', 'bm-wh');
    const mkWH = (lab2, key) => { const l = el('label', null, lab2); const i = el('input', 'bm-in'); i.type = 'number'; i.min = '0'; i.value = S[key]; i.addEventListener('input', () => { S[key] = clamp0(i.value); render(); }); l.appendChild(i); return l; };
    wh.appendChild(mkWH('width', 'w')); wh.appendChild(mkWH('height', 'h'));
    whRow.appendChild(wh); ctrls.appendChild(whRow);
    /* box-sizing toggle */
    const bs = el('div', 'bm-bs');
    const sw = el('label', 'bm-switch');
    const cb = el('input'); cb.type = 'checkbox';
    cb.addEventListener('change', () => { S.bb = cb.checked; render(); });
    sw.appendChild(cb); sw.appendChild(el('span', 'bm-track')); sw.appendChild(el('span', 'bm-knob'));
    bs.appendChild(sw);
    bs.appendChild(el('span', 'bm-bslabel', 'box-sizing: <code class="bm-bsval">content-box</code>'));
    ctrls.appendChild(bs);
    /* readout */
    const ro = el('div', 'bm-readout');
    ctrls.appendChild(ro);
    const note = el('div', 'bm-note');
    ctrls.appendChild(note);

    grid2.appendChild(stage); grid2.appendChild(ctrls);
    lab.appendChild(bar); lab.appendChild(grid2);

    function render() {
      const [mT, mR, mB, mL] = S.m, [bT, bR, bB, bL] = S.b, [pT, pR, pB, pL] = S.p;
      layMargin.style.padding = mT + 'px ' + mR + 'px ' + mB + 'px ' + mL + 'px';
      layBorder.style.padding = bT + 'px ' + bR + 'px ' + bB + 'px ' + bL + 'px';
      layPad.style.padding = pT + 'px ' + pR + 'px ' + pB + 'px ' + pL + 'px';
      let cw, ch;
      if (S.bb) { cw = Math.max(0, S.w - pL - pR - bL - bR); ch = Math.max(0, S.h - pT - pB - bT - bB); }
      else { cw = S.w; ch = S.h; }
      layContent.style.width = cw + 'px'; layContent.style.height = ch + 'px';
      layContent.textContent = cw + ' × ' + ch;
      const setN = (k, arr) => { nums[k].t.textContent = arr[0]; nums[k].r.textContent = arr[1]; nums[k].b.textContent = arr[2]; nums[k].l.textContent = arr[3]; };
      setN('m', S.m); setN('b', S.b); setN('p', S.p);
      const boxW = S.bb ? S.w : (S.w + pL + pR + bL + bR);
      const boxH = S.bb ? S.h : (S.h + pT + pB + bT + bB);
      const totalW = boxW + mL + mR, totalH = boxH + mT + mB;
      lab.querySelector('.bm-bsval').textContent = S.bb ? 'border-box' : 'content-box';
      ro.innerHTML =
        '<div class="bm-ro"><span>content จริง (สีฟ้า)</span><b>' + cw + ' × ' + ch + '</b></div>' +
        '<div class="bm-ro"><span>ขนาดกล่องรวม border</span><b>' + boxW + ' × ' + boxH + '</b></div>' +
        '<div class="bm-ro"><span>พื้นที่รวมรวม margin</span><span class="bm-hi">' + totalW + ' × ' + totalH + '</span></div>';
      note.textContent = S.bb
        ? 'border-box: width ที่ตั้ง (' + S.w + 'px) = รวม padding+border แล้ว → content จึงหดเหลือ ' + cw + 'px'
        : 'content-box: width ที่ตั้ง (' + S.w + 'px) = content ล้วน → กล่องจริงกว้าง ' + boxW + 'px (บวก padding+border เพิ่ม)';
    }
    render();
  }

  /* ===================== FLEXBOX ===================== */
  function initFlex(lab) {
    const OPTS = {
      'flex-direction': ['row', 'row-reverse', 'column', 'column-reverse'],
      'justify-content': ['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly'],
      'align-items': ['stretch', 'flex-start', 'center', 'flex-end', 'baseline'],
      'flex-wrap': ['nowrap', 'wrap', 'wrap-reverse'],
    };
    const S = { 'flex-direction': 'row', 'justify-content': 'flex-start', 'align-items': 'stretch', 'flex-wrap': 'nowrap', gap: 12, n: 4 };
    const PAL = ['#2965f1', '#0e9384', '#e44d26', '#7c3aed', '#0891b2', '#f0a500', '#dc2626', '#16a34a'];
    const PADTOP = [12, 28, 18]; // 3 ระดับความสูง → เห็น align-items / baseline

    const bar = el('div', 'fl-bar', '<span class="fl-title">🎛️ Flexbox Playground — บิดค่าแล้วดูกล่องขยับ</span>');
    const ctrls = el('div', 'fl-controls');
    const segs = {};
    Object.keys(OPTS).forEach((prop) => {
      const g = el('div', 'fl-group');
      g.appendChild(el('span', 'fl-glabel', prop));
      const seg = el('div', 'fl-seg');
      segs[prop] = {};
      OPTS[prop].forEach((val) => {
        const b = el('button', val === S[prop] ? 'on' : '', esc(val));
        b.type = 'button';
        b.addEventListener('click', () => { S[prop] = val; Object.values(segs[prop]).forEach((x) => x.classList.remove('on')); b.classList.add('on'); render(); });
        segs[prop][val] = b; seg.appendChild(b);
      });
      g.appendChild(seg); ctrls.appendChild(g);
    });
    /* add/remove + gap */
    const addbar = el('div', 'fl-group fl-addbar');
    addbar.appendChild(el('span', 'fl-glabel', 'items / gap'));
    const step = el('div', 'fl-step');
    const minus = el('button', null, '−'); minus.type = 'button';
    const cnt = el('span', 'fl-count', String(S.n));
    const plus = el('button', null, '+'); plus.type = 'button';
    minus.addEventListener('click', () => { if (S.n > 1) { S.n--; cnt.textContent = S.n; buildItems(); render(); } });
    plus.addEventListener('click', () => { if (S.n < 8) { S.n++; cnt.textContent = S.n; buildItems(); render(); } });
    step.append(minus, cnt, plus); addbar.appendChild(step);
    const gap = el('div', 'fl-gap');
    const range = el('input'); range.type = 'range'; range.min = '0'; range.max = '40'; range.value = S.gap;
    const gapval = el('span', 'fl-gapval', S.gap + 'px');
    range.addEventListener('input', () => { S.gap = +range.value; gapval.textContent = S.gap + 'px'; render(); });
    gap.append(el('span', null, 'gap'), range, gapval); addbar.appendChild(gap);
    ctrls.appendChild(addbar);

    const stage = el('div', 'fl-stage');
    const items = [];
    function buildItems() {
      stage.innerHTML = ''; items.length = 0;
      for (let i = 0; i < S.n; i++) {
        const it = el('div', 'fl-item', String(i + 1));
        it.style.setProperty('--c', PAL[i % PAL.length]);
        it.style.padding = PADTOP[i % PADTOP.length] + 'px 14px';
        items.push(it); stage.appendChild(it);
      }
    }
    buildItems();

    /* โค้ด */
    const codeWrap = el('div', 'fl-code');
    const codeBar = el('div', 'code-bar', '<span class="code-lang">css</span>');
    const copyBtn = el('button', 'copy-btn btn btn-sm btn-ghost', 'คัดลอก'); copyBtn.type = 'button';
    codeBar.appendChild(copyBtn);
    const pre = el('pre'); const codeEl = el('code'); pre.appendChild(codeEl);
    codeWrap.append(codeBar, pre);

    lab.append(bar, ctrls, stage, codeWrap);

    function hl(prop, val) {
      return '<span class="tk-prop">' + esc(prop) + '</span><span class="tk-punc">:</span> <span class="tk-val">' + esc(val) + '</span><span class="tk-punc">;</span>';
    }
    function render() {
      stage.style.flexDirection = S['flex-direction'];
      stage.style.justifyContent = S['justify-content'];
      stage.style.alignItems = S['align-items'];
      stage.style.flexWrap = S['flex-wrap'];
      stage.style.gap = S.gap + 'px';
      const lines = [
        ['display', 'flex'],
        ['flex-direction', S['flex-direction']],
        ['justify-content', S['justify-content']],
        ['align-items', S['align-items']],
        ['flex-wrap', S['flex-wrap']],
        ['gap', S.gap + 'px'],
      ];
      const plain = '.container {\n' + lines.map((l) => '  ' + l[0] + ': ' + l[1] + ';').join('\n') + '\n}';
      codeEl.innerHTML = '<span class="tk-sel">.container</span> <span class="tk-punc">{</span>\n' +
        lines.map((l) => '  ' + hl(l[0], l[1])).join('\n') + '\n<span class="tk-punc">}</span>';
      copyBtn.onclick = () => copyText(plain, copyBtn);
    }
    render();
  }

  /* ===================== COMBINATORS ===================== */
  function initCombinator(lab) {
    const SAMPLE =
      '<section class="cb-root">' +
      '<h2>หัวข้อ</h2>' +
      '<p>ย่อหน้า A</p>' +
      '<div><p>ย่อหน้า B (หลาน)</p></div>' +
      '<p>ย่อหน้า C</p>' +
      '<span>ท้าย 1</span>' +
      '<span>ท้าย 2</span>' +
      '</section>';
    const COMBS = [
      { k: 'desc', sel: 'section p', desc: 'เว้นวรรค → ลูกหลานทุกชั้น' },
      { k: 'child', sel: 'section > p', desc: '> → ลูกโดยตรงเท่านั้น' },
      { k: 'adj', sel: 'h2 + p', desc: '+ → น้องคนถัดไป' },
      { k: 'gen', sel: 'h2 ~ p', desc: '~ → น้องทุกคนตามหลัง' },
    ];
    const bar = el('div', 'comb-bar', '<span class="comb-title">🔗 4 Combinators — กดแล้วดูว่าเลือกตัวไหน</span>');
    const ctrls = el('div', 'comb-controls');
    const seg = el('div', 'comb-seg');
    const stage = el('div', 'comb-stage');
    stage.innerHTML = SAMPLE;
    stage.querySelectorAll('.cb-root *').forEach((n) => {
      n.classList.add('cb-node');
      n.insertBefore(el('span', 'cb-tag', n.tagName.toLowerCase()), n.firstChild);
    });
    const readout = el('div', 'comb-readout');
    const btns = {};
    function clearHits() { stage.querySelectorAll('.cb-node').forEach((n) => n.classList.remove('hit')); }
    COMBS.forEach((c) => {
      const b = el('button', null, esc(c.sel)); b.type = 'button';
      b.addEventListener('click', () => {
        Object.values(btns).forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
        clearHits();
        const hits = stage.querySelectorAll(c.sel);
        hits.forEach((n) => n.classList.add('hit'));
        readout.innerHTML = '<span class="cr-sel">' + esc(c.sel) + '</span> เลือกได้ <b>' + hits.length + '</b> ตัว — <span class="cr-desc">' + esc(c.desc) + '</span>';
      });
      btns[c.k] = b; seg.appendChild(b);
    });
    const reset = el('button', 'comb-reset', 'ล้าง'); reset.type = 'button';
    reset.addEventListener('click', () => {
      Object.values(btns).forEach((x) => x.classList.remove('on'));
      clearHits();
      readout.innerHTML = '<span class="cr-desc">กด selector ด้านบนเพื่อดูว่าแต่ละ combinator เลือก element ไหน</span>';
    });
    ctrls.appendChild(seg); ctrls.appendChild(reset);
    lab.append(bar, ctrls, stage, readout);
    readout.innerHTML = '<span class="cr-desc">กด selector ด้านบนเพื่อดูว่าแต่ละ combinator เลือก element ไหน</span>';
  }

  /* ===================== ATTRIBUTE SELECTORS ===================== */
  function initAttr(lab) {
    const SAMPLE = [
      { tag: 'a', attrs: { href: 'https://example.com' }, text: 'example.com' },
      { tag: 'a', attrs: { href: 'https://youtube.com/watch' }, text: 'youtube' },
      { tag: 'a', attrs: { href: '/local' }, text: 'ลิงก์ภายใน' },
      { tag: 'a', attrs: { href: 'report.pdf' }, text: 'report.pdf' },
      { tag: 'input', attrs: { type: 'email', placeholder: 'type=email' } },
      { tag: 'input', attrs: { type: 'text', placeholder: 'type=text' } },
      { tag: 'button', attrs: { disabled: '' }, text: 'disabled' },
      { tag: 'div', attrs: { 'data-role': 'card' }, text: 'data-role=card' },
      { tag: 'span', attrs: { class: 'tag big' }, text: 'class="tag big"' },
      { tag: 'p', attrs: { lang: 'en-US' }, text: 'lang=en-US' },
      { tag: 'p', attrs: { lang: 'th' }, text: 'lang=th' },
    ];
    const SELS = [
      { sel: '[href]', desc: 'มี href (ค่าอะไรก็ได้)' },
      { sel: '[href^="https"]', desc: '^ ขึ้นต้นด้วย https' },
      { sel: '[href$=".pdf"]', desc: '$ ลงท้ายด้วย .pdf' },
      { sel: '[href*="youtube"]', desc: '* มี youtube อยู่' },
      { sel: '[type="email"]', desc: '= เท่ากับ email เป๊ะ' },
      { sel: '[disabled]', desc: 'มี attribute disabled' },
      { sel: '[class~="big"]', desc: '~ มีคำว่า "big" เป็นคำ ๆ' },
      { sel: '[lang|="en"]', desc: '| คือ en หรือขึ้นต้น en-' },
    ];
    const bar = el('div', 'attr-bar', '<span class="attr-title">🎯 Attribute Selectors — กดแล้วดูว่าจับตัวไหน</span>');
    const ctrls = el('div', 'attr-controls');
    const seg = el('div', 'attr-seg');
    const stage = el('div', 'attr-stage');
    const readout = el('div', 'attr-readout');

    SAMPLE.forEach((s) => {
      const item = el('div', 'ab-item');
      const attrStr = Object.keys(s.attrs).map((k) => (s.attrs[k] === '' ? k : k + '="' + s.attrs[k] + '"')).join(' ');
      item.appendChild(el('code', 'ab-src', '&lt;' + s.tag + (attrStr ? ' ' + attrStr : '') + '&gt;'));
      const real = document.createElement(s.tag);
      Object.keys(s.attrs).forEach((k) => real.setAttribute(k, s.attrs[k]));
      if (s.text != null) real.textContent = s.text;
      item.appendChild(real);
      stage.appendChild(item);
    });
    stage.addEventListener('click', (e) => { if (e.target.tagName === 'A') e.preventDefault(); });

    const btns = {};
    function clearHits() { stage.querySelectorAll('.ab-item').forEach((n) => n.classList.remove('hit')); }
    SELS.forEach((c) => {
      const b = el('button', null, esc(c.sel)); b.type = 'button';
      b.addEventListener('click', () => {
        Object.values(btns).forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
        clearHits();
        const hits = stage.querySelectorAll(c.sel);
        hits.forEach((n) => { const it = n.closest('.ab-item'); if (it) it.classList.add('hit'); });
        readout.innerHTML = '<span class="ar-sel">' + esc(c.sel) + '</span> จับได้ <b>' + hits.length + '</b> ตัว — <span class="ar-desc">' + esc(c.desc) + '</span>';
      });
      btns[c.sel] = b; seg.appendChild(b);
    });
    const reset = el('button', 'attr-reset', 'ล้าง'); reset.type = 'button';
    reset.addEventListener('click', () => {
      Object.values(btns).forEach((x) => x.classList.remove('on'));
      clearHits();
      readout.innerHTML = '<span class="ar-desc">กด attribute selector ด้านบนเพื่อดูว่าแต่ละแบบจับ element ไหน</span>';
    });
    ctrls.appendChild(seg); ctrls.appendChild(reset);
    lab.append(bar, ctrls, stage, readout);
    readout.innerHTML = '<span class="ar-desc">กด attribute selector ด้านบนเพื่อดูว่าแต่ละแบบจับ element ไหน</span>';
  }

  document.querySelectorAll('.boxmodel-lab').forEach(initBoxModel);
  document.querySelectorAll('.flex-lab').forEach(initFlex);
  document.querySelectorAll('.comb-lab').forEach(initCombinator);
  document.querySelectorAll('.attr-lab').forEach(initAttr);
})();
