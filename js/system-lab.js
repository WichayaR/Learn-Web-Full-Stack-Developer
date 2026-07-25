/* ============================================================
   system-lab.js — Interactive tools สำหรับ System & Business Design
   1) BMC canvas: 9 blocks เติมได้ + บันทึก/โหลด localStorage
      <div class="bmc-canvas" data-key="..."></div>
   2) Use Case builder: เพิ่ม actor/usecase/เชื่อม แล้ววาด SVG สด
      <div class="uc-builder" data-key="..."></div>
   ============================================================ */
(function () {
  'use strict';

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  /* ---------- 1) Business Model Canvas ---------- */
  const BMC_BLOCKS = [
    { key: 'kp', cls: 'bmc-kp', label: '🤝 Key Partners', ph: 'พันธมิตร/ซัพพลายเออร์หลัก' },
    { key: 'ka', cls: 'bmc-ka', label: '⚙️ Key Activities', ph: 'กิจกรรมหลักที่ต้องทำ' },
    { key: 'kr', cls: 'bmc-kr', label: '🧱 Key Resources', ph: 'ทรัพยากรสำคัญ (คน/เงิน/เทคโนโลยี)' },
    { key: 'vp', cls: 'bmc-vp', label: '💎 Value Propositions', ph: 'คุณค่า/แก้ปัญหาให้ลูกค้าอะไร' },
    { key: 'cr', cls: 'bmc-cr', label: '💬 Customer Relationships', ph: 'สร้าง/รักษาความสัมพันธ์อย่างไร' },
    { key: 'ch', cls: 'bmc-ch', label: '🚚 Channels', ph: 'ส่งมอบ/เข้าถึงลูกค้าทางไหน' },
    { key: 'cs', cls: 'bmc-cs', label: '👥 Customer Segments', ph: 'ลูกค้าคือใคร (กลุ่มเป้าหมาย)' },
    { key: 'cost', cls: 'bmc-cost', label: '💸 Cost Structure', ph: 'ต้นทุนหลักมีอะไรบ้าง' },
    { key: 'rev', cls: 'bmc-rev', label: '💰 Revenue Streams', ph: 'รายได้มาจากไหน/อย่างไร' },
  ];

  function initBMC(el) {
    const storeKey = 'learnweb-bmc-' + (el.dataset.key || 'default');
    let data = {};
    try { data = JSON.parse(localStorage.getItem(storeKey) || '{}'); } catch (e) { data = {}; }

    el.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'bmc-grid';
    const areas = {};
    BMC_BLOCKS.forEach((b) => {
      const block = document.createElement('div');
      block.className = 'bmc-block ' + b.cls;
      const h = document.createElement('div');
      h.className = 'bmc-label';
      h.textContent = b.label;
      const ta = document.createElement('textarea');
      ta.placeholder = b.ph;
      ta.value = data[b.key] || '';
      ta.addEventListener('input', () => { data[b.key] = ta.value; save(); });
      block.append(h, ta);
      grid.appendChild(block);
      areas[b.key] = ta;
    });
    const bar = document.createElement('div');
    bar.className = 'bmc-bar';
    const status = document.createElement('span');
    status.className = 'bmc-status';
    const btnSave = document.createElement('button');
    btnSave.type = 'button'; btnSave.className = 'btn btn-sm btn-primary'; btnSave.textContent = '💾 บันทึก';
    const btnClear = document.createElement('button');
    btnClear.type = 'button'; btnClear.className = 'btn btn-sm btn-ghost'; btnClear.textContent = '🗑️ ล้างทั้งหมด';
    bar.append(status, btnSave, btnClear);
    el.append(grid, bar);

    function save() {
      localStorage.setItem(storeKey, JSON.stringify(data));
      status.textContent = '✓ บันทึกอัตโนมัติในเครื่องนี้แล้ว';
      clearTimeout(save._t);
      save._t = setTimeout(() => (status.textContent = ''), 1800);
    }
    btnSave.addEventListener('click', save);
    btnClear.addEventListener('click', () => {
      data = {};
      BMC_BLOCKS.forEach((b) => (areas[b.key].value = ''));
      localStorage.removeItem(storeKey);
      status.textContent = 'ล้างแล้ว';
    });
    if (Object.values(data).some((v) => v)) status.textContent = '📌 โหลดข้อมูลที่เคยกรอกไว้มาให้แล้ว';
  }

  /* ---------- 2) Use Case Diagram builder ---------- */
  function initUC(el) {
    const storeKey = 'learnweb-uc-' + (el.dataset.key || 'default');
    let data = { actors: [], usecases: [], conns: [] };
    try { const d = JSON.parse(localStorage.getItem(storeKey) || 'null'); if (d) data = d; } catch (e) {}

    el.innerHTML =
      '<div class="uc-controls">' +
      '<div class="uc-row"><input class="uc-actor-name" placeholder="ชื่อ actor (เช่น User)">' +
      '<select class="uc-actor-side"><option value="left">ซ้าย</option><option value="right">ขวา</option></select>' +
      '<button type="button" class="btn btn-sm btn-ghost uc-add-actor">+ actor</button></div>' +
      '<div class="uc-row"><input class="uc-uc-name" placeholder="use case (เช่น เข้าสู่ระบบ)">' +
      '<button type="button" class="btn btn-sm btn-ghost uc-add-uc">+ use case</button></div>' +
      '<div class="uc-row"><select class="uc-conn-a"></select><span style="color:var(--muted)">→</span><select class="uc-conn-u"></select>' +
      '<button type="button" class="btn btn-sm btn-ghost uc-add-conn">เชื่อม</button></div>' +
      '<div class="uc-lists"></div>' +
      '<button type="button" class="btn btn-sm btn-ghost uc-clear">🗑️ ล้าง</button>' +
      '</div>' +
      '<div class="uc-canvas"></div>';

    const ctrl = el.querySelector('.uc-controls');
    const canvas = el.querySelector('.uc-canvas');
    const lists = el.querySelector('.uc-lists');

    function persist() { localStorage.setItem(storeKey, JSON.stringify(data)); }

    function refreshSelects() {
      const sa = ctrl.querySelector('.uc-conn-a'), su = ctrl.querySelector('.uc-conn-u');
      sa.innerHTML = data.actors.map((a, i) => '<option value="' + i + '">' + esc(a.name) + '</option>').join('') || '<option value="">(ยังไม่มี actor)</option>';
      su.innerHTML = data.usecases.map((u, i) => '<option value="' + i + '">' + esc(u.name) + '</option>').join('') || '<option value="">(ยังไม่มี use case)</option>';
    }
    function renderLists() {
      lists.innerHTML =
        '<div class="uc-chips"><b>actors:</b> ' + (data.actors.map((a, i) => '<span class="uc-chip">' + esc(a.name) + ' (' + (a.side === 'left' ? 'L' : 'R') + ') <button data-da="' + i + '">×</button></span>').join('') || '—') + '</div>' +
        '<div class="uc-chips"><b>use cases:</b> ' + (data.usecases.map((u, i) => '<span class="uc-chip">' + esc(u.name) + ' <button data-du="' + i + '">×</button></span>').join('') || '—') + '</div>';
      lists.querySelectorAll('[data-da]').forEach((b) => b.addEventListener('click', () => { data.actors.splice(+b.dataset.da, 1); data.conns = data.conns.filter((c) => c.a !== +b.dataset.da); persist(); render(); }));
      lists.querySelectorAll('[data-du]').forEach((b) => b.addEventListener('click', () => { data.usecases.splice(+b.dataset.du, 1); data.conns = data.conns.filter((c) => c.u !== +b.dataset.du); persist(); render(); }));
    }
    function drawSVG() {
      const W = 460, padY = 30;
      const left = data.actors.filter((a) => a.side === 'left');
      const right = data.actors.filter((a) => a.side === 'right');
      const H = Math.max(220, padY * 2 + Math.max(data.usecases.length, left.length, right.length) * 56);
      const yOf = (arr, i) => padY + (H - padY * 2) * ((i + 0.5) / arr.length);
      const aPos = {}; // index -> {x,y}
      let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="background:var(--surface);border-radius:10px">';
      // system boundary
      svg += '<rect x="120" y="10" width="' + (W - 240) + '" height="' + (H - 20) + '" rx="12" fill="none" stroke="var(--accent)" stroke-dasharray="5 4" opacity=".5"/>';
      svg += '<text x="' + (W / 2) + '" y="26" text-anchor="middle" font-size="11" fill="var(--muted)" font-family="sans-serif">System</text>';
      // usecases (กลาง)
      const uPos = {};
      data.usecases.forEach((u, i) => {
        const y = yOf(data.usecases, i);
        uPos[i] = { x: W / 2, y: y };
        svg += '<ellipse cx="' + (W / 2) + '" cy="' + y + '" rx="78" ry="20" fill="color-mix(in srgb, var(--accent) 12%, var(--surface))" stroke="var(--accent)"/>';
        svg += '<text x="' + (W / 2) + '" y="' + (y + 4) + '" text-anchor="middle" font-size="12" fill="var(--text)" font-family="sans-serif">' + esc(u.name) + '</text>';
      });
      // actors
      function actor(x, y, name) {
        return '<g>' +
          '<circle cx="' + x + '" cy="' + (y - 12) + '" r="7" fill="none" stroke="var(--text)" stroke-width="1.5"/>' +
          '<line x1="' + x + '" y1="' + (y - 5) + '" x2="' + x + '" y2="' + (y + 10) + '" stroke="var(--text)" stroke-width="1.5"/>' +
          '<line x1="' + (x - 8) + '" y1="' + y + '" x2="' + (x + 8) + '" y2="' + y + '" stroke="var(--text)" stroke-width="1.5"/>' +
          '<line x1="' + x + '" y1="' + (y + 10) + '" x2="' + (x - 7) + '" y2="' + (y + 22) + '" stroke="var(--text)" stroke-width="1.5"/>' +
          '<line x1="' + x + '" y1="' + (y + 10) + '" x2="' + (x + 7) + '" y2="' + (y + 22) + '" stroke="var(--text)" stroke-width="1.5"/>' +
          '<text x="' + x + '" y="' + (y + 36) + '" text-anchor="middle" font-size="11" fill="var(--text)" font-family="sans-serif">' + esc(name) + '</text>' +
          '</g>';
      }
      data.actors.forEach((a, i) => {
        const arr = a.side === 'left' ? left : right;
        const idx = arr.indexOf(a);
        const x = a.side === 'left' ? 50 : W - 50;
        const y = yOf(arr, idx);
        aPos[i] = { x: x, y: y };
        svg += actor(x, y, a.name);
      });
      // connections
      data.conns.forEach((c) => {
        const ap = aPos[c.a], up = uPos[c.u];
        if (ap && up) svg += '<line x1="' + ap.x + '" y1="' + ap.y + '" x2="' + up.x + '" y2="' + up.y + '" stroke="var(--muted)" stroke-width="1.2"/>';
      });
      svg += '</svg>';
      canvas.innerHTML = data.usecases.length || data.actors.length ? svg : '<div class="uc-empty">เพิ่ม actor และ use case ทางซ้าย แล้วกด "เชื่อม" เพื่อวาด diagram</div>';
    }
    function render() { refreshSelects(); renderLists(); drawSVG(); }

    ctrl.querySelector('.uc-add-actor').addEventListener('click', () => {
      const name = ctrl.querySelector('.uc-actor-name').value.trim();
      if (!name) return;
      data.actors.push({ name: name, side: ctrl.querySelector('.uc-actor-side').value });
      ctrl.querySelector('.uc-actor-name').value = '';
      persist(); render();
    });
    ctrl.querySelector('.uc-add-uc').addEventListener('click', () => {
      const name = ctrl.querySelector('.uc-uc-name').value.trim();
      if (!name) return;
      data.usecases.push({ name: name });
      ctrl.querySelector('.uc-uc-name').value = '';
      persist(); render();
    });
    ctrl.querySelector('.uc-add-conn').addEventListener('click', () => {
      const a = ctrl.querySelector('.uc-conn-a').value, u = ctrl.querySelector('.uc-conn-u').value;
      if (a === '' || u === '') return;
      data.conns.push({ a: +a, u: +u });
      persist(); render();
    });
    ctrl.querySelector('.uc-clear').addEventListener('click', () => {
      data = { actors: [], usecases: [], conns: [] };
      localStorage.removeItem(storeKey);
      render();
    });
    render();
  }

  document.querySelectorAll('.bmc-canvas').forEach(initBMC);
  document.querySelectorAll('.uc-builder').forEach(initUC);
})();
