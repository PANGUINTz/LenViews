// การเปลี่ยนหน้า (ใช้ #hash): แท็บด้านบน, ปุ่มย้อนกลับ/ถัดไป, แถบความคืบหน้า
import { $, $$, G, on, reveal } from './dom';
import { STEPS } from './config';

let current = 0; // index ของขั้นที่แสดงอยู่
let leaving = null; // tween ที่กำลังจางหน้าเก่าออก
let hooks ={ onRestart: () => {}, onEnter: () => {} };

export const go = (id) => (location.hash = id);

function update() {
  const hash = location.hash.slice(1);
  const step = STEPS.some(([id]) => id === hash) ? hash : 'needs';
  const shown = hash === 'doc' ? 'doc' : step; // #doc = เอกสารออกแบบ (ไม่ใช่ขั้นตอน)
  const index = Math.max(0, STEPS.findIndex(([id]) => id === step));
  const dir = index >= current ? 1 : -1;

  const show = () => {
    $$('section').forEach((s) => s.classList.toggle('on', s.id === shown));
    window.scrollTo(0, 0);
    reveal($('#' + shown), dir);
    hooks.onEnter(shown);
  };
  // กดสลับหน้าเร็ว ๆ: ยกเลิกการจางหน้าเก่าที่ยังเล่นไม่จบ ไม่งั้นมันจะเปิดหน้าปลายทางเดิมทับหน้าที่เลือกล่าสุด
  if (leaving) {
    leaving.kill();
    leaving = null;
  }
  const old = $('section.on');
  if (G && old) G.killTweensOf(old);
  if (G && old && old.id !== shown) {
    leaving = G.to(old, {
      opacity: 0, x: -24 * dir, duration: 0.2, ease: 'power1.in',
      onComplete: () => { leaving = null; G.set(old, { clearProps: 'all' }); show(); },
    });
  } else {
    if (G && old) G.set(old, { clearProps: 'all' }); // กลับมาหน้าเดิมกลางคันการจาง
    show();
  }

  current = index;
  const last = STEPS.length - 1;
  $$('#nav a').forEach((a, i) => {
    a.classList.toggle('on', i === current && shown !== 'doc');
    a.classList.toggle('done', i < current);
  });
  $('#foot').style.display = shown === 'doc' ? 'none' : '';
  $('#back').disabled = current === 0;
  $('#back').style.visibility = current === 0 ? 'hidden' : '';
  $('#next').textContent = current === last ? 'เริ่มลูกค้าคนใหม่' : (step === 'needs' ? 'ดูตัวเลือกที่แนะนำ' : 'ไปขั้นถัดไป: ' + STEPS[current + 1][1]) + ' →';
  $('#progb').style.transform = `scaleX(${current / last})`;
}

/** หน้าปัจจุบันถูกแสดงซ้ำ (ใช้ตอนเริ่มลูกค้าใหม่ขณะอยู่หน้าแรก) */
export const refresh = update;

/**
 * @param {{ onRestart: () => void, onEnter?: (sectionId: string) => void }} h
 */
export function initRouter(h) {
  hooks = { ...hooks, ...h };

  $('#nav').innerHTML = STEPS.map(([id, t]) => `<a href="#${id}" data-id="${id}"><span>${t}</span></a>`).join('');
  STEPS.forEach(([id], i) => id !== 'sim' && $('#' + id)?.insertAdjacentHTML('afterbegin', `<div class="steplab">ขั้นที่ ${i + 1} จาก ${STEPS.length}</div>`));

  $('#back').onclick = () => current > 0 && go(STEPS[current - 1][0]);
  $('#next').onclick = () => (current < STEPS.length - 1 ? go(STEPS[current + 1][0]) : hooks.onRestart());
  on('click', '[data-go]', (el) => go(el.dataset.go));
  addEventListener('hashchange', update);
}
