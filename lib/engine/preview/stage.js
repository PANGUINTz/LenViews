// ภาพจำลองการมองผ่านเลนส์: ชั้นพร่าเต็มภาพ + ชั้นชัดที่ตัดตามรูปโซน + ป้ายไกล/กลาง/ใกล้
import { list } from '../dom';
import { zoneShape } from './presets';
import { sceneHtml } from './scene';

/**
 * คลาสโทนสีของภาพ
 * บลู = อมเหลืองเล็กน้อย · ออโต้ = กลางแดดเลนส์เข้มขึ้น ในร่มใสเหมือนเลนส์ปกติ
 * @param {{ blue?: boolean, photo?: boolean, sun?: boolean }} coat
 */
export function coatClass(coat, wearing) {
  const sun = coat.photo && coat.sun;
  return (sun ? ' sun' : '') + (wearing && coat.blue ? ' blue' : '') + (wearing && sun ? ' dark' : '');
}

/**
 * @param p รุ่นเลนส์ (presetById / withAdd)
 * ป้ายโซนอยู่ชิดซ้าย ไม่บังช่องมองที่แคบลงตามค่า ADD
 * @param {{ wearing?: boolean, zones?: boolean, coat?: object }} opt
 */
export function stageHtml(p, { wearing = true, zones = true, coat = {} } = {}) {
  const { path, mask } = zoneShape(p);
  const cls = (wearing ? '' : ' bare') + coatClass(coat, wearing);
  const overlay =
    zones && wearing
      ? `<svg class="pv-outline" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${path}"/></svg>
      ${list(p.zones, ([t, s, y]) => `<span class="pv-zone" style="top:${y}%"><b>${t}</b>${s}</span>`)}
      <span class="pv-side r">พร่า</span>`
      : '';
  const blur = p.blur && wearing ? `;--blur:${p.blur}px` : '';
  return `<div class="pv-stage${cls}" style="--mask:${mask}${blur}">
      <div class="pv-l blur">${sceneHtml()}</div><div class="pv-l sharp">${sceneHtml()}</div>
      ${overlay}
    </div>`;
}
