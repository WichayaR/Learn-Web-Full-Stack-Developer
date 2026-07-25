/* ============================================================
   ai-lab.js — AI / LLM / MCP Simulator (mock ล้วน, ไม่ต่อเน็ต)
   ผู้เรียนเขียน JS ที่เรียก ai.chat({ system, messages, tools })
   iframe จะ "จำลอง" LLM: ส่ง context → (อาจ) เรียก tool (MCP) →
   stream คำตอบกลับทีละชิ้น โดยส่ง events ทาง postMessage ให้ parent
   render เป็น chat bubble + tool-call block + console
   • ปลอดภัย: ไม่มี API key, ไม่ fetch ออกเน็ต → ใช้สอนได้บน static site
   • runtime ใน iframe เขียน ES5 ล้วน (ลดความเสี่ยง syntax)
   โครง HTML:
     <div class="ai-lab">
       <textarea class="ai-code">...</textarea>
       <div class="ai-out"></div>
       <script type="text/plain" class="ai-solution-src">...</script>
     </div>
   ============================================================ */
(function () {
  'use strict';

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  /* srcdoc: mock LLM + mock tools (MCP) + console hook + postMessage events */
  function buildSrcdoc() {
    return (
      '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><script>' +
      'var __logs=[];' +
      'var console={log:function(){__logs.push(Array.prototype.map.call(arguments,__fmt).join(" "))},warn:function(){__logs.push("warn: "+Array.prototype.map.call(arguments,__fmt).join(" "))},error:function(){__logs.push("error: "+Array.prototype.map.call(arguments,__fmt).join(" "))}};' +
      'function __fmt(a){if(a&&typeof a==="object"){try{return JSON.stringify(a)}catch(e){return String(a)}}return String(a)}' +
      'function send(o){parent.postMessage(Object.assign({__ai:true},o),"*")}' +
      // ---- mock tools (MCP) ----
      'function runTool(name,args){' +
      ' if(name==="search_db"){var q=(args&&args.query)||"";return [{id:1,name:q||"สินค้า A",price:120,stock:5},{id:2,name:q||"สินค้า B",price:89,stock:0}]}' +
      ' if(name==="get_weather"){return {city:(args&&args.city)||"BKK",temp:33,condition:"มีเมฆบางส่วน โอกาสฝน 20%"}}' +
      ' if(name==="lookup_order"){return {id:(args&&args.orderId)||"ORD-1001",status:"กำลังจัดส่ง",eta:"พรุ่งนี้"}}' +
      ' return {error:"unknown tool"}' +
      '}' +
      'function pickTool(user,tools){' +
      ' if(!tools||!tools.length)return null;' +
      ' if(tools.indexOf("get_weather")>=0&&/อากาศ|weather|ร้อน|ฝน|หนาว|temp|อุณหภูมิ/i.test(user))return "get_weather";' +
      ' if(tools.indexOf("lookup_order")>=0&&/order|คำสั่ง|สถานะ|tracking|พัสดุ|ส่ง/i.test(user))return "lookup_order";' +
      ' if(tools.indexOf("search_db")>=0&&/ค้นหา|สินค้า|ราคา|stock|มีไหม|ซื้อ|find|product|price|ของ/i.test(user))return "search_db";' +
      ' return null;' +
      '}' +
      'function makeArgs(tool,user){' +
      ' if(tool==="get_weather"){var m=user.match(/[A-Za-zก-๙]+/g);return {city:m?m[m.length-1]:"BKK"}}' +
      ' if(tool==="lookup_order"){var d=user.match(/\\d+/);return {orderId:d?("ORD-"+d[0]):"ORD-1001"}}' +
      ' return {query:user};' +
      '}' +
      'function answerWithTool(tool,out){' +
      ' if(tool==="search_db")return "ค้นหาในฐานข้อมูล (MCP: search_db) แล้ว พบ "+out.length+" รายการ → "+out.map(function(x){return x.name+" ฿"+x.price+(x.stock?" (มีของ)":" (หมด)")}).join(", ");' +
      ' if(tool==="get_weather")return "ตรวจสอบสภาพอากาศ (MCP: get_weather) → "+out.city+": "+out.temp+"°C, "+out.condition;' +
      ' if(tool==="lookup_order")return "ตรวจสอบคำสั่งซื้อ (MCP: lookup_order) → #"+out.id+" สถานะ: "+out.status+" (ถึง "+out.eta+")";' +
      ' return JSON.stringify(out);' +
      '}' +
      'function answerPlain(user,system){' +
      ' return "(จำลอง LLM) ฉันทำงานตาม system prompt: \\""+(system||"(ไม่มี)").slice(0,60)+"\\" — คุณถามว่า: \\""+user+"\\" ในระบบจริง ส่วนนี้คือข้อความที่โมเดล stream กลับมาทีละ token ผ่าน SSE/stream";' +
      '}' +
      'function lastUser(msgs){for(var i=(msgs?msgs.length:0)-1;i>=0;i--){if(msgs[i].role==="user")return msgs[i].content||"";}return ""}' +
      // ---- streaming (ทีละ 2 ตัวอักษร ให้เห็นไหล) ----
      'function emitTokens(text,i,cb){if(i>=text.length){cb();return;}send({token:text.slice(i,i+2)});setTimeout(function(){emitTokens(text,i+2,cb)},22)}' +
      // ---- chat loop ----
      'function runChat(req){' +
      ' req=req||{};var msgs=req.messages||[];var tools=req.tools||[];var system=req.system||"";' +
      ' send({start:{system:system,messages:msgs,tools:tools}});' +
      ' var user=lastUser(msgs);' +
      ' var tool=pickTool(user,tools);' +
      ' if(tool){' +
      '   var args=makeArgs(tool,user);send({toolcall:{name:tool,args:args}});' +
      '   setTimeout(function(){var out=runTool(tool,args);send({toolresult:{name:tool,out:out}});' +
      '     setTimeout(function(){emitTokens(answerWithTool(tool,out),0,function(){send({done:true,logs:__logs})})},320);' +
      '   },420);' +
      ' }else{' +
      '   emitTokens(answerPlain(user,system),0,function(){send({done:true,logs:__logs})});' +
      ' }' +
      '}' +
      'var ai={chat:function(req){__logs=[];try{runChat(req)}catch(e){send({err:e.message,logs:__logs})}return {sent:true}}};' +
      'window.addEventListener("error",function(e){send({err:e.message,logs:__logs})});' +
      'window.addEventListener("message",function(e){if(!e.data||!e.data.__runcode)return;__logs=[];' +
      ' try{(new Function("ai","console",e.data.code+"\\n//# sourceURL=lab.js"))(ai,console)}' +
      ' catch(er){send({err:er.message,logs:__logs})}' +
      '});' +
      'send({ready:true});' +
      '</scr' + 'ipt></body></html>'
    );
  }

  function initLab(lab) {
    const textarea = lab.querySelector('.ai-code');
    const out = lab.querySelector('.ai-out');
    const btnRun = lab.querySelector('.ai-run');
    const btnReset = lab.querySelector('.ai-reset');
    const btnSolution = lab.querySelector('.ai-solution');
    const solutionSrc = lab.querySelector('.ai-solution-src');
    if (!textarea || !out) return;
    const starter = textarea.value;

    out.innerHTML =
      '<div class="ai-chat"><div class="ai-empty">กด ▶ รัน เพื่อจำลองการเรียก LLM (streaming + tool-call)</div></div>' +
      '<div class="lab-console" style="max-height:120px"><div class="con-head">console</div><div class="con-lines"></div></div>';
    const chatEl = out.querySelector('.ai-chat');
    const conLines = out.querySelector('.con-lines');

    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.setAttribute('title', 'ai sandbox');
    out.appendChild(iframe);
    iframe.srcdoc = buildSrcdoc();

    let ready = false;
    let curText = null;     // span.ai-text ของ assistant bubble ปัจจุบัน
    let curCursor = null;   // span.ai-cursor ปัจจุบัน

    function scrollOut() { out.scrollTop = out.scrollHeight; }
    function addMsg(role, text) {
      const d = document.createElement('div');
      d.className = 'ai-msg ' + role;
      const r = document.createElement('span'); r.className = 'ai-role'; r.textContent = role;
      const t = document.createElement('span'); t.textContent = text == null ? '' : String(text);
      d.appendChild(r); d.appendChild(t); chatEl.appendChild(d); scrollOut();
      return t;
    }
    function clearCursor() { if (curCursor && curCursor.parentNode) curCursor.parentNode.removeChild(curCursor); curCursor = null; }
    function startAssistant() {
      const d = document.createElement('div');
      d.className = 'ai-msg assistant';
      const r = document.createElement('span'); r.className = 'ai-role'; r.textContent = 'assistant';
      const t = document.createElement('span'); t.className = 'ai-text';
      const c = document.createElement('span'); c.className = 'ai-cursor';
      d.appendChild(r); d.appendChild(t); d.appendChild(c); chatEl.appendChild(d);
      curText = t; curCursor = c; scrollOut();
    }
    function appendToken(tok) {
      if (!curText) startAssistant();
      curText.textContent += tok; scrollOut();
    }
    function addTool(kind, html) {
      clearCursor(); curText = null;
      const d = document.createElement('div');
      d.className = 'ai-tool' + (kind === 'result' ? ' result' : '');
      d.innerHTML = html; chatEl.appendChild(d); scrollOut();
    }
    function showErr(msg) {
      clearCursor(); curText = null;
      const d = document.createElement('div'); d.className = 'ai-err'; d.textContent = '⚠ ' + msg;
      chatEl.appendChild(d); scrollOut();
    }

    function run() {
      if (!ready) return;
      chatEl.innerHTML = '';
      conLines.innerHTML = '';
      curText = null; curCursor = null;
      iframe.contentWindow.postMessage({ __runcode: true, code: textarea.value }, '*');
    }

    window.addEventListener('message', (e) => {
      if (!e.data || e.data.__ai !== true || e.source !== iframe.contentWindow) return;
      if (e.data.ready) { ready = true; run(); return; }
      if (e.data.start) {
        const s = e.data.start;
        if (s.system) addMsg('system', 'system: ' + s.system);
        (s.messages || []).forEach((m) => addMsg(m.role || 'user', m.content));
        if (s.tools && s.tools.length) addMsg('system', 'tools ที่เปิดให้ใช้ (MCP): ' + s.tools.join(', '));
        return;
      }
      if (e.data.token != null) { appendToken(e.data.token); return; }
      if (e.data.toolcall) {
        addTool('call', '🔧 <span class="ai-tk">tool_call</span> ' + esc(e.data.toolcall.name) + '(' + esc(JSON.stringify(e.data.toolcall.args)) + ')');
        return;
      }
      if (e.data.toolresult) {
        addTool('result', '↳ <span class="ai-tk">tool_result</span> ' + esc(JSON.stringify(e.data.toolresult.out)));
        return;
      }
      if (e.data.err) { showErr(e.data.err); }
      if (e.data.done) {
        clearCursor(); curText = null;
        conLines.innerHTML = (e.data.logs || []).map((l) => '<div class="con-line">› ' + esc(l) + '</div>').join('');
      }
    });

    let timer = null;
    textarea.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 700); });
    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') { e.preventDefault(); const s = textarea.selectionStart, en = textarea.selectionEnd; textarea.value = textarea.value.slice(0, s) + '  ' + textarea.value.slice(en); textarea.selectionStart = textarea.selectionEnd = s + 2; }
      else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); }
    });
    if (btnRun) btnRun.addEventListener('click', run);
    if (btnReset) btnReset.addEventListener('click', () => { textarea.value = starter; ready = false; iframe.srcdoc = buildSrcdoc(); });
    if (btnSolution) {
      if (solutionSrc) btnSolution.addEventListener('click', () => { textarea.value = solutionSrc.textContent.replace(/^\n/, ''); ready = false; iframe.srcdoc = buildSrcdoc(); });
      else btnSolution.remove();
    }
  }

  document.querySelectorAll('.ai-lab').forEach(initLab);
})();
