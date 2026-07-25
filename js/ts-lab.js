/* ============================================================
   ts-lab.js — TypeScript Playground (รันในเบราว์เซอร์)
   โหลด TypeScript compiler จาก CDN ครั้งเดียวต่อ Lab
   ผู้ใช้เขียน TS → iframe transpile (ts.transpileModule) → รัน JS ที่ได้
   • console.log / warn / error แสดงในแผง console ภายใน iframe
   • type diagnostics (type errors) ส่งกลับ parent แสดงเป็น overlay
   โครง HTML: <div class="ts-lab"> + .ts-preview ว่างให้ JS เติม
   หมายเหตุ: transpileModule "ลบ type ออก" แล้ว emit JS เสมอ — ดังนั้น
   โค้ดยังรันได้แม้มี type error (เหมือน tsc --noEmit ที่แยกตรวจ) เราจึง
   แสดง type errors เป็นคำเตือนซ้อนทับ ขณะที่ผลลัพธ์ console ยังออก
   ============================================================ */
(function () {
  'use strict';

  const TS = 'https://unpkg.com/typescript@5/lib/typescript.js';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* srcdoc คงที่ต่อ lab: โหลด TS compiler ครั้งเดียว + runner รอ code ทาง postMessage
     แผง #con จับ console.* ภายใน iframe เอง (ไม่ต้อง postMessage กลับ) */
  const SRCDOC =
    '<!DOCTYPE html><html><head><meta charset="utf-8">' +
    '<style>' +
    'html,body{margin:0;height:100%;font-family:"Segoe UI","Leelawadee UI",Tahoma,sans-serif}' +
    'body{display:flex;flex-direction:column}' +
    '#root{padding:14px;line-height:1.6;color:#1b2531;flex:0 0 auto}' +
    '#root:empty{display:none}' +
    '#con{flex:1 1 auto;min-height:96px;max-height:55%;overflow:auto;background:#0d1322;color:#d7e0ef;' +
    'font-family:"JetBrains Mono",Consolas,monospace;font-size:12px;line-height:1.6;padding:8px 10px;' +
    'border-top:1px solid #243049}' +
    '#con .l{white-space:pre-wrap;word-break:break-word;padding:1px 0;border-bottom:1px dashed rgba(255,255,255,.06)}' +
    '#con .l.err{color:#ff8f8f}#con .l.warn{color:#f2b56b}#con .l.info{color:#82aaff}' +
    '#con .empty{color:#5d6b85}' +
    'button{cursor:pointer}input,select,textarea{font-family:inherit}' +
    '</style></head><body>' +
    '<div id="root"></div>' +
    '<div id="con"><div class="empty">// ผลลัพธ์ของ console.log() จะแสดงที่นี่</div></div>' +
    '<script src="' + TS + '"></scr' + 'ipt>' +
    '<script>' +
    'var con=document.getElementById("con"),first=true;' +
    'function fmt(a){if(typeof a==="object"&&a!==null){try{return JSON.stringify(a)}catch(e){return String(a)}}return String(a)}' +
    'function line(t,cls){if(first){con.innerHTML="";first=false}var d=document.createElement("div");d.className="l"+(cls?" "+cls:"");d.textContent=t;con.appendChild(d);con.scrollTop=con.scrollHeight}' +
    'function clearCon(){con.innerHTML="";first=false}' +
    '["log","info","warn","error"].forEach(function(m){var o=console[m];console[m]=function(){var t=Array.prototype.map.call(arguments,fmt).join(" ");line((m==="error"||m==="warn"?"":"› ")+t,m==="error"?"err":m==="warn"?"warn":m==="info"?"info":"");o.apply(console,arguments)}});' +
    'window.addEventListener("error",function(e){line("⚠ "+e.message+(e.lineno?" (บรรทัด "+e.lineno+")":""),"err")});' +
    'function send(o){parent.postMessage(Object.assign({__ts:true},o),"*")}' +
    'var ready=false;' +
    'function diagText(d){try{return ts.flattenDiagnosticMessageText(d.messageText," ")}catch(e){return String(d.messageText)}}' +
    'function runCode(code){' +
    '  clearCon();' +
    '  var root=document.getElementById("root");root.innerHTML="";' +
    '  if(typeof ts==="undefined"){send({err:"โหลด TypeScript compiler ไม่สำเร็จ — ต้องต่ออินเทอร์เน็ตครั้งแรก"});return}' +
    '  var compiled,diags=[];' +
    '  try{' +
    '    var res=ts.transpileModule(code,{fileName:"lab.ts",reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2019,module:ts.ModuleKind.None,jsx:ts.JsxEmit.React,strict:false,esModuleInterop:true,removeComments:false}});' +
    '    compiled=res.outputText;' +
    '    diags=(res.diagnostics||[]).filter(function(d){return d.category===ts.DiagnosticCategory.Error}).map(diagText);' +
    '  }catch(e){send({err:"[transpile] "+e.message});return}' +
    '  try{' +
    '    (new Function("console","document","window",compiled+"\\n//# sourceURL=lab.ts"))(console,document,window);' +
    '    send({ok:true,diag:diags});' +
    '  }catch(e){send({err:e.message,diag:diags})}' +
    '}' +
    'window.addEventListener("message",function(e){if(e.data&&e.data.__runcode&&ready){runCode(e.data.code)}});' +
    'function bootCheck(){if(typeof ts!=="undefined"){ready=true;send({ready:true})}else{send({err:"โหลด TypeScript compiler ไม่สำเร็จ — ต้องต่ออินเทอร์เน็ตครั้งแรก"})}}' +
    'if(document.readyState==="complete")bootCheck();else window.addEventListener("load",bootCheck);' +
    '</scr' + 'ipt></body></html>';

  function initLab(lab) {
    const textarea = lab.querySelector('.ts-code');
    const preview = lab.querySelector('.ts-preview');
    const btnRun = lab.querySelector('.ts-run');
    const btnReset = lab.querySelector('.ts-reset');
    const btnSolution = lab.querySelector('.ts-solution');
    const solutionSrc = lab.querySelector('.ts-solution-src');
    if (!textarea || !preview) return;
    const starter = textarea.value;

    preview.innerHTML =
      '<div class="ts-loading"><span class="spin">⏳</span> กำลังโหลด TypeScript compiler ครั้งแรก...</div>' +
      '<iframe title="TypeScript preview" sandbox="allow-scripts allow-same-origin"></iframe>' +
      '<pre class="ts-error"></pre>';
    const loading = preview.querySelector('.ts-loading');
    const iframe = preview.querySelector('iframe');
    const errBox = preview.querySelector('.ts-error');
    iframe.srcdoc = SRCDOC;

    let ready = false;
    let timer = null;

    function showErr(msg) {
      errBox.textContent = '⚠ ' + msg;
      errBox.classList.add('show');
    }
    function showDiag(list) {
      errBox.textContent =
        '🧩 TypeScript ตรวจพบ type error ' + list.length + ' จุด (โค้ดยังรันได้ แต่ควรแก้ให้ถูก type):\n• ' +
        list.join('\n• ');
      errBox.classList.add('show');
    }
    function clearErr() {
      errBox.classList.remove('show');
      errBox.textContent = '';
    }
    function run() {
      if (!ready) return;
      clearErr();
      iframe.contentWindow.postMessage({ __runcode: true, code: textarea.value }, '*');
    }
    /* auto-run หน่วงเวลาขณะพิมพ์ */
    textarea.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(run, 650);
    });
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

    window.addEventListener('message', (e) => {
      if (!e.data || e.data.__ts !== true || e.source !== iframe.contentWindow) return;
      if (e.data.ready) {
        ready = true;
        loading.style.display = 'none';
        if (btnRun) btnRun.disabled = false;
        run();
      } else if (e.data.err) {
        if (!ready) {
          loading.innerHTML = '⚠️ ' + esc(e.data.err);
          if (btnRun) btnRun.disabled = true;
        } else {
          // runtime / transpile error สำคัญกว่า — แสดงทับ type diag (ถ้ามีก็ต่อท้าย)
          let msg = e.data.err;
          if (e.data.diag && e.data.diag.length) msg += '\n type error: ' + e.data.diag.join(' | ');
          showErr(msg);
        }
      } else if (e.data.ok) {
        if (e.data.diag && e.data.diag.length) showDiag(e.data.diag);
        else clearErr();
      }
    });

    if (btnRun) {
      btnRun.disabled = true;
      btnRun.addEventListener('click', run);
    }
    if (btnReset) btnReset.addEventListener('click', () => { textarea.value = starter; run(); });
    if (btnSolution) {
      if (solutionSrc) {
        btnSolution.addEventListener('click', () => {
          textarea.value = solutionSrc.textContent.replace(/^\n/, '');
          run();
          const old = btnSolution.textContent;
          btnSolution.textContent = 'โหลดเฉลยแล้ว ✓';
          setTimeout(() => (btnSolution.textContent = old), 1500);
        });
      } else btnSolution.remove();
    }
  }

  document.querySelectorAll('.ts-lab').forEach(initLab);
})();
