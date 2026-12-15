// คะแนนความเหมาะสม (เต็ม 100) และการเลือก 3 อันดับ
// Pure functions: no DOM access, so the rules can be read and tested on their own.
import { BUDGET_LIMIT, REQUIRED_FEATURES } from './config';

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
  if (S.add === 'yes') {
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

  // 2. กิจกรรม (30)
  let act = 10;
  if (S.screen !== 'low') {
    act += l.ar >= 3 ? 6 : 2;
    if (l.type === 'off') act += S.screen === 'high' ? 6 : 3;
  }
  if (S.drive === 'night') {
    act += l.ar >= 4 ? 8 : l.ar >= 3 ? 5 : 0;
    if (l.type === 'off') act -= 10;
  }
  if (S.drive === 'day' && l.type === 'off') act -= 8;
  if (S.outdoor === 'high') act += l.photo ? 8 : 0;
  act = clamp(act, 0, 30);
  reasons.push([
    'เข้ากับกิจกรรม' + (S.drive === 'night' ? ' (ขับกลางคืน: ให้น้ำหนักการลดแสงสะท้อน)' : '') + (l.type === 'off' && S.drive !== 'no' ? ' · ห้ามใช้ขับรถ' : ''),
    act, 30,
  ]);

  // 3. งบประมาณ (20) — ราคาไม่เคยเพิ่มคะแนน
  const limit = BUDGET_LIMIT[S.budget];
  const budget = l.price <= limit ? 20 : l.price <= limit * 1.3 ? 10 : 0;
  reasons.push([budget === 20 ? 'อยู่ในงบ' : budget ? 'เกินงบเล็กน้อย' : 'เกินงบ', budget, 20]);

  // 4. ความชอบ + ความบาง (10)
  let pref = 4;
  if (prefers('thin') || S.dist === 'high') pref += l.idx >= 1.67 ? 4 : l.idx >= 1.6 ? 2 : -2;
  if (prefers('glare')) pref += l.ar >= 4 ? 2 : 0;
  if (prefers('photo')) pref += l.photo ? 3 : -1;
  if (prefers('blue')) pref += l.blue ? 3 : -1;
  if (prefers('one')) pref += ['pal', 'bi'].includes(l.type) ? 3 : -1;
  pref = clamp(pref, 0, 10);
  reasons.push([S.dist === 'high' ? 'ค่าสายตาสูง: ดัชนีสูงช่วยให้บางกว่า' : 'ตรงกับสิ่งที่ลูกค้าให้ความสำคัญ', pref, 10]);

  return { l, s: vision + act + budget + pref, r: reasons };
}

/**
 * เลือก 3 อันดับ: [เหมาะที่สุด, ทางเลือกรอง, คุ้มค่า]
 * - แบรนด์ที่เลือก + บลู/ออโต้ที่เลือก = เงื่อนไขที่ต้องมี
 * - ถ้าตรงเงื่อนไขไม่ถึง 3 ตัว เติมตัวอื่นและติดป้าย outside: ['ไม่ใช่บลู', …]
 * @returns {{ rec: object[], note: string }}
 */
export function recommend(lenses, S) {
  const ranked = lenses.map((l) => scoreLens(l, S)).sort((a, b) => b.s - a.s || a.l.price - b.l.price);

  const inBrand = (x) => !S.brands.length || S.brands.includes((x.l.brand || '').trim());
  const required = REQUIRED_FEATURES.filter(([k]) => S.prefs.includes(k));
  const missing = (x) => [
    ...(inBrand(x) ? [] : ['นอกแบรนด์ที่เลือก']),
    ...required.filter(([, , has]) => !has(x.l)).map(([, name]) => 'ไม่ใช่' + name),
  ];

  const pool = ranked.filter((x) => !missing(x).length);
  const all = pool.length >= 3 ? pool : [...pool, ...ranked.filter((x) => missing(x).length).map((x) => ({ ...x, outside: missing(x) }))];

  const want = [...(S.brands.length ? ['แบรนด์ ' + S.brands.join(', ')] : []), ...required.map(([, name]) => 'เลนส์' + name)].join(' + ');
  const note = !want ? '' : pool.length >= 3 ? `แสดงเฉพาะ ${want}` : `${want} มีในร้าน ${pool.length} ตัว จึงเติมตัวเลือกอื่นให้ครบ 3 ตัว`;

  // อันดับ 3 "คุ้มค่า" = คะแนนสูงสุดในกลุ่มที่ถูกกว่าอันดับ 1
  const [best, alt] = all;
  let value = all.slice(1).filter((x) => x.l.price < best.l.price && x !== alt).sort((a, b) => b.s - a.s)[0] || all[2];
  if (alt.l.price < best.l.price && !all.slice(2).some((x) => x.l.price < best.l.price)) value = all[2];

  return { rec: [best, alt, value], note };
}
