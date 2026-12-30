// ขั้นที่ 2 (บน): การ์ดตัวเลือกที่แนะนำ (ไม่เกิน 3 ตัว)
import { $, ICON, esc, fmt, list } from '../dom';
import { S, app } from '../state';
import { RANK_LABELS, STEPS } from '../config';
import { NO_STOCK_HTML } from '../rx';

const bullets = (items, cls) => `<ul class="c ${cls}">${list(items, (p) => `<li>${esc(p)}</li>`)}</ul>`;

function card(x, i) {
  const l = x.l;
  const outside = x.outside ? list(x.outside, (t) => ` · <span class="tag warn">${t}</span>`) : '';
  const why = list(x.r, ([t, v, max]) => `<div><span>${esc(t)}</span><span>${v}/${max}</span></div>`);
  const previewBtn = `<button class="btn view" data-pv="${l.id}">${ICON.eye} ดูภาพการมองเห็น</button>`;
  const simBtn = STEPS.some(([id]) => id === 'sim') ? `<button class="btn" data-sim="${l.id}">ลองสวม</button>` : '';
  return `<article class="card opt${i === 0 ? ' best' : ''}">
   <div class="opt-top"><span class="badge">${RANK_LABELS[i]}</span><span class="fit">เหมาะ <b>${x.s}</b>/100</span></div>
   <div class="score"><b data-w="${x.s / 100}"></b></div>
   <h3>${esc(l.name)}</h3>
   <p class="by">${esc(l.brand)}${outside}</p>
   <div class="price" data-n="${l.price}">${fmt(l.price)}</div>
   <p class="use"><b>เหมาะกับ</b> ${esc(l.use)}</p>
   ${bullets(l.pros, 'pro')}
   ${bullets(l.cons, 'con')}
   <details class="why"><summary>ทำไมได้ ${x.s} คะแนน</summary>${why}</details>
   <div class="opt-act"><button class="btn p" data-choose="${l.id}">ลูกค้าเลือกตัวนี้</button>${previewBtn}${simBtn}</div>
  </article>`;
}

export function renderRec() {
  const { rec, recNote } = app;
  $('#recTitle').textContent = rec.length ? `${rec.length} ตัวเลือกที่เหมาะกับลูกค้า` : 'ยังไม่มีตัวเลือกที่แนะนำ';
  $('#recCards').innerHTML = rec.length ? list(rec, card) : `<div class="card">${NO_STOCK_HTML}</div>`;
  const saving = rec.length === 3 ? rec[0].l.price - rec[2].l.price : 0;
  $('#recSum').textContent =
    (S.add === 'unk' ? 'ยังไม่ทราบค่า ADD: แนะนำให้ตรวจวัดสายตาก่อนยืนยัน · ' : '') +
    (saving > 0 ? ` · ตัวเลือกคุ้มค่าถูกกว่าอันดับ 1 ${fmt(saving)}` : '') +
    (recNote ? ` · ${recNote}` : '');
}
