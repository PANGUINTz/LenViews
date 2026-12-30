// ขั้นที่ 3: สรุปเลนส์ที่ลูกค้าเลือก
import { $, ICON, esc, fmt, list } from '../dom';
import { app, findLens } from '../state';
import { RANGE_LABEL, SURFACE_LABEL } from '../config';
import { rxSummary, prodHtml, NO_STOCK_HTML } from '../rx';
import { isMultiZone } from '../preview/presets';

const features = (l) =>
  [l.blue && 'บลู', l.photo && 'ออโต้', l.emi && 'EMI', l.driving && 'ไดร์ฟ', SURFACE_LABEL[l.surface]].filter(Boolean).join(' · ') || '–';

const previewCta = (l) =>
  `<button class="pv-cta" data-pv="${l.id}"><span class="pv-thumb" aria-hidden="true">${ICON.eye}</span><span><b>ดูภาพการมองเห็นผ่านเลนส์นี้</b><small>${isMultiZone(l) ? 'โซนมองไกล · กลาง · ใกล้ และขอบที่พร่า' : 'เทียบภาพขอบเลนส์ Aspheric กับ Spherical'}</small></span><span aria-hidden="true">→</span></button>`;

export function renderSum() {
  if (!app.rec.length) {
    $('#sumCards').innerHTML = `<article class="card chosen">${NO_STOCK_HTML}${rxSummary()}</article>`;
    return;
  }
  const l = (app.picked && findLens(app.picked)) || app.rec[0].l;
  const spec = [
    ['ประเภท', esc(l.cat)],
    ['ระยะที่ชัด', RANGE_LABEL[l.type]],
    ['Index', l.idx.toFixed(2)],
    ['คุณสมบัติ', features(l)],
    ['UV', esc(l.uv)],
    ['การผลิต', prodHtml(l)],
  ];
  const others = app.rec.filter((x) => x.l.id !== l.id).sort((a, b) => b.l.price - a.l.price); // ราคามากไปน้อย

  $('#sumCards').innerHTML = `<article class="card chosen">
    <p class="eyebrow">${app.picked ? 'ลูกค้าเลือก' : 'แนะนำที่สุด (ยังไม่ได้เลือก)'}</p>
    <div class="chosen-head"><div><h2>${esc(l.name)}</h2><p class="by">${esc(l.brand)}</p></div><div class="price" data-n="${l.price}">${fmt(l.price)}</div></div>
    ${rxSummary()}
    ${previewCta(l)}
    <dl class="spec">${list(spec, ([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>
    <div class="two"><ul class="c pro">${list(l.pros, (p) => `<li>${esc(p)}</li>`)}</ul><ul class="c con">${list(l.cons, (p) => `<li>${esc(p)}</li>`)}</ul></div>
    <p class="alert soft">ขั้นต่อไป: ผู้ตรวจวัดสายตายืนยันค่าสายตาและความเหมาะสมก่อนสั่งเลนส์</p>
  </article>
  <div class="alts">${others.length ? '<p class="eyebrow">ตัวเลือกอื่น · แตะเพื่อเปลี่ยน</p>' : ''}${list(others, (x) => `<button class="alt" data-pick="${x.l.id}"><b>${esc(x.l.name)}</b><span>${esc(x.l.brand)}</span><em>${fmt(x.l.price)}</em></button>`)}</div>`;
}
