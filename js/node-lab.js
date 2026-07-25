/* ============================================================
   node-lab.js — Node.js Simulator (รันในเบราว์เซอร์)
   4 โหมด:
     console  → รันโค้ดใน iframe isolate จับ console.log
     http     → ผู้ใช้เขียน function handler(req,res); simulator ส่ง request เข้าไป
                แล้วแสดง response (status + body) — สอนแก่นของ web server
     evloop   → visualizer กดทีละขั้น: call stack / Web API / callback queue
     npm      → terminal จำลอง: npm init / npm install → package.json + node_modules
   โครง HTML: <div class="node-lab" data-mode="..."> + .node-out ว่างให้ JS เติม
   ============================================================ */
(function () {
  'use strict';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  /* กัน </script> ในโค้ดผู้ใช้ปิด script tag ของ iframe (<\/ ไม่ถูก HTML parser มองเป็น tag close) */
  function safeCode(code) {
    return code.replace(/<\//g, '<\\/');
  }

  /* ---------- srcdoc สำหรับ console / http mode (รันตอน load, ส่งผลกลับ one-shot) ---------- */
  function buildSrcdoc(code, mode, req) {
    const invoke =
      mode === 'http'
        ? "if(typeof handler==='function'){var __res=__makeRes();try{handler(__req,__res);__respObj={status:__res.statusCode,body:__res._b,headers:__res._h};}catch(e2){__err=e2.message;}}else{__err='ต้อง define function handler(req, res) ในโค้ดของคุณ';}"
        : '';
    const reqLit = mode === 'http' ? 'var __req=' + JSON.stringify(req) + ';' : '';
    return (
      '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><script>' +
      'var __logs=[],__err=null,__respObj=null,__flushed=false;' +
      'function __fmt(a){return Array.prototype.map.call(a,function(x){if(typeof x==="object"&&x!==null){try{return JSON.stringify(x)}catch(e){return String(x)}}return String(x)}).join(" ")}' +
      'var console={log:function(){__logs.push(["log",__fmt(arguments)])},warn:function(){__logs.push(["warn",__fmt(arguments)])},error:function(){__logs.push(["err",__fmt(arguments)])}};' +
      'function __makeRes(){return{statusCode:200,_h:{},_b:"",_done:false,setHeader:function(k,v){this._h[k]=v},write:function(c){if(c!=null)this._b+=c},end:function(c){if(c!=null)this._b+=c;this._done=true}}}' +
      'function __flush(){if(__flushed)return;__flushed=true;parent.postMessage({__node:true,logs:__logs,err:__err,resp:__respObj},"*")}' +
      'window.addEventListener("error",function(e){__err=e.message});' +
      reqLit +
      'try{' + safeCode(code) + ';' + invoke + '}catch(e){__err=e.message}' +
      'setTimeout(__flush,40);' +
      '</scr' + 'ipt></body></html>'
    );
  }

  /* ---------- event-loop scenarios ---------- */
  const EV_SCENARIOS = {
    timeout: {
      code: "console.log('A');\nsetTimeout(() => console.log('B'), 0);\nconsole.log('C');",
      frames: [
        { stack: ['script (main)'], web: [], queue: [], log: [], note: 'เริ่มรันสคริปต์หลัก — โค้ดทั้งก้อนเข้า Call Stack ก่อน' },
        { stack: ['main', 'console.log("A")'], web: [], queue: [], log: ['A'], note: 'console.log เป็นงาน sync → รันทันทีแล้วออกจาก stack' },
        { stack: ['main', 'setTimeout(cb, 0)'], web: [], queue: [], log: ['A'], note: 'setTimeout ส่ง callback ให้ Web API จับเวลา (0ms) แล้วคืน stack ทันที — ไม่ได้รอ!' },
        { stack: ['main', 'console.log("C")'], web: ['⏱ cb (0ms)'], queue: [], log: ['A', 'C'], note: 'รันบรรทัดถัดไปต่อ → "C" จึงออกก่อน "B"' },
        { stack: [], web: ['⏱ cb → หมดเวลา'], queue: [], log: ['A', 'C'], note: 'สคริปต์หลักจบ → stack ว่าง → event loop เริ่มตรวจคิว' },
        { stack: [], web: [], queue: ['cb'], log: ['A', 'C'], note: 'callback หมดเวลา → Web API ย้ายมันเข้า Callback Queue' },
        { stack: ['cb'], web: [], queue: [], log: ['A', 'C'], note: 'event loop เห็น stack ว่าง → ดึง cb จากคิวขึ้น stack' },
        { stack: ['cb', 'console.log("B")'], web: [], queue: [], log: ['A', 'C', 'B'], note: '"B" ออกสุดท้าย — นี่คือเหตุผลที่ setTimeout(...,0) ไม่รันทันที' },
        { stack: [], web: [], queue: [], log: ['A', 'C', 'B'], note: '✅ จบ — ลำดับจริงคือ A, C, B (ไม่ใช่ A, B, C) เพราะ event loop รอ stack ว่างก่อน' },
      ],
    },
  };

  /* ---------- npm จำลอง ---------- */
  const NPM_REGISTRY = {
    express: '4.19.2', lodash: '4.17.21', axios: '1.7.2', dotenv: '16.4.5', cors: '2.8.5', morgan: '1.10.0',
  };

  /* ============================================================ */
  function initLab(lab) {
    const mode = lab.dataset.mode || 'console';
    const textarea = lab.querySelector('.node-code');
    const out = lab.querySelector('.node-out');
    const btnRun = lab.querySelector('.node-run');
    const btnReset = lab.querySelector('.node-reset');
    const btnSolution = lab.querySelector('.node-solution');
    const solutionSrc = lab.querySelector('.node-solution-src');
    if (!textarea || !out) return;
    const starter = textarea.value;

    /* ----- console / http mode ----- */
    if (mode === 'console' || mode === 'http') {
      out.innerHTML =
        (mode === 'http'
          ? '<div class="node-req"><span class="req-label">ส่ง request →</span>' +
            '<select class="req-method"><option>GET</option><option>POST</option><option>PUT</option><option>DELETE</option></select>' +
            '<input class="req-path" value="/hi" spellcheck="false">' +
            '<button type="button" class="btn btn-sm btn-primary req-send">ส่ง ▶</button></div>' +
            '<div class="node-resp" hidden><div class="resp-head"><span class="resp-status s0">—</span><span class="resp-time"></span></div><pre class="resp-body"></pre></div>'
          : '') +
        '<div class="lab-console" style="flex:1"><div class="con-head">Console (Node)</div><div class="con-lines"></div></div>';

      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.setAttribute('sandbox', 'allow-scripts');
      iframe.setAttribute('title', 'Node sandbox');
      out.appendChild(iframe);

      const conLines = out.querySelector('.con-lines');
      const reqMethod = out.querySelector('.req-method');
      const reqPath = out.querySelector('.req-path');
      const reqSend = out.querySelector('.req-send');
      const respBox = out.querySelector('.node-resp');

      function clearCon() { conLines.innerHTML = ''; }
      function addCon(text, level) {
        const d = document.createElement('div');
        d.className = 'con-line' + (level === 'err' ? ' err' : '');
        d.textContent = (level === 'err' ? '' : '› ') + text;
        conLines.appendChild(d);
      }
      function showResp(status, body, ms) {
        if (!respBox) return;
        respBox.hidden = false;
        const cls = status >= 500 ? 's5' : status >= 400 ? 's4' : status >= 200 ? 's2' : 's0';
        respBox.querySelector('.resp-status').className = 'resp-status ' + cls;
        respBox.querySelector('.resp-status').textContent = status + ' ' + statusText(status);
        respBox.querySelector('.resp-time').textContent = ms + ' ms';
        respBox.querySelector('.resp-body').textContent = body === '' ? '(body ว่าง)' : body;
      }
      function statusText(s) {
        return { 200: 'OK', 201: 'Created', 301: 'Moved', 400: 'Bad Request', 404: 'Not Found', 405: 'Method Not Allowed', 500: 'Server Error' }[s] || '';
      }

      let lastReq = null;
      function run() {
        clearCon();
        if (respBox) respBox.hidden = true;
        const req = mode === 'http' ? { method: reqMethod.value, path: reqPath.value || '/', url: reqPath.value || '/', headers: {} } : null;
        lastReq = req;
        const t0 = performance.now();
        iframe.srcdoc = buildSrcdoc(textarea.value, mode, req);
        const onMsg = (e) => {
          if (!e.data || e.data.__node !== true || e.source !== iframe.contentWindow) return;
          window.removeEventListener('message', onMsg);
          (e.data.logs || []).forEach((l) => addCon(l[1], l[0]));
          if (e.data.err) addCon('⚠ ' + e.data.err, 'err');
          if (mode === 'http') {
            const ms = Math.round(performance.now() - t0);
            if (e.data.resp) showResp(e.data.resp.status, e.data.resp.body, ms);
            else showResp(500, e.data.err || 'handler ไม่คืน response', ms);
          }
        };
        window.addEventListener('message', onMsg);
      }
      if (btnRun) btnRun.addEventListener('click', run);
      if (reqSend) reqSend.addEventListener('click', run);
      if (btnReset) btnReset.addEventListener('click', () => { textarea.value = starter; run(); });
      bindSolution(btnSolution, solutionSrc, textarea, () => run());
      run();
      return;
    }

    /* ----- evloop mode ----- */
    if (mode === 'evloop') {
      const key = lab.dataset.evloop || 'timeout';
      const sc = EV_SCENARIOS[key] || EV_SCENARIOS.timeout;
      textarea.value = sc.code;
      textarea.readOnly = true;
      out.innerHTML =
        '<div class="node-evloop">' +
        '<div class="ev-col ev-stack"><div class="ev-h">Call Stack</div><div class="ev-items" data-ev="stack"></div></div>' +
        '<div class="ev-col ev-web"><div class="ev-h">Web API</div><div class="ev-items" data-ev="web"></div></div>' +
        '<div class="ev-col ev-queue"><div class="ev-h">Callback Queue</div><div class="ev-items" data-ev="queue"></div></div>' +
        '<div class="ev-running"></div></div>' +
        '<div class="lab-console" style="flex:1"><div class="con-head">Console</div><div class="con-lines"></div></div>';
      const cols = { stack: out.querySelector('[data-ev="stack"]'), web: out.querySelector('[data-ev="web"]'), queue: out.querySelector('[data-ev="queue"]') };
      const runNote = out.querySelector('.ev-running');
      const conLines = out.querySelector('.con-lines');
      let idx = -1;

      function renderCol(el, items) {
        el.innerHTML = items.map((t) => '<div class="ev-item">' + esc(t) + '</div>').join('') || '<div style="color:var(--muted);font-size:.66rem;text-align:center;padding:.3rem">(ว่าง)</div>';
      }
      function step(to) {
        idx = Math.max(-1, Math.min(to, sc.frames.length - 1));
        if (idx < 0) {
          renderCol(cols.stack, []); renderCol(cols.web, []); renderCol(cols.queue, []);
          conLines.innerHTML = ''; runNote.innerHTML = 'กด <b>▶ ถัดไป</b> เพื่อเริ่มจำลอง event loop';
          return;
        }
        const f = sc.frames[idx];
        renderCol(cols.stack, f.stack); renderCol(cols.web, f.web); renderCol(cols.queue, f.queue);
        conLines.innerHTML = f.log.map((t) => '<div class="con-line">› ' + esc(t) + '</div>').join('') || '<div class="con-line" style="opacity:.5">(ยังไม่มี output)</div>';
        runNote.innerHTML = 'ขั้น ' + (idx + 1) + '/' + sc.frames.length + ' — ' + esc(f.note);
      }
      let playT = null;
      function stopPlay() { if (playT) { clearInterval(playT); playT = null; if (btnRun) btnRun.textContent = '▶ เล่นอัตโนมัติ'; } }
      out.innerHTML +=
        '<div style="display:flex;gap:.5rem;padding:.6rem .9rem;border-top:1px solid var(--border)">' +
        '<button type="button" class="btn btn-sm btn-ghost ev-prev">◀ ก่อน</button>' +
        '<button type="button" class="btn btn-sm btn-primary ev-next">ถัดไป ▶</button>' +
        '<button type="button" class="btn btn-sm btn-ghost ev-play">▶ เล่นอัตโนมัติ</button>' +
        '<button type="button" class="btn btn-sm btn-ghost ev-rst">↺</button></div>';
      const bPrev = out.querySelector('.ev-prev'), bNext = out.querySelector('.ev-next'), bPlay = out.querySelector('.ev-play'), bRst = out.querySelector('.ev-rst');
      bPrev.addEventListener('click', () => { stopPlay(); step(idx - 1); });
      bNext.addEventListener('click', () => { stopPlay(); step(idx + 1); });
      bRst.addEventListener('click', () => { stopPlay(); step(-1); });
      bPlay.addEventListener('click', () => {
        if (playT) { stopPlay(); return; }
        bPlay.textContent = '⏸ หยุด';
        if (idx >= sc.frames.length - 1) step(-1);
        playT = setInterval(() => { if (idx >= sc.frames.length - 1) { stopPlay(); return; } step(idx + 1); }, 1300);
        step(idx + 1);
      });
      if (btnRun) btnRun.addEventListener('click', () => { stopPlay(); step(-1); });
      if (btnReset) btnReset.addEventListener('click', () => { stopPlay(); step(-1); });
      if (btnSolution) btnSolution.remove();
      step(-1);
      return;
    }

    /* ----- npm mode ----- */
    if (mode === 'npm') {
      textarea.readOnly = true;
      textarea.value = '# พิมพ์คำสั่งในเทอร์มินัลด้านขวา:\n#   npm init -y\n#   npm install express\n#   npm install lodash dotenv';
      let pkg = null; // null = ยังไม่ init
      const modules = {};
      out.innerHTML =
        '<div class="lab-console" style="flex:1;max-height:none"><div class="con-head">~/my-api $</div><div class="con-lines npm-out"></div>' +
        '<div class="npm-input-row" style="display:flex;gap:.5rem;align-items:center;padding:.5rem .9rem;border-top:1px solid var(--code-border);background:var(--code-bg-2)">' +
        '<span style="font-family:\'JetBrains Mono\';color:#7cc464;font-size:.8rem">$</span>' +
        '<input class="npm-in" spellcheck="false" style="flex:1;background:transparent;border:none;outline:none;color:var(--code-text);font-family:\'JetBrains Mono\';font-size:.8rem" placeholder="npm install express"></div></div>' +
        '<div class="npm-files" style="border-top:1px solid var(--border);padding:.7rem .9rem;background:var(--surface)"></div>';
      const npmOut = out.querySelector('.npm-out');
      const npmIn = out.querySelector('.npm-in');
      const files = out.querySelector('.npm-files');

      function print(t, cls) {
        const d = document.createElement('div');
        d.className = 'con-line' + (cls ? ' ' + cls : '');
        d.innerHTML = t;
        npmOut.appendChild(d);
        npmOut.scrollTop = npmOut.scrollHeight;
      }
      function renderFiles() {
        let h = '<div style="font-family:\'JetBrains Mono\';font-size:.72rem;color:var(--muted);margin-bottom:.4rem">📁 โครงสร้างโปรเจกต์</div>';
        if (!pkg) { h += '<div style="font-size:.82rem;color:var(--muted)">ยังไม่มี package.json — พิมพ์ <code>npm init -y</code></div>'; files.innerHTML = h; return; }
        h += '<pre style="margin:0;font-family:\'JetBrains Mono\';font-size:.74rem;line-height:1.6;color:var(--text);white-space:pre-wrap">my-api/\n├── package.json\n' +
          (Object.keys(modules).length ? '└── node_modules/\n' + Object.keys(modules).map((m, i, a) => (i === a.length - 1 ? '    └── ' : '    ├── ') + m + '/').join('\n') : '') + '</pre>';
        h += '<details style="margin-top:.5rem"><summary style="cursor:pointer;font-size:.74rem;color:var(--accent-strong)">ดู package.json</summary>' +
          '<pre style="margin:.4rem 0 0;font-family:\'JetBrains Mono\';font-size:.72rem;background:var(--surface-2);padding:.5rem;border-radius:6px;overflow:auto">' + esc(JSON.stringify(pkg, null, 2)) + '</pre></details>';
        files.innerHTML = h;
      }
      function runCmd(line) {
        line = line.trim();
        if (!line) return;
        print('<span style="color:#7cc464">$</span> ' + esc(line));
        const parts = line.split(/\s+/);
        if (parts[0] !== 'npm') { print('command not found: ' + esc(parts[0]), 'err'); return; }
        if (parts[1] === 'init') {
          pkg = { name: 'my-api', version: '1.0.0', description: '', main: 'index.js', scripts: { start: 'node index.js' }, dependencies: {} };
          print('Wrote package.json ✓', 't-ok');
        } else if (parts[1] === 'install' || parts[1] === 'i') {
          if (!pkg) { print('error: ไม่มี package.json — รัน npm init ก่อน', 'err'); return; }
          const names = parts.slice(2);
          if (names.length === 0) { print('npm install (ไม่มีแพ็กเกจ) — ไม่มีอะไรทำ', 't-dim'); return; }
          names.forEach((spec) => {
            const at = spec.lastIndexOf('@');
            const name = at > 0 ? spec.slice(0, at) : spec;
            const ver = at > 0 ? spec.slice(at + 1) : NPM_REGISTRY[name];
            if (!NPM_REGISTRY[name]) { print('npm ERR! 404 Not Found: ' + esc(name), 'err'); return; }
            const v = ver || NPM_REGISTRY[name];
            modules[name] = v;
            pkg.dependencies[name] = '^' + v;
            print('added ' + esc(name) + '@' + esc(v), 't-ok');
          });
        } else if (parts[1] === 'ls' || parts[1] === 'list') {
          const ks = Object.keys(modules);
          print(ks.length ? ks.map((m) => m + '@' + modules[m]).join(', ') : '(ว่าง)', 't-dim');
        } else {
          print('npm: คำสั่ง \'' + esc(parts[1]) + '\' ยังไม่ได้จำลอง (ลอง init / install / ls)', 't-dim');
        }
        renderFiles();
      }
      npmIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { runCmd(npmIn.value); npmIn.value = ''; } });
      if (btnRun) btnRun.addEventListener('click', () => { npmOut.innerHTML = ''; pkg = null; for (const k in modules) delete modules[k]; renderFiles(); print('เทอร์มินัลพร้อม — ลองพิมพ์ <b>npm init -y</b> แล้วตามด้วย <b>npm install express</b>', 't-dim'); });
      if (btnReset) btnReset.addEventListener('click', () => { if (btnRun) btnRun.click(); });
      if (btnSolution) {
        btnSolution.addEventListener('click', () => {
          if (btnRun) btnRun.click();
          ['npm init -y', 'npm install express', 'npm install lodash dotenv'].forEach((c, i) => setTimeout(() => runCmd(c), 250 * (i + 1)));
          const old = btnSolution.textContent; btnSolution.textContent = 'รันเฉลยแล้ว ✓'; setTimeout(() => (btnSolution.textContent = old), 1500);
        });
      }
      renderFiles();
      print('เทอร์มินัลพร้อม — ลองพิมพ์ <b>npm init -y</b> แล้วตามด้วย <b>npm install express</b>', 't-dim');
      return;
    }
  }

  function bindSolution(btn, src, textarea, after) {
    if (!btn) return;
    if (src) {
      btn.addEventListener('click', () => {
        textarea.value = src.textContent.replace(/^\n/, '');
        after();
        const old = btn.textContent; btn.textContent = 'โหลดเฉลยแล้ว ✓'; setTimeout(() => (btn.textContent = old), 1500);
      });
    } else btn.remove();
  }

  document.querySelectorAll('.node-lab').forEach(initLab);
})();
