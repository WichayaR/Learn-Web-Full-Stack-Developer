/* ============================================================
   quiz.js — ระบบแบบทดสอบ
   1) Checkpoint ท้ายบทเรียน  → อ่านโจทย์จาก <script type="application/json" class="cp-data">
   2) Assessment เต็มรูปแบบ   → คลังข้อสอบด้านล่าง + หน้าจอทำข้อสอบ + สรุปคะแนน
   คะแนนดีสุดต่อวิชาเก็บใน localStorage (learnweb-best-<วิชา>)
   ============================================================ */
(function () {
  'use strict';

  const KEYS = ['ก', 'ข', 'ค', 'ง'];

  /* ---------- คลังข้อสอบ Assessment (วิชาละ 10 ข้อ) ---------- */
  const QUESTIONS = {
    html: [
      {
        q: 'HTML ย่อมาจากอะไร?',
        options: ['HyperText Markup Language', 'HighTech Modern Language', 'HyperTransfer Markup Logic', 'HomeTool Markup Language'],
        answer: 0,
        explain: 'HTML = HyperText Markup Language คือภาษามาร์กอัปสำหรับกำหนด "โครงสร้างและเนื้อหา" ของหน้าเว็บ',
      },
      {
        q: 'แท็กใดใช้สร้างหัวข้อขนาดใหญ่ที่สุด?',
        options: ['<code>&lt;h6&gt;</code>', '<code>&lt;h1&gt;</code>', '<code>&lt;header&gt;</code>', '<code>&lt;title&gt;</code>'],
        answer: 1,
        explain: '<h1> ใหญ่สุด ไล่ลงไปจนถึง <h6> ที่เล็กสุด ส่วน <header> เป็น semantic tag ของส่วนหัวเพจ และ <title> คือชื่อแท็บบนเบราว์เซอร์',
      },
      {
        q: 'แท็กใดใช้สร้างย่อหน้าข้อความ?',
        options: ['<code>&lt;br&gt;</code>', '<code>&lt;para&gt;</code>', '<code>&lt;p&gt;</code>', '<code>&lt;text&gt;</code>'],
        answer: 2,
        explain: '<p> (paragraph) ใช้ห่อข้อความหนึ่งย่อหน้า ส่วน <br> แค่ขึ้นบรรทัดใหม่โดยไม่ขึ้นย่อหน้าใหม่',
      },
      {
        q: 'โครงสร้างเอกสาร HTML ที่ถูกต้องเรียงจากนอกสุดเข้าในสุดคือข้อใด?',
        options: ['<code>&lt;body&gt; → &lt;html&gt; → &lt;head&gt;</code>', '<code>&lt;html&gt; → &lt;head&gt; / &lt;body&gt;</code>', '<code>&lt;head&gt; → &lt;html&gt; → &lt;body&gt;</code>', '<code>&lt;html&gt; → &lt;body&gt; → &lt;head&gt;</code>'],
        answer: 1,
        explain: '<html> ครอบทั้งหน้า ข้างในแบ่งเป็น <head> (ข้อมูลตั้งค่า) และ <body> (เนื้อหาที่แสดงผล)',
      },
      {
        q: 'แอตทริบิวต์ใดใช้ระบุที่อยู่ของไฟล์รูปภาพในแท็ก <code>&lt;img&gt;</code>?',
        options: ['href', 'link', 'alt', 'src'],
        answer: 3,
        explain: 'src (source) บอกที่อยู่ไฟล์รูป ส่วน alt คือข้อความอธิบายรูป ใช้เมื่อรูปโหลดไม่ขึ้นหรือเพื่อผู้พิการทางสายตา',
      },
      {
        q: 'แท็กใดใช้สร้างลิงก์ไปยังหน้าอื่น?',
        options: ['<code>&lt;a&gt;</code>', '<code>&lt;link&gt;</code>', '<code>&lt;url&gt;</code>', '<code>&lt;href&gt;</code>'],
        answer: 0,
        explain: '<a> (anchor) ใส่อะตริบิวต์ href เพื่อระบุปลายทาง ส่วน <link> ใช้ใน <head> สำหรับเชื่อมไฟล์ CSS',
      },
      {
        q: 'แท็กใดสร้างรายการแบบมีลำดับ (1, 2, 3...)?',
        options: ['<code>&lt;ul&gt;</code>', '<code>&lt;li&gt;</code>', '<code>&lt;ol&gt;</code>', '<code>&lt;dl&gt;</code>'],
        answer: 2,
        explain: '<ol> (ordered list) ใส่หมายเลขอัตโนมัติ ส่วน <ul> เป็นจุดbullet และ <li> คือรายการย่อยที่อยู่ข้างใน',
      },
      {
        q: 'ข้อใดคือแท็ก semantic ที่หมายถึง "เนื้อหาหลักของหน้า"?',
        options: ['<code>&lt;div&gt;</code>', '<code>&lt;main&gt;</code>', '<code>&lt;span&gt;</code>', '<code>&lt;section&gt;</code>'],
        answer: 1,
        explain: '<main> บอกว่านี่คือเนื้อหาหลักที่มีชิ้นเดียวในหน้า ช่วยให้เบราว์เซอร์และเครื่องมือช่วยเหลือเข้าใจโครงสร้างดีขึ้น',
      },
      {
        q: 'แท็กใดใช้สร้างตาราง?',
        options: ['<code>&lt;grid&gt;</code>', '<code>&lt;table&gt;</code>', '<code>&lt;tab&gt;</code>', '<code>&lt;tr&gt;</code>'],
        answer: 1,
        explain: '<table> คือโครงตาราง ข้างในประกอบด้วย <tr> (แถว), <th> (หัวตาราง), <td> (ช่องข้อมูล)',
      },
      {
        q: 'แท็กใดใช้สร้างเมนูเลือกแบบ dropdown ในฟอร์ม?',
        options: ['<code>&lt;dropdown&gt;</code>', '<code>&lt;input type="list"&gt;</code>', '<code>&lt;select&gt;</code>', '<code>&lt;option&gt;</code>'],
        answer: 2,
        explain: '<select> คือตัว dropdown ส่วน <option> คือแต่ละตัวเลือกที่อยู่ข้างใน',
      },
    ],

    css: [
      {
        q: 'selector ข้อใดเลือก element ที่มี <code>class="card"</code>?',
        options: ['<code>#card</code>', '<code>.card</code>', '<code>card</code>', '<code>*card</code>'],
        answer: 1,
        explain: 'จุด (.) เลือก class, # เลือก id, เขียนชื่อตรง ๆ เลือก tag',
      },
      {
        q: 'Box Model เรียงจากในสุดออกนอกสุดได้ถูกต้องตามข้อใด?',
        options: ['margin → border → padding → content', 'content → margin → padding → border', 'content → padding → border → margin', 'padding → content → border → margin'],
        answer: 2,
        explain: 'จำว่า "เนื้อหา → ฟองน้ำด้านใน → กรอบ → ระยะห่างจากเพื่อนบ้าน" คือ content → padding → border → margin',
      },
      {
        q: 'property ใดเปลี่ยนสีของตัวอักษร?',
        options: ['text-color', 'font-color', 'color', 'background-color'],
        answer: 2,
        explain: 'color เปลี่ยนสีข้อความ ส่วน background-color เปลี่ยนสีพื้นหลัง CSS ไม่มี text-color หรือ font-color',
      },
      {
        q: '<code>margin</code> ต่างจาก <code>padding</code> อย่างไร?',
        options: ['margin คือระยะภายใน element, padding คือระยะภายนอก', 'padding คือระยะภายใน element, margin คือระยะภายนอก', 'ทั้งสองอย่างเหมือนกัน ใช้แทนกันได้', 'margin ใช้กับข้อความเท่านั้น'],
        answer: 1,
        explain: 'padding ดันเนื้อออกจากขอบ "ด้านใน" ของกล่อง ส่วน margin ดันกล่องอื่นให้ออกห่าง "ด้านนอก"',
      },
      {
        q: 'ใน Flexbox property ใดใช้จัดตำแหน่งตามแนวแกนหลัก (main axis)?',
        options: ['align-items', 'justify-content', 'flex-wrap', 'align-self'],
        answer: 1,
        explain: 'justify-content จัดตามแกนหลัก (แนวนอนถ้า row) ส่วน align-items จัดตามแกนขวาง',
      },
      {
        q: 'หน่วยใดมีขนาดสัมพันธ์กับ font-size ของ element ราก (html)?',
        options: ['px', 'em', 'rem', '%'],
        answer: 2,
        explain: 'rem ยึดจาก font-size ของ <html> (ปกติ 16px) ส่วน em ยึดจาก font-size ของ element พ่อแม่ ซึ่งอาจซ้อนทบกันได้',
      },
      {
        q: '<code>@media (max-width: 768px)</code> ทำหน้าที่อะไร?',
        options: ['เปลี่ยนไฟล์สื่อเมื่อจอเล็ก', 'กำหนดสไตล์ที่ใช้เมื่อความกว้างจอไม่เกิน 768px', 'บีบอัดรูปภาพให้เล็กลง', 'จำกัดขนาดตัวอักษร'],
        answer: 1,
        explain: 'media query คือหัวใจของ responsive design — กำหนดเงื่อนไขว่าสไตล์ชุดไหนใช้กับขนาดจอแบบใด',
      },
      {
        q: 'selector ข้อใดมี specificity สูงสุด?',
        options: ['<code>*</code>', '<code>p</code>', '<code>.text</code>', '<code>#title</code>'],
        answer: 3,
        explain: 'เรียงจากต่ำไปสูง: * → tag → class → id → inline style → !important',
      },
      {
        q: 'ต้องการให้ element ติดอยู่ด้านบนจอเสมอแม้เลื่อนหน้า ต้องใช้ค่าใด?',
        options: ['position: static', 'position: relative', 'position: fixed', 'position: absolute'],
        answer: 2,
        explain: 'fixed ยึดกับ viewport (หน้าจอ) จึงติดแน่นแม้อันเลื่อน ส่วน absolute ยึดกับบรรพบุรุษที่ position ไม่ใช่ static',
      },
      {
        q: 'CSS Grid ข้อใดสร้างคอลัมน์ 3 ช่องกว้างเท่ากัน?',
        options: ['grid-template-columns: 3', 'grid-template-columns: repeat(3, 1fr)', 'grid-columns: 3 equal', 'display: grid-3'],
        answer: 1,
        explain: 'repeat(3, 1fr) = ทำซ้ำ 3 ช่อง แต่ละช่องกว้าง 1 ส่วน (fraction) เท่า ๆ กัน',
      },
    ],

    js: [
      {
        q: 'คีย์เวิร์ดใดประกาศตัวแปรที่ "เปลี่ยนค่าไม่ได้"?',
        options: ['var', 'let', 'const', 'static'],
        answer: 2,
        explain: 'const กำหนดค่าแล้วห้ามกำหนดใหม่ (แต่ถ้าเป็น object/array ยังแก้ไขข้างในได้) ส่วน let เปลี่ยนค่าได้',
      },
      {
        q: '<code>typeof "5"</code> มีค่าเท่ากับอะไร?',
        options: ['"number"', '"string"', '"integer"', '"undefined"'],
        answer: 1,
        explain: '"5" มีเครื่องหมายคำพูดห่ออยู่ จึงเป็น string ถ้าเป็น 5 เฉย ๆ จึงจะเป็น number',
      },
      {
        q: 'ตัวดำเนินการใดเปรียบเทียบทั้ง "ค่า" และ "ชนิดข้อมูล"?',
        options: ['=', '==', '===', '!='],
        answer: 2,
        explain: '=== (strict equal) เช็คทั้งค่าและชนิด เช่น 5 === "5" ได้ false ส่วน == จะแปลงชนิดให้ก่อน ซึ่งมักทำให้เกิดบั๊ก',
      },
      {
        q: '<code>2 + "2"</code> ให้ผลลัพธ์เป็นอะไร?',
        options: ['4', '"22"', '22', 'Error'],
        answer: 1,
        explain: 'เมื่อ + เจอ string จะกลายเป็นการต่อข้อความ จึงได้ "22" (string) — นี่คือเหตุผลที่ควรใช้ === และระวังชนิดข้อมูล',
      },
      {
        q: '<code>fruits.push("มะม่วง")</code> ทำอะไร?',
        options: ['แทรก "มะม่วง" ต่อท้ายอาร์เรย์', 'แทรก "มะม่วง" ต่อข้างหน้าอาร์เรย์', 'ลบ "มะม่วง" ออกจากอาร์เรย์', 'ค้นหาคำว่า "มะม่วง"'],
        answer: 0,
        explain: 'push = ต่อท้าย, unshift = ต่อหน้า, pop = ลบตัวท้าย, shift = ลบตัวหน้า',
      },
      {
        q: 'ลูปข้อใดเหมาะกับ "การทำซ้ำตามจำนวนรอบที่รู้แน่นอน"?',
        options: ['while', 'do...while', 'for', 'if'],
        answer: 2,
        explain: 'for รวมการตั้งค่าเริ่มต้น เงื่อนไข และการเพิ่มรอบไว้ในบรรทัดเดียว เหมาะกับรอบที่รู้จำนวน ส่วน while เหมาะกับเงื่อนไขที่ไม่รู้รอบแน่ชัด',
      },
      {
        q: 'ข้อใดเขียน arrow function ได้ถูกต้อง?',
        options: ['const sum = (a, b) => a + b;', 'const sum = => (a, b) a + b;', 'function sum => (a, b) { a + b }', 'arrow sum(a, b) => a + b;'],
        answer: 0,
        explain: 'รูปแบบคือ (พารามิเตอร์) => ค่าที่คืน — ถ้าตัวเดียวไม่มีปีกกา จะคืนค่าโดยอัตโนมัติ',
      },
      {
        q: '<code>document.querySelector(".box")</code> คืนค่าอะไร?',
        options: ['element ทุกตัวที่มี class box', 'element ตัวแรกที่มี class box', 'element ที่มี id ว่า box', 'ข้อความข้างใน .box'],
        answer: 1,
        explain: 'querySelector คืนตัวแรกที่เจอ ถ้าเอาทั้งหมดใช้ querySelectorAll ซึ่งจะได้ NodeList',
      },
      {
        q: 'วิธีใดใช้ผูกเหตุการณ์คลิกให้ปุ่ม?',
        options: ['btn.addEventListener("click", fn)', 'btn.onClick(fn)', 'btn.attachEvent(fn)', 'btn.listen("click")'],
        answer: 0,
        explain: 'addEventListener("ชื่อเหตุการณ์", ฟังก์ชัน) คือวิธีมาตรฐาน ใช้ได้กับ click, input, submit, keydown ฯลฯ',
      },
      {
        q: '<code>console.log()</code> มีประโยชน์หลักคืออะไร?',
        options: ['แสดงข้อความให้ผู้ใช้เห็นบนเว็บ', 'พิมพ์ค่าลงแผง Console สำหรับนักพัฒนา (กด F12)', 'บันทึกไฟล์ลงเครื่อง', 'ส่งข้อมูลไปเซิร์ฟเวอร์'],
        answer: 1,
        explain: 'console.log คือเครื่องมือ debug คู่ใจ — กด F12 เปิด DevTools แล้วดูค่าต่าง ๆ ที่พิมพ์ไว้ในแท็บ Console',
      },
    ],

    ts: [
      { q: 'TypeScript ต่างจาก JavaScript หลัก ๆ ตรงใด?', options: ['รันเร็วกว่าเสมอ', 'มีระบบประเภทที่ตรวจความผิดพลาดก่อนรัน', 'ใช้แทน HTML ได้', 'ไม่ต้องใช้เบราว์เซอร์'], answer: 1, explain: 'TS เพิ่ม type system ให้ตรวจข้อผิดพลาดได้ก่อนรัน (compile-time) ส่วน JS ตรวจตอนรัน' },
      { q: 'เมื่อ compile ไฟล์ .ts จะได้ไฟล์ชนิดใดไปรันจริง?', options: ['.html', '.css', '.js โดย type ถูกลบออก', '.py'], answer: 2, explain: 'type มีไว้ตรวจเท่านั้น ตอน compile ถูกลบออก (type erasure) เหลือเป็น JavaScript ธรรมดา' },
      { q: '<code>tuple</code> ต่างจาก array ธรรมดาอย่างไร?', options: ['เก็บค่าได้มากกว่า', 'รู้ type และจำนวนของแต่ละตำแหน่งตายตัว', 'เก็บ object เท่านั้น', 'เร็วกว่าเสมอ'], answer: 1, explain: 'tuple ระบุ type เป็นลำดับตำแหน่ง เช่น [string, number] ต่างจาก array ที่ทุกตัวเป็น type เดียวกัน' },
      { q: 'เครื่องหมาย <code>?</code> หลังฟิลด์ใน interface หมายถึงอะไร?', options: ['ฟิลด์เป็น number', 'ฟิลด์เป็น optional มีหรือไม่มีก็ได้', 'ฟิลด์ห้ามใช้', 'ฟิลด์เป็น array'], answer: 1, explain: '? ทำให้ฟิลด์เป็น optional จะใส่หรือไม่ใส่ก็ได้โดยไม่ผิด type' },
      { q: 'Generics (&lt;T&gt;) ช่วยแก้ปัญหาอะไร?', options: ['ทำให้โค้ดสั้นลงเสมอ', 'เขียนฟังก์ชันที่ทำงานกับหลาย type โดยยังรักษา type ไว้', 'ลบ type ออกทั้งหมด', 'ทำให้รันเร็วขึ้น'], answer: 1, explain: 'Generic ทำให้ฟังก์ชันยืดหยุ่นรับได้หลาย type โดยไม่ต้องใช้ any และยังคง type safety' },
      { q: '<code>string | number</code> เรียกว่า type แบบใด?', options: ['Intersection', 'Union', 'Tuple', 'Generic'], answer: 1, explain: 'เครื่องหมาย | คือ union ค่าเป็นได้มากกว่าหนึ่ง type' },
      { q: 'Type narrowing ด้วย <code>typeof</code> ทำเพื่ออะไร?', options: ['ลบ type ออก', 'บอก TS ว่าในขอบเขตนี้ค่าเป็น type ไหนแน่', 'แปลง type ถาวร', 'ปิดการตรวจ type'], answer: 1, explain: 'narrowing ทำให้ TS ตีวง type ให้แคบลงภายในบล็อก จึงเข้าถึงเมธอด/property ได้ปลอดภัย' },
      { q: '<code>Partial&lt;T&gt;</code> ทำอะไรกับ type T?', options: ['ลบฟิลด์ทั้งหมด', 'ทำให้ทุกฟิลด์เป็น optional', 'เพิ่มฟิลด์ใหม่', 'เปลี่ยนทุกฟิลด์เป็น string'], answer: 1, explain: 'Partial ทำให้ฟิลด์ทุกตัวกลายเป็น optional เหมาะกับการอัปเดตบางฟิลด์' },
      { q: 'ไฟล์ React ที่ใช้ JSX ร่วมกับ TypeScript ใช้นามสกุลใด?', options: ['.ts', '.tsx', '.jsx', '.js'], answer: 1, explain: '.tsx = TypeScript + JSX เพื่อให้ compiler รู้ว่าในไฟล์มี syntax แบบ JSX' },
      { q: 'ถ้าไม่ระบุ type ค่าคืนของฟังก์ชัน TypeScript จะทำอย่างไร?', options: ['error เสมอ', 'infer (อนุมาน) type จากค่าที่ return', 'ตั้งเป็น any อัตโนมัติ', 'ตั้งเป็น void'], answer: 1, explain: 'TS ทำ type inference อนุมาน type ค่าคืนจาก return statement ได้เองในหลายกรณี' },
    ],

    next: [
      { q: 'โหมดใดสร้าง HTML ล่วงหน้าตอน build เหมาะกับเนื้อหาที่เปลี่ยนไม่บ่อย?', options: ['CSR', 'SSR', 'SSG', 'P2P'], answer: 2, explain: 'SSG สร้าง HTML ตอน build ครั้งเดียว เสิร์ฟได้เร็วมาก เหมาะกับบล็อก/เอกสาร' },
      { q: 'ใน App Router หน้า (page) เป็นอะไรโดยปริยาย?', options: ['Client Component', 'Server Component', 'Web Worker', 'Service Worker'], answer: 1, explain: 'page เป็น Server Component โดยค่าเริ่มต้น คุณค่อยเปิดส่วนโต้ตอบเป็น Client ด้วย use client' },
      { q: 'โฟลเดอร์ <code>app/blog/[id]/page.js</code> สร้าง route ใด?', options: ['/blog/id', '/blog/:id (dynamic)', '/blog', '/[id]'], answer: 1, explain: 'วงเล็บ [id] คือ dynamic segment จับค่าใดก็ได้ในตำแหน่งนั้น เช่น /blog/42' },
      { q: 'component ใดใช้ <code>useState</code> / <code>onClick</code> ได้?', options: ['Server Component', 'Client Component (use client)', 'ทั้งสองแบบ', 'ไม่มีแบบใด'], answer: 1, explain: 'state/event/hook ใช้ได้เฉพาะ Client Component ที่ประกาศ use client ไว้บนไฟล์' },
      { q: 'ตัวเลือกใดทำให้ fetch ดึงข้อมูลสดทุกครั้ง (ไม่แคช)?', options: ["cache:'force-cache'", "cache:'no-store'", 'revalidate:3600', 'next:{tags:[]}'], answer: 1, explain: 'no-store บอกว่าอย่าแคช ดึงใหม่ทุก request เหมาะกับข้อมูลที่เปลี่ยนตลอด' },
      { q: '<code>revalidate: 60</code> หมายถึงอะไร?', options: ['แคชตลอดไป', 'แคชแต่ยอมให้เก่าได้ไม่เกิน 60 วินาทีแล้วดึงใหม่', 'รอ 60 วิค่อยโหลดหน้า', 'ลบแคชทุก 60 ms'], answer: 1, explain: 'revalidate ทำ stale-while-revalidate ใช้ค่าแคชได้ แต่หลัง 60 วินาทีจะดึงใหม่' },
      { q: 'Server Action เหมาะกับงานประเภทใด?', options: ['แสดงภาพนิ่ง', 'mutation เช่น เพิ่ม/แก้/ลบข้อมูล', 'โหลดฟอนต์', 'จัดสี CSS'], answer: 1, explain: 'Server Action รันบนเซิร์ฟเวอร์และเรียกจาก client ได้ เหมาะกับ mutation โดยไม่ต้องเขียน API แยก' },
      { q: 'Route Handler สร้างจากไฟล์ชื่ออะไรใน App Router?', options: ['page.js', 'route.js', 'action.js', 'api.js'], answer: 1, explain: 'route.js ในโฟลเดอร์ app/api/... สร้าง endpoint ที่ export GET/POST/PUT/DELETE' },
      { q: 'ทำไม metadata ของ Next จึงดีต่อ SEO?', options: ['เพราะอยู่ใน HTML จากเซิร์ฟเวอร์ เครื่องมือค้นหาเห็นทันที', 'เพราะใช้สีสวย', 'เพราะโหลดช้า', 'เพราะซ่อนจากผู้ใช้'], answer: 0, explain: 'metadata ถูก render ฝั่งเซิร์ฟเวอร์ลงใน HTML ทำให้ crawler และ social preview อ่านได้ครบตั้งแต่แรก' },
      { q: 'ตัวแปรลับเช่น DB URL / API key ควรเก็บอย่างไรเมื่อ deploy?', options: ['เขียนตรงในโค้ด', 'ใส่ใน environment variables ของแพลตฟอร์ม', 'ใส่ใน README', 'commit ลง git'], answer: 1, explain: 'ต้องเก็บใน environment variables ของ Vercel/เซิร์ฟเวอร์ ห้าม commit ลง repo เพราะจะรั่วไหล' },
    ],

    tailwind: [
      { q: 'แนวคิด utility-first ต่างจาก CSS แบบเดิมอย่างไร?', options: ['ต้องตั้งชื่อ class เองเสมอ', 'ประกอบสไตล์จาก class สำเร็จรูปตรงใน HTML', 'เขียนสไตล์ในไฟล์ .css เท่านั้น', 'ใช้สีได้สีเดียว'], answer: 1, explain: 'utility-first ใส่ class ที่บอกสไตล์ตรงตัว (เช่น p-4, rounded-lg) ลงใน markup โดยไม่ต้องตั้งชื่อและเขียน CSS แยก' },
      { q: '<code>p-4</code> ใน Tailwind หมายถึงอะไร?', options: ['margin 4px', 'padding 4 หน่วยตามสเกล', 'ความกว้าง 4rem', 'ขนาดตัวอักษร 4'], answer: 1, explain: 'p = padding และเลขคือขั้นในสเกล (4 = 1rem โดยปกติ) ทุกค่าอิงสเกลมาตรฐาน' },
      { q: '<code>px-3 py-1</code> หมายถึงอะไร?', options: ['padding ข้าง 3 บน/ล่าง 1', 'margin ทุกด้าน 3', 'ความกว้าง 3 สูง 1', 'ขนาดตัวอักษร 3'], answer: 0, explain: 'px = padding แกน x (ซ้าย-ขวา), py = padding แกน y (บน-ล่าง)' },
      { q: 'class ใดใช้ดัน element ลูกไปหัวและท้ายของ flex container?', options: ['justify-center', 'justify-between', 'items-end', 'flex-wrap'], answer: 1, explain: 'justify-between จัดตามแกนหลักโดยดันตัวแรกไปต้น ตัวสุดท้ายไปท้าย' },
      { q: 'Tailwind ออกแบบ responsive แบบใด?', options: ['desktop-first', 'mobile-first (class เปล่า = จอเล็ก)', 'ไม่รองรับ responsive', 'สุ่มตามอุปกรณ์'], answer: 1, explain: 'mobile-first: class ไม่มี prefix ใช้กับจอเล็ก แล้ว prefix sm/md/lg/xl ค่อย override เมื่อจอใหญ่ขึ้น' },
      { q: '<code>grid-cols-1 md:grid-cols-3</code> ให้ผลอย่างไร?', options: ['3 คอลัมน์ตลอด', '1 คอลัมน์บนจอเล็ก, 3 คอลัมน์ตั้งแต่ md ขึ้นไป', '1 คอลัมน์บน md', 'error'], answer: 1, explain: 'ค่าเริ่มต้น 1 คอลัมน์ และเมื่อความกว้างถึง md (768px) จึงเปลี่ยนเป็น 3 คอลัมน์' },
      { q: '<code>dark:bg-slate-800</code> ทำงานเมื่อใด?', options: ['ตลอดเวลา', 'เมื่อเปิดโหมดมืด (dark)', 'เมื่อ hover', 'เมื่อโฟกัส'], answer: 1, explain: 'prefix dark: ใช้สไตล์นั้นเมื่ออยู่ในโหมดมืด' },
      { q: 'เทคนิค <code>group</code> + <code>group-hover:</code> ใช้ทำอะไร?', options: ['จัดกลุ่มสี', 'ให้ element ลูกตอบสนองเมื่อพ่อถูก hover', 'สร้าง grid', 'โหลดฟอนต์'], answer: 1, explain: 'group วางที่พ่อ group-hover: วางที่ลูก ทำให้ลูกเปลี่ยนตามสถานะ hover ของพ่อทั้งก้อน' },
      { q: '<code>@apply</code> ใช้ทำอะไร?', options: ['โหลดฟอนต์', 'รวม utility หลายตัวเข้าเป็น class เดียวใน CSS', 'ลบ class ทั้งหมด', 'เชื่อมต่อ API'], answer: 1, explain: '@apply ให้คุณประกอบ utility เป็น class ชื่อเดียวได้ เหมาะกับ component ที่ใช้ซ้ำ เช่น ปุ่ม' },
      { q: 'ทำไมควรใส่ <code>transition</code> คู่กับ hover?', options: ['เพื่อให้โหลดเร็ว', 'ให้การเปลี่ยนสถานะนุ่มไม่กระตุก', 'เพื่อเปิด dark mode', 'ไม่มีผล'], answer: 1, explain: 'transition ทำให้การเปลี่ยนสี/เงา/ตำแหน่งค่อยเป็นค่อยไป ดูเป็นมืออาชีพกว่าการเปลี่ยนทันที' },
    ],

    auth: [
      { q: 'Stateless JWT ต่างจาก Session อย่างไร?', options: ['เซิร์ฟเวอร์ต้องจำทุก token', 'เซิร์ฟเวอร์ไม่เก็บ state แต่ตรวจลายเซ็นของ token', 'ไม่ต้องใช้รหัสผ่าน', 'เก็บข้อมูลใน HTML'], answer: 1, explain: 'JWT บรรจุข้อมูล+ลายเซ็นไว้เอง เซิร์ฟเวอร์แค่ verify ลายเซ็น ไม่ต้องเก็บ state ฝั่งเซิร์ฟเวอร์' },
      { q: 'salt ช่วยแก้ปัญหาอะไร?', options: ['ทำให้ hash เร็วขึ้น', 'ทำให้รหัสผ่านเดียวกันได้ hash ต่างกัน กัน rainbow table', 'เข้ารหัสย้อนกลับได้', 'ลบรหัสผ่าน'], answer: 1, explain: 'salt เป็นค่าสุ่มเฉพาะผู้ใช้ เติมก่อน hash ทำให้แม้รหัสผ่านเหมือนกันก็เก็บคนละค่า' },
      { q: 'ทำไม bcrypt/argon2 จึงถูกออกแบบให้ช้า?', options: ['บั๊ก', 'เพื่อให้การเดารหัสผ่าน (brute-force) แพงและช้าลง', 'เพื่อให้โหลดหน้าช้า', 'ไม่มีเหตุผล'], answer: 1, explain: 'hash ที่ช้าโดยตั้งใจทำให้ผู้โจมตีลองเดาได้ไม่กี่ครั้งต่อวินาที เพิ่มต้นทุนการ brute-force' },
      { q: 'payload ของ JWT เป็นความลับหรือไม่?', options: ['ลับมาก เข้ารหัสแล้ว', 'ไม่ลับ แค่ base64 อ่านได้ ห้ามใส่ข้อมูลลับ', 'ลับเฉพาะตอนกลางคืน', 'ขึ้นกับเบราว์เซอร์'], answer: 1, explain: 'payload เป็น base64 ที่ถอดอ่านได้ ไม่ใช่การเข้ารหัสลับ จึงห้ามใส่รหัสผ่าน/ข้อมูลอ่อนไหว' },
      { q: 'ทำไม httpOnly cookie จึงทน XSS มากกว่า localStorage?', options: ['เพราะเข้ารหัสลับ', 'เพราะ JavaScript ในหน้าเว็บอ่านค่ามันไม่ได้', 'เพราะใหญ่กว่า', 'เพราะลบเองได้'], answer: 1, explain: 'httpOnly ทำให้ cookie ไม่โผล่ใน document.cookie สคริปต์ XSS ที่ฉีดเข้ามาอ่าน/ขโมยไม่ได้' },
      { q: 'พารามิเตอร์ <code>state</code> ใน OAuth มีไว้เพื่ออะไร?', options: ['ตกแต่ง URL', 'ป้องกันการโจมตี CSRF ในขั้นตอน callback', 'เก็บรหัสผ่าน', 'ระบุสีธีม'], answer: 1, explain: 'state เป็นค่าสุ่มที่เช็กว่า callback ที่กลับมาเป็นการตอบกลับจาก request ที่เราเริ่มจริง ไม่ใช่ผู้โจมตีปลอมมา' },
      { q: 'การเอา input ผู้ใช้ไปใส่ <code>innerHTML</code> ตรง ๆ เสี่ยงอะไร?', options: ['ช้า', 'XSS — สคริปต์ที่แฝงมาจะถูกรัน', 'สีเพี้ยน', 'ไม่มีผล'], answer: 1, explain: 'innerHTML ทำให้เบราว์เซอร์ parse ข้อความเป็น HTML/สคริปต์จริง หาก input แฝงโค้ดอันตรายจะถูกรัน (XSS)' },
      { q: 'CSRF โจมตีโดยอาศัยอะไร?', options: ['การเดารหัสผ่าน', 'เบราว์เซอร์ส่ง cookie ไปเว็บเป้าหมายอัตโนมัติใน request ข้ามไซต์', 'การ crack hash', 'DDoS'], answer: 1, explain: 'CSRF ลวงให้เบราว์เซอร์เหยื่อส่ง request (พร้อม cookie) ไปยังเว็บที่ล็อกอินอยู่ โดยที่เหยื่อไม่รู้ตัว' },
      { q: 'CORS ควบคุมอะไร?', options: ['ความเร็วเน็ต', 'ว่าเบราว์เซอร์ให้ JS ข้าม origin เรียก API ได้หรือไม่', 'สีของเว็บ', 'ขนาดรูป'], answer: 1, explain: 'CORS เป็นกลไกฝั่งเบราว์เซอร์ที่ใช้ header จากเซิร์ฟเวอร์ตัดสินใจอนุญาต/ปฏิเสธ cross-origin request' },
      { q: 'Rate Limiting ช่วยป้องกันอะไร?', options: ['XSS', 'การยิง request ถี่เกิน เช่น brute-force / abuse', 'CSRF', 'CORS'], answer: 1, explain: 'rate limit จำกัดจำนวน request ต่อช่วงเวลา ลดความเสียหายจาก brute-force, scraping และ abuse' },
    ],

    ai: [
      { q: 'โปรโตคอลใดเหมาะกับ streaming คำตอบจาก LLM ที่เซิร์ฟเวอร์ส่งมาทีละชิ้นทางเดียว?', options: ['HTTP/1.1 polling', 'SSE (Server-Sent Events)', 'FTP', 'SMTP'], answer: 1, explain: 'SSE เปิดท่อทางเดียวจากเซิร์ฟเวอร์ให้ผลักข้อมูลมาเรื่อย ๆ เหมาะกับการ stream token ของ LLM' },
      { q: 'WebSocket ต่างจาก HTTP ธรรมดาอย่างไร?', options: ['เร็วกว่าเสมอ', 'เปิดการเชื่อมต่อสองทางค้างไว้ ส่ง-รับได้ตลอด', 'ใช้ส่งอีเมล', 'ไม่มีข้อต่าง'], answer: 1, explain: 'WebSocket สร้างท่อ full-duplex ค้างไว้ ทำให้ทั้ง client/server ส่งข้อความหากันได้โดยไม่ต้องขอใหม่ทุกครั้ง' },
      { q: '<code>temperature</code> สูงทำให้คำตอบของ LLM เป็นอย่างไร?', options: ['แน่นอน/ซ้ำเดิมเสมอ', 'หลากหลาย/สุ่มมากขึ้น', 'เร็วขึ้น', 'สั้นลงเสมอ'], answer: 1, explain: 'temperature คุมความสุ่มของการเลือก token สูงขึ้นทำให้คำตอบหลากหลายแต่ก็นิ่งน้อยลง' },
      { q: 'ทำไมต้องระวัง hallucination?', options: ['เพราะโมเดลช้า', 'เพราะโมเดลอาจตอบอย่างมั่นใจแต่ผิด จึงต้องตรวจสอบ', 'เพราะใช้สีผิด', 'ไม่มีผล'], answer: 1, explain: 'LLM สร้างข้อความจากรูปแบบ ไม่ได้รู้จริง จึงอาจให้ข้อมูลที่ดูน่าเชื่อแต่ผิด ต้อง verify เสมอ' },
      { q: 'API key สำหรับเรียก LLM ควรเก็บไว้ที่ไหน?', options: ['ใน HTML/JS ฝั่ง client', 'ใน environment variable ฝั่งเซิร์ฟเวอร์', 'ใน README', 'ใน comment ของโค้ด'], answer: 1, explain: 'key ต้องอยู่ฝั่งเซิร์ฟเวอร์เท่านั้น เพราะโค้ดฝั่ง client ถูกเห็น/ขโมยได้ เรียก LLM ผ่าน backend ของคุณแทน' },
      { q: '<code>messages</code> ที่ส่งให้ LLM มักประกอบด้วย role ใดบ้าง?', options: ['header/body/footer', 'system / user / assistant', 'get/post/put', 'red/green/blue'], answer: 1, explain: 'role system ตั้งบทบาท/กติกา, user คือคำถาม, assistant คือคำตอบก่อนหน้า รวมกันเป็น context' },
      { q: 'streaming ช่วยเรื่อง UX อย่างไร?', options: ['ทำให้สีสวย', 'ผู้ใช้เห็นคำตอบค่อย ๆ งอก ไม่ต้องรอครบ รู้สึกเร็ว', 'ลดขนาดรูป', 'ไม่มีผล'], answer: 1, explain: 'การแสดงผลทีละ token ทำให้ผู้ใช้เริ่มอ่านได้ทันที ลดความรู้สึกค้างระหว่างรอคำตอบยาว' },
      { q: 'RAG ช่วยแก้ปัญหาอะไรของ LLM?', options: ['ทำให้โมเดลเล็กลง', 'ให้โมเดลตอบจากข้อมูลจริงที่ดึงมา ลด hallucination', 'เปลี่ยนสี UI', 'ลบ context'], answer: 1, explain: 'RAG ดึงข้อมูลที่เกี่ยวข้องมายัดเข้า context ทำให้โมเดลตอบอิงข้อเท็จจริงล่าสุด/ภายในองค์กร' },
      { q: 'tool-call loop (MCP) ทำงานอย่างไร?', options: ['โมเดลตอบมั่วเลย', 'โมเดลขอเรียก tool ระบบรัน ส่งผลกลับให้โมเดลสรุป', 'ผู้ใช้รัน tool เอง', 'tool รันก่อนเสมอ'], answer: 1, explain: 'โมเดลตัดสินใจเรียก tool พร้อม argument ระบบ execute แล้วป้อนผลกลับให้โมเดลสร้างคำตอบสุดท้าย' },
      { q: 'prompt injection คืออะไร?', options: ['การฉีด CSS', 'ผู้ใช้หลอกให้โมเดลหลุดจากกติกา/เปิดเผยข้อมูลด้วยข้อความที่ป้อน', 'การเพิ่มฟอนต์', 'ไม่มีอยู่จริง'], answer: 1, explain: 'prompt injection คือการป้อนข้อความที่พยายามเปลี่ยนพฤติกรรม/บทบาทของโมเดล ต้องออกแบบให้โมเดลไม่ทำตามคำสั่งที่ขัดนโยบาย' },
    ],
  };

  const SUBJECT_META = {
    html: { name: 'HTML', full: 'โครงสร้างหน้าเว็บ', color: 'var(--html)' },
    css: { name: 'CSS', full: 'การจัดสไตล์และความสวยงาม', color: 'var(--css)' },
    js: { name: 'JavaScript', full: 'การสั่งงานและปฏิสัมพันธ์', color: 'var(--js)' },
    ts: { name: 'TypeScript', full: 'JavaScript แบบมี type', color: 'var(--ts)' },
    next: { name: 'Next.js', full: 'Full-stack React framework', color: 'var(--next)' },
    tailwind: { name: 'TailwindCSS', full: 'Utility-first CSS', color: 'var(--tailwind)' },
    auth: { name: 'Auth & Security', full: 'การล็อกอินและช่องโหว่เว็บ', color: 'var(--auth)' },
    ai: { name: 'AI & Protocols', full: 'LLM, streaming และ MCP', color: 'var(--ai)' },
  };

  /* ============================================================
     ส่วนที่ 1: Checkpoint ท้ายบทเรียน
     ============================================================ */
  function buildCpQuestion(item, index) {
    const wrap = document.createElement('div');
    wrap.style.marginBottom = '1.2rem';

    const q = document.createElement('div');
    q.className = 'cp-question';
    q.innerHTML = (index + 1) + '. ' + item.q;
    wrap.appendChild(q);

    const opts = document.createElement('div');
    opts.className = 'cp-options';
    const feedback = document.createElement('div');
    feedback.className = 'cp-feedback';

    item.options.forEach((text, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cp-opt';
      const key = document.createElement('span');
      key.className = 'opt-key';
      key.textContent = KEYS[i];
      const label = document.createElement('span');
      label.innerHTML = text;
      btn.append(key, label);
      btn.addEventListener('click', () => {
        const buttons = opts.querySelectorAll('.cp-opt');
        buttons.forEach((b) => (b.disabled = true));
        buttons[item.answer].classList.add('correct');
        if (i === item.answer) {
          feedback.className = 'cp-feedback show ok';
          feedback.textContent = '✓ ถูกต้อง! ' + item.explain;
        } else {
          btn.classList.add('wrong');
          feedback.className = 'cp-feedback show no';
          feedback.textContent = '✗ ยังไม่ใช่ — ' + item.explain;
        }
      });
      opts.appendChild(btn);
    });

    wrap.append(opts, feedback);
    return wrap;
  }

  document.querySelectorAll('.checkpoint').forEach((cp) => {
    const dataEl = cp.querySelector('.cp-data');
    if (!dataEl) return;
    let items;
    try {
      items = JSON.parse(dataEl.textContent);
    } catch (err) {
      return;
    }
    items.forEach((item, i) => cp.appendChild(buildCpQuestion(item, i)));
  });

  /* ============================================================
     ส่วนที่ 2: Assessment เต็มรูปแบบ (หน้า assessment.html)
     ============================================================ */
  const selectScreen = document.getElementById('exam-select');
  const quizScreen = document.getElementById('quiz-screen');
  const resultScreen = document.getElementById('quiz-result');
  if (!selectScreen || !quizScreen || !resultScreen) return; // ไม่ใช่หน้า assessment

  const qSubject = document.getElementById('q-subject-name');
  const qCount = document.getElementById('q-count');
  const qBar = document.getElementById('q-bar');
  const qText = document.getElementById('q-text');
  const qOptions = document.getElementById('q-options');
  const qExplain = document.getElementById('q-explain');
  const qNext = document.getElementById('q-next');
  const qBack = document.getElementById('q-back');

  let subject = null;
  let index = 0;
  let score = 0;
  let answers = [];

  function bestKey(s) {
    return 'learnweb-best-' + s;
  }
  function refreshBestScores() {
    document.querySelectorAll('.exam-best').forEach((el) => {
      const s = el.dataset.bestFor;
      const best = localStorage.getItem(bestKey(s));
      if (best !== null) {
        el.textContent = '🏅 คะแนนดีที่สุด: ' + best + '%';
        el.classList.add('has-score');
      }
    });
  }

  function showScreen(screen) {
    [selectScreen, quizScreen, resultScreen].forEach((s) => (s.hidden = true));
    screen.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startQuiz(s) {
    subject = s;
    index = 0;
    score = 0;
    answers = [];
    const meta = SUBJECT_META[s];
    qSubject.textContent = meta.name;
    quizScreen.style.setProperty('--track-c', meta.color);
    showScreen(quizScreen);
    renderQuestion();
  }

  function renderQuestion() {
    const items = QUESTIONS[subject];
    const item = items[index];
    qCount.textContent = 'ข้อ ' + (index + 1) + ' / ' + items.length;
    qBar.style.width = (index / items.length) * 100 + '%';
    qText.innerHTML = item.q;
    qExplain.className = 'quiz-explain';
    qExplain.innerHTML = '';
    qNext.hidden = true;
    qOptions.innerHTML = '';

    item.options.forEach((text, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cp-opt';
      const key = document.createElement('span');
      key.className = 'opt-key';
      key.textContent = KEYS[i];
      const label = document.createElement('span');
      label.innerHTML = text;
      btn.append(key, label);
      btn.addEventListener('click', () => chooseAnswer(i, btn));
      qOptions.appendChild(btn);
    });
  }

  function chooseAnswer(i, btn) {
    const items = QUESTIONS[subject];
    const item = items[index];
    const buttons = qOptions.querySelectorAll('.cp-opt');
    buttons.forEach((b) => (b.disabled = true));
    buttons[item.answer].classList.add('correct');

    const correct = i === item.answer;
    if (correct) score++;
    answers.push({ item, chosen: i, correct });

    if (!correct) btn.classList.add('wrong');
    qExplain.className = 'quiz-explain show';
    qExplain.innerHTML = '<b>' + (correct ? '✓ ถูกต้อง!' : '✗ ยังไม่ใช่') + '</b> — ' + item.explain;
    qBar.style.width = ((index + 1) / items.length) * 100 + '%';
    qNext.hidden = false;
    qNext.textContent = index === items.length - 1 ? 'ดูสรุปผล 🏁' : 'ข้อถัดไป →';
  }

  qNext.addEventListener('click', () => {
    index++;
    if (index < QUESTIONS[subject].length) {
      renderQuestion();
    } else {
      showResult();
    }
  });
  qBack.addEventListener('click', () => {
    refreshBestScores();
    showScreen(selectScreen);
  });

  function showResult() {
    const items = QUESTIONS[subject];
    const pct = Math.round((score / items.length) * 100);
    const meta = SUBJECT_META[subject];

    /* เก็บคะแนนดีที่สุด */
    const prev = Number(localStorage.getItem(bestKey(subject)) || 0);
    if (pct > prev) localStorage.setItem(bestKey(subject), pct);

    /* วงแหวนคะแนน */
    const ring = document.getElementById('score-ring');
    ring.style.setProperty('--pct', pct);
    ring.style.setProperty('--ring-c', meta.color);
    ring.querySelector('b').textContent = pct + '%';
    ring.querySelector('small').textContent = score + ' / ' + items.length + ' ข้อ';

    const msg = document.getElementById('result-msg');
    if (pct >= 90) msg.textContent = '🏆 สุดยอด! คุณคือตัวจริงเรื่อง ' + meta.name;
    else if (pct >= 70) msg.textContent = '🎉 เก่งมาก! พื้นฐาน ' + meta.name + ' แน่นแล้ว';
    else if (pct >= 50) msg.textContent = '👍 ดีขึ้นเรื่อย ๆ ทบทวนอีกนิดก็ผ่านฉลุย';
    else msg.textContent = '💪 ไม่เป็นไร ทุกคนเริ่มจากศูนย์ ลองทบทวนบทเรียนแล้วกลับมาใหม่';

    /* รีวิวทีละข้อ */
    const review = document.getElementById('result-review');
    review.innerHTML = '';
    answers.forEach((a, i) => {
      const div = document.createElement('div');
      div.className = 'review-item ' + (a.correct ? 'r-ok' : 'r-no');
      const q = document.createElement('div');
      q.className = 'r-q';
      q.innerHTML = 'ข้อ ' + (i + 1) + ': ' + a.item.q;
      const ans = document.createElement('div');
      ans.className = 'r-a';
      ans.innerHTML =
        'คุณตอบ: <b class="' + (a.correct ? 'ok' : 'no') + '">' + a.item.options[a.chosen] + '</b>' +
        (a.correct ? '' : ' &nbsp;•&nbsp; เฉลย: <b class="ok">' + a.item.options[a.item.answer] + '</b>') +
        '<br>💬 ' + a.item.explain;
      div.append(q, ans);
      review.appendChild(div);
    });

    document.getElementById('retry-btn').onclick = () => startQuiz(subject);
    document.getElementById('back-btn').onclick = () => {
      refreshBestScores();
      showScreen(selectScreen);
    };

    showScreen(resultScreen);
  }

  /* ผูกปุ่มการ์ดเลือกวิชา */
  document.querySelectorAll('.exam-card').forEach((card) => {
    card.addEventListener('click', () => startQuiz(card.dataset.subject));
  });

  refreshBestScores();
})();
