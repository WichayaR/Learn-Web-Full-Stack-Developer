/* ============================================================
   main.js — สคริปต์กลางของเว็บ
   ธีมสว่าง/มืด • เมนูมือถือ • scroll reveal • scrollspy
   แถบความคืบหน้า • ปุ่มคัดลอกโค้ด • syntax highlight • hero typing
   ============================================================ */
(function () {
  'use strict';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1) ธีมสว่าง/มืด ----------
     ค่าธีมถูกตั้งไว้แล้วโดย bootstrap อินไลน์ใน <head> (กันจอกระพริบ)
     ตรงนี้แค่ผูกปุ่มสลับ */
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    const syncSwitch = () =>
      themeBtn.setAttribute('aria-checked', String(root.dataset.theme === 'dark'));
    syncSwitch();
    themeBtn.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      localStorage.setItem('learnweb-theme', next);
      syncSwitch();
    });
  }

  /* ---------- 2) Drawer นำทาง (สร้างจากข้อมูลจุดเดียว — เพิ่ม/ลดคอร์สแก้ที่นี่ที่เดียว) ----------
     แถบบนเหลือแค่ โลโก้ + CTA + ธีม + ☰ ; รายการทั้งหมดอยู่ใน drawer ซ้ายที่เลื่อนเข้า
     มี accordion กลุ่ม, active ตามหน้า, ปิดด้วย backdrop / ESC / คลิกลิงก์ */
  const NAV_GROUPS = [
    { name: 'Frontend', gc: '#2965f1', items: [
      { nav: 'html', href: 'html-course.html', ico: '&lt;/&gt;', ic: '#e44d26', name: 'HTML', meta: 'โครงสร้าง • 10 บท' },
      { nav: 'css', href: 'css-course.html', ico: '{ }', ic: '#2965f1', name: 'CSS', meta: 'จัดสไตล์ • 11 บท' },
      { nav: 'js', href: 'js-course.html', ico: 'JS', ic: '#caa212', name: 'JavaScript', meta: 'เขียนโปรแกรม • 13 บท' },
      { nav: 'react', href: 'react-course.html', ico: '⚛️', ic: '#0891b2', name: 'React', meta: 'UI & MERN • 10 บท' },
    ] },
    { name: 'Backend & Data', gc: '#059669', items: [
      { nav: 'node', href: 'node-course.html', ico: '🟢', ic: '#4f8a3d', name: 'Node.js', meta: 'เซิร์ฟเวอร์ • 8 บท' },
      { nav: 'sql', href: 'sql-course.html', ico: '🗄️', ic: '#059669', name: 'SQL & Database', meta: 'ฐานข้อมูล • 9 บท' },
      { nav: 'mongo', href: 'mongo-course.html', ico: '🍃', ic: '#16a34a', name: 'MongoDB', meta: 'NoSQL • 8 บท' },
    ] },
    { name: 'Modern Stack', gc: '#3178c6', items: [
      { nav: 'ts', href: 'ts-course.html', ico: '📘', ic: '#3178c6', name: 'TypeScript', meta: 'มี type • 8 บท' },
      { nav: 'tailwind', href: 'tailwind-course.html', ico: '🎨', ic: '#06b6d4', name: 'TailwindCSS', meta: 'utility CSS • 7 บท' },
      { nav: 'next', href: 'next-course.html', ico: '▲', ic: '#7c8493', name: 'Next.js', meta: 'full-stack • 8 บท' },
    ] },
    { name: 'Security & AI', gc: '#7c3aed', items: [
      { nav: 'auth', href: 'auth-course.html', ico: '🔒', ic: '#dc2626', name: 'Auth & Security', meta: 'ล็อกอิน/ช่องโหว่ • 8 บท' },
      { nav: 'ai', href: 'ai-course.html', ico: '🤖', ic: '#7c3aed', name: 'AI & Protocols', meta: 'LLM/MCP • 8 บท' },
    ] },
    { name: 'พื้นฐาน & เครื่องมือ', gc: '#64748b', items: [
      { nav: 'cs', href: 'cs-course.html', ico: '💻', ic: '#0e9384', name: 'คอมพิวเตอร์ & อินเทอร์เน็ต', meta: 'พื้นฐาน • 7 บท' },
      { nav: 'shell', href: 'terminal-course.html', ico: '⌨️', ic: '#64748b', name: 'Terminal & File System', meta: 'คำสั่ง/ไฟล์ • 6 บท' },
      { nav: 'git', href: 'git-course.html', ico: '🔀', ic: '#f05033', name: 'Git & GitHub', meta: 'มืออาชีพ • 8 บท' },
      { nav: 'design', href: 'system-course.html', ico: '🧠', ic: '#6366f1', name: 'System & Business Design', meta: 'ER/BMC • 6 บท' },
    ] },
  ];
  const NAV_SINGLES = [
    { nav: 'projects', href: 'projects.html', ico: '🛠️', name: 'โปรเจกต์', meta: 'เวิร์กชอป 7 ชิ้น' },
    { nav: 'resources', href: 'resources.html', ico: '📚', name: 'แหล่งเรียนรู้', meta: 'เรียนต่อให้สุดทาง' },
    { nav: 'assessment', href: 'assessment.html', ico: '✅', name: 'แบบทดสอบ', meta: '80 ข้อ 8 วิชา' },
  ];

  const page = document.body.dataset.page;
  const menuBtn = document.getElementById('menu-toggle');

  if (menuBtn) {
    const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

    const backdrop = mk('div', 'drawer-backdrop');
    const drawer = mk('aside', 'drawer');
    drawer.setAttribute('aria-label', 'เมนูนำทาง');

    /* หัว drawer: โลโก้ + ปุ่มปิด */
    const head = mk('div', 'drawer-head');
    const brand = mk('a', 'brand', '<span class="brand-mark">&lt;/&gt;</span><span>LearnWeb</span>');
    brand.href = 'index.html';
    const closeBtn = mk('button', 'drawer-close', '✕');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'ปิดเมนู');
    head.append(brand, closeBtn);

    /* ตัว drawer: กลุ่ม accordion + ลิงก์เดี่ยว */
    const body = mk('div', 'drawer-body');

    function makeItem(it) {
      const a = mk('a', 'nav-item');
      a.href = it.href;
      a.dataset.nav = it.nav;
      if (it.ic) a.style.setProperty('--ic', it.ic);
      const ico = mk('span', 'ni-ico', it.ico);
      const txt = mk('span', 'ni-txt');
      txt.append(mk('span', 'ni-name', it.name), mk('span', 'ni-meta', it.meta));
      a.append(ico, txt);
      if (it.nav === page) a.classList.add('active');
      return a;
    }

    NAV_GROUPS.forEach((g) => {
      const group = mk('div', 'nav-group');
      const btn = mk('button', 'nav-group-btn');
      btn.type = 'button';
      btn.style.setProperty('--gc', g.gc);
      btn.setAttribute('aria-expanded', 'false');
      btn.append(mk('span', 'g-dot'), mk('span', 'g-name', g.name), mk('span', 'g-chev', '▸'));
      const listWrap = mk('div', 'nav-group-list');
      const listInner = mk('div');
      let hasActive = false;
      g.items.forEach((it) => {
        const item = makeItem(it);
        if (item.classList.contains('active')) hasActive = true;
        listInner.appendChild(item);
      });
      listWrap.appendChild(listInner);
      group.append(btn, listWrap);
      if (hasActive) { group.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
      btn.addEventListener('click', () => {
        const open = group.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(open));
      });
      body.appendChild(group);
    });

    const singles = mk('div', 'drawer-links');
    NAV_SINGLES.forEach((it) => singles.appendChild(makeItem(it)));
    body.appendChild(singles);

    drawer.append(head, body);
    document.body.append(backdrop, drawer);

    /* เปิด/ปิด */
    function openDrawer() {
      drawer.classList.add('open');
      backdrop.classList.add('open');
      document.body.classList.add('drawer-open');
      menuBtn.setAttribute('aria-expanded', 'true');
      menuBtn.textContent = '✕';
    }
    function closeDrawer() {
      drawer.classList.remove('open');
      backdrop.classList.remove('open');
      document.body.classList.remove('drawer-open');
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.textContent = '☰';
    }
    menuBtn.addEventListener('click', () =>
      drawer.classList.contains('open') ? closeDrawer() : openDrawer()
    );
    closeBtn.addEventListener('click', closeDrawer);
    backdrop.addEventListener('click', closeDrawer);
    drawer.addEventListener('click', (e) => { if (e.target.closest('a')) closeDrawer(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
  }

  /* ---------- 4) Scroll reveal ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('in');
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  /* ---------- 5) Scrollspy สำหรับสารบัญบทเรียน ---------- */
  const tocLinks = document.querySelectorAll('.toc a[href^="#"]');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const secToLink = new Map();
    tocLinks.forEach((a) => {
      const sec = document.getElementById(a.getAttribute('href').slice(1));
      if (sec) secToLink.set(sec, a);
    });
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            tocLinks.forEach((a) => a.classList.remove('active'));
            const link = secToLink.get(en.target);
            if (link) link.classList.add('active');
          }
        });
      },
      { rootMargin: '-25% 0px -65% 0px' }
    );
    secToLink.forEach((_, sec) => spy.observe(sec));
  }

  /* ---------- 6) แถบความคืบหน้าการอ่าน + ปุ่มกลับด้านบน ---------- */
  const progressBar = document.getElementById('read-progress');
  const toTop = document.getElementById('to-top');
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progressBar && max > 0) {
        progressBar.style.width = (window.scrollY / max) * 100 + '%';
      }
      if (toTop) toTop.classList.toggle('show', window.scrollY > 500);
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (toTop) {
    toTop.addEventListener('click', () =>
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
    );
  }

  /* ---------- 7) ปุ่มคัดลอกโค้ด ---------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    // สำรอง: ใช้ textarea ชั่วคราว (กรณียูสเซอร์ไม่อนุญาต clipboard)
    return new Promise((resolve, reject) => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        resolve();
      } catch (err) {
        reject(err);
      } finally {
        ta.remove();
      }
    });
  }
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const block = btn.closest('.code-block');
      const pre = block && block.querySelector('pre');
      if (!pre) return;
      copyText(pre.innerText)
        .then(() => {
          btn.textContent = 'คัดลอกแล้ว ✓';
          btn.classList.add('copied');
          setTimeout(() => {
            btn.textContent = 'คัดลอก';
            btn.classList.remove('copied');
          }, 1600);
        })
        .catch(() => {
          btn.textContent = 'ไม่สำเร็จ';
          setTimeout(() => (btn.textContent = 'คัดลอก'), 1600);
        });
    });
  });

  /* ---------- 8) Syntax highlighter เบา ๆ ----------
     หนีบ HTML ก่อน แล้วค่อยห่อโทเค็นด้วย <span> ในรอบเดียว
     (regex ทางเลือกเรียงจาก "ต้องชนก่อน" เช่น comment, string) */
  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  const span = (cls, text) => '<span class="tk-' + cls + '">' + text + '</span>';

  function hlHTML(src) {
    return src.replace(
      /(&lt;!--[\s\S]*?--&gt;)|("[^"]*")|(&lt;\/?[a-zA-Z][\w-]*|\/?&gt;)|([a-zA-Z-]+)(=)/g,
      (m, com, str, tag, attr, eq) => {
        if (com) return span('com', com);
        if (str) return span('str', str);
        if (tag) return span('tag', tag);
        if (attr) return span('attr', attr) + eq;
        return m;
      }
    );
  }
  function hlCSS(src) {
    return src.replace(
      /(\/\*[\s\S]*?\*\/)|("[^"]*"|'[^']*')|(@[\w-]+)|(#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw|vmin|vmax|s|ms|deg|fr|ch)?\b)|((?:^|[;{\s])[a-zA-Z-]+)(?=\s*:)|([.#][\w-]+)/g,
      (m, com, str, at, num, prop, sel) => {
        if (com) return span('com', com);
        if (str) return span('str', str);
        if (at) return span('kw', at);
        if (num) return span('num', num);
        if (prop) return span('prop', prop);
        if (sel) return span('sel', sel);
        return m;
      }
    );
  }
  function hlJS(src) {
    return src.replace(
      /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:[^`\\]|\\.)*`|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|\b(const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|typeof|instanceof|class|extends|this|of|in|try|catch|finally|throw|default|async|await|import|export|from|true|false|null|undefined)\b|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_$][\w$]*(?=\s*\())/g,
      (m, com, str, kw, num, fn) => {
        if (com) return span('com', com);
        if (str) return span('str', str);
        if (kw) return span('kw', kw);
        if (num) return span('num', num);
        if (fn) return span('fn', fn);
        return m;
      }
    );
  }
  function hlSQL(src) {
    return src.replace(
      /(--[^\n]*)|('(?:[^'\\\n]|\\.)*')|(\b\d+(?:\.\d+)?\b)|(\b(?:SELECT|FROM|WHERE|ORDER\s+BY|GROUP\s+BY|HAVING|LEFT(?:\s+OUTER)?\s+JOIN|RIGHT(?:\s+OUTER)?\s+JOIN|INNER\s+JOIN|FULL(?:\s+OUTER)?\s+JOIN|CROSS\s+JOIN|JOIN|ON|AS|AND|OR|NOT|IN|LIKE|BETWEEN|IS\s+NOT\s+NULL|IS\s+NULL|NULL|INSERT\s+INTO|VALUES|UPDATE|SET|DELETE\s+FROM|DELETE|CREATE\s+TABLE|DROP\s+TABLE|ALTER\s+TABLE|PRIMARY\s+KEY|FOREIGN\s+KEY|REFERENCES|NOT\s+NULL|DEFAULT|INTEGER|TEXT|REAL|DATE|VARCHAR|COUNT|SUM|AVG|MIN|MAX|ASC|DESC|LIMIT|OFFSET|DISTINCT|UNION|CASE|WHEN|THEN|ELSE|END|EXISTS|ROUND|TRUE|FALSE)\b)/gi,
      (m, com, str, num, kw) => {
        if (com) return span('com', com);
        if (str) return span('str', str);
        if (num) return span('num', num);
        if (kw) return span('kw', kw);
        return m;
      }
    );
  }
  function hlTS(src) {
    return src.replace(
      /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:[^`\\]|\\.)*`|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|\b(const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|typeof|instanceof|class|extends|this|of|in|try|catch|finally|throw|default|async|await|import|export|from|interface|type|enum|as|keyof|readonly|namespace|declare|implements|abstract|public|private|protected|static|void|never|unknown|any|bigint|symbol|number|string|boolean|object|super|yield|true|false|null|undefined)\b|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_$][\w$]*(?=\s*\())/g,
      (m, com, str, kw, num, fn) => {
        if (com) return span('com', com);
        if (str) return span('str', str);
        if (kw) return span('kw', kw);
        if (num) return span('num', num);
        if (fn) return span('fn', fn);
        return m;
      }
    );
  }
  function hlBash(src) {
    return src.replace(
      /(#[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|((?:^|\s)(?:-{1,2})[A-Za-z][\w.-]*)|\b(npm|npx|pnpm|yarn|node|git|vercel|cd|ls|pwd|mkdir|rm|mv|cp|cat|echo|export|source|sudo|curl|chmod|grep|touch)\b/g,
      (m, com, str, flag, cmd) => {
        if (com) return span('com', com);
        if (str) return span('str', str);
        if (flag) return span('attr', flag);
        if (cmd) return span('fn', cmd);
        return m;
      }
    );
  }
  function hlJSON(src) {
    return src.replace(
      /("(?:[^"\\]|\\.)*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
      (m, str, colon, bool, num) => {
        if (str) return colon ? span('prop', str) + colon : span('str', str);
        if (bool) return span('kw', bool);
        if (num) return span('num', num);
        return m;
      }
    );
  }
  const highlighters = { html: hlHTML, css: hlCSS, js: hlJS, ts: hlTS, tsx: hlTS, bash: hlBash, json: hlJSON, sql: hlSQL };

  document.querySelectorAll('pre code[data-lang]').forEach((code) => {
    const lang = code.dataset.lang;
    const hl = highlighters[lang];
    if (hl) code.innerHTML = hl(esc(code.textContent));
  });

  /* ---------- 9) Hero: พิมพ์โค้ดให้ดูทีละตัว ---------- */
  const heroCode = document.getElementById('hero-code');
  if (heroCode) {
    const tabs = document.querySelectorAll('.editor-tab');
    const frame = document.getElementById('hero-preview-frame');
    const snippets = [
      {
        tab: 0,
        lang: 'html',
        code: '<h1>สวัสดี 🌏</h1>\n<p>นี่คือหน้าเว็บแรกของฉัน</p>\n<button>คลิกเลย!</button>',
        preview:
          '<div style="font-family:sans-serif;padding:14px">' +
          '<h1 style="font-size:20px;margin:0 0 6px;color:#1b2531">สวัสดี 🌏</h1>' +
          '<p style="margin:0 0 10px;color:#5b6b7d;font-size:13px">นี่คือหน้าเว็บแรกของฉัน</p>' +
          '<button style="background:#e44d26;color:#fff;border:none;border-radius:8px;padding:7px 16px;font-size:13px">คลิกเลย!</button></div>',
      },
      {
        tab: 1,
        lang: 'css',
        code: '.card {\n  padding: 14px;\n  border-radius: 12px;\n  background: #2965f1;\n  color: #fff;\n  font-family: sans-serif;\n}',
        preview:
          '<div style="padding:14px"><div style="padding:14px;border-radius:12px;background:#2965f1;color:#fff;font-family:sans-serif;font-size:13px">การ์ดใบนี้จัดสไตล์ด้วย CSS ล้วน ๆ ✨</div></div>',
      },
      {
        tab: 2,
        lang: 'js',
        code: 'function greet(name) {\n  return "ยินดีต้อนรับ " + name + "!";\n}\n\nconsole.log(greet("ผู้เรียน"));',
        preview:
          '<div style="font-family:sans-serif;padding:14px;font-size:13px;color:#1b2531">' +
          '<div style="background:#0d1322;color:#7fd6c2;font-family:monospace;border-radius:8px;padding:8px 10px;margin-bottom:8px">console: ยินดีต้อนรับ ผู้เรียน!</div>' +
          'JavaScript สั่งงานเบื้องหลังได้ทุกอย่าง ⚡</div>',
      },
    ];

    const hl = (lang, text) => highlighters[lang](esc(text));

    function setTab(i) {
      tabs.forEach((t, idx) => t.classList.toggle('active', idx === i));
    }

    function showSnippet(i, done) {
      const sn = snippets[i];
      setTab(sn.tab);
      if (frame) frame.srcdoc = sn.preview;
      if (reduceMotion) {
        heroCode.innerHTML = hl(sn.lang, sn.code);
        if (done) done();
        return;
      }
      let pos = 0;
      (function type() {
        pos++;
        const partial = sn.code.slice(0, pos);
        heroCode.innerHTML = hl(sn.lang, partial) + '<span class="cursor"></span>';
        if (pos < sn.code.length) {
          setTimeout(type, 22 + Math.random() * 26);
        } else if (done) {
          done();
        }
      })();
    }

    let i = 0;
    function loop() {
      showSnippet(i, () => {
        setTimeout(() => {
          i = (i + 1) % snippets.length;
          loop();
        }, 2600);
      });
    }
    loop();
  }

  /* ---------- 10) ปี พ.ศ. ใน footer ---------- */
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear() + 543;
})();
