// ขั้นที่ 1: คำถามลูกค้า + การ์ด "ผลแนะนำตอนนี้" ด้านขวา
import { $, $$, G, esc, fmt, list, on } from '../dom';
import { S, app, recByPrice } from '../state';
import { BUDGET_LIMIT, QUESTIONS, RANK_LABELS, budgetTier } from '../config';
import { rxBlock, addBlock, NO_STOCK_HTML } from '../rx';

/** ชุดชิปของคำถามหนึ่งข้อ */
function chipset(k, extra = '') {
  const q = QUESTIONS[k];
  if (!q.o.length) return '';
  const isOn = (v) => (q.multi ? S[k].includes(v) : S[k] === v);
  const chips = list(q.o, ([v, t]) => `<button class="chip${isOn(v) ? ' on' : ''}" data-k="${esc(k)}" data-v="${esc(v)}" ${q.multi ? 'data-multi="1"' : ''}>${esc(t)}</button>`);
  return `<fieldset><legend>${q.t}</legend><div class="chips">${chips}</div>${extra}</fieldset>`;
}

/** ตัวเลือกงบจากราคาเลนส์ในรายการ เช่น ['b3000', '฿1,500–3,000'] · ข้ามช่วงที่ไม่มีเลนส์
 * ช่วงแรกกับช่วงสุดท้ายแสดงเสมอ: "ไม่เกิน ฿1,000" และ "เกิน ฿10,000" */
function budgetOptions() {
  const keys = Object.keys(BUDGET_LIMIT);
  return keys.flatMap((k, i) => {
    if (i === 0) return [[k, `ไม่เกิน ${fmt(BUDGET_LIMIT[k])}`]];
    if (i === keys.length - 1) return [[k, `เกิน ${fmt(BUDGET_LIMIT[keys[i - 1]])}`]];
    const prices = app.lenses.map((l) => l.price).filter((p) => budgetTier(p, k) === 0);
    if (!prices.length) return [];
    const min = Math.min(...prices), max = Math.max(...prices);
    return [[k, min === max ? fmt(min) : `${fmt(min)}–${fmt(max).slice(1)}`]];
  });
}

export function renderForms() {
  // ตัวเลือกแบรนด์มาจากข้อมูลเลนส์
  QUESTIONS.brands.o = [...new Set(app.lenses.map((l) => (l.brand || '').trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b))
    .map((b) => [b, b]);

  // งบประมาณมาจากราคาเลนส์ · ช่วงที่เลือกไว้ไม่มีเลนส์แล้ว = กลับเป็นยังไม่เลือก
  QUESTIONS.budget.o = budgetOptions();
  if (!QUESTIONS.budget.o.some(([k]) => k === S.budget)) S.budget = null;

  $('#lifeForm').innerHTML = '<h2 class="grp">การใช้งานประจำวัน</h2>' + list(['screen', 'drive', 'outdoor', 'prefs'], (k) => chipset(k));
  $('#rxForm').innerHTML =
    '<h2 class="grp">ใบสั่งสายตาและงบ</h2>' +
    rxBlock() +
    chipset('add', addBlock()) +
    list(['budget', 'brands'], (k) => chipset(k))
}

/** แตะชิป → อัปเดตคำตอบ แล้วเรียก onChange เพื่อคำนวณใหม่ */
export function bindChips(onChange) {
  on('click', '.chip[data-k]', (chip) => {
    const { k, v, multi } = chip.dataset;
    S[k] = multi ? (S[k].includes(v) ? S[k].filter((x) => x !== v) : [...S[k], v]) : k === 'budget' && S[k] === v ? null : v; // แตะงบซ้ำ = ยกเลิก
    const { either } = QUESTIONS[k];
    if (either?.includes(v)) S[k] = S[k].filter((x) => x === v || !either.includes(x));
    $$(`.chip[data-k="${k}"]`).forEach((b) => b.classList.toggle('on', multi ? S[k].includes(b.dataset.v) : S[k] === b.dataset.v));
    if (k === 'add') $('#addRx').hidden = v !== 'yes';
    if (G) G.fromTo(chip, { scale: 0.92 }, { scale: 1, duration: 0.5, ease: 'back.out(3)', clearProps: 'transform' });
    onChange();
  });
}

export function renderLive() {
  const el = $('#livePick');
  if (!el) return;
  if (!app.rec.length) {
    el.innerHTML = `<p class="eyebrow">ผลแนะนำตอนนี้</p>${NO_STOCK_HTML}`;
    return;
  }
  const top = app.rec[0].l;
  el.innerHTML = `<p class="eyebrow">ผลแนะนำตอนนี้</p>
   <h3>${esc(top.name)}</h3><p class="by">${esc(top.brand)} · ${esc(top.cat)}</p>
   <div class="price">${fmt(top.price)}</div>
   <ol class="mini">${list(recByPrice(), (x) => `<li><span>${RANK_LABELS[x.rank]}</span><b>${esc(x.l.name)}</b><em>${fmt(x.l.price)}</em></li>`)}</ol>
   ${S.add === 'unk' ? '<p class="alert">ยังไม่ทราบค่า ADD: ควรตรวจวัดก่อนยืนยัน</p>' : ''}
   <button class="btn p wide" data-go="rec">ดู ${app.rec.length} ตัวเลือก →</button>`;
}
