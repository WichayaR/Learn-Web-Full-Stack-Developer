/* ============================================================
   mongo-lab.js — MongoDB Simulator (in-memory, รันใน iframe isolate)
   ผู้ใช้เขียน "mongo shell" หลายบรรทัด เช่น:
     db.users.insertMany([{name:"A",age:20}])
     db.users.find({age:{$gt:20}}).sort({age:-1}).limit(5)
     db.users.aggregate([{$match:{...}},{$group:{_id:"$city",n:{$sum:1}}}])
   รองรับ operators: $eq $ne $gt $gte $lt $lte $in $nin $exists $regex
                     $or $and $not + dot-path + projection + sort/limit/skip/count chain
                     aggregate: $match $group($sum/$avg/$min/$max/$first) $sort $limit $project $count
   โครง HTML:
     <div class="mongo-lab">
       <textarea class="mongo-code">...</textarea>
       <div class="mongo-out"></div>
       <script type="application/json" class="mongo-init">{collections}</script>
       <script type="text/plain" class="mongo-solution-src">...</script>
     </div>
   ============================================================ */
(function () {
  'use strict';

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  /* srcdoc: db in-memory + operators + console hook + postMessage */
  function buildSrcdoc(initJSON) {
    return (
      '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><script>' +
      'var __logs=[],__results=[],__err=null;' +
      'var console={log:function(){__logs.push(Array.prototype.map.call(arguments,__fmt).join(" "))},warn:function(){__logs.push("⚠ "+Array.prototype.map.call(arguments,__fmt).join(" "))},error:function(){__logs.push("✖ "+Array.prototype.map.call(arguments,__fmt).join(" "))}};' +
      'function __fmt(a){if(a&&typeof a==="object"){try{return JSON.stringify(a)}catch(e){return String(a)}}return String(a)}' +
      'var __MEM=' + initJSON + ';' +
      // ---- helpers ----
      'function __get(o,p){if(o==null)return undefined;var k=String(p).split(".");var v=o;for(var i=0;i<k.length;i++){if(v==null)return undefined;v=v[k[i]];}return v;}' +
      'function __isObj(v){return v!==null&&typeof v==="object"&&!Array.isArray(v)&&!(v instanceof RegExp);}' +
      'function __isCond(v){if(!__isObj(v))return false;for(var k in v){if(k.charAt(0)==="$")return true;}return false;}' +
      'function __eq(a,b){if(__isObj(a)&&__isObj(b)){var ka=Object.keys(a),kb=Object.keys(b);if(ka.length!==kb.length)return false;for(var i=0;i<ka.length;i++){if(!__eq(a[ka[i]],b[ka[i]]))return false;}return true;}if(Array.isArray(a)&&Array.isArray(b)){if(a.length!==b.length)return false;for(var j=0;j<a.length;j++){if(!__eq(a[j],b[j]))return false;}return true;}return a===b;}' +
      'function __valOp(op,x,cv){if(op==="$eq")return __eq(x,cv);if(op==="$ne")return !__eq(x,cv);if(op==="$gt")return x>cv;if(op==="$gte")return x>=cv;if(op==="$lt")return x<cv;if(op==="$lte")return x<=cv;if(op==="$in")return cv.some(function(y){return __eq(x,y)});if(op==="$nin")return !cv.some(function(y){return __eq(x,y)});return true;}' +
      'function __matchCond(dv,c){for(var op in c){var cv=c[op];' +
      'if(op==="$exists"){if((dv!==undefined)!==!!cv)return false;continue;}' +
      'if(op==="$regex"){var re=cv instanceof RegExp?cv:new RegExp(cv,c.$options||"");var tg=Array.isArray(dv)?dv:[dv];if(!tg.some(function(x){return re.test(String(x==null?"":x))}))return false;continue;}' +
      'if(op==="$elemMatch"){if(!Array.isArray(dv)||!dv.some(function(x){return __match(x,cv)}))return false;continue;}' +
      'var els=Array.isArray(dv)?dv:[dv];var pass=(op==="$ne"||op==="$nin")?els.every(function(x){return __valOp(op,x,cv)}):els.some(function(x){return __valOp(op,x,cv)});if(!pass)return false;' +
      '}return true;}' +
      'function __match(doc,f){if(!f)return true;for(var k in f){var v=f[k];' +
      'if(k==="$or"){if(!v.some(function(s){return __match(doc,s)}))return false;continue;}' +
      'if(k==="$and"){if(!v.every(function(s){return __match(doc,s)}))return false;continue;}' +
      'if(k==="$not"){if(__match(doc,v))return false;continue;}' +
      'var dv=__get(doc,k);' +
      'if(v instanceof RegExp){if(!v.test(String(dv==null?"":dv)))return false;}' +
      'else if(__isCond(v)){if(!__matchCond(dv,v))return false;}' +
      'else{if(Array.isArray(dv)){if(!dv.some(function(x){return __eq(x,v)}))return false;}else if(!__eq(dv,v))return false;}' +
      '}return true;}' +
      // ---- projection ----
      'function __project(doc,p){if(!p)return doc;var inc=Object.values(p).some(function(x){return x===1||x===true});var o={};if(inc){if(p._id!==0)o._id=doc._id;for(var k in p){if((p[k]===1||p[k]===true)&&k!=="_id")o[k]=__get(doc,k);}}else{o=JSON.parse(JSON.stringify(doc));for(var k2 in p){if(p[k2]===0||p[k2]===false)delete o[k2];}}return o;}' +
      // ---- cursor (array + chain methods เหมือน mongo shell) ----
      'function __cursor(arr){var a=arr.slice();' +
      'a.sort=function(spec){a=a.slice().sort(function(x,y){for(var k in spec){var d=spec[k];var av=__get(x,k),bv=__get(y,k);if(av<bv)return -1*d;if(av>bv)return 1*d;}return 0;});return __cursor(a);};' +
      'a.limit=function(n){return __cursor(a.slice(0,n));};' +
      'a.skip=function(n){return __cursor(a.slice(n));};' +
      'a.count=function(){return a.length;};' +
      'a.project=function(p){return __cursor(a.map(function(d){return __project(d,p)}));};' +
      'a.forEach=function(fn){a.forEach(fn);};' +
      'a.toArray=function(){return a.slice();};' +
      'return a;}' +
      // ---- aggregate ----
      'function __agg(docs,pipeline){var cur=docs.slice();' +
      'pipeline.forEach(function(st){var op=Object.keys(st)[0],arg=st[op];' +
      'if(op==="$match")cur=cur.filter(function(d){return __match(d,arg)});' +
      'else if(op==="$sort")cur=cur.slice().sort(function(x,y){for(var k in arg){var d=arg[k];var av=__get(x,k),bv=__get(y,k);if(av<bv)return -1*d;if(av>bv)return 1*d;}return 0;});' +
      'else if(op==="$limit")cur=cur.slice(0,arg);' +
      'else if(op==="$skip")cur=cur.slice(arg);' +
      'else if(op==="$project")cur=cur.map(function(d){return __project(d,arg)});' +
      'else if(op==="$count"){cur=[{_id:null,count:cur.length}];}' +
      'else if(op==="$group"){var g={};cur.forEach(function(d){var id=arg._id;var key=(id&&typeof id==="string"&&id.charAt(0)==="$")?JSON.stringify(__get(d,id.slice(1))):JSON.stringify(id);if(!g[key])g[key]={_id:(id&&typeof id==="string"&&id.charAt(0)==="$")?__get(d,id.slice(1)):id,__rows:[]};g[key].__rows.push(d);});' +
      '  cur=Object.values(g).map(function(grp){var o={_id:grp._id};for(var f in arg){if(f==="_id")continue;var acc=arg[f],aop=Object.keys(acc)[0],field=acc[aop];var vals=grp.__rows.map(function(r){return(field&&typeof field==="string"&&field.charAt(0)==="$")?__get(r,field.slice(1)):field;});' +
      '    if(aop==="$sum")o[f]=typeof vals[0]==="number"?vals.reduce(function(s,v){return s+(v||0)},0):grp.__rows.length;' +
      '    else if(aop==="$avg")o[f]=vals.reduce(function(s,v){return s+(v||0)},0)/(vals.length||1);' +
      '    else if(aop==="$min")o[f]=Math.min.apply(null,vals);' +
      '    else if(aop==="$max")o[f]=Math.max.apply(null,vals);' +
      '    else if(aop==="$first")o[f]=vals[0];' +
      '    else if(aop==="$last")o[f]=vals[vals.length-1];' +
      '  }return o;});}' +
      '});return cur;}' +
      // ---- db proxy ----
      'function __coll(name){return {' +
      ' insertOne:function(d){var doc=Object.assign({_id:__nid()},d);__MEM[name]=__MEM[name]||[];__MEM[name].push(doc);return {acknowledged:true,insertedId:doc._id};},' +
      ' insertMany:function(arr){var ids=[];__MEM[name]=__MEM[name]||[];arr.forEach(function(d){var doc=Object.assign({_id:__nid()},d);__MEM[name].push(doc);ids.push(doc._id);});return {acknowledged:true,insertedCount:arr.length,insertedIds:ids};},' +
      ' find:function(f,p){var arr=(__MEM[name]||[]).filter(function(d){return __match(d,f)});if(p&&p.sort)arr=arr.slice().sort(function(x,y){for(var k in p.sort){var dd=p.sort[k];var av=__get(x,k),bv=__get(y,k);if(av<bv)return -1*dd;if(av>bv)return 1*dd;}});if(p&&p.skip)arr=arr.slice(p.skip);if(p&&p.limit)arr=arr.slice(0,p.limit);arr=arr.map(function(d){return __project(d,p&&p.projection)});return __cursor(arr);},' +
      ' findOne:function(f){var arr=(__MEM[name]||[]).filter(function(d){return __match(d,f)});return arr[0]||null;},' +
      ' countDocuments:function(f){return (__MEM[name]||[]).filter(function(d){return __match(d,f||{})}).length;},' +
      ' count:function(f){return this.countDocuments(f);},' +
      ' updateOne:function(f,u){var arr=__MEM[name]||[];for(var i=0;i<arr.length;i++){if(__match(arr[i],f)){__applyUpdate(arr[i],u);return {acknowledged:true,matchedCount:1,modifiedCount:1};}}return {acknowledged:true,matchedCount:0,modifiedCount:0};},' +
      ' updateMany:function(f,u){var arr=__MEM[name]||[];var n=0;arr.forEach(function(d){if(__match(d,f)){__applyUpdate(d,u);n++;}});return {acknowledged:true,matchedCount:n,modifiedCount:n};},' +
      ' deleteOne:function(f){var arr=__MEM[name]||[];for(var i=0;i<arr.length;i++){if(__match(arr[i],f)){arr.splice(i,1);return {acknowledged:true,deletedCount:1};}}return {acknowledged:true,deletedCount:0};},' +
      ' deleteMany:function(f){var arr=__MEM[name]||[];var before=arr.length;__MEM[name]=arr.filter(function(d){return !__match(d,f||{})});return {acknowledged:true,deletedCount:before-__MEM[name].length};},' +
      ' aggregate:function(pipe){return __cursor(__agg(__MEM[name]||[],pipe));},' +
      ' drop:function(){delete __MEM[name];return true;}' +
      '};}' +
      'function __applyUpdate(d,u){var set=u.$set,inc=u.$inc,unset=u.$unset,push=u.$push;' +
      'if(set)for(var k in set){__setPath(d,k,set[k]);}' +
      'if(inc)for(var k2 in inc){var cur=__get(d,k2)||0;__setPath(d,k2,cur+inc[k2]);}' +
      'if(unset)for(var k3 in unset){__delPath(d,k3);}' +
      'if(push)for(var k4 in push){var a=__get(d,k4);if(!Array.isArray(a)){a=[];__setPath(d,k4,a);}a.push(push[k4]);}' +
      'if(!set&&!inc&&!unset&&!push){/* replace? ถ้า u ไม่มี operator ถือว่า replace ทั้ง doc ยกเว้น _id */var id=d._id;for(var kk in d)if(kk!=="_id")delete d[kk];for(var kk2 in u)if(kk2!=="_id")d[kk2]=u[kk2];d._id=id;}' +
      '}' +
      'function __setPath(o,p,v){var k=String(p).split(".");var t=o;for(var i=0;i<k.length-1;i++){if(t[k[i]]==null)t[k[i]]={};t=t[k[i]];}t[k[k.length-1]]=v;}' +
      'function __delPath(o,p){var k=String(p).split(".");var t=o;for(var i=0;i<k.length-1;i++){if(t[k[i]]==null)return;t=t[k[i]];}delete t[k[k.length-1]];}' +
      'var __idc=1000;function __nid(){return ++__idc;}' +
      'var db=new Proxy({},{get:function(t,name){if(name==="__mem")return __MEM;return __coll(name);}});' +
      // ---- run ----
      'function __snap(){var o={};for(var k in __MEM){o[k]={n:__MEM[k].length,keys:__MEM[k].length?Object.keys(__MEM[k][0]):[]};}return o;}' +
      'function __flush(){parent.postMessage({__mongo:true,logs:__logs,results:__results,err:__err,snap:__snap()},"*");}' +
      'window.addEventListener("error",function(e){__err=e.message;});' +
      'window.addEventListener("message",function(e){if(!e.data||!e.data.__runcode)return;__logs=[];__results=[];__err=null;' +
      '  var lines=e.data.code.split("\\n");' +
      '  for(var i=0;i<lines.length;i++){var ln=lines[i].trim();if(!ln||ln.charAt(0)==="/")continue;' +
      '    try{var val=(0,eval)(ln);if(val!==undefined&&val!==null&&typeof val!=="function"){__results.push({line:ln,val:JSON.parse(JSON.stringify(val))});}}' +
      '    catch(er){__err=(er.message||String(er))+" (บรรทัด: "+ln+")";break;}' +
      '  }' +
      '  __flush();' +
      '});' +
      'parent.postMessage({__mongo:true,ready:true,snap:__snap()},"*");' +
      '</scr' + 'ipt></body></html>'
    );
  }

  function renderTable(rows) {
    if (!rows.length) return '<div class="sql-empty">[] (ไม่มีเอกสารตรงเงื่อนไข)</div>';
    const cols = [];
    rows.forEach((r) => Object.keys(r).forEach((k) => { if (cols.indexOf(k) < 0) cols.push(k); }));
    let h = '<table class="res-table"><thead><tr>' + cols.map((c) => '<th>' + esc(c) + '</th>').join('') + '</tr></thead><tbody>';
    rows.forEach((r) => {
      h += '<tr>' + cols.map((c) => {
        const v = r[c];
        if (v === undefined) return '<td class="null">—</td>';
        if (v === null) return '<td class="null">null</td>';
        if (typeof v === 'object') return '<td>' + esc(JSON.stringify(v)) + '</td>';
        return '<td>' + esc(v) + '</td>';
      }).join('') + '</tr>';
    });
    return h + '</tbody></table>';
  }

  function renderResult(res) {
    const v = res.val;
    if (Array.isArray(v)) {
      return '<div class="mongo-resblock"><div class="mongo-reslabel">↩ ' + esc(res.line) + ' <span class="mongo-cnt">(' + v.length + ' doc)</span></div>' + renderTable(v) + '</div>';
    }
    if (v && typeof v === 'object') {
      return '<div class="mongo-resblock"><div class="mongo-reslabel">↩ ' + esc(res.line) + '</div><pre class="mongo-json">' + esc(JSON.stringify(v, null, 2)) + '</pre></div>';
    }
    return '<div class="mongo-resblock"><div class="mongo-reslabel">↩ ' + esc(res.line) + '</div><pre class="mongo-json">' + esc(String(v)) + '</pre></div>';
  }

  function renderSnap(snap, panel) {
    const names = Object.keys(snap);
    if (!names.length) { panel.innerHTML = '<div class="sch-head">🍃 collections</div><div class="sql-empty" style="padding:.4rem">ยังไม่มี collection — สร้างด้วย insert</div>'; return; }
    let h = '<div class="sch-head">🍃 collections (' + names.length + ')</div><div class="sch-tables">';
    names.forEach((n) => {
      h += '<div class="sch-table"><div class="sch-name">' + esc(n) + '<span class="sch-count">' + snap[n].n + ' doc</span></div>' +
        '<div class="sch-cols">' + (snap[n].keys.length ? snap[n].keys.map((k) => esc(k)).join(', ') : '(ว่าง)') + '</div></div>';
    });
    panel.innerHTML = h + '</div>';
  }

  function initLab(lab) {
    const textarea = lab.querySelector('.mongo-code');
    const out = lab.querySelector('.mongo-out');
    const btnRun = lab.querySelector('.mongo-run');
    const btnReset = lab.querySelector('.mongo-reset');
    const btnSolution = lab.querySelector('.mongo-solution');
    const solutionSrc = lab.querySelector('.mongo-solution-src');
    const initEl = lab.querySelector('.mongo-init');
    if (!textarea || !out) return;

    let init = {};
    if (initEl) { try { init = JSON.parse(initEl.textContent); } catch (e) {} }
    const starter = textarea.value;

    out.innerHTML =
      '<div class="mongo-schema"></div>' +
      '<div class="mongo-result"><div class="sql-empty">กด ▶ รัน เพื่อดูผลลัพธ์</div></div>' +
      '<div class="lab-console" style="max-height:120px"><div class="con-head">console</div><div class="con-lines"></div></div>';
    const schemaPanel = out.querySelector('.mongo-schema');
    const resultEl = out.querySelector('.mongo-result');
    const conLines = out.querySelector('.con-lines');

    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.setAttribute('title', 'mongo sandbox');
    out.appendChild(iframe);
    iframe.srcdoc = buildSrcdoc(JSON.stringify(init));

    let ready = false;
    function run() {
      if (!ready) return;
      conLines.innerHTML = '';
      resultEl.innerHTML = '<div class="sql-empty"><span class="spin" style="display:inline-block;animation:sql-spin 1s linear infinite">⏳</span> กำลังรัน...</div>';
      iframe.contentWindow.postMessage({ __runcode: true, code: textarea.value }, '*');
    }

    window.addEventListener('message', (e) => {
      if (!e.data || e.data.__mongo !== true || e.source !== iframe.contentWindow) return;
      if (e.data.ready) { ready = true; renderSnap(e.data.snap || {}, schemaPanel); run(); return; }
      // result
      conLines.innerHTML = (e.data.logs || []).map((l) => '<div class="con-line">› ' + esc(l) + '</div>').join('') || '';
      if (e.data.err) {
        resultEl.innerHTML = '<div class="sql-error">⚠ ' + esc(e.data.err) + '</div>';
      } else if (e.data.results && e.data.results.length) {
        resultEl.innerHTML = e.data.results.map(renderResult).join('');
      } else {
        resultEl.innerHTML = '<div class="sql-empty">✓ รันสำเร็จ (คำสั่งไม่คืนค่าให้แสดง — ดูการเปลี่ยนแปลงที่แผง collections ด้านบน)</div>';
      }
      renderSnap(e.data.snap || {}, schemaPanel);
    });

    let timer = null;
    textarea.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 700); });
    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') { e.preventDefault(); const s = textarea.selectionStart, en = textarea.selectionEnd; textarea.value = textarea.value.slice(0, s) + '  ' + textarea.value.slice(en); textarea.selectionStart = textarea.selectionEnd = s + 2; }
      else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); }
    });
    if (btnRun) btnRun.addEventListener('click', run);
    if (btnReset) btnReset.addEventListener('click', () => { textarea.value = starter; ready = false; iframe.srcdoc = buildSrcdoc(JSON.stringify(init)); });
    if (btnSolution) {
      if (solutionSrc) btnSolution.addEventListener('click', () => { textarea.value = solutionSrc.textContent.replace(/^\n/, ''); ready = false; iframe.srcdoc = buildSrcdoc(JSON.stringify(init)); });
      else btnSolution.remove();
    }
  }

  document.querySelectorAll('.mongo-lab').forEach(initLab);
})();
