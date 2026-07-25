/* ============================================================
   sql-lab.js — SQL Lab engine (SQLite ในเบราว์เซอร์ ผ่าน sql.js)
   โหลด engine จาก CDN ครั้งเดียว แล้วสร้าง in-memory DB ให้แต่ละ Lab
   รันคำสั่ง SQL จริง วาดตารางผลลัพธ์ + schema ที่อัปเดตสด
   โครงสร้างใน HTML:
     <div class="sql-lab" data-schema="company">
       <textarea class="sql-code">SQL ตั้งต้น</textarea>
       <div class="sql-result"></div>            ← JS เติม schema/output/meta/error
       <script type="text/plain" class="sql-solution-src">เฉลย</script>
       <script type="text/plain" class="sql-setup">setup เพิ่ม (ถ้ามี)</script>
     </div>
   ============================================================ */
(function () {
  'use strict';

  const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.11.0/';

  /* ---------- ชุดข้อมูลตั้งต้น (schema กลาง) ---------- */
  const SCHEMAS = {
    company: `
      CREATE TABLE departments (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        location TEXT
      );
      CREATE TABLE employees (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        position TEXT,
        dept_id INTEGER REFERENCES departments(id),
        salary INTEGER,
        hire_date TEXT
      );
      INSERT INTO departments VALUES (1,'วิศวกรรม','กรุงเทพฯ'),(2,'การตลาด','เชียงใหม่'),(3,'การเงิน','กรุงเทพฯ'),(4,'ฝ่ายบุคคล','ขอนแก่น');
      INSERT INTO employees VALUES
        (1,'สมชาย ใจดี','วิศวกรอาวุโส',1,65000,'2019-03-15'),
        (2,'สมหญิง รักเรียน','วิศวกร',1,45000,'2021-07-01'),
        (3,'วิชัย มั่นคง','ผู้จัดการการตลาด',2,58000,'2018-01-10'),
        (4,'มาลี สดใส','นักการตลาด',2,38000,'2022-05-20'),
        (5,'ประยุทธ์ ตรงไป','นักบัญชี',3,42000,'2020-09-01'),
        (6,'สุดา ดีงาม','ผู้จัดการการเงิน',3,60000,'2017-11-12'),
        (7,'อนันต์ กล้าหาญ','ฝ่ายบุคคล',4,40000,'2023-02-14'),
        (8,'พรทิพย์ ใจเย็น','วิศวกร',1,47000,'2022-08-30'),
        (9,'ธนา รุ่งเรือง','นักการตลาด',2,39000,'2024-01-05'),
        (10,'กมล สุขใจ','ผู้อำนวยการ',NULL,95000,'2015-06-01');
    `,
    shop: `
      CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT);
      CREATE TABLE products  (id INTEGER PRIMARY KEY, name TEXT, category TEXT, price INTEGER);
      CREATE TABLE orders    (id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers(id), order_date TEXT);
      CREATE TABLE order_items(id INTEGER PRIMARY KEY, order_id INTEGER REFERENCES orders(id), product_id INTEGER REFERENCES products(id), qty INTEGER);
      INSERT INTO customers VALUES (1,'สมชาย','กรุงเทพฯ'),(2,'สมหญิง','เชียงใหม่'),(3,'วิชัย','ภูเก็ต'),(4,'มาลี','กรุงเทพฯ');
      INSERT INTO products VALUES (1,'เสื้อยืด','เสื้อผ้า',290),(2,'กางเกงยีนส์','เสื้อผ้า',890),(3,'รองเท้าผ้าใบ','รองเท้า',1290),(4,'หมวก','เครื่องประดับ',190),(5,'กระเป๋า','เครื่องประดับ',650);
      INSERT INTO orders VALUES (1,1,'2024-06-01'),(2,1,'2024-07-15'),(3,2,'2024-06-20'),(4,3,'2024-08-01'),(5,4,'2024-08-10');
      INSERT INTO order_items VALUES (1,1,1,2),(2,1,3,1),(3,2,4,1),(4,3,2,1),(5,3,5,2),(6,4,3,1),(7,5,1,3);
    `,
    blank: ''
  };

  /* ---------- โหลด sql.js ครั้งเดียว ---------- */
  let sqlPromise = null;
  function loadSql() {
    if (sqlPromise) return sqlPromise;
    sqlPromise = new Promise((resolve, reject) => {
      if (typeof window.initSqlJs === 'function') {
        window.initSqlJs({ locateFile: (f) => CDN + f }).then(resolve).catch(reject);
        return;
      }
      const s = document.createElement('script');
      s.src = CDN + 'sql-wasm.js';
      s.onload = () =>
        window.initSqlJs({ locateFile: (f) => CDN + f }).then(resolve).catch(reject);
      s.onerror = () => reject(new Error('โหลด sql.js ไม่สำเร็จ (ต้องต่ออินเทอร์เน็ต)'));
      document.head.appendChild(s);
    });
    return sqlPromise;
  }

  function esc(v) {
    return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* ---------- สร้าง DB ใหม่จาก schema ---------- */
  function makeDb(SQL, schemaKey, extraSetup) {
    const db = new SQL.Database();
    db.run('PRAGMA foreign_keys = ON;');
    const setup = (SCHEMAS[schemaKey] || '') + (extraSetup || '');
    if (setup.trim()) db.run(setup);
    return db;
  }

  /* ---------- วาด schema viewer ---------- */
  function renderSchema(db, panel) {
    let tables = [];
    try {
      const r = db.exec("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name");
      tables = r.length ? r[0].values.map((row) => row[0]) : [];
    } catch (e) {
      tables = [];
    }
    if (tables.length === 0) {
      panel.innerHTML =
        '<div class="sch-head">🗄️ ฐานข้อมูล</div><div class="sql-empty" style="padding:.4rem">ยังไม่มีตาราง — สร้างด้วย CREATE TABLE</div>';
      return;
    }
    let html = '<div class="sch-head">🗄️ ฐานข้อมูล (' + tables.length + ' ตาราง)</div><div class="sch-tables">';
    tables.forEach((t) => {
      let cols = [];
      let count = 0;
      try {
        const info = db.exec('PRAGMA table_info("' + t + '")');
        if (info.length) {
          cols = info[0].values.map((c) =>
            (c[5] ? '<span class="pk">' + esc(c[1]) + '🔑</span>' : esc(c[1]) + ' <span style="opacity:.6">' + esc(c[2]) + '</span>')
          );
        }
        const c = db.exec('SELECT COUNT(*) FROM "' + t + '"');
        count = c.length ? c[0].values[0][0] : 0;
      } catch (e) {}
      html +=
        '<div class="sch-table"><div class="sch-name">' + esc(t) +
        '<span class="sch-count">' + count + ' แถว</span></div>' +
        '<div class="sch-cols">' + cols.join(', ') + '</div></div>';
    });
    html += '</div>';
    panel.innerHTML = html;
  }

  /* ---------- วาด result sets ---------- */
  function renderResultSets(res, outputEl) {
    if (!res || res.length === 0) {
      outputEl.innerHTML = '<div class="sql-empty">✓ คำสั่งสำเร็จ (ไม่มีผลลัพธ์เป็นตาราง)</div>';
      return;
    }
    let html = '';
    res.forEach((set) => {
      if (!set.columns || set.columns.length === 0) return;
      html += '<table class="res-table"><thead><tr>';
      set.columns.forEach((c) => (html += '<th>' + esc(c) + '</th>'));
      html += '</tr></thead><tbody>';
      set.values.forEach((row) => {
        html += '<tr>';
        row.forEach((v) => {
          html += v === null ? '<td class="null">NULL</td>' : '<td>' + esc(v) + '</td>';
        });
        html += '</tr>';
      });
      html += '</tbody></table>';
    });
    outputEl.innerHTML = html || '<div class="sql-empty">✓ คำสั่งสำเร็จ</div>';
  }

  /* ---------- init หนึ่ง Lab ---------- */
  function initLab(lab) {
    const schemaKey = lab.dataset.schema || 'blank';
    const textarea = lab.querySelector('.sql-code');
    const resultBox = lab.querySelector('.sql-result');
    const btnRun = lab.querySelector('.sql-run');
    const btnReset = lab.querySelector('.sql-reset');
    const btnSolution = lab.querySelector('.sql-solution');
    const solutionSrc = lab.querySelector('.sql-solution-src');
    const setupSrc = lab.querySelector('.sql-setup');
    if (!textarea || !resultBox) return;

    const starter = textarea.value;
    const extraSetup = setupSrc ? setupSrc.textContent : '';

    // สร้างโครงสร้างผลลัพธ์
    resultBox.innerHTML =
      '<div class="sql-schema"></div>' +
      '<div class="sql-output"><div class="sql-loading"><span class="spin">⏳</span> กำลังโหลด engine SQL ครั้งแรก...</div></div>' +
      '<div class="sql-meta"></div>';
    const schemaPanel = resultBox.querySelector('.sql-schema');
    const outputEl = resultBox.querySelector('.sql-output');
    const metaEl = resultBox.querySelector('.sql-meta');
    let errorEl = null;

    let SQL = null;
    let db = null;
    let ready = false;

    function clearError() {
      if (errorEl) { errorEl.remove(); errorEl = null; }
    }
    function showError(msg) {
      clearError();
      errorEl = document.createElement('div');
      errorEl.className = 'sql-error';
      errorEl.textContent = '⚠ ' + msg;
      resultBox.insertBefore(errorEl, metaEl);
    }

    function rebuild() {
      try {
        db = makeDb(SQL, schemaKey, extraSetup);
        renderSchema(db, schemaPanel);
        clearError();
        return true;
      } catch (e) {
        showError('ตั้งค่าฐานข้อมูลไม่ได้: ' + e.message);
        return false;
      }
    }

    function run() {
      if (!ready || !db) return;
      const sql = textarea.value.trim();
      if (!sql) { clearError(); outputEl.innerHTML = '<div class="sql-empty">พิมพ์คำสั่ง SQL แล้วกด ▶ รัน</div>'; metaEl.innerHTML = ''; return; }
      clearError();
      const t0 = performance.now();
      let res = [];
      let modified = 0;
      try {
        res = db.exec(sql);
        modified = db.getRowsModified();
      } catch (e) {
        showError(e.message);
        metaEl.innerHTML = '<span style="color:var(--bad)">คำสั่งไม่สำเร็จ</span>';
        return;
      }
      const ms = Math.round(performance.now() - t0);
      renderResultSets(res, outputEl);
      renderSchema(db, schemaPanel);   // schema อาจเปลี่ยนหลัง CREATE/INSERT/DELETE
      // meta
      const totalRows = res.reduce((s, set) => s + (set.values ? set.values.length : 0), 0);
      let meta = '';
      if (totalRows > 0) meta += '<span>📊 <b>' + totalRows + '</b> แถว</span>';
      else if (modified > 0) meta += '<span>✏️ เปลี่ยนแปลง <b>' + modified + '</b> แถว</span>';
      else meta += '<span>✓ คำสั่งสำเร็จ</span>';
      meta += '<span>⏱ ' + ms + ' ms</span>';
      metaEl.innerHTML = meta;
    }

    // ปุ่ม
    if (btnRun) btnRun.addEventListener('click', run);
    if (btnReset) btnReset.addEventListener('click', () => { textarea.value = starter; rebuild(); run(); });
    if (btnSolution) {
      if (solutionSrc) {
        btnSolution.addEventListener('click', () => {
          textarea.value = solutionSrc.textContent.replace(/^\n/, '');
          rebuild(); run();
          const old = btnSolution.textContent;
          btnSolution.textContent = 'โหลดเฉลยแล้ว ✓';
          setTimeout(() => (btnSolution.textContent = old), 1500);
        });
      } else btnSolution.remove();
    }

    // Tab + Ctrl/Cmd+Enter
    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const s = textarea.selectionStart, en = textarea.selectionEnd;
        textarea.value = textarea.value.slice(0, s) + '  ' + textarea.value.slice(en);
        textarea.selectionStart = textarea.selectionEnd = s + 2;
      } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        run();
      }
    });

    // โหลด engine แล้วเริ่ม
    loadSql()
      .then((mod) => {
        SQL = mod;
        ready = rebuild();
        if (ready) run();
      })
      .catch((err) => {
        ready = false;
        if (btnRun) btnRun.disabled = true;
        outputEl.innerHTML =
          '<div class="sql-empty">⚠️ ' + esc(err.message) +
          '<br><small>Lab SQL ต้องการอินเทอร์เน็ตเพื่อโหลด engine ครั้งเดียว — ส่วนบทเรียนและแบบทดสอบยังใช้งานได้ปกติ</small></div>';
      });
  }

  document.querySelectorAll('.sql-lab').forEach(initLab);
})();
