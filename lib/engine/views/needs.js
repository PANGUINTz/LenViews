// ขั้นที่ 1: คำถามลูกค้า + การ์ด "ผลแนะนำตอนนี้" ด้านขวา
import { $, $$, G, esc, fmt, list, on } from '../dom';
import { S, app } from '../state';
import { QUESTIONS, RANK_LABELS } from '../config';
import { rxBlock, prodState } from '../rx';

/** ชุดชิปของคำถามหนึ่งข้อ */
function chipset(k) {
  const q = QUESTIONS[k];
  if (!q.o.length) return '';
  const isOn = (v) => (q.multi ? S[k].includes(v) : S[k] === v);
  const chips = list(q.o, ([v, t]) => `<button class="chip${isOn(v) ? ' on' : ''}" data-k="${esc(k)}" data-v="${esc(v)}" ${q.multi ? 'data-multi="1"' : ''}>${esc(t)}</button>`);
  return `<fieldset><legend>${q.t}</legend><div class="chips">${chips}</div></fieldset>`;
}

export function renderForms() {
  // ตัวเลือกแบรนด์มาจากข้อมูลเลนส์
  QUESTIONS.brands.o = [...new Set(app.lenses.map((l) => (l.brand || '').trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b))
    .map((b) => [b, b]);

  $('#lifeForm').innerHTML = '<h2 class="grp">การใช้งานประจำวัน</h2>' + list(['screen', 'drive', 'outdoor', 'prefs'], chipset);
  $('#rxForm').innerHTML =
    '<h2 class="grp">ใบสั่งสายตาและงบ</h2>' +
    rxBlock() +
    list(['add', 'budget', 'brands'], chipset) +
    '<p class="note">ใช้ตามใบสั่งจากผู้ตรวจวัดเท่านั้น ถ้า ADD "ยังไม่ทราบ" ระบบจะแนะนำให้ตรวจวัดก่อนยืนยัน</p>';
}

/** แตะชิป → อัปเดตคำตอบ แล้วเรียก onChange เพื่อคำนวณใหม่ */
export function bindChips(onChange) {
  on('click', '.chip[data-k]', (chip) => {
    const { k, v, multi } = chip.dataset;
    S[k] = multi ? (S[k].includes(v) ? S[k].filter((x) => x !== v) : [...S[k], v]) : v;
    $$(`.chip[data-k="${k}"]`).forEach((b) => b.classList.toggle('on', multi ? S[k].includes(b.dataset.v) : S[k] === b.dataset.v));
    if (G) G.fromTo(chip, { scale: 0.92 }, { scale: 1, duration: 0.5, ease: 'back.out(3)', clearProps: 'transform' });
    onChange();
  });
}

export function renderLive() {
  const el = $('#livePick');
  if (!el) return;
  const top = app.rec[0].l;
  el.innerHTML = `<p class="eyebrow">ผลแนะนำตอนนี้</p>
   <h3>${esc(top.name)}</h3><p class="by">${esc(top.brand)} · ${esc(top.cat)}</p>
   <div class="price">${fmt(top.price)}</div>
   <ol class="mini">${list(app.rec, (x, i) => `<li><span>${RANK_LABELS[i]}${prodState(x.l) === 'lab' ? ' · สั่งผลิต Lab' : ''}</span><b>${esc(x.l.name)}</b><em>${fmt(x.l.price)}</em></li>`)}</ol>
   ${S.add === 'unk' ? '<p class="alert">ยังไม่ทราบค่า ADD: ควรตรวจวัดก่อนยืนยัน</p>' : ''}
   <button class="btn p wide" data-go="rec">ดู 3 ตัวเลือก →</button>`;
}
