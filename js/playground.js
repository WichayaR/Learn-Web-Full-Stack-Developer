/* ============================================================
   playground.js — Lab เขียนโค้ดแล้วเห็นผลทันที
   รองรับ 3 โหมด:
     html  → แก้ HTML ทั้งไฟล์
     css   → แก้ CSS บนโครง HTML สำเร็จ (เก็บใน .lab-html-src)
     js    → แก้ JavaScript บนโครงสำเร็จ + แผง console จับ console.log
   โครงสร้างที่ใช้ในหน้า HTML:
     <div class="lab" data-mode="css">
       <textarea class="lab-code">โค้ดตั้งต้น</textarea>
       <script type="text/plain" class="lab-html-src">โครง HTML</script>   (css/js)
       <script type="text/plain" class="lab-solution-src">โค้ดเฉลย</script> (ถ้ามี)
     </div>
   ============================================================ */
(function () {
  'use strict';

  /* ฐานของเอกสารผลลัพธ์: ฟอนต์ไทยอ่านสบาย + ระยะขอบเล็กน้อย */
  const BASE_HEAD =
    '<!DOCTYPE html><html lang="th"><head><meta charset="UTF-8">' +
    '<style>body{font-family:"Segoe UI","Leelawadee UI",Tahoma,sans-serif;margin:14px;line-height:1.65;color:#1b2531}</style>';

  /* สคริปต์ที่ฝังในโหมด js: ดัก console.* แล้วส่งกลับมาแสดงที่แผง console */
  const CONSOLE_HOOK =
    '(function(){' +
    'function fmt(a){if(typeof a==="object"&&a!==null){try{return JSON.stringify(a)}catch(e){return String(a)}}return String(a)}' +
    '["log","info","warn","error"].forEach(function(m){var orig=console[m];console[m]=function(){' +
    'parent.postMessage({__lab:true,level:m,text:Array.prototype.map.call(arguments,fmt).join(" ")},"*");' +
    'orig.apply(console,arguments)}});' +
    'window.addEventListener("error",function(e){' +
    'parent.postMessage({__lab:true,level:"error",text:"⚠ "+e.message+" (บรรทัด "+e.lineno+")"},"*")});' +
    '})();';

  function buildDoc(mode, code, skeleton) {
    if (mode === 'tailwind') {
      // โหมด Tailwind: inject CDN เข้า head แล้วเรนเดอร์ HTML ที่มี utility classes
      const TW = '<scr' + 'ipt src="https://cdn.tailwindcss.com"></scr' + 'ipt>';
      if (/<\/head>/i.test(code)) return code.replace(/<\/head>/i, TW + '$&');
      return (
        BASE_HEAD + TW +
        '<style>body{font-family:"Segoe UI","Leelawadee UI",Tahoma,sans-serif;margin:14px;line-height:1.65;color:#1b2531}</style>' +
        '</head><body>' + code + '</body></html>'
      );
    }
    if (mode === 'html') return code;
    if (mode === 'css') {
      return BASE_HEAD + '<style>' + code + '</style></head><body>' + skeleton + '</body></html>';
    }
    // โหมด js
    return (
      BASE_HEAD +
      '</head><body>' +
      skeleton +
      '<script>' + CONSOLE_HOOK + '\n' + code + '\n</scr' + 'ipt></body></html>'
    );
  }

  function initLab(lab) {
    const mode = lab.dataset.mode || 'html';
    const textarea = lab.querySelector('.lab-code');
    const frame = lab.querySelector('.lab-preview-frame iframe');
    const consoleBox = lab.querySelector('.lab-console');
    const consoleLines = lab.querySelector('.con-lines');
    const btnRun = lab.querySelector('.lab-run');
    const btnReset = lab.querySelector('.lab-reset');
    const btnSolution = lab.querySelector('.lab-solution');
    const htmlSrc = lab.querySelector('.lab-html-src');
    const solutionSrc = lab.querySelector('.lab-solution-src');

    if (!textarea || !frame) return;

    const starter = textarea.value;
    const skeleton = htmlSrc ? htmlSrc.textContent : '';

    /* แผง console แสดงเฉพาะโหมด js */
    if (mode === 'js' && consoleBox) consoleBox.hidden = false;

    function clearConsole() {
      if (consoleLines) consoleLines.innerHTML = '';
    }
    function addConsoleLine(text, level) {
      if (!consoleLines) return;
      const div = document.createElement('div');
      div.className = 'con-line' + (level === 'error' ? ' err' : '');
      div.textContent = (level === 'error' ? '' : '› ') + text;
      consoleLines.appendChild(div);
      consoleLines.scrollTop = consoleLines.scrollHeight;
    }

    /* รับข้อความ console จาก iframe (เช็คที่มาว่ามาจาก lab นี้จริง) */
    window.addEventListener('message', (e) => {
      if (!e.data || e.data.__lab !== true) return;
      if (e.source !== frame.contentWindow) return;
      addConsoleLine(e.data.text, e.data.level);
    });

    function run() {
      clearConsole();
      // html/css: ห้ามรันสคริปต์ แต่ยอมให้ส่งฟอร์ม (เพื่อเห็น validation ของเบราว์เซอร์)
      // js: อนุญาตให้รันสคริปต์ + เข้าถึง origin (เพื่อให้ localStorage/fetch ทำงานได้
      //     ปลอดภัยเพราะโค้ดเป็นของผู้เรียนเอง ไม่ใช่เนื้อหาจากบุคคลที่สาม)
      frame.setAttribute(
        'sandbox',
        (mode === 'js' || mode === 'tailwind') ? 'allow-scripts allow-same-origin' : 'allow-forms'
      );
      frame.srcdoc = buildDoc(mode, textarea.value, skeleton);
    }

    /* ปุ่มต่าง ๆ */
    if (btnRun) btnRun.addEventListener('click', run);
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        textarea.value = starter;
        run();
      });
    }
    if (btnSolution) {
      if (solutionSrc) {
        btnSolution.addEventListener('click', () => {
          textarea.value = solutionSrc.textContent.replace(/^\n/, '');
          run();
          const old = btnSolution.textContent;
          btnSolution.textContent = 'โหลดเฉลยแล้ว ✓';
          setTimeout(() => (btnSolution.textContent = old), 1500);
        });
      } else {
        btnSolution.remove(); // lab ไหนไม่มีเฉลย ก็ซ่อนปุ่ม
      }
    }

    /* พิมพ์แล้วรันอัตโนมัติ (หน่วง 700ms กันรันถี่เกิน) */
    let timer;
    textarea.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(run, 700);
    });

    /* กด Tab ใน editor = เติมเว้นวรรค 2 ช่อง (ไม่กระโดดออกจากช่อง) */
    textarea.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      e.preventDefault();
      const s = textarea.selectionStart;
      const en = textarea.selectionEnd;
      textarea.value = textarea.value.slice(0, s) + '  ' + textarea.value.slice(en);
      textarea.selectionStart = textarea.selectionEnd = s + 2;
    });

    /* รันครั้งแรกให้เห็นผลลัพธ์ของโค้ดตั้งต้น */
    run();
  }

  document.querySelectorAll('.lab').forEach(initLab);
})();
