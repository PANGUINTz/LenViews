// ค่าสายตาจากใบสั่ง (SPH/CYL) + สถานะการผลิต (สต๊อก / สั่งผลิต Lab)
// SPH = สายตาสั้น(−)/ยาว(+) · CYL = สายตาเอียง · ค่าว่าง = ยังไม่กรอก
import { $, esc, list, on, signed } from './dom';
import { S } from './state';
import { ADD_MAX, STOCK_DEFAULT, PRODUCTION_LABEL } from './config';

/** [ช่อง SPH, ช่อง CYL, ชื่อตา] */
export const EYES = [
  ['rs', 'rc', 'ขวา (R)'],
  ['ls', 'lc', 'ซ้าย (L)'],
];

const sign = (k) => (S.sg[k] < 0 ? '−' : '+');

/** พิมพ์แบบไม่ใส่จุดทศนิยม: ตั้งแต่ 100 ขึ้นไปหาร 100 เช่น 150 = 1.50 */
const fromHundreds = (n) => (n >= 100 ? Math.round(n) / 100 : n);

/* ---------- Form ---------- */

function field(k, label) {
  const value = S.rx[k] == null ? '' : Math.abs(S.rx[k]).toFixed(2);
  return `<div class="rxf"><button type="button" class="sgn" data-sgn="${k}" aria-label="สลับเครื่องหมาย ${label}">${sign(k)}</button><input id="rx_${k}" data-rx="${k}" inputmode="decimal" autocomplete="off" placeholder="0.00" aria-label="${label}" value="${value}"></div>`;
}

export function rxBlock() {
  return `<fieldset class="rx"><legend>ค่าสายตาจากใบสั่ง</legend>
   <div class="rx-grid"><span></span><span class="rx-h">สั้น / ยาว <b>SPH</b></span><span class="rx-h">สายตาเอียง <b>CYL</b></span>
   ${list(EYES, ([sph, cyl, eye]) => `<span class="rx-eye">${eye}</span>${field(sph, 'SPH ตา' + eye)}${field(cyl, 'CYL ตา' + eye)}`)}</div>
   <p class="rx-read" id="rxRead" aria-live="polite"></p></fieldset>`;
}

/** ค่า ADD ที่ใช้ได้ (ตอบว่า "มี" และกรอกมากกว่า 0) หรือ null */
export const addValue = () => (S.add === 'yes' && S.addv > 0 ? S.addv : null);

/** ช่องกรอกค่า ADD (ค่าเดียวใช้ทั้งสองตา) แสดงเมื่อตอบว่า "มี" */
export function addBlock() {
  const value = S.addv == null ? '' : S.addv.toFixed(2);
  return `<div id="addRx"${S.add === 'yes' ? '' : ' hidden'}><div class="rx-grid"><label class="rx-eye" for="rx_add">ADD</label><div class="rxf plus"><span aria-hidden="true">+</span><input id="rx_add" data-add data-last="${value}" inputmode="decimal" autocomplete="off" placeholder="0.00" aria-describedby="addRead" value="${value}"></div></div><p class="rx-read" id="addRead" aria-live="polite">${ADD_HINT}</p></div>`;
}

const ADD_HINT = `กรอกทศนิยมได้ หรือพิมพ์ 150 = 1.50 · สูงสุด ${ADD_MAX.toFixed(2)}`;

/**
 * อ่านค่า ADD เข้า S.addv; ถ้าพิมพ์แล้วเกินค่าสูงสุดจะไม่รับตัวที่พิมพ์ล่าสุด
 * เลขสองหลัก เช่น 15 รับไว้ก่อนเพราะอาจกำลังพิมพ์ 150 (ยังไม่นับเป็นค่า ADD) · done = ออกจากช่องแล้ว
 */
function readAdd(el, done = false) {
  const t = el.value.replace(',', '.').replace(/[^\d.]/g, '').replace(/^(\d*(?:\.\d{0,2})?).*$/, '$1');
  const partial = /^\d\d$/.test(t) && +t > ADD_MAX && +t <= ADD_MAX * 10;
  const over = partial ? done : fromHundreds(parseFloat(t)) > ADD_MAX;
  const next = over && !partial ? el.dataset.last : t;
  if (el.value !== next) el.value = next;
  el.dataset.last = next;
  el.setAttribute('aria-invalid', over);
  const n = fromHundreds(parseFloat(next));
  S.addv = isNaN(n) || n > ADD_MAX ? null : n;
  const odd = S.addv != null && !Number.isInteger(S.addv * 4);
  $('#addRead').innerHTML = over
    ? `<span class="rx-warn">ค่า ADD ต้องไม่เกิน ${ADD_MAX.toFixed(2)}</span>`
    : ADD_HINT + (odd ? '<span class="rx-warn">ค่า ADD มักลงท้าย .00 .25 .50 .75 ตรวจตัวเลขอีกครั้ง</span>' : '');
}

/** อ่านค่าจากช่องกรอกเข้า S.rx (พิมพ์ - หรือ + นำหน้าเพื่อสลับเครื่องหมายได้) */
function readField(k) {
  const input = $('#rx_' + k);
  let t = input.value.trim().replace(',', '.').replace('−', '-');
  if (/^[-+]/.test(t)) {
    S.sg[k] = t[0] === '-' ? -1 : 1;
    t = t.slice(1);
    input.value = t;
    $(`[data-sgn="${k}"]`).textContent = sign(k);
  }
  // รับเฉพาะตัวเลขและจุดทศนิยมจุดเดียว
  const clean = t.replace(/[^\d.]/g, '').replace(/^(\d*\.\d*).*$/, '$1');
  if (clean !== t || input.value.includes(',')) input.value = t = clean;
  const n = parseFloat(t);
  S.rx[k] = t === '' || isNaN(n) ? null : S.sg[k] * fromHundreds(Math.abs(n));
}

/** ผูก event ของช่องกรอกค่าสายตา; onChange ถูกเรียกทุกครั้งที่ค่าเปลี่ยน */
export function bindRx(onChange) {
  on('input', '[data-rx]', (el) => {
    readField(el.dataset.rx);
    onChange();
  });
  on('focusout', '[data-rx]', (el) => {
    const v = S.rx[el.dataset.rx];
    if (v != null) el.value = Math.abs(v).toFixed(2);
  });
  on('input', '[data-add]', (el) => {
    readAdd(el);
    onChange();
  });
  on('focusout', '[data-add]', (el) => {
    if (S.addv != null) el.value = S.addv.toFixed(2);
    readAdd(el, true); // ล้างข้อความเตือน หรือเตือนถ้าค้างที่เลขสองหลัก
  });
  on('click', '[data-sgn]', (el) => {
    const k = el.dataset.sgn;
    S.sg[k] *= -1;
    el.textContent = sign(k);
    readField(k);
    onChange();
  });
}

/* ---------- Analysis ---------- */

/**
 * สรุปค่าสายตา: กำลังเลนส์สูงสุด = max(|SPH|, |SPH+CYL|) ของแต่ละตา
 * level (low/mid/high) ใช้ในการให้คะแนนความบาง
 */
export function rxInfo() {
  const r = S.rx;
  const values = Object.values(r);
  const entered = values.some((v) => v != null);
  let max = 0, sph = 0, cyl = 0;
  for (const [a, c] of [[r.rs || 0, r.rc || 0], [r.ls || 0, r.lc || 0]]) {
    sph = Math.max(sph, Math.abs(a));
    cyl = Math.max(cyl, Math.abs(c));
    max = Math.max(max, Math.abs(a), Math.abs(a + c));
  }
  const warn = new Set();
  if (values.some((v) => v != null && Math.abs(Math.round(v * 4) - v * 4) > 1e-6)) warn.add('ค่าสายตามักลงท้าย .00 .25 .50 .75 ตรวจตัวเลขอีกครั้ง');
  if (sph > 25 || cyl > 8) warn.add('ค่าเกินช่วงที่พบทั่วไป ตรวจตัวเลขอีกครั้ง');
  const level = !entered ? 'mid' : max <= 2 ? 'low' : max <= 4 ? 'mid' : 'high';
  return { entered, max, sph, cyl, warn: [...warn], level };
}

/** กำลังเลนส์ (มีเครื่องหมาย) ของตาที่ค่าสูงกว่า ใช้กับภาพเทียบผิวเลนส์ · ยังไม่กรอก = −4.00 เป็นตัวอย่าง */
export function lensPower() {
  if (!rxInfo().entered) return -4;
  const r = S.rx;
  const right = (r.rs || 0) + (r.rc || 0) / 2;
  const left = (r.ls || 0) + (r.lc || 0) / 2;
  return Math.abs(right) >= Math.abs(left) ? right : left;
}

/** ข้อความใต้ช่องกรอก: ระดับค่าสายตา + คำเตือน */
export function renderRxRead() {
  const el = $('#rxRead');
  if (!el) return;
  const x = rxInfo();
  if (!x.entered) {
    el.innerHTML = 'ยังไม่กรอก: ระบบใช้ระดับ "กลาง" ไปก่อน';
    return;
  }
  const level = { low: 'น้อย', mid: 'กลาง', high: 'สูง' }[x.level];
  el.innerHTML =
    `ระดับค่าสายตา <b>${level}</b> (กำลังเลนส์สูงสุด ${x.max.toFixed(2)})` +
    (x.cyl ? ` · สายตาเอียงสูงสุด <b>${x.cyl.toFixed(2)}</b>` : '') +
    (x.cyl >= 2.25 ? '<span class="rx-note">สายตาเอียงสูง: เลนส์ส่วนใหญ่ต้องสั่งผลิตจาก Lab</span>' : '') +
    list(x.warn, (w) => `<span class="rx-warn">${w}</span>`);
}

/** ค่าสายตาที่กรอกทั้งสองตา + ADD (หน้าสรุป) · '' ถ้ายังไม่กรอกอะไรเลย */
export function rxSummary() {
  const add = addValue();
  if (!rxInfo().entered && !add) return '';
  const v = (k) => (S.rx[k] == null ? '–' : signed(S.rx[k]));
  const eyes = list(EYES, ([sph, cyl, eye]) => `<span><b>${eye}</b> SPH ${v(sph)} · CYL ${v(cyl)}</span>`);
  return `<p class="rx-sum">${eyes}${add ? `<span><b>ADD</b> ${signed(add)}</span>` : ''}</p>`;
}

/* ---------- Production: stock vs Lab ---------- */

/** ช่วงสต๊อกของเลนส์ (ค่าจาก /admin หรือค่าเริ่มต้นตามประเภท) */
export function stockRange(l) {
  const def = STOCK_DEFAULT[l.type] || STOCK_DEFAULT.pal;
  return {
    sphMinus: l.stockSphMinus ?? def.sphMinus,
    sphPlus: l.stockSphPlus ?? def.sphPlus,
    cylMinus: l.stockCylMinus ?? def.cylMinus,
    cylPlus: l.stockCylPlus ?? def.cylPlus,
    add: l.stockAdd ?? (l.type === 'sv' ? null : 0), // null = ไม่ตรวจ ADD (เลนส์ชั้นเดียว)
  };
}

const span = (minus, plus) => `${signed(-minus)} ถึง ${signed(plus)}`;

/** ค่าที่ไกลที่สุดที่เกินช่วง (ดูฝั่งลบและบวกแยกกัน) หรือ null ถ้าอยู่ในช่วงทั้งหมด */
function beyond(values, minus, plus) {
  const out = values.filter((v) => v != null && (v < 0 ? -v > minus : v > plus));
  return out.length ? out.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a)) : null;
}

/**
 * เลนส์นี้มีสต๊อกสำหรับค่าสายตาลูกค้าไหม (ตรวจ SPH/CYL ทุกตา แยกฝั่งลบและบวก + ADD ถ้าลูกค้ากรอก)
 * lab: true = ต้องสั่งผลิต, false = มีสต๊อก, null = ยังไม่กรอกค่าสายตา
 */
export function labInfo(l) {
  const r = stockRange(l);
  if (!r.sphMinus && !r.sphPlus) return { lab: true, why: l.type === 'sv' ? 'เลนส์รุ่นนี้ไม่มีสต๊อก' : l.type === 'bi' ? 'เลนส์สองชั้นรุ่นนี้ไม่มีสต๊อก' : 'โปรเกรสซีฟ/Office ผลิตตามค่าสายตาเฉพาะคน' };
  const range = `SPH ${span(r.sphMinus, r.sphPlus)} · CYL ${span(r.cylMinus, r.cylPlus)}${r.add ? ` · ADD ถึง ${signed(r.add)}` : ''}`;
  const add = addValue();
  if (add && r.add != null && add > r.add) {
    return { lab: true, why: r.add ? `ADD ${signed(add)} เกินช่วงสต๊อก (ถึง ${signed(r.add)})` : `ADD ${signed(add)}: เลนส์รุ่นนี้ไม่มีสต๊อก ADD` };
  }
  if (!rxInfo().entered) return { lab: null, why: `สต๊อก ${range}` }; //สต๊อก ${range}

  const sph = beyond([S.rx.rs, S.rx.ls], r.sphMinus, r.sphPlus);
  if (sph != null) {
    const [kind, limit] = sph < 0 ? ['สายตาสั้น', signed(-r.sphMinus)] : ['สายตายาว', signed(r.sphPlus)];
    return { lab: true, why: `${kind} ${signed(sph)} เกินช่วงสต๊อก (ถึง ${limit})` };
  }
  const cyl = beyond([S.rx.rc, S.rx.lc], r.cylMinus, r.cylPlus);
  if (cyl != null) {
    return { lab: true, why: `สายตาเอียง ${signed(cyl)} เกินช่วงสต๊อก (ถึง ${signed(cyl < 0 ? -r.cylMinus : r.cylPlus)})` };
  }
  return { lab: false, why: `` }; //อยู่ในช่วงสต๊อก ${range}
}

/** 'lab' | 'stock' | 'none' (ขึ้นกับค่าสายตา) */
export function prodState(l) {
  const { lab } = labInfo(l);
  return lab === true ? 'lab' : lab === false ? 'stock' : 'none';
}

/** ข้อความเมื่อไม่มีเลนส์ในสต๊อกตรงค่าสายตาลูกค้าเลย */
export const NO_STOCK_HTML = '<h3>ไม่มีเลนส์ในสต๊อกตรงค่าสายตานี้</h3><p class="note">ตรวจค่าสายตาที่กรอกอีกครั้ง หรือดูช่วงสต๊อกของเลนส์ในหน้าจัดการข้อมูลเลนส์</p>';

/** สถานะการผลิตแบบข้อความ + เหตุผล + ลิงก์อธิบาย (ใช้ในตารางและหน้าสรุป) */
export const prodHtml = (l) =>
  `${PRODUCTION_LABEL[prodState(l)]}<span class="note why-lab">${esc(labInfo(l).why)}</span><button type="button" class="linkbtn" data-pv="${l.id}" data-pvlab="1">Lab กับสต๊อกต่างกันอย่างไร?</button>`;
