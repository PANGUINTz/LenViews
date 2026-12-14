// รุ่นเลนส์ที่ใช้เทียบในภาพตัวอย่างการมองเห็น (ตายตัว ไม่ขึ้นกับข้อมูลเลนส์ใน /admin)
//
// far / mid / near = ความกว้างโซนมองชัด (% ของความกว้างภาพ) ที่ระยะไกล / ช่องมองกลาง / ระยะใกล้
// ยิ่งตัวเลขมาก ขอบซ้าย-ขวายิ่งพร่าน้อย · far: null = ไม่มีโซนมองไกล (Office)
// side = ข้อความอธิบายใต้ภาพ · blue = ใส่โทนสีอมเหลืองของเลนส์บลู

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

export const PRESETS = [
  { id: 'office', name: 'Office / Desk', far: null, mid: 62, near: 70, top: 24, zones: OFFICE_ZONES, side: 'เน้นระยะกลาง-ใกล้ ไม่เหมาะมองไกลหรือขับรถ' },
  { id: 'std', name: 'Progressive Standard', far: 74, mid: 12, near: 32, side: 'ช่องมองกลางแคบ ขอบซ้าย-ขวาพร่ามาก หันศีรษะแทนการกลอกตา' },
  { id: 'adv', name: 'Progressive Advance', far: 80, mid: 16, near: 38, side: 'ช่องมองกว้างขึ้น ขอบพร่าน้อยกว่ารุ่น Standard' },
  { id: 'ind', name: 'Progressive Individual', far: 86, mid: 21, near: 45, side: 'ออกแบบตามค่าวัดเฉพาะคน โซนชัดกว้าง ปรับตัวง่าย' },
  { id: 'sup', name: 'Progressive Super Advance', far: 92, mid: 27, near: 54, side: 'โซนชัดกว้างที่สุด ขอบพร่าน้อยที่สุด' },
  { id: 'blue', name: 'บลู', far: 74, mid: 12, near: 32, blue: true, side: 'ตัดแสงสีฟ้าจากจอ ภาพอมเหลืองเล็กน้อย' },
];

/** เลนส์ประเภทไหนมีภาพตัวอย่าง (โปรเกรสซีฟ และ Office) */
export const hasPreview = (l) => l.type === 'pal' || l.type === 'off';

/** เลือกรุ่นที่ตรงกับเลนส์จากข้อมูล (ประเภท / บลู / ชื่อดีไซน์) */
export function presetFor(l) {
  const design = l.design || '';
  if (l.type === 'off') return 'office';
  if (l.blue) return 'blue';
  if (/super/i.test(design || l.name)) return 'sup';
  if (/individual/i.test(design || l.name)) return 'ind';
  if (/wide|freeform|advance/i.test(design) || l.premium) return 'adv';
  return 'std';
}

export function presetById(id) {
  const p = PRESETS.find((x) => x.id === id) || PRESETS[1];
  return { top: 0, zones: PROGRESSIVE_ZONES, ...p };
}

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
