// Lensel presentation engine — entry point.
// Renders into the static markup in components/markup.ts. Lens data comes from data/lenses.json.
//
// แก้อะไร ที่ไหน:
//   config.js            คำถาม ข้อความ เกณฑ์งบ ช่วงสต๊อก ชื่อขั้นตอน
//   scoring.js           วิธีให้คะแนนและเลือก 3 อันดับ
//   rx.js                ช่องกรอกค่าสายตา + สถานะสต๊อก/Lab
//   views/*.js           หน้าจอแต่ละขั้น (ลูกค้า, แนะนำ, เปรียบเทียบ, สรุป)
//   preview/presets.js   รุ่นเลนส์ในภาพตัวอย่างการมองเห็น
//   preview/stage.js     ภาพจำลองโซนชัด/พร่า ความกว้างตามค่า ADD
//   preview/surface.js   ภาพเทียบผิวเลนส์ Aspheric / Spherical
//   preview/index.js     หน้าต่างภาพตัวอย่าง + คำอธิบาย Lab/สต๊อก
//   router.js            การเปลี่ยนหน้าและปุ่มย้อนกลับ/ถัดไป
//   sim/                 โหมดจำลอง 3 มิติ (ปิดอยู่)
import { $, fillScores, on, reveal } from './dom';
import { S, app, findLens, resetSession, restoreSession, saveSession } from './state';
import { recommend } from './scoring';
import { bindRx, prodState, renderRxRead, rxInfo } from './rx';
import { bindChips, renderForms, renderLive } from './views/needs';
import { renderRec } from './views/recommend';
import { bindCmp, renderCmp } from './views/compare';
import { renderSum } from './views/summary';
import { initPreview, openChoose } from './preview';
import { go, initRouter, refresh } from './router';
import { clearSimLenses, enterSim, initSim, resetSim, showInSim, syncSimLenses } from './sim';
import { renderDoc } from './doc';

/** คำนวณคำแนะนำใหม่จากคำตอบปัจจุบัน แล้ววาดทุกหน้าใหม่ */
function compute() {
  const rx = rxInfo();
  S.dist = rx.level;
  renderRxRead();

  const { rec, note } = recommend(app.lenses, S, prodState);
  // เลนส์ที่ลูกค้าเลือกไว้ยังอยู่ ถ้ายังติด 3 อันดับหลังแก้คำตอบ
  const picked = rec.some((x) => x.l.id === app.picked) ? app.picked : null;
  Object.assign(app, { rec, recNote: note, cmpIds: rec.map((x) => x.l.id), picked });
  saveSession();

  renderRec();
  renderCmp();
  renderSum();
  renderLive();
  syncSimLenses();

  const current = $('section.on');
  if (current && ['rec', 'sum'].includes(current.id)) fillScores(current);
}

/** เริ่มลูกค้าคนใหม่: ล้างคำตอบทั้งหมดแล้วกลับไปหน้าแรก */
function restart() {
  resetSession();
  clearSimLenses();
  renderForms();
  compute();
  resetSim();
  if (location.hash === '#needs') refresh();
  else go('needs');
}

function toggleFullscreen() {
  try {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => {});
  } catch {}
}

function bindActions() {
  const choose = (id) => {
    app.picked = id;
    saveSession();
    renderSum();
    go('sum');
  };
  // แสดงภาพการมองเห็นก่อน แล้วยืนยันไปหน้าสรุป
  on('click', '[data-choose]', (el) => openChoose(el.dataset.choose));
  on('click', '[data-confirm]', (el) => choose(el.dataset.confirm));
  on('click', '[data-pick]', (el) => {
    app.picked = el.dataset.pick;
    saveSession();
    renderSum();
    reveal($('#sum'), 1);
  });
  on('click', '[data-sim]', (el) => {
    showInSim(el.dataset.sim);
    go('sim');
  });
  $('#restart').onclick = restart;
  $('#fs').onclick = toggleFullscreen;
}

let mounted = false;

export function mount(lenses) {
  if (mounted) return;
  mounted = true;
  // Hot reload (npm run dev) loads a new copy of this module while the page is still open.
  // A second engine would double every listener (taps toggle twice = "stuck" UI),
  // so reload the page to start clean with the new code.
  if (window.__lenselEngine) {
    location.reload();
    return;
  }
  window.__lenselEngine = true;

  app.lenses = lenses;
  const cmpIds = restoreSession();

  initRouter({ onRestart: restart, onEnter: (id) => id === 'sim' && enterSim() });
  initSim();
  initPreview();
  bindChips(compute);
  bindRx(compute);
  bindCmp();
  bindActions();
  renderDoc();

  renderForms();
  compute();
  if (cmpIds?.length === app.cmpIds.length && cmpIds.every((id) => prodState(findLens(id)) !== 'lab')) {
    app.cmpIds = cmpIds;
    renderCmp();
    saveSession();
  }
  resetSim();
  refresh();
}
