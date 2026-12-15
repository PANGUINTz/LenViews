// หน้าต่าง (dialog) ภาพตัวอย่างการมองเห็น + คำอธิบายเลนส์ Lab กับเลนส์สต๊อก
// เปิดจากปุ่มที่มี data-pv="<lens id>" · data-pvlab = เปิดแล้วเลื่อนไปที่คำอธิบาย Lab/สต๊อก
import { $, G, ICON, esc, list, on } from '../dom';
import { findLens } from '../state';
import { PRODUCTION_LABEL } from '../config';
import { labInfo, prodState } from '../rx';
import { PRESETS, hasPreview, presetFor, presetById, zoneShape } from './presets';
import { sceneHtml, loadScenePhoto } from './scene';

const view = {
  lensId: null,
  preset: null, // รุ่นที่กำลังแสดง (null = รุ่นของเลนส์นี้)
  wearing: true, // false = ภาพตอนไม่สวมแว่น
  showZones: true,
};

/* ---------- Parts ---------- */

function presetPicker(own) {
  const chips = list(PRESETS, (p) => `<button class="chip${p.id === view.preset ? ' on' : ''}" data-pvl="${p.id}">${esc(p.name)}${p.id === own ? ' <small>(เลนส์นี้)</small>' : ''}</button>`);
  return `<div class="pv-pick"><span class="note">เทียบรุ่น</span>${chips}</div>`;
}

function stage(p) {
  const { path, mask } = zoneShape(p);
  const cls = (view.wearing ? '' : ' bare') + (p.blue && view.wearing ? ' blue' : '');
  const overlay =
    view.showZones && view.wearing
      ? `<svg class="pv-outline" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${path}"/></svg>
      ${list(p.zones, ([t, s, y]) => `<span class="pv-zone" style="top:${y}%"><b>${t}</b>${s}</span>`)}
      <span class="pv-side l">พร่า</span><span class="pv-side r">พร่า</span>`
      : '';
  return `<div class="pv-stage${cls}" style="--mask:${mask}">
      <div class="pv-l blur">${sceneHtml()}</div><div class="pv-l sharp">${sceneHtml()}</div>
      ${overlay}
    </div>`;
}

function visionSection(l) {
  const own = presetFor(l);
  if (!view.preset) view.preset = own;
  const p = presetById(view.preset);
  const isOwn = view.preset === own;
  const caption = view.wearing ? (isOwn ? 'สวมเลนส์นี้' : 'เทียบ ' + esc(p.name)) + ': ' + esc(p.side) : 'ภาพเมื่อไม่ได้สวมแว่น: พร่าทุกระยะ';

  return `${presetPicker(own)}
    ${stage(p)}
    <p class="pv-cap${view.wearing ? '' : ' off'}">${caption}</p>
    <div class="pv-ctl">
      <div class="seg pv-seg"><button data-pvm="off" class="${view.wearing ? '' : 'on'}">ไม่สวมแว่น</button><button data-pvm="on" class="${view.wearing ? 'on' : ''}">${isOwn ? 'สวมเลนส์นี้' : 'สวมรุ่นนี้'}</button></div>
      <label class="sw">แสดงโซน <input type="checkbox" id="pvZ" ${view.showZones ? 'checked' : ''}></label>
    </div>
    <ol class="pv-how"><li><b>มองไกล</b> เงยหน้า มองผ่านส่วนบนของเลนส์</li><li><b>มองจอ</b> ลดสายตาลงเล็กน้อย</li><li><b>อ่านหนังสือ</b> ก้มตามองผ่านส่วนล่าง</li><li><b>มองด้านข้าง</b> หันศีรษะไปทางนั้น แทนการกลอกตา</li></ol>
    <p class="note">ภาพสาธิตหลักการเท่านั้น ไม่ใช่ภาพการมองเห็นจริง · ส่วนใหญ่ปรับตัวได้ภายใน 1–2 สัปดาห์</p>`;
}

/** เปรียบเลนส์สต๊อก = เสื้อสำเร็จรูป, เลนส์ Lab = เสื้อตัดตามตัว (ไฮไลต์แบบที่ตรงกับเลนส์นี้) */
function labSection(l) {
  const state = prodState(l);
  const is = (k) => (state === k ? ' is' : '');
  return `<div class="pv-lab" id="pvLab">
    <h3>เลนส์ Lab กับ เลนส์สต๊อก ต่างกันอย่างไร</h3>
    <p class="note">เปรียบง่าย ๆ เหมือน <b>เสื้อสำเร็จรูป</b> กับ <b>เสื้อตัดตามตัว</b></p>
    <div class="pv-two">
     <div class="pv-opt${is('stock')}"><span class="pv-ic" aria-hidden="true">📦</span><h4>เลนส์สต๊อก</h4><p class="pv-sub">เหมือนเสื้อสำเร็จรูป</p>
      <ul><li>ผลิตไว้ล่วงหน้าตามค่าสายตาที่พบบ่อย</li><li>มีของพร้อม <b>รับแว่นได้เร็ว</b></li><li>เหมาะกับเลนส์ระยะเดียว ค่าสายตาไม่สูงมาก</li></ul></div>
     <div class="pv-opt${is('lab')}"><span class="pv-ic" aria-hidden="true">🔬</span><h4>เลนส์สั่งผลิต Lab</h4><p class="pv-sub">เหมือนเสื้อตัดตามตัว</p>
      <ul><li>ฝนเลนส์ใหม่ตามค่าสายตาของลูกค้าคนนี้โดยเฉพาะ</li><li>จำเป็นสำหรับ <b>โปรเกรสซีฟ / Office</b> และสายตาสูงหรือเอียงมาก</li><li>ต้อง <b>รอผลิตหลายวัน</b> ร้านจะแจ้งวันรับแว่น</li></ul></div>
    </div>
    <p class="pv-verdict ${state}">เลนส์นี้สำหรับลูกค้า: <b>${PRODUCTION_LABEL[state]}</b><span>${esc(labInfo(l).why)}</span></p>
    <p class="note">คุณภาพการมองเห็นเท่ากันทั้งสองแบบ ต่างกันที่ช่วงค่าสายตาที่รองรับและเวลารอ</p>
   </div>`;
}

/* ---------- Render ---------- */

function render(scrollToLab = false) {
  const l = findLens(view.lensId);
  const dlg = $('#pv');
  if (!l || !dlg) return;
  const withVision = hasPreview(l);

  dlg.innerHTML = `<div class="pv-box">
   <header class="pv-head"><div><p class="eyebrow">${withVision ? 'ภาพตัวอย่างการมองเห็น' : 'การผลิตเลนส์'}</p><h2 id="pvTitle">${esc(l.name)}</h2><p class="by">${esc(l.brand)} · ${esc(l.design || l.cat)}</p></div>
   <button class="ico" data-pvclose aria-label="ปิด">${ICON.close}</button></header>
   ${withVision ? visionSection(l) : ''}
   ${labSection(l)}</div>`;

  if (!dlg.open) dlg.showModal();
  if (scrollToLab) {
    requestAnimationFrame(() => $('#pvLab').scrollIntoView({ block: 'start' }));
  } else if (G) {
    // ค่อย ๆ เปลี่ยนจากภาพพร่าเป็นภาพชัด (หรือกลับกัน)
    G.fromTo('#pv .pv-stage .sharp', { opacity: view.wearing ? 0 : 1 }, { opacity: view.wearing ? 1 : 0, duration: 0.6, ease: 'power2.out', clearProps: 'opacity' });
  }
}

/* ---------- Events ---------- */

export function initPreview() {
  loadScenePhoto();

  on('click', '[data-pv]', (btn) => {
    Object.assign(view, { lensId: btn.dataset.pv, preset: null, wearing: true });
    render(!!btn.dataset.pvlab);
  });
  on('click', '#pv [data-pvclose]', () => $('#pv').close());
  on('click', '#pv [data-pvm]', (btn) => {
    view.wearing = btn.dataset.pvm === 'on';
    render();
  });
  on('click', '#pv [data-pvl]', (btn) => {
    Object.assign(view, { preset: btn.dataset.pvl, wearing: true });
    render();
  });
  on('change', '#pvZ', (box) => {
    view.showZones = box.checked;
    render();
  });
  // แตะพื้นหลังนอกกล่องเพื่อปิด
  document.addEventListener('click', (e) => {
    if (e.target.id === 'pv') e.target.close();
  });
  // เปลี่ยนหน้า (เช่นกดย้อนกลับของเบราว์เซอร์) ขณะหน้าต่างเปิดอยู่ → ปิดหน้าต่าง
  addEventListener('hashchange', () => {
    const dlg = $('#pv');
    if (dlg?.open) dlg.close();
  });
}
