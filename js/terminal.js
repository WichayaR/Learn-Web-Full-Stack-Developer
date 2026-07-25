/* ============================================================
   terminal.js — Git Terminal Simulator
   จำลองคำสั่ง git พื้นฐานให้ฝึกในเบราว์เซอร์:
   init, status, add, commit, log, branch, switch, merge,
   diff, restore, resolve + คำสั่งจำลอง: ls, cat, edit, clear
   สถานการณ์ฝึกกำหนดผ่าน <script type="application/json" class="sim-scenario">
   ============================================================ */
(function () {
  'use strict';

  /* ---------- ตัวจำลองสถานะ Git ---------- */
  class GitSim {
    constructor(startFiles) {
      this.startFiles = startFiles;
      this.reset();
    }
    reset() {
      this.inited = false;
      this.work = Object.assign({}, this.startFiles); // working directory
      this.staged = {};
      this.commits = [];                 // {id, msg, branch, snapshot}
      this.branches = {};                // ชื่อ → [ดัชนี commit]
      this.current = null;
      this.merged = new Set();
      this.conflicted = null;            // ไฟล์ที่ขัดแย้งค้างอยู่
      this.pendingMerge = null;          // { name, theirs } ระหว่างแก้ conflict
      this.flags = { ranLog: false, ranStatus: false, ranDiff: false, modified: new Set() };
    }
    randId() {
      return Math.random().toString(16).slice(2, 9);
    }
    snapshot() {
      const idxs = this.branches[this.current] || [];
      if (idxs.length === 0) return {};
      return this.commits[idxs[idxs.length - 1]].snapshot;
    }
    isClean() {
      const committed = this.snapshot();
      const stagedN = Object.keys(this.staged).length;
      const modified = Object.keys(this.work).some(
        (f) => this.work[f] !== committed[f] && !(f in this.staged)
      );
      const untracked = Object.keys(this.work).some(
        (f) => !(f in committed) && !(f in this.staged)
      );
      return stagedN === 0 && !modified && !untracked;
    }
    /* รันคำสั่ง 1 บรรทัด → คืนข้อความผลลัพธ์ (รองรับหลายบรรทัด) */
    run(line) {
      line = line.trim();
      if (!line) return '';
      if (line === 'clear') return { clear: true };
      if (line === 'help') {
        return [
          ['คำสั่งจำลอง:', 'hl'],
          ['  ls                      ดูไฟล์ในโฟลเดอร์', ''],
          ['  cat <ไฟล์>              ดูเนื้อหาไฟล์', ''],
          ['  edit <ไฟล์> <เนื้อหา>   สร้าง/แก้ไขไฟล์ (จำลองพิมพ์ใน editor)', ''],
          ['', ''],
          ['คำสั่ง Git:', 'hl'],
          ['  git init                สร้าง repository ใหม่', ''],
          ['  git status              ดูสถานะไฟล์', ''],
          ['  git add <ไฟล์|.>        ส่งไฟล์ขึ้น staging', ''],
          ['  git commit -m "ข้อความ"  บันทึก commit', ''],
          ['  git log                 ดูประวัติ commit', ''],
          ['  git branch [ชื่อ]       ดู/สร้าง branch', ''],
          ['  git switch <ชื่อ>       สลับ branch (-c = สร้างแล้วสลับ)', ''],
          ['  git merge <ชื่อ>        รวม branch เข้า branch ปัจจุบัน', ''],
          ['  git diff                ดูสิ่งที่แก้ไข', ''],
          ['  git restore <ไฟล์>      ทิ้งการแก้ไข', ''],
        ];
      }
      if (line === 'ls') {
        const committed = this.inited ? this.snapshot() : {};
        const names = Object.keys(this.work);
        if (names.length === 0) return [['(โฟลเดอร์ว่าง)', 'dim']];
        return names.map((f) => {
          let mark = '';
          if (this.inited) {
            if (f in this.staged) mark = '  (staged)';
            else if (!(f in committed)) mark = '  (untracked)';
            else if (this.work[f] !== committed[f]) mark = '  (modified)';
          }
          return [f + mark, f in this.staged ? 'ok' : mark ? 'hl' : ''];
        });
      }
      const parts = line.split(/\s+/);
      const cmd = parts[0];

      if (cmd === 'cat') {
        const f = parts[1];
        if (!f || !(f in this.work)) return [['cat: ' + (f || '') + ': ไม่มีไฟล์นี้', 'err']];
        return [[this.work[f], '']];
      }
      if (cmd === 'edit') {
        const f = parts[1];
        const content = line.slice(line.indexOf(f) + f.length).trim();
        if (!f || !content) return [['วิธีใช้: edit <ชื่อไฟล์> <เนื้อหา>', 'err']];
        const existed = f in this.work;
        this.work[f] = content;
        if (this.inited && this.work[f] !== this.snapshot()[f]) this.flags.modified.add(f);
        return [[(existed ? 'แก้ไข ' : 'สร้าง ') + f + ' แล้ว (ลอง git status ดูสิ)', 'ok']];
      }
      if (cmd !== 'git') {
        return [["คำสั่งไม่รู้จัก: '" + cmd + "' — พิมพ์ help เพื่อดูคำสั่งทั้งหมด", 'err']];
      }

      /* ---------- คำสั่ง git ---------- */
      const sub = parts[1];
      const needRepo = () => {
        if (!this.inited) {
          return [['fatal: not a git repository (หรือโฟลเดอร์พ่อแม่): .git', 'err'],
                  ['💡 เริ่มด้วยคำสั่ง git init ก่อน', 'dim']];
        }
        return null;
      };

      if (sub === 'init') {
        if (this.inited) return [['Reinitialized existing Git repository', 'dim']];
        this.inited = true;
        this.branches = { main: [] };
        this.current = 'main';
        return [['Initialized empty Git repository in ~/my-site/.git/', 'ok']];
      }

      const err = needRepo();
      if (err) return err;

      if (sub === 'status') {
        this.flags.ranStatus = true;
        const committed = this.snapshot();
        const out = [['On branch ' + this.current, '']];
        if (this.conflicted) {
          out.push(['Unmerged paths:', 'err'], ['        both modified:   ' + this.conflicted, 'err']);
          out.push(['💡 แก้ด้วย: git resolve ' + this.conflicted + ' แล้ว git commit', 'dim']);
        }
        const stagedKeys = Object.keys(this.staged);
        if (stagedKeys.length) {
          out.push(['Changes to be committed:', 'ok']);
          stagedKeys.forEach((f) =>
            out.push(['        ' + (f in committed ? 'modified:   ' : 'new file:   ') + f, 'ok'])
          );
        }
        const mod = Object.keys(this.work).filter(
          (f) => this.work[f] !== committed[f] && !(f in this.staged)
        );
        if (mod.length) {
          out.push(['Changes not staged for commit:', 'hl']);
          mod.forEach((f) => out.push(['        modified:   ' + f, 'hl']));
        }
        const untracked = Object.keys(this.work).filter(
          (f) => !(f in committed) && !(f in this.staged)
        );
        if (untracked.length) {
          out.push(['Untracked files:', 'err']);
          untracked.forEach((f) => out.push(['        ' + f, 'err']));
        }
        if (this.isClean() && !this.conflicted) out.push(['nothing to commit, working tree clean', 'dim']);
        return out;
      }

      if (sub === 'add') {
        const target = parts[2];
        if (!target) return [['วิธีใช้: git add <ชื่อไฟล์> หรือ git add .', 'err']];
        const committed = this.snapshot();
        const files = target === '.' || target === '*'
          ? Object.keys(this.work)
          : [target];
        const missing = files.filter((f) => !(f in this.work));
        if (missing.length) return [["fatal: pathspec '" + missing[0] + "' did not match any files", 'err']];
        files.forEach((f) => { this.staged[f] = this.work[f]; });
        return [['เพิ่ม ' + files.join(', ') + ' ขึ้น staging แล้ว', 'dim']];
      }

      if (sub === 'commit') {
        const m = line.match(/-m\s+["']?(.+?)["']?$/);
        if (!m) return [['fatal: ต้องมีข้อความ commit — git commit -m "ข้อความ"', 'err']];
        if (this.conflicted) {
          return [['fatal: ยังแก้ conflict ไม่เสร็จ — git resolve ' + this.conflicted + ' ก่อน', 'err']];
        }
        const stagedKeys = Object.keys(this.staged);
        if (stagedKeys.length === 0) {
          return [['nothing to commit, working tree clean', 'dim']];
        }
        let snap = Object.assign({}, this.snapshot(), this.staged);
        let msg = m[1];
        /* ถ้ากำลังจบ merge ที่เคย conflict ให้รวม snapshot ของอีกฝั่งด้วย */
        if (this.pendingMerge) {
          snap = Object.assign({}, this.snapshot(), this.pendingMerge.theirs, this.staged);
          msg = "Merge branch '" + this.pendingMerge.name + "'";
          this.merged.add(this.pendingMerge.name);
          this.pendingMerge = null;
        }
        const commit = { id: this.randId(), msg: msg, branch: this.current, snapshot: snap };
        this.commits.push(commit);
        this.branches[this.current].push(this.commits.length - 1);
        this.staged = {};
        const nFiles = stagedKeys.length;
        return [['[' + this.current + ' ' + commit.id + '] ' + commit.msg, ''],
                [' ' + nFiles + ' file' + (nFiles > 1 ? 's' : '') + ' changed', 'dim']];
      }

      if (sub === 'log') {
        this.flags.ranLog = true;
        const idxs = this.branches[this.current] || [];
        if (idxs.length === 0) return [['fatal: your current branch does not have any commits yet', 'err']];
        return idxs.slice().reverse().map((idx, i) => {
          const c = this.commits[idx];
          const head = i === 0 ? '(HEAD -> ' + this.current + ')' : '';
          return ['* ' + c.id + ' ' + head + '\n  ' + c.msg, i === 0 ? 'hl' : 'dim'];
        });
      }

      if (sub === 'branch') {
        const name = parts[2];
        if (!name) {
          return Object.keys(this.branches).map((b) => [
            (b === this.current ? '* ' : '  ') + b, b === this.current ? 'ok' : '',
          ]);
        }
        if (name in this.branches) return [["fatal: a branch named '" + name + "' already exists", 'err']];
        this.branches[name] = (this.branches[this.current] || []).slice();
        return [['สร้าง branch \'' + name + '\' แล้ว', 'dim']];
      }

      if (sub === 'switch' || sub === 'checkout') {
        let name = parts[2];
        const create = name === '-c' || name === '-b';
        if (create) name = parts[3];
        if (!name) return [['วิธีใช้: git switch <ชื่อ branch> (หรือ -c เพื่อสร้างใหม่)', 'err']];
        if (create) {
          if (name in this.branches) return [["fatal: branch '" + name + "' already exists", 'err']];
          this.branches[name] = (this.branches[this.current] || []).slice();
        } else if (!(name in this.branches)) {
          return [["fatal: invalid reference: " + name + ' (ยังไม่มี branch นี้)', 'err']];
        }
        if (!this.isClean()) {
          return [['error: คุณมีการแก้ไขค้างอยู่ — commit หรือ restore ให้เรียบร้อยก่อนสลับ branch', 'err']];
        }
        this.current = name;
        this.work = Object.assign({}, this.snapshot()); // สลับ snapshot ตาม branch
        this.staged = {};
        return [["Switched to " + (create ? 'a new ' : ' ') + "branch '" + name + "'", 'ok']];
      }

      if (sub === 'merge') {
        const name = parts[2];
        if (!name || !(name in this.branches)) return [['fatal: ไม่มี branch \'' + (name || '') + '\'', 'err']];
        if (name === this.current) return [['Already up to date (merge กับตัวเอง)', 'dim']];
        const mine = this.snapshot();
        const theirs = this.commits.length
          ? Object.assign({}, this.commits[(this.branches[name] || [])[this.branches[name].length - 1]].snapshot || {})
          : {};
        /* ตรวจ conflict: ไฟล์เดียวกันที่ทั้งสองฝั่งแก้ไม่เหมือนกัน */
        const conflictFile = Object.keys(theirs).find(
          (f) => f in mine && mine[f] !== theirs[f]
        );
        if (conflictFile) {
          this.conflicted = conflictFile;
          this.pendingMerge = { name: name, theirs: theirs };
          this.work[conflictFile] =
            '<<<<<<< HEAD\n' + mine[conflictFile] + '\n=======\n' + theirs[conflictFile] + '\n>>>>>>> ' + name;
          return [
            ['Auto-merging ' + conflictFile, ''],
            ['CONFLICT (content): Merge conflict in ' + conflictFile, 'err'],
            ['Automatic merge failed; fix the conflict and commit the result.', 'err'],
            ['💡 ในแบบจำลองนี้ แก้ด้วย: git resolve ' + conflictFile, 'dim'],
          ];
        }
        /* merge สำเร็จ (fast-forward แบบสร้าง merge commit ให้เห็นชัด) */
        const snap = Object.assign({}, mine, theirs);
        const commit = {
          id: this.randId(),
          msg: "Merge branch '" + name + "'",
          branch: this.current,
          snapshot: snap,
        };
        this.commits.push(commit);
        this.branches[this.current].push(this.commits.length - 1);
        this.merged.add(name);
        this.work = Object.assign({}, snap);
        const changed = Object.keys(theirs).filter((f) => theirs[f] !== mine[f]);
        return [
          ["Merge made by the 'ort' strategy.", 'ok'],
          changed.length ? [' ' + changed.join(', ') + ' — รวมเรียบร้อย', 'dim'] : ['Already up to date!', 'dim'],
        ];
      }

      if (sub === 'resolve') {
        const f = parts[2];
        if (!this.conflicted || !this.pendingMerge || f !== this.conflicted) {
          return [['ไม่มี conflict ของไฟล์นี้ค้างอยู่', 'dim']];
        }
        /* ในแบบจำลอง: รับเวอร์ชันของ branch ที่กำลัง merge เข้ามา */
        this.work[f] = this.pendingMerge.theirs[f] !== undefined ? this.pendingMerge.theirs[f] : this.work[f];
        this.staged[f] = this.work[f];
        this.conflicted = null;
        return [['แก้ conflict ใน ' + f + ' แล้ว (staged ไว้ให้แล้ว) — git commit เพื่อจบ merge', 'ok']];
      }

      if (sub === 'diff') {
        this.flags.ranDiff = true;
        const committed = this.snapshot();
        const mod = Object.keys(this.work).filter((f) => this.work[f] !== committed[f]);
        if (mod.length === 0) return [['(ไม่มีความแตกต่าง — เหมือน commit ล่าสุดทุกประการ)', 'dim']];
        const out = [];
        mod.forEach((f) => {
          out.push(['diff --git a/' + f + ' b/' + f, 'hl']);
          String(committed[f] || '').split('\n').forEach((l) => { if (l) out.push(['- ' + l, 'err']); });
          String(this.work[f]).split('\n').forEach((l) => { if (l) out.push(['+ ' + l, 'ok']); });
        });
        return out;
      }

      if (sub === 'restore') {
        const f = parts[2];
        const committed = this.snapshot();
        if (!f || !(f in committed)) return [["error: pathspec '" + (f || '') + "' did not match any file(s)", 'err']];
        this.work[f] = committed[f];
        delete this.staged[f];
        return [['คืนค่า ' + f + ' กลับเป็นเวอร์ชัน commit ล่าสุดแล้ว', 'dim']];
      }

      return [["git: '" + (sub || '') + "' เป็นคำสั่งที่ยังไม่ได้จำลอง — ลองดู help", 'err']];
    }
  }

  /* ---------- ตัวตรวจสอบภารกิจ ---------- */
  function makeEvaluator(sim) {
    return function evalCheck(check) {
      if (check === 'inited') return sim.inited;
      if (check === 'noChanges') return sim.inited && sim.isClean();
      if (check === 'stagedEmpty') return Object.keys(sim.staged).length === 0;
      if (check === 'ranLog') return sim.flags.ranLog;
      if (check === 'inspected') {
        return sim.flags.ranStatus || sim.flags.ranDiff || sim.flags.ranLog;
      }
      if (check.startsWith('commits>=')) {
        const n = Number(check.slice(9));
        return (sim.branches[sim.current] || []).length >= n;
      }
      if (check.startsWith('staged>=')) {
        const n = Number(check.slice(8));
        return Object.keys(sim.staged).length >= n;
      }
      if (check.startsWith('on:')) return sim.current === check.slice(3);
      if (check.startsWith('branch:')) return check.slice(7) in sim.branches;
      if (check.startsWith('merged:')) return sim.merged.has(check.slice(7));
      if (check.startsWith('modified:')) return sim.flags.modified.has(check.slice(9));
      if (check.startsWith('hasFile:')) {
        const f = check.slice(8);
        return f in sim.work || f in sim.snapshot();
      }
      if (check.startsWith('logHas:')) {
        const text = check.slice(7).toLowerCase();
        return (sim.branches[sim.current] || []).some((idx) =>
          sim.commits[idx].msg.toLowerCase().includes(text)
        );
      }
      return false;
    };
  }

  /* ---------- สร้าง UI ต่อหนึ่งสถานการณ์ ---------- */
  function initSimulator(root) {
    const dataEl = root.querySelector('.sim-scenario');
    if (!dataEl) return;
    let scenario;
    try {
      scenario = JSON.parse(dataEl.textContent);
    } catch (e) {
      return;
    }

    const sim = new GitSim(scenario.startFiles || {});
    const evaluate = makeEvaluator(sim);

    /* commit ตั้งต้น (ถ้ามี) */
    function applyPreCommits() {
      const pre = scenario.preCommits || [];
      if (pre.length === 0) return;
      sim.inited = true;
      sim.branches = { main: [] };
      sim.current = 'main';
      pre.forEach((pc) => {
        Object.keys(sim.work).forEach((f) => { sim.staged[f] = sim.work[f]; });
        sim.run('git commit -m "' + pc.msg + '"');
      });
    }

    /* DOM */
    root.innerHTML = '';
    const win = document.createElement('div');
    win.className = 'term-window';
    win.innerHTML =
      '<div class="term-bar"><span class="dot dot-r"></span><span class="dot dot-y"></span>' +
      '<span class="dot dot-g"></span><span class="term-title">🖥️ ' + scenario.title +
      ' — Git Terminal</span><button type="button" class="term-reset">↺ เริ่มใหม่</button></div>' +
      '<pre class="term-out" aria-live="polite"></pre>' +
      '<div class="term-input-row"><span class="term-prompt"></span>' +
      '<input class="term-in" spellcheck="false" autocomplete="off" aria-label="พิมพ์คำสั่ง Git"></div>';
    const out = win.querySelector('.term-out');
    const input = win.querySelector('.term-in');
    const prompt = win.querySelector('.term-prompt');

    const tasks = document.createElement('div');
    tasks.className = 'term-tasks';
    tasks.innerHTML = '<h4>📋 ภารกิจ</h4><ul></ul><div class="all-done">🎉 ภารกิจสำเร็จทั้งหมด! คุณใช้ Git เป็นแล้ว</div>';
    const taskList = tasks.querySelector('ul');
    const allDone = tasks.querySelector('.all-done');
    (scenario.tasks || []).forEach((t) => {
      const li = document.createElement('li');
      li.innerHTML = '<span class="tick">✓</span><span>' + t.desc + '</span>';
      taskList.appendChild(li);
    });

    const hint = document.createElement('p');
    hint.className = 'term-hint';
    hint.innerHTML = '💡 ' + (scenario.hint || 'พิมพ์ help เพื่อดูคำสั่งทั้งหมด');

    root.append(win, tasks, hint);

    function updatePrompt() {
      prompt.textContent = sim.inited ? '(' + sim.current + ') learnweb $' : 'learnweb $';
    }
    function print(lines, echoCmd) {
      if (echoCmd) {
        const cmdLine = document.createElement('span');
        cmdLine.className = 't-cmd';
        cmdLine.textContent = prompt.textContent + ' ' + echoCmd + '\n';
        out.appendChild(cmdLine);
      }
      (lines || []).forEach((pair) => {
        const [text, cls] = Array.isArray(pair) ? pair : [pair, ''];
        const span = document.createElement('span');
        if (cls) span.className = 't-' + cls;
        span.textContent = text + '\n';
        out.appendChild(span);
      });
      out.scrollTop = out.scrollHeight;
    }
    function checkTasks() {
      let doneCount = 0;
      const items = taskList.querySelectorAll('li');
      (scenario.tasks || []).forEach((t, i) => {
        if (items[i].classList.contains('done') || evaluate(t.check)) {
          items[i].classList.add('done');
        }
        if (items[i].classList.contains('done')) doneCount++;
      });
      allDone.classList.toggle('show', doneCount === (scenario.tasks || []).length && doneCount > 0);
    }

    function boot() {
      sim.reset();
      applyPreCommits();
      out.innerHTML = '';
      taskList.querySelectorAll('li').forEach((li) => li.classList.remove('done'));
      allDone.classList.remove('show');
      updatePrompt();
      print([
        [scenario.intro, ''],
        ['', ''],
        ["พิมพ์ 'help' เพื่อดูคำสั่งทั้งหมด • คำสั่งจริงเริ่มด้วย git", 'dim'],
      ]);
      checkTasks();
      input.focus();
    }

    const history = [];
    let histIdx = -1;
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (histIdx < history.length - 1) histIdx++;
        input.value = history[history.length - 1 - histIdx] || '';
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (histIdx > 0) { histIdx--; input.value = history[history.length - 1 - histIdx]; }
        else { histIdx = -1; input.value = ''; }
      } else if (e.key === 'Enter') {
        const line = input.value;
        input.value = '';
        histIdx = -1;
        if (!line.trim()) return;
        history.push(line);
        const result = sim.run(line);
        if (result && result.clear) { out.innerHTML = ''; updatePrompt(); return; }
        print(result, line);
        updatePrompt();
        checkTasks();
      }
    });

    win.querySelector('.term-reset').addEventListener('click', boot);
    boot();
  }

  document.querySelectorAll('.terminal-sim').forEach(initSimulator);
})();
