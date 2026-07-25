/* ============================================================
   shell-lab.js — Terminal & File System Simulator
   จำลอง shell + filesystem ในหน่วยความจำ ฝึกคำสั่งจริง:
   pwd ls cd mkdir touch cat echo rm mv cp tree grep wc
   รองรับ pipe (|) และ redirect (> >>) และภารกิจตรวจผล
   โครง HTML:
     <div class="shell-lab">
       <textarea class="shell-code">คำสั่งตั้งต้น (รันทีละบรรทัด)</textarea>
       <div class="shell-out"></div>
       <script type="application/json" class="shell-scenario">{...}</script>
     </div>
   ============================================================ */
(function () {
  'use strict';

  const HOME = ['home', 'user'];

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function deep(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---------- tokenizer (เคารพ "..." '...' และแยก | > >>) ---------- */
  function tokenize(line) {
    const tokens = [];
    let cur = '', q = null, i = 0;
    const flush = () => { if (cur !== '' || q) { tokens.push(cur); cur = ''; } };
    while (i < line.length) {
      const ch = line[i];
      if (q) {
        if (ch === q) { q = null; } else { cur += ch; }
        i++; continue;
      }
      if (ch === '"' || ch === "'") { q = ch; i++; continue; }
      if (ch === '|') { flush(); tokens.push('|'); i++; continue; }
      if (ch === '>' && line[i + 1] === '>') { flush(); tokens.push('>>'); i += 2; continue; }
      if (ch === '>') { flush(); tokens.push('>'); i++; continue; }
      if (/\s/.test(ch)) { flush(); i++; continue; }
      cur += ch; i++;
    }
    flush();
    return tokens;
  }

  /* ---------- Filesystem ---------- */
  function makeFS(start) {
    const root = { t: 'd', c: { home: { t: 'd', c: { user: { t: 'd', c: deep(start || {}) } } } } };
    return root;
  }
  function norm(segs) {
    const out = [];
    for (const s of segs) {
      if (s === '' || s === '.') continue;
      if (s === '..') { if (out.length) out.pop(); }
      else out.push(s);
    }
    return out;
  }
  function resolve(cwd, arg) {
    if (arg == null || arg === '') return cwd.slice();
    if (arg === '~') return HOME.slice();
    if (arg.startsWith('~/')) return norm(HOME.concat(arg.slice(2).split('/')));
    if (arg.startsWith('/')) return norm(arg.split('/'));
    return norm(cwd.concat(arg.split('/')));
  }
  function getNode(root, segs) {
    let n = root;
    for (const s of segs) { if (!n || n.t !== 'd' || !(s in n.c)) return null; n = n.c[s]; }
    return n;
  }

  /* ---------- Shell state ---------- */
  function Shell(start) {
    this.root = makeFS(start);
    this.cwd = HOME.slice();
  }
  Shell.prototype.pathStr = function (segs) { return '/' + segs.join('/'); };
  Shell.prototype.prompt = function () { return 'user@learnweb:' + (this.cwd.length === HOME.length && this.cwd.join('/') === HOME.join('/') ? '~' : this.pathStr(this.cwd)) + '$ '; };

  /* อ่านไฟล์/ stdin เป็น array of lines */
  Shell.prototype.readLines = function (arg, stdin) {
    if (arg == null) return stdin;
    const n = getNode(this.root, resolve(this.cwd, arg));
    if (!n) return { err: 'cat: ' + arg + ': ไม่มีไฟล์นี้' };
    if (n.t !== 'f') return { err: 'cat: ' + arg + ': ไม่ใช่ไฟล์' };
    return n.x.split('\n');
  };

  /* ---------- คำสั่งเดี่ยว คืน {out:[], err:[]} ---------- */
  Shell.prototype.exec = function (name, args, stdin) {
    const O = (a) => ({ out: a, err: [] });
    const E = (a) => ({ out: [], err: a });
    switch (name) {
      case '': return O([]);
      case 'help': return O([
        'คำสั่งจำลอง: pwd ls cd mkdir touch cat echo rm mv cp tree grep wc clear',
        'รองรับ: pipe (|)  และ  redirect (>  >>)  และ  "ข้อความมีช่องว่าง"',
        'ลอง: help, หรือพิมพ์ ls แล้วดูภารกิจทางขวา',
      ]);
      case 'clear': return { clear: true };
      case 'pwd': return O([this.pathStr(this.cwd)]);
      case 'whoami': return O(['user']);
      case 'hostname': return O(['learnweb']);
      case 'ls': {
        const arg = args[0];
        const segs = resolve(this.cwd, arg);
        const n = getNode(this.root, segs);
        if (!n) return E(['ls: ไม่สามารถเข้าถึง \'' + (arg || '') + '\': ไม่มีไฟล์หรือไดเรกทอรี']);
        if (n.t === 'f') return O([segs[segs.length - 1] || arg]);
        const names = Object.keys(n.c).sort();
        return O(names.map((nm) => n.c[nm].t === 'd' ? nm + '/' : nm));
      }
      case 'cd': {
        const arg = args[0];
        const segs = resolve(this.cwd, arg);
        const n = getNode(this.root, segs);
        if (!n) return E(['cd: ' + (arg || '') + ': ไม่มีไดเรกทอรีนี้']);
        if (n.t !== 'd') return E(['cd: ' + arg + ': ไม่ใช่ไดเรกทอรี']);
        this.cwd = segs; return O([]);
      }
      case 'mkdir': {
        const recursive = args[0] === '-p';
        const path = recursive ? args[1] : args[0];
        if (!path) return E(['mkdir: ต้องระบุชื่อไดเรกทอรี']);
        const segs = resolve(this.cwd, path);
        if (recursive) {
          let n = this.root;
          for (const s of segs) { if (!(s in n.c)) n.c[s] = { t: 'd', c: {} }; n = n.c[s]; if (n.t !== 'd') return E(['mkdir: ' + path + ': มีไฟล์ชื่อนี้อยู่แล้ว']); }
          return O([]);
        }
        const parent = getNode(this.root, segs.slice(0, -1));
        const name = segs[segs.length - 1];
        if (!parent || parent.t !== 'd') return E(['mkdir: ไม่สามารถสร้าง \'' + path + '\': ไม่มีไดเรกทอรีแม่']);
        if (name in parent.c) return E(['mkdir: ไม่สามารถสร้าง \'' + path + '\': มีอยู่แล้ว']);
        parent.c[name] = { t: 'd', c: {} }; return O([]);
      }
      case 'touch': {
        if (!args[0]) return E(['touch: ต้องระบุชื่อไฟล์']);
        const segs = resolve(this.cwd, args[0]);
        const parent = getNode(this.root, segs.slice(0, -1));
        const name = segs[segs.length - 1];
        if (!parent || parent.t !== 'd') return E(['touch: ไม่สามารถสร้าง \'' + args[0] + '\'']);
        if (!(name in parent.c)) parent.c[name] = { t: 'f', x: '' };
        return O([]);
      }
      case 'cat': {
        if (args.length === 0) return O(stdin || []);
        const all = [];
        for (const a of args) { const r = this.readLines(a, stdin); if (r.err) return E([r.err]); all.push(...r); }
        return O(all);
      }
      case 'echo': return O([args.join(' ')]);
      case 'rm': {
        const rec = args[0] === '-r' || args[0] === '-rf';
        const path = rec ? args[1] : args[0];
        if (!path) return E(['rm: ต้องระบุเป้าหมาย']);
        const segs = resolve(this.cwd, path);
        const parent = getNode(this.root, segs.slice(0, -1));
        const name = segs[segs.length - 1];
        if (!parent || !(name in parent.c)) return E(['rm: ไม่สามารถลบ \'' + path + '\': ไม่มีไฟล์นี้']);
        if (parent.c[name].t === 'd' && !rec) return E(['rm: ไม่สามารถลบ \'' + path + '\': เป็นไดเรกทอรี (ใช้ rm -r)']);
        delete parent.c[name]; return O([]);
      }
      case 'cp': case 'mv': {
        const a = args[0], b = args[1];
        if (!a || !b) return E([name + ': ต้องระบุต้นทางและปลายทาง']);
        const srcSegs = resolve(this.cwd, a);
        const src = getNode(this.root, srcSegs);
        if (!src) return E([name + ': ไม่มี \'' + a + '\'']);
        let dstSegs = resolve(this.cwd, b);
        let dstParent = getNode(this.root, dstSegs.slice(0, -1));
        let dstName = dstSegs[dstSegs.length - 1];
        // ถ้าปลายทางเป็น dir ที่มีอยู่ → วางข้างใน
        const dstNode = getNode(this.root, dstSegs);
        if (dstNode && dstNode.t === 'd') { dstParent = dstNode; dstName = srcSegs[srcSegs.length - 1]; }
        if (!dstParent || dstParent.t !== 'd') return E([name + ': ปลายทางไม่ถูกต้อง']);
        dstParent.c[dstName] = deep(src);
        if (name === 'mv') { const sp = getNode(this.root, srcSegs.slice(0, -1)); delete sp.c[srcSegs[srcSegs.length - 1]]; }
        return O([]);
      }
      case 'tree': {
        const segs = resolve(this.cwd, args[0]);
        const n = getNode(this.root, segs);
        if (!n || n.t !== 'd') return E(['tree: ' + (args[0] || '.') + ': ไม่ใช่ไดเรกทอรี']);
        const lines = [];
        (function walk(node, prefix) {
          const keys = Object.keys(node.c).sort();
          keys.forEach((k, i) => {
            const last = i === keys.length - 1;
            const child = node.c[k];
            lines.push(prefix + (last ? '└── ' : '├── ') + k + (child.t === 'd' ? '/' : ''));
            if (child.t === 'd') walk(child, prefix + (last ? '    ' : '│   '));
          });
        })(n, '');
        return O([this.pathStr(segs)].concat(lines));
      }
      case 'grep': {
        // grep [pattern] [file]  หรือรับ stdin จาก pipe
        let pattern = args[0], file = args[1];
        if (pattern == null) return E(['grep: ต้องระบุ pattern']);
        let lines;
        if (file) { const r = this.readLines(file, null); if (r.err) return E([r.err]); lines = r; }
        else lines = stdin || [];
        let re;
        try { re = new RegExp(pattern); } catch (e) { re = null; }
        const out = lines.filter((l) => re ? re.test(l) : l.includes(pattern));
        return O(out);
      }
      case 'wc': {
        let lines;
        const wantL = args[0] === '-l';
        const file = args[args.length - (wantL ? 1 : 0)] === '-l' ? null : args[0];
        if (args.includes('-l') && args.filter((x) => x !== '-l').length === 0) lines = stdin || [];
        else if (file && file !== '-l') { const r = this.readLines(file, null); if (r.err) return E([r.err]); lines = r; }
        else lines = stdin || [];
        return O([wantL ? String(lines.length) : String(lines.length) + '  ' + lines.join(' ').split(/\s+/).filter(Boolean).length]);
      }
      default: return E([name + ': ไม่พบคำสั่ง (พิมพ์ help ดูคำสั่งทั้งหมด)']);
    }
  };

  /* ---------- รัน pipeline (|, >, >>) ---------- */
  Shell.prototype.runLine = function (line) {
    const tokens = tokenize(line);
    if (tokens.length === 0) return { lines: [], clear: false };
    // แยก redirect จากท้าย
    let redir = null, redirFile = null;
    const last = tokens[tokens.length - 1], prev = tokens[tokens.length - 2];
    if (last != null && !['|', '>', '>>'].includes(last) && (prev === '>' || prev === '>>')) {
      redir = prev; redirFile = last; tokens.splice(tokens.length - 2, 2);
    }
    // แยก stage ด้วย |
    const stages = [[]];
    for (const t of tokens) { if (t === '|') stages.push([]); else stages[stages.length - 1].push(t); }

    let stdin = null;
    let finalOut = [];
    let errs = [];
    let clear = false;
    for (const st of stages) {
      if (st.length === 0) continue;
      const name = st[0], args = st.slice(1);
      const res = this.exec(name, args, stdin);
      if (res.clear) { clear = true; }
      if (res.err && res.err.length) errs.push(...res.err);
      stdin = res.out || [];
      finalOut = res.out || [];
    }
    // redirect
    if (redir && redirFile) {
      const segs = resolve(this.cwd, redirFile);
      const parent = getNode(this.root, segs.slice(0, -1));
      const nm = segs[segs.length - 1];
      if (parent && parent.t === 'd') {
        const content = finalOut.join('\n');
        if (redir === '>') parent.c[nm] = { t: 'f', x: content };
        else { const old = (parent.c[nm] && parent.c[nm].t === 'f') ? parent.c[nm].x : ''; parent.c[nm] = { t: 'f', x: old + (old ? '\n' : '') + content }; }
        finalOut = [];
      } else {
        errs.push('bash: ' + redirFile + ': ไม่สามารถเขียนไฟล์ได้');
      }
    }
    return { lines: finalOut, errs: errs, clear: clear };
  };

  /* ---------- ตรวจภารกิจ ---------- */
  function makeCheck(shell) {
    return function (spec) {
      const i = spec.indexOf(':');
      const type = spec.slice(0, i), rest = spec.slice(i + 1);
      // ทุก path ใน spec เทียบจาก home (~) เสมอ — ไม่ขึ้นกับ cwd ปัจจุบัน
      if (type === 'cwd') return shell.cwd.join('/') === resolve(HOME, rest).join('/');
      const parts = rest.split(':');
      const n = getNode(shell.root, resolve(HOME, parts[0]));
      if (type === 'exists') return !!n;
      if (type === 'isdir') return !!(n && n.t === 'd');
      if (type === 'isfile') return !!(n && n.t === 'f');
      if (type === 'contains') return !!(n && n.t === 'f' && n.x.includes(parts.slice(1).join(':')));
      return false;
    };
  }

  /* ---------- สร้าง UI ---------- */
  function initLab(lab) {
    const textarea = lab.querySelector('.shell-code');
    const out = lab.querySelector('.shell-out');
    const btnRun = lab.querySelector('.shell-run');
    const btnReset = lab.querySelector('.shell-reset');
    const btnSolution = lab.querySelector('.shell-solution');
    const solutionSrc = lab.querySelector('.shell-solution-src');
    if (!textarea || !out) return;

    let scenario = { start: {}, tasks: [], intro: '' };
    const dataEl = lab.querySelector('.shell-scenario');
    if (dataEl) { try { scenario = JSON.parse(dataEl.textContent); } catch (e) {} }

    const starter = textarea.value;
    let shell, check;

    out.innerHTML =
      '<div class="term-window">' +
      '<div class="term-bar"><span class="dot dot-r"></span><span class="dot dot-y"></span><span class="dot dot-g"></span>' +
      '<span class="term-title">🖥️ bash — ~/</span></div>' +
      '<pre class="term-out shell-history"></pre>' +
      '<div class="term-input-row"><span class="term-prompt"></span>' +
      '<input class="term-in shell-in" spellcheck="false" autocomplete="off" aria-label="พิมพ์คำสั่ง shell"></div></div>';
    const history = out.querySelector('.shell-history');
    const input = out.querySelector('.shell-in');
    const promptEl = out.querySelector('.term-prompt');

    const tasksPanel = document.createElement('div');
    tasksPanel.className = 'term-tasks';
    tasksPanel.innerHTML = '<h4>📋 ภารกิจ</h4><ul></ul><div class="all-done">🎉 ภารกิจสำเร็จทั้งหมด! คุณใช้ terminal เป็นแล้ว</div>';
    const taskList = tasksPanel.querySelector('ul');
    const allDone = tasksPanel.querySelector('.all-done');
    (scenario.tasks || []).forEach((t) => {
      const li = document.createElement('li');
      li.innerHTML = '<span class="tick">✓</span><span>' + esc(t.desc) + '</span>';
      taskList.appendChild(li);
    });
    out.parentNode.insertBefore(tasksPanel, out.nextSibling);

    function print(text, cls) {
      const span = document.createElement('span');
      if (cls) span.className = 't-' + cls;
      span.textContent = text + '\n';
      history.appendChild(span);
      history.scrollTop = history.scrollHeight;
    }
    function updatePrompt() { promptEl.textContent = shell.prompt(); }
    function checkTasks() {
      let done = 0;
      const items = taskList.querySelectorAll('li');
      (scenario.tasks || []).forEach((t, i) => {
        if (items[i].classList.contains('done') || check(t.check)) items[i].classList.add('done');
        if (items[i].classList.contains('done')) done++;
      });
      allDone.classList.toggle('show', done === (scenario.tasks || []).length && done > 0);
    }
    function runOne(line) {
      print(shell.prompt() + line, 'cmd');
      const res = shell.runLine(line);
      if (res.clear) { history.innerHTML = ''; updatePrompt(); return; }
      (res.lines || []).forEach((l) => print(l, ''));
      (res.errs || []).forEach((l) => print(l, 'err'));
      updatePrompt();
      checkTasks();
    }
    function runScript() {
      history.innerHTML = '';
      print(scenario.intro || 'พิมพ์ help เพื่อดูคำสั่ง • หรือพิมพ์ทีละคำสั่งในช่องด้านล่าง', 'dim');
      const lines = textarea.value.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
      lines.forEach((l) => runOne(l));
      input.focus();
    }
    function boot() {
      shell = new Shell(scenario.start);
      check = makeCheck(shell);
      taskList.querySelectorAll('li').forEach((li) => li.classList.remove('done'));
      allDone.classList.remove('show');
      updatePrompt();
      runScript();
    }

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { const v = input.value; input.value = ''; if (v.trim()) runOne(v.trim()); }
    });
    if (btnRun) btnRun.addEventListener('click', runScript);
    if (btnReset) btnReset.addEventListener('click', () => { textarea.value = starter; boot(); });
    if (btnSolution) {
      if (solutionSrc) {
        btnSolution.addEventListener('click', () => {
          textarea.value = solutionSrc.textContent.replace(/^\n/, '');
          boot();
          const old = btnSolution.textContent; btnSolution.textContent = 'โหลดเฉลยแล้ว ✓'; setTimeout(() => (btnSolution.textContent = old), 1500);
        });
      } else btnSolution.remove();
    }
    boot();
  }

  document.querySelectorAll('.shell-lab').forEach(initLab);
})();
