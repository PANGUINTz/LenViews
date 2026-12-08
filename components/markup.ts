// Static markup for the presentation. Edit copy here; behaviour lives in lib/engine.js.
// Flow (4 steps): ลูกค้า → แนะนำ+เปรียบเทียบ → ลองสวม → สรุป
const icon = (d: string) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

export const markup = `
<header class="top">
  <div class="brand"><i aria-hidden="true"></i>LensView</div>
  <nav id="nav" aria-label="ขั้นตอนการนำเสนอ"></nav>
  <div class="tools">
    <button class="ico" id="restart" title="เริ่มลูกค้าใหม่" aria-label="เริ่มลูกค้าใหม่">${icon('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>')}</button>
    <button class="ico" id="fs" title="เต็มจอ" aria-label="เต็มจอ">${icon('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')}</button>
    <a class="ico" href="/admin" title="แก้ไขข้อมูลเลนส์" aria-label="แก้ไขข้อมูลเลนส์">${icon('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>')}</a>
    <a class="ico" href="#doc" title="เอกสารออกแบบ" aria-label="เอกสารออกแบบ">${icon('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>')}</a>
  </div>
</header>
<main>

<section id="needs">
  <h1>ลูกค้าต้องการแบบไหน</h1>
  <p class="lead">แตะเลือกคำตอบ ระบบเลือกค่าที่พบบ่อยไว้ให้แล้ว เปลี่ยนเฉพาะข้อที่ไม่ตรง ผลแนะนำด้านขวาจะอัปเดตทันที</p>
  <div class="ask">
    <div class="ask-main">
      <div class="card" id="lifeForm"></div>
      <div class="card" id="rxForm"></div>
    </div>
    <aside class="ask-side">
      <div class="card live" id="livePick" aria-live="polite"></div>
    </aside>
  </div>
</section>

<section id="rec">
  <h1>3 ตัวเลือกที่เหมาะกับลูกค้า</h1>
  <p class="lead" id="recSum"></p>
  <div class="opts" id="recCards"></div>
  <p class="note fine">คะแนนช่วยตัดสินใจ ไม่ใช่การวินิจฉัยหรือการตรวจสายตา · ราคาไม่ได้เพิ่มคะแนน</p>

  <div class="cmp-wrap">
    <div class="cmp-head">
      <h2>เปรียบเทียบสเปก</h2>
      <p class="note">เปลี่ยนเลนส์ในแต่ละคอลัมน์ได้</p>
    </div>
    <div class="cmp-pick" id="cmpPick"></div>
    <div class="cmp" id="cmpGrid"></div>
  </div>
</section>


<section id="sum">
  <h1>สรุปเลนส์ที่ลูกค้าเลือก</h1>
  <p class="lead">ส่งต่อให้ผู้ตรวจวัดสายตายืนยันความเหมาะสมก่อนสั่งเลนส์</p>
  <div class="sum" id="sumCards"></div>
</section>

<section id="doc" class="doc">
  <button class="btn sm" onclick="history.back()">← กลับ</button>
  <h1>แนวคิดผลิตภัณฑ์และเอกสารออกแบบ</h1>
  <p class="lead">Part 1–5, 7, 8 แบบย่อ ส่วนต้นแบบที่ใช้งานได้คือขั้นตอนอื่น ๆ ทั้งหมดในหน้านี้ (Part 6)</p>
  <div id="docBody"></div>
</section>
</main>
<div class="foot" id="foot">
  <button class="btn" id="back">${icon('<path d="M15 18l-6-6 6-6"/>')}ย้อนกลับ</button>
  <div class="prog" aria-hidden="true"><b id="progb"></b></div>
  <button class="btn p" id="next">ถัดไป</button>
</div>
`;
// <section id="sim">
//   <div class="sim">
//     <div>
//       <div class="stage" id="stage">
//         <canvas id="cv"></canvas>
//         <div class="lab" id="labL"></div>
//         <div class="lab" id="labR"></div>
//         <svg class="frame" id="frame" preserveAspectRatio="none"></svg>
//         <div class="disc">ภาพสาธิตหลักการเท่านั้น ไม่ใช่ภาพการมองเห็นจริงและไม่ใช่การตรวจสายตา</div>
//       </div>
//       <div class="chips scen" id="scen"></div>
//       <p class="note">ลากเพื่อหันศีรษะ · บีบสองนิ้วเพื่อซูม · ในกรอบคือภาพผ่านเลนส์ นอกกรอบคือสายตาที่ไม่ได้แก้ไข</p>
//     </div>
//     <div class="panel">
//       <div class="card">
//         <h3>สลับให้ลูกค้าเห็นความต่าง</h3>
//         <div class="seg" id="mode"><span class="pill"></span><button data-m="off">ถอดแว่น</button><button data-m="a" class="on">เลนส์ A</button><button data-m="b">เลนส์ B</button></div>
//         <label class="fld"><span>เลนส์ A</span><select id="lensA"></select></label>
//         <label class="fld"><span>เลนส์ B</span><select id="lensB"></select></label>
//       </div>
//       <details class="card more">
//         <summary>ปรับการจำลองละเอียด</summary>
//         <label class="sw">เปิดเอฟเฟกต์จำลอง <input type="checkbox" id="fx" checked></label>
//         <div id="sliders"></div>
//         <button class="btn sm" id="simReset">รีเซ็ตค่า</button>
//       </details>
//     </div>
//   </div>
// </section>

