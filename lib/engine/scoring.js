// คะแนนความเหมาะสม (เต็ม 100) และการเลือก 3 อันดับ
// Pure functions: no DOM access, so the rules can be read and tested on their own.
import { BUDGET_LIMIT, PREF_POINTS, REQUIRED_FEATURES, SURFACE_LABEL, budgetTier } from './config';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * ให้คะแนนเลนส์หนึ่งตัวตามคำตอบของลูกค้า
 * @returns {{ l, s: number, r: [reason: string, points: number, max: number][] }}
 */
export function scoreLens(l, S) {
  const reasons = [];
  const prefers = (k) => S.prefs.includes(k);

  // 1. ระยะการมอง (40)
  let vision;
  if (S.add === 'yes' && S.addv > 0) { // ตอบว่า "มี" แต่ยังไม่กรอกค่า = ยังไม่คิดคะแนน ADD
    vision = l.type === 'pal' ? 40 : l.type === 'bi' ? (S.drive !== 'no' ? 16 : 35) : l.type === 'off' ? (S.drive !== 'no' ? 14 : 30) : 8;
    reasons.push([
      l.type === 'pal' ? 'ครอบคลุมทุกระยะตามค่า ADD' : l.type === 'bi' ? 'ครอบคลุมระยะแค้ไกลกับใกล้' : l.type === 'off' ? 'ช่วยระยะกลาง-ใกล้ แต่ไม่ใช่มองไกล' : 'ไม่ช่วยมองใกล้ตามค่า ADD',
      vision, 40,
    ]);
  } else if (S.add === 'unk') {
    vision = l.type === 'sv' ? 28 : 22;
    reasons.push(['ยังไม่ทราบค่า ADD: ต้องยืนยันกับผู้ตรวจวัด', vision, 40]);
  } else {
    vision = l.type === 'sv' ? 40 : l.type === 'off' ? 18 : 6;
    reasons.push([l.type === 'sv' ? 'ตรงกับความต้องการระยะเดียว' : 'มีโซนมองใกล้ที่ใบสั่งไม่ได้ระบุ', vision, 40]);
  }

  // 2. กิจกรรม (20)
  let act = 8;
  
  if (S.screen !== 'low') {
    act += l.blue ? 5 : l.emi ? 3 : 1
    if (l.type === 'off') act += S.screen === 'high' ? 4 : 2;
  }
  if (S.drive === 'night') act += l.driving ? 8 : l.blue ? 5 : l.emi ? 3 : 1;
  if (S.drive === 'day') act += l.driving ? 5 : 0;
  if (S.drive !== 'no' && l.type === 'off') act -= 8;
  if (S.outdoor === 'high') act += l.photo ? 6 : 0;
  act = clamp(act, 0, 20);
  reasons.push([
    'เข้ากับกิจกรรม' + (S.drive !== 'no' && l.driving ? ' (เลนส์ไดร์ฟเหมาะกับการขับรถ)' : '') + (l.type === 'off' && S.drive !== 'no' ? ' · ห้ามใช้ขับรถ' : ''),
    act, 20,
  ]);

  // 3. งบประมาณ (20) — ราคาไม่เคยเพิ่มคะแนน
  const limit = S.budget ? BUDGET_LIMIT[S.budget] : Infinity; // ยังไม่เลือกงบ = ไม่หักคะแนน
  const budget = l.price <= limit ? 20 : l.price <= limit * 1.3 ? 10 : 0;
  reasons.push([!S.budget ? 'ลูกค้ายังไม่ได้เลือกงบ' : budget === 20 ? 'อยู่ในงบ' : budget ? 'เกินงบเล็กน้อย' : 'เกินงบ', budget, 20]);

  // 4. ความชอบ + ความบาง (20) — น้ำหนักอยู่ที่ PREF_POINTS ใน config.js
  const P = PREF_POINTS;
  const thin = prefers('thin') || S.dist === 'high';
  const hits = []; // [ข้อความ, คะแนน]
  if (prefers('blue')) hits.push(l.blue ? ['บลู', P.blue.blue] : l.emi ? ['EMI (รองจากบลู)', P.blue.emi] : null);
  if (thin) {
    hits.push(l.surface ? [SURFACE_LABEL[l.surface], P.thin[l.surface]] : null);
    hits.push(l.idx >= 1.67 ? ['Index สูง', P.thin.idx167] : l.idx >= 1.6 ? ['Index สูง', P.thin.idx160] : null);
  }
  if (prefers('glare') && l.emi) hits.push(['EMI', P.glare.emi]);
  if (prefers('photo') && l.photo) hits.push(['ออโต้', P.photo]);
  if (prefers('one') && ['pal', 'bi'].includes(l.type)) hits.push(['มองได้หลายระยะ', P.one]);
  if (l.surface && prefers(l.surface)) hits.push([SURFACE_LABEL[l.surface], P.surface]);
  const got = hits.filter(Boolean);
  const pref = clamp(got.reduce((sum, [, n]) => sum + n, P.base), 0, 20);
  const wants = S.prefs.length > 0 || thin;
  reasons.push([
    got.length ? 'ตรงกับที่ต้องการ: ' + [...new Set(got.map(([t]) => t))].join(', ') : wants ? 'ไม่มีคุณสมบัติที่ลูกค้าให้ความสำคัญ' : 'ลูกค้าไม่ได้ระบุความชอบ',
    pref, 20,
  ]);

  return { l, s: vision + act + budget + pref, r: reasons };
}

/** เลนส์สำหรับสายตาเอียง = ตั้งช่วงสต๊อก CYL ไว้มากกว่า 0 ใน /admin (เว้นว่างหรือ 0 = ไม่ใช่) */
const hasCylStock = (l) => l.stockCylMinus > 0 || l.stockCylPlus > 0;

/**
 * เลือกไม่เกิน 3 อันดับ: [เหมาะที่สุด, ทางเลือกรอง, คุ้มค่า]
 * - ไม่แสดงเลนส์ที่ไม่มีสต๊อกตรงค่าสายตา (ต้องสั่ง Lab) จึงอาจได้น้อยกว่า 3 ตัว หรือไม่มีเลย
 * - ลูกค้าไม่ได้กรอกค่าเอียง (ว่างหรือ 0 ทั้งสองตา) = ไม่แสดงเลนส์ที่มีสต๊อกเอียง
 * - เลนส์ในช่วงงบที่เลือกมาก่อน ไม่ครบ 3 ตัวจึงเติมตัวที่ถูกกว่า แล้วค่อยเป็นตัวที่เกินงบ (budgetTier)
 * - แบรนด์ที่เลือก + บลู/ออโต้/ผิวเลนส์ที่เลือก = เงื่อนไขที่ต้องมี
 * - ถ้าตรงเงื่อนไขไม่ถึง 3 ตัว เติมตัวอื่นที่มีสต๊อกและติดป้าย outside: ['ไม่ใช่บลู', …]
 * @param {(l) => 'lab' | 'stock' | 'none'} production สถานะการผลิตตามค่าสายตาลูกค้า (prodState ใน rx.js)
 * @returns {{ rec: object[], note: string }}
 */
export function recommend(lenses, S, production = () => 'none') {
  const hasCyl = !!(S.rx.rc || S.rx.lc);
  const tier = (x) => budgetTier(x.l.price, S.budget);
  const ranked = lenses
    .filter((l) => production(l) !== 'lab' && (hasCyl || !hasCylStock(l)))
    .map((l) => scoreLens(l, S))
    .sort((a, b) => tier(a) - tier(b) || b.s - a.s || a.l.price - b.l.price);

  const inBrand = (x) => !S.brands.length || S.brands.includes((x.l.brand || '').trim());
  const required = REQUIRED_FEATURES.filter(([k]) => S.prefs.includes(k));
  const missing = (x) => [
    ...(inBrand(x) ? [] : ['นอกแบรนด์ที่เลือก']),
    ...required.filter(([, , has]) => !has(x.l)).map(([, name]) => 'ไม่ใช่' + name),
  ];

  const pool = ranked.filter((x) => !missing(x).length);
  const others = ranked.filter((x) => missing(x).length).map((x) => ({ ...x, outside: missing(x) }));
  const all = pool.length >= 3 ? pool : [...pool, ...others];

  // อันดับ 3 "คุ้มค่า" = คะแนนสูงสุดในกลุ่มที่ถูกกว่าอันดับ 1 (เฉพาะกลุ่มงบและเงื่อนไขเดียวกับตัวถัดไป ไม่ข้ามตัวในช่วงงบ)
  const [best, alt, ...rest] = all;
  const value = rest.filter((x) => x.l.price < best.l.price && tier(x) === tier(rest[0]) && !x.outside === !rest[0].outside).sort((a, b) => b.s - a.s)[0] || rest[0];
  const rec = [best, alt, value].filter(Boolean);

  const want = [...(S.brands.length ? ['แบรนด์ ' + S.brands.join(', ')] : []), ...required.map(([, name]) => 'เลนส์' + name)].join(' + ');
  const filterNote = !want || !rec.length ? '' : pool.length === all.length
    ? `แสดงเฉพาะ ${want}`
    : `${want} ที่มีสต๊อก${pool.length ? `มี ${pool.length} ตัว` : 'ไม่มี'} จึงเติมตัวเลือกอื่น`;
  const stockNote = rec.length && rec.length < 3 ? `มีเลนส์ในสต๊อกตรงค่าสายตานี้ ${rec.length} ตัว` : '';
  return { rec, note: [filterNote, stockNote].filter(Boolean).join(' · ') };
}
