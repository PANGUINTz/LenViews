// ขั้นที่ 2 (ล่าง): ตารางเปรียบเทียบสเปก (คอลัมน์ตามจำนวนตัวเลือกที่แนะนำ) เปลี่ยนเลนส์ในแต่ละคอลัมน์ได้
import { $, $$, G, esc, fmt, list, on } from '../dom';
import { app, findLens, saveSession } from '../state';
import { SURFACE_LABEL } from '../config';
import { prodHtml, prodState } from '../rx';

const dots = (n) => `<span class="dots" aria-label="${n} จาก 5">${list([1, 2, 3, 4, 5], (i) => `<i class="${i <= n ? 'f' : ''}"></i>`)}</span>`;
const yesNo = (b) => (b ? '<span style="color:var(--ok)">✓ มี</span>' : '<span class="note">— ไม่มี</span>');

/** แถวของตาราง: [หัวข้อ, (lens) => HTML] — เพิ่ม/ลบแถวได้ที่นี่ */
const ROWS = [
  ['ประเภท', (l) => esc(l.cat)],
  ['ดีไซน์', (l) => ['', null, '-'].includes(l.design) ? '<span class="note">— ไม่มี</span>' : esc(l.design)],
  ['ผิวเลนส์', (l) => SURFACE_LABEL[l.surface] || '<span class="note">— ไม่ระบุ</span>'],
  ['Index (ความบาง)', (l) => `${l.idx.toFixed(2)} ${dots(Math.round((l.idx - 1.45) * 20))}`],
  ['UV', (l) => ['', null, '-'].includes(esc(l.uv)) ? '<span class="note">— ไม่มี</span>' : esc(l.uv)],
  ['บลู', (l) => yesNo(l.blue)],
  ['ออโต้', (l) => yesNo(l.photo)],
  ['EMI', (l) => yesNo(l.emi)],
  ['ไดร์ฟ', (l) => yesNo(l.driving)],
  ['ระยะที่ชัด', (l) => ({ sv: 'ระยะเดียว', off: 'กลาง-ใกล้', pal: 'ไกล-กลาง-ใกล้ (มีโซนพร่าด้านข้าง)', bi: 'ไกล-ใกล้'})[l.type]],
  ['การผลิต', prodHtml],
  ['ราคา', (l) => `<b>${fmt(l.price)}</b>`],
];

export function renderCmp() {
  // เลือกเทียบได้เฉพาะเลนส์ที่มีสต๊อกตรงค่าสายตา
  const inStock = app.lenses.filter((l) => prodState(l) !== 'lab');
  const options = (selected) => list(inStock, (l) => `<option value="${l.id}"${l.id === selected ? ' selected' : ''}>${esc(l.name)} · ${esc(l.brand)}</option>`);
  $('.cmp-wrap').hidden = !app.cmpIds.length;
  $('.cmp-wrap').style.setProperty('--cols', app.cmpIds.length || 1);
  $('#cmpPick').innerHTML = list(app.cmpIds, (id, i) => `<label class="fld"><span>คอลัมน์ ${i + 1}</span><select data-slot="${i}">${options(id)}</select></label>`);

  const lenses = app.cmpIds.map(findLens);
  $('#cmpGrid').innerHTML =
    `<div class="h k"></div>${list(lenses, (l) => `<div class="h">${esc(l.name)}</div>`)}` +
    list(ROWS, ([label, cell], i) => {
      const zebra = i % 2 ? '' : ' zebra'; // แถวสลับสี
      return `<div class="k${zebra}">${label}</div>${list(lenses, (l) => `<div class="${zebra}">${cell(l)}</div>`)}`;
    });
}

export function bindCmp() {
  on('change', '[data-slot]', (select) => {
    const col = +select.dataset.slot;
    app.cmpIds[col] = select.value;
    saveSession();
    renderCmp();
    if (!G) return;
    const cells = $$('#cmpGrid > div').filter((_, j) => j % (app.cmpIds.length + 1) === col + 1);
    G.fromTo(cells, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out', stagger: 0.02, clearProps: 'all' });
  });
}
