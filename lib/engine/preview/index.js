// หน้าต่าง (dialog) ภาพตัวอย่างการมองเห็น + คำอธิบายเลนส์ Lab กับเลนส์สต๊อก
// เปิดตอนกด "ลูกค้าเลือกตัวนี้" (openChoose: มีปุ่มยืนยัน) หรือ
// มี 3 แท็บ: โปรเกรสซีฟ (โซนไกล/กลาง/ใกล้), Office / Desk (กลาง/ใกล้) และ Aspheric / Spherical (ผิวเลนส์)
// เปิดจากปุ่มที่มี data-pv="<lens id>" · data-pvlab = เปิดแล้วเลื่อนไปที่คำอธิบาย Lab/สต๊อก
import { $, G, ICON, esc, list, on } from '../dom';
import { findLens } from '../state';
import { PRODUCTION_LABEL } from '../config';
import { addValue, labInfo, lensPower, prodState } from '../rx';
import { OFFICE, PRESETS, presetFor, presetById, withAdd } from './presets';
import { loadScenePhoto } from './scene';
import { stageHtml } from './stage';
import { paintSurfaces, surfaceHtml } from './surface';

const TABS = [['zones', 'โปรเกรสซีฟ'], ['office', 'Office / Desk'], ['surface', 'Aspheric / Spherical']];

/** แท็บที่ตรงกับประเภทเลนส์ */
const tabFor = (l) => ({ pal: 'zones', off: 'office' })[l.type] || 'surface';

const view = {
  lensId: null,
  tab: 'zones',
  preset: null, // รุ่นที่กำลังแสดง (null = รุ่นของเลนส์นี้)
  wearing: true, // false = ภาพตอนไม่สวมแว่น
  showZones: true,
  showGrid: true,
  coat: { blue: false, photo: false, sun: true }, // เริ่มตามคุณสมบัติของเลนส์ · sun = กลางแดด (มีผลเมื่อเปิดออโต้)
  choosing: false, // true = เปิดจากปุ่มเลือก แสดงปุ่มยืนยันไปหน้าสรุป
};

/* ---------- Parts ---------- */

function presetPicker(own) {
  const chips = list(PRESETS, (p) => `<button class="chip${p.id === view.preset ? ' on' : ''}" data-pvl="${p.id}">${esc(p.name.replace('Progressive ', ''))}${p.id === own ? ' <small>(เลนส์นี้)</small>' : ''}</button>`);
  return `<div class="pv-pick"><span class="note">เทียบรุ่น</span>${chips}</div>`;
}

/** เลือกบลู / ออโต้ · ออโต้มีสวิตช์ในร่ม / กลางแดด */
function coatPicker() {
  const { blue, photo, sun } = view.coat;
  const chip = (k, name, is) => `<button class="chip${is ? ' on' : ''}" aria-pressed="${is}" data-pvc="${k}">${name}</button>`;
  const light = photo
    ? `<div class="seg pv-seg pv-light"><button data-pvs="in" class="${sun ? '' : 'on'}">ในร่ม</button><button data-pvs="sun" class="${sun ? 'on' : ''}">กลางแดด</button></div>`
    : '';
  return `<div class="pv-pick pv-coat"><span class="note">คุณสมบัติ</span>${chip('blue', 'บลู', blue)}${chip('photo', 'ออโต้', photo)}${light}</div>`;
}

/** โปสเตอร์อธิบายเลนส์ออโต้ (public/vision/photo-blue-cut.jpg) แสดงเมื่อเปิดออโต้ */
const photoPoster = () =>
  view.coat.photo
    ? '<img class="pv-poster" src="/vision/photo-blue-cut.jpg" width="750" height="500" alt="Photo Blue Cut: เลนส์เปลี่ยนสีตามความเข้มของรังสี UV ในร่มใส กลางแดดเข้มขึ้น และป้องกันแสงสีฟ้าจากหน้าจอ">'
    : '';

/** ภาพแบ่งโซน + ปุ่มควบคุม + โปสเตอร์ออโต้ (จอกว้างอยู่แถวเดียวกับภาพ มือถืออยู่ใต้ปุ่ม) */
const zoneView = (p, isOwn) => `<div class="pv-zv${view.coat.photo ? ' duo' : ''}">
    ${stageHtml(p, { wearing: view.wearing, zones: view.showZones, coat: view.coat })}
    <div class="pv-zc">${zoneControls(isOwn)}</div>
    ${photoPoster()}
    </div>`;

function officeTab(l) {
  return `${zoneView(withAdd(OFFICE, addValue()), l.type === 'off')}
    <p class="note pv-demo">${OFFICE.side}</p>`;
}

const zoneControls = (isOwn) => `${coatPicker()}
    <div class="pv-ctl">
      <div class="seg pv-seg"><button data-pvm="off" class="${view.wearing ? '' : 'on'}">ไม่สวมแว่น</button><button data-pvm="on" class="${view.wearing ? 'on' : ''}">${isOwn ? 'สวมเลนส์นี้' : 'สวมรุ่นนี้'}</button></div>
      <label class="sw">แสดงโซน <input type="checkbox" id="pvZ" ${view.showZones ? 'checked' : ''}></label>
    </div>`;

function zonesTab(l) {
  const own = l.type === 'pal' ? presetFor(l) : null; // เลนส์ประเภทอื่นดูเทียบได้ แต่ไม่ใช่รุ่นของตัวเอง
  if (!view.preset) view.preset = own || 'std';
  const add = addValue();
  const p = withAdd(presetById(view.preset), add);
  const isOwn = view.preset === own;

  return `
    <div class="pv-cap">
      ${presetPicker(own)}
    </div>
    ${zoneView(p, isOwn)}`;
}

function surfaceTab(l) {
  return `<div class="pv-zv${view.coat.photo ? ' duo trio' : ''}">
    ${surfaceHtml({ power: lensPower(), own: l.surface, wearing: view.wearing, grid: view.showGrid, coat: view.coat })}
    <div class="pv-zc">${coatPicker()}
    <div class="pv-ctl">
      <div class="seg pv-seg"><button data-pvm="off" class="${view.wearing ? '' : 'on'}">ไม่สวมแว่น</button><button data-pvm="on" class="${view.wearing ? 'on' : ''}">สวมเลนส์</button></div>
      <label class="sw">แสดงเส้นตาราง <input type="checkbox" id="pvG" ${view.showGrid ? 'checked' : ''}></label>
    </div>
    <p class="note pv-demo">ภาพจำลองเพื่ออธิบายความต่าง ค่าสายตายิ่งสูงยิ่งเห็นต่างกันมาก</p></div>
    ${photoPoster()}
    </div>`;
}

const PANELS = { zones: zonesTab, office: officeTab, surface: surfaceTab };

const visionSection = (l) => `
    <div class="pv-tabs" role="tablist" aria-label="ชนิดภาพตัวอย่าง">${list(TABS, ([id, name]) => `<button role="tab" id="pvt-${id}" aria-controls="pvPanel" aria-selected="${id === view.tab}" tabindex="${id === view.tab ? 0 : -1}" data-pvt="${id}">${name}</button>`)}</div>
    <div role="tabpanel" id="pvPanel" aria-labelledby="pvt-${view.tab}">${PANELS[view.tab](l)}</div>`;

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
    <p class="pv-verdict v-${state}">เลนส์นี้สำหรับลูกค้า: <b>${PRODUCTION_LABEL[state]}</b><span>${esc(labInfo(l).why)}</span></p>
    <p class="note">คุณภาพการมองเห็นเท่ากันทั้งสองแบบ ต่างกันที่ช่วงค่าสายตาที่รองรับและเวลารอ</p>
   </div>`;
}

/* ---------- Render ---------- */

let shown = ''; // ภาพล่าสุดที่แสดง: เล่นภาพค่อย ๆ ชัดเฉพาะเมื่อเปลี่ยนรุ่นหรือสวม/ไม่สวม

function render(scrollToLab = false) {
  const l = findLens(view.lensId);
  const dlg = $('#pv');
  if (!l || !dlg) return;

  dlg.innerHTML = `<div class="pv-box">
   <header class="pv-head"><div><p class="eyebrow">ภาพตัวอย่างการมองเห็น</p><h2 id="pvTitle">${esc(l.name)}</h2><p class="by">${esc(l.brand)} · ${esc(l.design || l.cat)}</p></div>
   <button class="ico" data-pvclose aria-label="ปิด">${ICON.close}</button></header>
   ${visionSection(l)}
   ${labSection(l)}
   ${view.choosing ? `<div class="pv-act"><button class="btn" data-pvclose>เลือกตัวอื่น</button><button class="btn p" data-confirm="${l.id}">ยืนยันเลือกตัวนี้ →</button></div>` : ''}</div>`;

  if (!dlg.open) dlg.showModal();
  const key = [view.lensId, view.tab, view.preset, view.wearing].join();
  const changed = key !== shown;
  shown = key;
  if (view.tab === 'surface') paintSurfaces();
  if (scrollToLab) {
    requestAnimationFrame(() => $('#pvLab').scrollIntoView({ block: 'start' }));
  } else if (G && changed && view.tab !== 'surface') {
    // ค่อย ๆ เปลี่ยนจากภาพพร่าเป็นภาพชัด (หรือกลับกัน)
    G.fromTo('#pv .pv-stage .sharp', { opacity: view.wearing ? 0 : 1 }, { opacity: view.wearing ? 1 : 0, duration: 0.6, ease: 'power2.out', clearProps: 'opacity' });
  }
}

/** เริ่มดูเลนส์ตัวใหม่: เปิดแท็บที่ตรงกับประเภทเลนส์ */
function openLens(id, choosing) {
  const l = findLens(id);
  if (!l) return;
  shown = '';
  Object.assign(view, { lensId: id, tab: tabFor(l), preset: null, wearing: true, choosing, coat: { blue: !!l.blue, photo: !!l.photo, sun: true } });
}

/** ลูกค้ากดเลือกเลนส์: แสดงภาพตามค่าสายตาก่อน แล้วให้ยืนยัน */
export function openChoose(id) {
  openLens(id, true);
  render();
  $('#pv').scrollTop = 0;
}

/* ---------- Events ---------- */

export function initPreview() {
  loadScenePhoto();

  on('click', '[data-pv]', (btn) => {
    openLens(btn.dataset.pv, false);
    render(!!btn.dataset.pvlab);
  });
  on('click', '#pv [data-pvclose]', () => $('#pv').close());
  const showTab = (id) => {
    view.tab = id;
    render();
    $(`#pvt-${id}`).focus({ preventScroll: true });
  };
  on('click', '#pv [data-pvt]', (btn) => showTab(btn.dataset.pvt));
  on('keydown', '#pv [data-pvt]', (btn, e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const at = TABS.findIndex(([id]) => id === btn.dataset.pvt) + (e.key === 'ArrowRight' ? 1 : -1);
    showTab(TABS.at(at % TABS.length)[0]);
  });
  on('click', '#pv [data-pvc]', (btn) => {
    const k = btn.dataset.pvc;
    view.coat[k] = !view.coat[k];
    if (k === 'photo') view.coat.sun = true;
    render();
    $(`#pv [data-pvc="${k}"]`).focus({ preventScroll: true });
    // เพิ่งเปิดออโต้: เลื่อนให้เห็นโปสเตอร์ถ้าอยู่ใต้จอ
    if (k === 'photo') $('#pv .pv-poster')?.scrollIntoView({ block: 'nearest', behavior: G ? 'smooth' : 'auto' });
  });
  on('click', '#pv [data-pvs]', (btn) => {
    view.coat.sun = btn.dataset.pvs === 'sun';
    render();
    $(`#pv [data-pvs="${btn.dataset.pvs}"]`).focus({ preventScroll: true });
  });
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
  on('change', '#pvG', (box) => {
    view.showGrid = box.checked;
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
