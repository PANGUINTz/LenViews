// ข้อความและเกณฑ์ที่ร้านปรับได้ — แก้ที่ไฟล์นี้ไฟล์เดียว ไม่ต้องแตะ logic
// Business settings: questions, labels and thresholds. Logic lives in the other modules.

/** ขั้นตอนการนำเสนอ (แท็บด้านบน) [section id, ชื่อแท็บ] */
export const STEPS = [
  ['needs', 'ข้อมูลลูกค้า'],
  ['rec', 'แนะนำและเปรียบเทียบ'],
  ['sum', 'สรุป'],
];

/** ค่าเริ่มต้นของลูกค้าแต่ละคน (กด "เริ่มลูกค้าใหม่" จะกลับมาที่ค่านี้) */
export const newSession = () => ({
  screen: 'mid',
  drive: 'no',
  outdoor: 'some',
  budget: null, // null = ลูกค้ายังไม่เลือกงบ แนะนำจากทุกราคา
  prefs: [],
  brands: [],
  add: 'no',
  addv: null, // ค่า ADD ค่าเดียวใช้ทั้งสองตา (ใช้เมื่อ add = 'yes')
  dist: 'mid', // คำนวณจากค่าสายตาที่กรอก (rx.js)
  rx: { rs: null, rc: null, ls: null, lc: null }, // SPH/CYL ตาขวา (r) ซ้าย (l)
  sg: { rs: -1, rc: -1, ls: -1, lc: -1 }, // เครื่องหมาย +/− ที่เลือกไว้ของแต่ละช่อง
});

/**
 * คำถามแบบชิป: k = ชื่อค่าใน session, t = หัวข้อ, o = [ค่า, ข้อความ], multi = เลือกได้หลายข้อ
 * either = กลุ่มที่เลือกพร้อมกันไม่ได้ (แตะตัวหนึ่ง อีกตัวจะถูกเอาออก)
 * ตัวเลือก "แบรนด์" และ "งบประมาณ" สร้างจากข้อมูลเลนส์อัตโนมัติ (views/needs.js)
 */
export const QUESTIONS = {
  screen: { t: 'ใช้หน้าจอต่อวัน', o: [['low', 'น้อยกว่า 2 ชม.'], ['mid', '2–6 ชม.'], ['high', 'มากกว่า 6 ชม.']] },
  drive: { t: 'ขับรถ', o: [['no', 'ไม่ค่อยขับ'], ['day', 'กลางวัน'], ['night', 'กลางคืนด้วย']] },
  outdoor: { t: 'อยู่กลางแจ้ง', o: [['low', 'น้อย'], ['some', 'บางครั้ง'], ['high', 'บ่อยมาก']] },
  prefs: {
    t: 'สิ่งที่ให้ความสำคัญ <small>เลือกได้หลายข้อ</small>',
    multi: true,
    o: [['thin', 'เลนส์บาง'], ['glare', 'ลดแสงสะท้อน'], ['photo', 'ออโต้'], ['blue', 'บลู'], ['one', 'โปรเกรสซีฟ'], ['asph', 'Aspheric'], ['sph', 'Spherical']],
    either: ['asph', 'sph'],
  },
  add: { t: 'มีค่า ADD (ช่วยมองใกล้) ไหม', o: [['no', 'ไม่มี'], ['yes', 'มี'], ['unk', 'ยังไม่ทราบ']] },
  budget: { t: 'งบประมาณเลนส์', o: [] },
  brands: { t: 'แบรนด์ที่สนใจ', multi: true, o: [] },
};

/** ค่า ADD สูงสุดที่กรอกได้ */
export const ADD_MAX = 3;

/**
 * เพดานงบ (บาท) ของแต่ละช่วง เรียงน้อยไปมาก
 * ตัวเลือกบนหน้าจอแสดงราคาจริงต่ำสุด–สูงสุดของเลนส์ในช่วงนั้น ช่วงที่ไม่มีเลนส์ไม่แสดง
 * ยกเว้นช่วงแรก (ไม่เกิน …) และช่วงสุดท้าย (เกิน …) ที่แสดงเสมอ
 */
export const BUDGET_LIMIT = { b1000: 1000, b3000: 3000, low: 5000, mid: 10000, high: Infinity };

/** ราคาเทียบกับช่วงงบ k: 0 = อยู่ในช่วง, 1 = ถูกกว่าช่วง, 2 = เกินงบ · ยังไม่เลือกงบ = 0 ทุกราคา */
export function budgetTier(price, k) {
  if (!k) return 0;
  const limits = Object.values(BUDGET_LIMIT);
  const over = limits[limits.indexOf(BUDGET_LIMIT[k]) - 1] ?? -1; // เพดานของช่วงก่อนหน้า
  return price > BUDGET_LIMIT[k] ? 2 : price > over ? 0 : 1;
}

/**
 * สิ่งที่ให้ความสำคัญที่ถือเป็น "ต้องมี": เลนส์ที่มีคุณสมบัตินี้ขึ้นก่อนทุกอันดับ
 * [ค่าใน prefs, ชื่อที่แสดง, เงื่อนไข]
 */
export const REQUIRED_FEATURES = [
  ['blue', 'บลู', (l) => l.blue],
  ['photo', 'ออโต้', (l) => l.photo],
  ['asph', ' Aspheric', (l) => l.surface === 'asph'],
  ['sph', ' Spherical', (l) => l.surface === 'sph'],
];

/** ชื่อผิวเลนส์ */
export const SURFACE_LABEL = { asph: 'Aspheric', sph: 'Spherical' };

/**
 * คะแนนตามสิ่งที่ลูกค้าให้ความสำคัญ (รวมแล้วจำกัดที่ 0–20) — ปรับน้ำหนักได้ที่นี่
 * บลู: เลนส์บลูได้มากที่สุด รองลงมา EMI · เลนส์บาง: Aspheric มากกว่า Spherical
 */
export const PREF_POINTS = {
  base: 4,
  blue: { blue: 14, emi: 5 },
  thin: { asph: 6, sph: 2, idx167: 3, idx160: 2 },
  glare: { emi: 5 },
  photo: 6,
  one: 6,
  surface: 6, // ลูกค้าเลือก Aspheric หรือ Spherical และเลนส์ตรงกัน
};

/** ชื่อ 3 อันดับที่แนะนำ */
export const RANK_LABELS = ['แนะนำที่สุด', 'ทางเลือกรอง', 'คุ้มค่า'];

/**
 * ช่วงเลนส์สต๊อกเริ่มต้นตามประเภท แยกฝั่งลบ/บวก (ตัวเลขไม่มีเครื่องหมาย, 0 = ไม่มีสต๊อกฝั่งนั้น)
 * ใช้เมื่อเว้นช่องว่างใน /admin หัวข้อ "ช่วงเลนส์สต็อก" · CYL ว่าง = 0 ทุกประเภท (ไม่มีสต๊อกเอียง)
 */
const NO_STOCK = { sphMinus: 0, sphPlus: 0, cylMinus: 0, cylPlus: 0 };
export const STOCK_DEFAULT = {
  sv: { sphMinus: 6, sphPlus: 6, cylMinus: 0, cylPlus: 0 },
  off: NO_STOCK,
  pal: NO_STOCK,
  bi: NO_STOCK,
};

/** ข้อความสถานะการผลิต */
export const PRODUCTION_LABEL = { none: 'ขึ้นกับค่าสายตา', lab: 'สั่งผลิต Lab', stock: 'เลนส์สต๊อก' };

/** ระยะที่มองชัดตามประเภทเลนส์ */
export const RANGE_LABEL = { sv: 'ระยะเดียว', off: 'กลาง-ใกล้', pal: 'ไกล-กลาง-ใกล้', bi: 'ไกล-ใกล้' };
