# 🌐 LearnWeb — เรียนสร้างเว็บไซต์ด้วย HTML • CSS • JavaScript (ภาษาไทย)

![ภาษาไทย](https://img.shields.io/badge/ภาษา-ไทย-0e9384?style=flat-square)
![Static Site](https://img.shields.io/badge/เว็บ-Static%20HTML-2965f1?style=flat-square)
![No Framework](https://img.shields.io/badge/เฟรมเวิร์ก-ไม่มี-e44d26?style=flat-square)
![หลักสูตร](https://img.shields.io/badge/หลักสูตร-16-7c3aed?style=flat-square)
![บทเรียน](https://img.shields.io/badge/บทเรียน-133-0891b2?style=flat-square)

> เว็บไซต์สอนสร้างเว็บ **ภาษาไทย** สำหรับผู้เริ่มต้น — เนื้อหาครบตั้งแต่ศูนย์ถึงขั้น modern full-stack + AI
> ทุกบทมี **Lab ให้ลงมือเขียนโค้ดแล้วเห็นผลทันที** พร้อมแบบทดสอบตรวจคะแนนอัตโนมัติ
> สร้างจาก **HTML + CSS + JavaScript ล้วน ๆ ไม่มีเฟรมเวิร์ก** และรันได้แบบ static (เปิดไฟล์แล้วใช้ได้เลย)

---

## 📑 สารบัญ

- [✨ ภาพรวม](#-ภาพรวม)
- [🎯 ฟีเจอร์เด่น](#-ฟีเจอร์เด่น)
- [📚 หลักสูตร 16 คอร์ส](#-หลักสูตร-16-คอร์ส)
- [🧪 Lab & Simulator](#-lab--simulator)
- [🎨 จุดเด่นทางเทคนิค](#-จุดเด่นทางเทคนิค)
- [📁 โครงสร้างไฟล์](#-โครงสร้างไฟล์)
- [📊 สถิติของโปรเจกต์](#-สถิติของโปรเจกต์)
- [🚀 เริ่มใช้งาน](#-เริ่มใช้งาน)
- [🤝 ผู้สร้าง](#-ผู้สร้าง)

---

## ✨ ภาพรวม

**LearnWeb** คือเว็บไซต์เรียนเขียนเว็บแบบหลายหน้าที่ออกแบบมาเพื่อคนไทยที่อยากเริ่มสร้างเว็บด้วยตัวเอง
เนื้อหาเรียงจากพื้นฐานที่สุด (โครงสร้าง HTML) ไปจนถึงการสร้างแอปที่ต่อกับ AI ได้จริง
โดยยึดหลักเดียวตลอดทั้งเว็บ: **"เรียนแบบลงมือทำ ไม่ใช่แค่อ่าน"** — ทุกแนวคิดมีตัวอย่างโค้ด มี Lab ให้ลองแก้
และมี checkpoint ท้ายบทให้ทดสอบความเข้าใจทันที

สิ่งที่ทำให้ต่างจากคอร์สออนไลน์ทั่วไปคือ **Lab และ Simulator ที่รันได้จริงในเบราว์เซอร์** —
คุณเขียน HTML/CSS/JS แล้วเห็นผลลัพธ์ข้าง ๆ กันทันที, เขียน TypeScript แล้วมัน transpile + รันให้,
เขียนคำสั่ง SQL/Mongo/Shell แล้วเห็นตารางและระบบไฟล์ขยับตาม, หรือคุยกับ chatbot จำลองที่แสดง
streaming และ tool-call (MCP) ให้เห็นภาพ — ทั้งหมดนี้ **ไม่ต้องติดตั้งโปรแกรมอะไรเลย**

---

## 🎯 ฟีเจอร์เด่น

- 🧪 **Lab เขียนโค้ดสด เห็นผลทันที** — แก้โค้ดในช่องซ้าย กดรัน (หรือพิมพ์แล้วรันอัตโนมัติ) ดูผลในช่องขวา
  โหมด JavaScript มีแผง Console จับ `console.log()` ให้ดู
- 🤖 **Simulator จำลองของจริง** — TypeScript transpiler, React/Node playground, SQL & Mongo engine,
  Shell terminal, Git terminal, AI chatbot (streaming + tool-call) — ล้วนรันในเบราว์เซอร์
- 🗂️ **Drawer นำทางแบบเลื่อน** — แถบบนบางโล่ง กด ☰ แล้ว panel เลื่อนจากซ้าย จัด 16 คอร์สเป็นกลุ่มแบบ
  accordion พร้อมไอคอนย้อมสีตามวิชา และเน้นหน้าปัจจุบันอัตโนมัติ
- 🌗 **โหมดสว่าง / มืด** — สลับได้ จำค่าที่เลือกไว้ และตั้งค่าตามเครื่องอัตโนมัติครั้งแรก (ไม่กระพริบตอนโหลด)
- ✅ **ศูนย์แบบทดสอบ 8 วิชา 80 ข้อ** — ตอบแล้วรู้ผลทันทีพร้อมคำอธิบายละเอียดทุกข้อ ระบบจำคะแนนดีที่สุดไว้
-  **สารบัญบทเรียน (scrollspy)** — ในแต่ละหน้าคอร์สมีสารบัญค้างซ้ายที่เน้นบทที่กำลังอ่าน
- 📋 **ปุ่มคัดลอกโค้ด + syntax highlight** — บล็อกโค้ดทุกอันคัดลอกได้และ tôken ถูกย้อมสีให้อ่านง่าย
- 📱 **Responsive เต็มรูปแบบ** — ใช้ได้ตั้งแต่จอมือถือถึงจอเดสก์ท็อป

---

## 📚 หลักสูตร 16 คอร์ส

จัดเป็น 5 กลุ่ม เรียงตามเส้นทางเรียนรู้จากพื้นฐานสู่ modern stack:

| กลุ่ม | หลักสูตร (จำนวนบท) |
|---|---|
| **Frontend** | HTML (10) · CSS (11) · JavaScript (13) · React (10) |
| **Backend & Data** | Node.js (8) · SQL & Database (9) · MongoDB (8) |
| **Modern Stack** | TypeScript (8) · TailwindCSS (7) · Next.js (8) |
| **Security & AI** | Auth & Web Security (8) · AI & Modern Protocols (8) |
| **พื้นฐาน & เครื่องมือ** | คอมพิวเตอร์ & อินเทอร์เน็ต (7) · Terminal & File System (6) · Git & GitHub (8) · System & Business Design (6) |

> รวม **135 บทเรียน** — ทุกบทประกอบด้วย คำอธิบาย → ตัวอย่างโค้ด → Lab ลงมือทำ → Checkpoint ท้ายบท

นอกจากคอร์สเรียน ยังมีหน้าเสริม:
- 🛠️ **Project Workshop** — เวิร์กชอปสร้างของจริง **7 ชิ้น** เรียงจากง่ายไปท้าทาย (การ์ดโปรไฟล์, เครื่องคิดเลข,
  To-do ที่จำได้, แอปพยากรณ์อากาศ, To-do แบบ TypeScript, Landing Page แบบ Tailwind, AI Chatbot)
- 📚 **แหล่งเรียนรู้ต่อ** — รวม **24 แหล่ง** ที่นักพัฒนาใช้จริง (MDN, freeCodeCamp, OWASP, docs ต่าง ๆ)
- ✅ **แบบทดสอบ** — ศูนย์ทดสอบ 8 วิชา

---

## 🧪 Lab & Simulator

โปรเจกต์นี้มีกิจกรรมลงมือทำรวม **114 รายการ** แบ่งเป็น 4 ประเภท:

| ประเภท | จำนวน | ตัวอย่าง |
|---|---|---|
| **Lab generic** (เขียนโค้ดเห็นผล) | 57 | HTML/CSS/JS/Tailwind — แก้ใน textarea แล้วเรนเดอร์ใน iframe |
| **Lab simulator** (จำลองระบบ) | 48 | React, Node, SQL, Mongo, TypeScript, AI chatbot |
| **Lab พิเศษ** (interactive widget) | 4 | Git terminal จำลอง, BMC เติมได้, Use Case builder |
| **Project workshop** | 7 | โปรเจกต์ครบวงจรใน `projects.html` |

แต่ละ Lab มีปุ่ม **▶ รัน / ↺ รีเซ็ต / 💡 ดูเฉลย** และส่วนใหญ่รันอัตโนมัติขณะพิมพ์

---

## 🎨 จุดเด่นทางเทคนิค

- **ไม่มีเฟรมเวิร์ก / ไม่มี build step** — เป็น static site ล้วน เปิด `index.html` ก็ใช้ได้เลย
  (เหมาะโฮสต์ฟรีบน GitHub Pages / Vercel / Netlify)
- **Design system กลาง** (`css/style.css`) — ตัวแปรธีม, สีประจำแต่ละวิชา, component ทุกชนิดรวมที่เดียว
  ทำให้หน้าใหม่ "กลมกลืน" กับหน้าเดิมโดยอัตโนมัติ
- **ฟอนต์ไทยอ่านสบาย** — Prompt (หัวข้อ) + Sarabun (เนื้อหา) + JetBrains Mono (โค้ด) พร้อม fallback ฟอนต์ไทยของเครื่อง
- **สีประจำวิชา** — แต่ละภาษามีโทนสีจริงของมัน (HTML ส้ม, CSS น้ำเงิน, JS เหลือง, TS ฟ้า, AI ม่วง ...)
  ใช้แยกสีตามหน้า/การ์ด/ไอคอนให้จำง่าย
- **พื้นหลังมีมิติ** — ลายจุดกริดจาง ๆ + แสงเรืองสีประจำวิชาแต่ละหน้า
- **Drawer nav สร้างจาก JS จุดเดียว** — เพิ่ม/ลด/ย้ายคอร์สในอนาคตแก้แค่ `main.js` ไม่ต้องแตะทุกหน้า
- **Lab ปลอดภัย** — AI/TS lab "จำลอง" การทำงานใน sandbox โดย **ไม่ฝัง API key ใด ๆ** สอดคล้องกับบท Security ของเว็บเอง
- **เคารพ `prefers-reduced-motion`** — ปิดแอนิเมชันให้ผู้ที่ไวต่อการเคลื่อนไหว

---

## 📁 โครงสร้างไฟล์

```
Learn Web - Full Stack Developer/
├── index.html              หน้าแรก: hero + เส้นทางเรียนรู้ + ฟีเจอร์
├── html-course.html        หลักสูตร HTML (10 บท)
├── css-course.html         หลักสูตร CSS (11 บท)
├── js-course.html          หลักสูตร JavaScript (13 บท)
├── react-course.html       หลักสูตร React (10 บท)
├── ts-course.html          หลักสูตร TypeScript (8 บท)
├── tailwind-course.html    หลักสูตร TailwindCSS (7 บท)
├── next-course.html        หลักสูตร Next.js (8 บท)
├── node-course.html        หลักสูตร Node.js (8 บท)
├── sql-course.html         หลักสูตร SQL & Database (9 บท)
├── mongo-course.html       หลักสูตร MongoDB (8 บท)
├── auth-course.html        หลักสูตร Auth & Web Security (8 บท)
├── ai-course.html          หลักสูตร AI & Modern Protocols (8 บท)
├── cs-course.html          คอมพิวเตอร์ & อินเทอร์เน็ต (7 บท)
├── terminal-course.html    Terminal & File System (6 บท)
├── git-course.html         Git & GitHub (8 บท)
├── system-course.html      System & Business Design (6 บท)
├── assessment.html         ศูนย์แบบทดสอบ 8 วิชา
├── projects.html           Project Workshop 7 ชิ้น
├── resources.html          แหล่งเรียนรู้ต่อ 24 แหล่ง
│
├── css/
│   └── style.css           design system + ธีม + ทุก component + responsive
│
└── js/
    ├── main.js             ธีม, drawer nav, scrollspy, reveal, copy, highlight, hero typing
    ├── playground.js       Lab generic (HTML/CSS/JS/Tailwind)
    ├── quiz.js             checkpoint ท้ายบท + engine แบบทดสอบ
    ├── ts-lab.js           TypeScript transpiler + รันจริง + type diagnostics
    ├── ai-lab.js           AI chatbot จำลอง (streaming + tool-call/MCP)
    ├── react-lab.js        React playground (JSX → render)
    ├── node-lab.js         Node simulator (HTTP server + event loop)
    ├── sql-lab.js          SQL engine ในเบราว์เซอร์
    ├── mongo-lab.js        MongoDB simulator
    ├── shell-lab.js        Terminal & file system simulator
    ├── system-lab.js       BMC + Use Case builder
    └── terminal.js         Git/terminal จำลอง
```

---

## 📊 สถิติของโปรเจกต์

| รายการ | จำนวน |
|---|---|
| หลักสูตร | **16** |
| บทเรียน | **133** |
| Lab และโปรเจกต์ | **114** |
| ข้อสอบ (8 วิชา) | **80** |
| แหล่งเรียนรู้ต่อ | **24** |
| หน้า HTML | **20** |
| ไฟล์ JavaScript | **12** |

> ตัวเลขเหล่านี้สอดคล้องกับที่แสดงบนหน้าแรก (`hero-stats`) และนับจากไฟล์จริง

---

## 🚀 เริ่มใช้งาน

โปรเจกต์นี้เป็น **static site** — ไม่ต้องติดตั้งอะไร ไม่ต้อง build:

1. โคลนหรือดาวน์โหลดโฟลเดอร์โปรเจกต์นี้
2. เปิดไฟล์ **`index.html`** ด้วยเบราว์เซอร์ (ดับเบิลคลิกได้เลย)
3. เริ่มเรียนจากคอร์ส HTML หรือลองทำแบบทดสอบวัดระดับ

> 💡 บาง Lab (เช่น Tailwind, React, TypeScript, AI) โหลดไลบรารีจาก CDN **ครั้งเดียว** ตอนรันครั้งแรก
> ดังนั้นควรต่ออินเทอร์เน็ตในครั้งแรกที่เปิด Lab เหล่านั้น

### โฮสต์ออนไลน์ (ฟรี)

เนื่องจากเป็น static site ล้วน คุณสามารถอัปโหลดทั้งโฟลเดอร์ขึ้นบริการโฮสต์ฟรีได้ทันที:
- **GitHub Pages** — push ขึ้น repo แล้วเปิด Pages ใน Settings
- **Vercel / Netlify** — ลากโฟลเดอร์วาง หรือเชื่อม repo แล้ว deploy

---

## 🤝 ผู้สร้าง

สร้างจาก AI โดย **WichayaR** 

- 🐙 GitHub: [github.com/WichayaR](https://github.com/WichayaR)

---

<p align="center">
  เรียนสนุก · เข้าใจง่าย · ลงมือทำได้ทันที 🚀<br>
  <sub>© 2569 LearnWeb</sub>
</p>
