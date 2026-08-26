/* ============================================================
   react-lab.js — React Playground (รันในเบราว์เซอร์)
   โหลด React + ReactDOM + Babel-standalone จาก CDN ครั้งเดียวต่อ Lab
   ผู้ใช้เขียน JSX → iframe compile + render สด → จับ error แสดง overlay
   contract: เขียน component แล้วเรียก render(<App/>) ที่บรรทัดท้าย
   โครง HTML: <div class="react-lab"> + .react-preview ว่างให้ JS เติม
   ============================================================ */
(function () {
  'use strict';

  const REACT = 'https://unpkg.com/react@18/umd/react.development.js';
  const REACTDOM = 'https://unpkg.com/react-dom@18/umd/react-dom.development.js';
  const BABEL = 'https://unpkg.com/@babel/standalone@7/babel.min.js';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* srcdoc คงที่ต่อ lab: โหลด stack ครั้งเดียว + runner รอ code ทาง postMessage */
  const SRCDOC =
    '<!DOCTYPE html><html><head><meta charset="utf-8">' +
    '<style>body{margin:14px;font-family:"Segoe UI","Leelawadee UI",Tahoma,sans-serif;line-height:1.6;color:#1b2531}' +
    'button{cursor:pointer}input,select,textarea{font-family:inherit}</style>' +
    '</head><body>' +
    '<div id="root"></div>' +
    '<div id="boot" style="color:#888;font-family:monospace;font-size:13px">⏳ กำลังโหลด React + Babel ครั้งแรก...</div>' +
    '<script src="' + REACT + '"></scr' + 'ipt>' +
    '<script src="' + REACTDOM + '"></scr' + 'ipt>' +
    '<script src="' + BABEL + '"></scr' + 'ipt>' +
    '<script>' +
    'var root=null,ready=false;' +
    'function send(o){parent.postMessage(Object.assign({__react:true},o),"*")}' +
    'window.addEventListener("error",function(e){send({err:e.message})});' +
    'function runCode(code){' +
    '  var boot=document.getElementById("boot");if(boot)boot.style.display="none";' +
    '  var compiled;' +
    '  try{compiled=Babel.transform(code,{presets:["react"],filename:"lab.jsx"}).code}' +
    '  catch(e){send({err:"[JSX/ syntax] "+e.message});var r0=document.getElementById("root");if(root){try{root.unmount()}catch(x){}root=null}r0.innerHTML="";return}' +
    '  try{' +
    '    var r=document.getElementById("root");' +
    '    if(root){try{root.unmount()}catch(x){}}' +
    '    r.innerHTML="";root=ReactDOM.createRoot(r);' +
    '    var render=function(el){root.render(el)};' +
    '    (new Function("React","ReactDOM","useState","useEffect","useRef","useMemo","useCallback","useContext","createContext","useReducer","useId","render",compiled+"\\n//# sourceURL=lab.jsx"))' +
    '      (React,ReactDOM,React.useState,React.useEffect,React.useRef,React.useMemo,React.useCallback,React.useContext,React.createContext,React.useReducer,React.useId,render);' +
    '    send({ok:true});' +
    '  }catch(e){send({err:e.message})}' +
    '}' +
    'window.addEventListener("message",function(e){if(e.data&&e.data.__runcode&&ready){runCode(e.data.code)}});' +
    'function bootCheck(){' +
    '  if(typeof React!=="undefined"&&typeof ReactDOM!=="undefined"&&typeof Babel!=="undefined"){ready=true;send({ready:true})}' +
    '  else{send({err:"โหลด React/Babel ไม่สำเร็จ — ต้องต่ออินเทอร์เน็ตครั้งแรก"})}' +
    '}' +
    'if(document.readyState==="complete")bootCheck();else window.addEventListener("load",bootCheck);' +
    '</scr' + 'ipt></body></html>';

  function initLab(lab) {
    const textarea = lab.querySelector('.react-code');
    const preview = lab.querySelector('.react-preview');
    const btnRun = lab.querySelector('.react-run');
    const btnReset = lab.querySelector('.react-reset');
    const btnSolution = lab.querySelector('.react-solution');
    const solutionSrc = lab.querySelector('.react-solution-src');
    if (!textarea || !preview) return;
    const starter = textarea.value;

    preview.innerHTML =
      '<div class="react-loading"><span class="spin">⏳</span> กำลังโหลด React ครั้งแรก...</div>' +
      '<iframe title="React preview" sandbox="allow-scripts allow-same-origin"></iframe>' +
      '<pre class="react-error"></pre>';
    const loading = preview.querySelector('.react-loading');
    const iframe = preview.querySelector('iframe');
    const errBox = preview.querySelector('.react-error');
    iframe.srcdoc = SRCDOC;

    let ready = false;
    let timer = null;

    function showErr(msg) {
      errBox.textContent = '⚠ ' + msg;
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
      if (!e.data || e.data.__react !== true || e.source !== iframe.contentWindow) return;
      if (e.data.ready) {
        ready = true;
        loading.style.display = 'none';
        if (btnRun) btnRun.disabled = false;
        run();
      } else if (e.data.err) {
        if (!ready) {
          // boot error → ปิด lab
          loading.innerHTML = '⚠️ ' + esc(e.data.err);
          if (btnRun) btnRun.disabled = true;
        } else {
          showErr(e.data.err);
        }
      } else if (e.data.ok) {
        clearErr();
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

  document.querySelectorAll('.react-lab').forEach(initLab);
})();
