// รุ่นเลนส์ที่ใช้เทียบในภาพตัวอย่างการมองเห็น (ตายตัว ไม่ขึ้นกับข้อมูลเลนส์ใน /admin)
//
// far / mid / near = ความกว้างโซนมองชัด (% ของความกว้างภาพ) ที่ระยะไกล / ช่องมองกลาง / ระยะใกล้
// ยิ่งตัวเลขมาก ขอบซ้าย-ขวายิ่งพร่าน้อย · far: null = ไม่มีโซนมองไกล (Office)
// side = ข้อความอธิบายใต้ภาพ · โทนสีบลู / ออโต้ เลือกแยกจากรุ่น (ดู coatClass ใน stage.js)

/** ป้ายโซนบนภาพ: [ชื่อ, คำอธิบาย, ตำแหน่งแนวตั้ง %] */
const PROGRESSIVE_ZONES = [
  ['มองไกล', 'ป้าย วิวนอกหน้าต่าง ขับรถ', 22],
  ['มองกลาง', 'จอคอม', 62],
  ['มองใกล้', 'หนังสือ มือถือ', 90],
];
const OFFICE_ZONES = [
  ['มองกลาง', 'จอคอม / หน้าเคาน์เตอร์', 46],
  ['มองใกล้', 'อ่านหนังสือ / มือถือ', 84],
];

/** แท็บ Office / Desk */
export const OFFICE = { id: 'office', name: 'Office / Desk', far: null, mid: 62, near: 70, top: 24, zones: OFFICE_ZONES, side: 'เน้นระยะกลาง-ใกล้ ไม่เหมาะมองไกลหรือขับรถ' };

/** รุ่นที่เทียบกันในแท็บโปรเกรสซีฟ */
export const PRESETS = [
  { id: 'std', name: 'Progressive Standard', far: 74, mid: 12, near: 32, side: 'ช่องมองกลางแคบ ขอบซ้าย-ขวาพร่ามาก หันศีรษะแทนการกลอกตา' },
  { id: 'adv', name: 'Progressive Advance', far: 80, mid: 16, near: 38, side: 'ช่องมองกว้างขึ้น ขอบพร่าน้อยกว่ารุ่น Standard' },
  { id: 'sup', name: 'Progressive Super Advance', far: 86, mid: 21, near: 45, side: 'ออกแบบตามค่าวัดเฉพาะคน โซนชัดกว้าง ปรับตัวง่าย' },
  { id: 'ind', name: 'Progressive Individual', far: 86, mid: 27, near: 54, side: 'โซนชัดกว้างที่สุด ขอบพร่าน้อยที่สุด' },
];

/** เลนส์หลายระยะ (โปรเกรสซีฟ และ Office) มีภาพแบ่งโซนตามระยะ · เลนส์อื่นดูภาพผิวเลนส์ */
export const isMultiZone = (l) => l.type === 'pal' || l.type === 'off';

/** เลือกรุ่นโปรเกรสซีฟที่ตรงกับเลนส์จากข้อมูล (ชื่อดีไซน์) */
export function presetFor(l) {
  const design = l.design || '';
  if (/super/i.test(design || l.name)) return 'sup';
  if (/individual/i.test(design || l.name)) return 'ind';
  if (/wide|freeform|advance/i.test(design) || l.premium) return 'adv';
  return 'std';
}

export function presetById(id) {
  const p = PRESETS.find((x) => x.id === id) || PRESETS[0];
  return { top: 0, zones: PROGRESSIVE_ZONES, ...p };
}

/**
 * ผลของค่า ADD ต่อโซนชัด (ภาพสาธิต ไม่ใช่การคำนวณทางแสงจริง)
 * ความกว้างใน PRESETS คือที่ ADD 2.00 · ทุก +1.00 โซนแคบลงตามสัดส่วนนี้ (ADD น้อยกว่า 2.00 จะกว้างขึ้น)
 * ช่องมองกลางแคบลงมากที่สุด รองลงมาคือใกล้ ส่วนไกลเปลี่ยนเล็กน้อย
 */
const ADD_NARROW = { far: 0.06, mid: 0.35, near: 0.25 };

/** ปรับรุ่นเลนส์ตามค่า ADD: ยิ่งมาก โซนยิ่งแคบและขอบยิ่งพร่า · add = null คือไม่ปรับ */
export function withAdd(p, add) {
  if (!add) return p;
  const step = Math.max(add, 0.5) - 2;
  const width = (k) => p[k] == null ? null : Math.min(96, p[k] * (1 - ADD_NARROW[k] * step));
  return { ...p, far: width('far'), mid: width('mid'), near: width('near'), blur: 6 + step * 2 };
}

/** คำอธิบายใต้ภาพตามระดับค่า ADD */
export const addEffect = (add) =>
  add <= 1.25 ? 'โซนกลางและใกล้กว้าง ขอบซ้าย-ขวาพร่าน้อย'
  : add <= 2.25 ? 'โซนกลางและใกล้แคบลง ขอบซ้าย-ขวาเริ่มพร่าชัดขึ้น'
  : 'โซนกลางและใกล้แคบ ขอบซ้าย-ขวาพร่ามาก ควรหันศีรษะแทนการกลอกตา';

/**
 * รูปทรงโซนชัด (พิกัด 0–100) และ CSS mask ที่ทำให้ขอบนุ่ม
 * โปรเกรสซีฟ = ทรงนาฬิกาทราย: บนกว้าง (ไกล) → คอดตรงกลาง (กลาง) → ล่างกว้างขึ้น (ใกล้)
 * Office = สี่เหลี่ยมคางหมู เริ่มจากกลางภาพลงล่าง
 */
export function zoneShape(p) {
  const c = 50, f = p.far, m = p.mid, n = p.near;
  const d =
    f == null
      ? `M${c - m / 2} ${p.top} L${c + m / 2} ${p.top} L${c + n / 2} 100 L${c - n / 2} 100 Z`
      : `M${c - f / 2} 0 L${c + f / 2} 0 C${c + f / 2} 30 ${c + m / 2} 36 ${c + m / 2} 50 L${c + m / 2} 62 C${c + m / 2} 72 ${c + n / 2} 74 ${c + n / 2} 84 L${c + n / 2} 100 ` +
        `L${c - n / 2} 100 L${c - n / 2} 84 C${c - n / 2} 74 ${c - m / 2} 72 ${c - m / 2} 62 L${c - m / 2} 50 C${c - m / 2} 36 ${c - f / 2} 30 ${c - f / 2} 0 Z`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><filter id="b"><feGaussianBlur stdDeviation="2.2"/></filter><path d="${d}" fill="#fff" filter="url(#b)"/></svg>`;
  return { path: d, mask: `url('data:image/svg+xml,${encodeURIComponent(svg)}')` };
}
