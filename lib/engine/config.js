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
  budget: 'mid',
  prefs: [],
  brands: [],
  add: 'no',
  dist: 'mid', // คำนวณจากค่าสายตาที่กรอก (rx.js)
  rx: { rs: null, rc: null, ls: null, lc: null }, // SPH/CYL ตาขวา (r) ซ้าย (l)
  sg: { rs: -1, rc: -1, ls: -1, lc: -1 }, // เครื่องหมาย +/− ที่เลือกไว้ของแต่ละช่อง
});

/**
 * คำถามแบบชิป: k = ชื่อค่าใน session, t = หัวข้อ, o = [ค่า, ข้อความ], multi = เลือกได้หลายข้อ
 * ตัวเลือก "แบรนด์" สร้างจากข้อมูลเลนส์อัตโนมัติ (views/needs.js)
 */
export const QUESTIONS = {
  screen: { t: 'ใช้หน้าจอต่อวัน', o: [['low', 'น้อยกว่า 2 ชม.'], ['mid', '2–6 ชม.'], ['high', 'มากกว่า 6 ชม.']] },
  drive: { t: 'ขับรถ', o: [['no', 'ไม่ค่อยขับ'], ['day', 'กลางวัน'], ['night', 'กลางคืนด้วย']] },
  outdoor: { t: 'อยู่กลางแจ้ง', o: [['low', 'น้อย'], ['some', 'บางครั้ง'], ['high', 'บ่อยมาก']] },
  prefs: {
    t: 'สิ่งที่ให้ความสำคัญ <small>เลือกได้หลายข้อ</small>',
    multi: true,
    o: [['thin', 'เลนส์บาง'], ['glare', 'ลดแสงสะท้อน'], ['photo', 'ออโต้'], ['blue', 'บลู'], ['one', 'โปรเกรสซีฟ']],
  },
  add: { t: 'มีค่า ADD (ช่วยมองใกล้) ไหม', o: [['no', 'ไม่มี'], ['yes', 'มี'], ['unk', 'ยังไม่ทราบ']] },
  budget: { t: 'งบประมาณเลนส์', o: [['low', 'ไม่เกิน ฿5,000'], ['mid', '฿5,000–10,000'], ['high', 'มากกว่า ฿10,000']] },
  brands: { t: 'แบรนด์ที่สนใจ <small>ไม่เลือก = ทุกแบรนด์</small>', multi: true, o: [] },
};

/** เพดานงบ (บาท) ของแต่ละช่วง */
export const BUDGET_LIMIT = { low: 5000, mid: 10000, high: Infinity };

/**
 * สิ่งที่ให้ความสำคัญที่ถือเป็น "ต้องมี": เลนส์ที่มีคุณสมบัตินี้ขึ้นก่อนทุกอันดับ
 * [ค่าใน prefs, ชื่อที่แสดง, เงื่อนไข]
 */
export const REQUIRED_FEATURES = [
  ['blue', 'บลู', (l) => l.blue],
  ['photo', 'ออโต้', (l) => l.photo],
];

/** ชื่อ 3 อันดับที่แนะนำ */
export const RANK_LABELS = ['แนะนำที่สุด', 'ทางเลือกรอง', 'คุ้มค่า'];

/**
 * ช่วงเลนส์สต๊อกเริ่มต้นตามประเภท แยกฝั่งลบ/บวก (ตัวเลขไม่มีเครื่องหมาย, 0 = ไม่มีสต๊อกฝั่งนั้น)
 * ตั้งรายเลนส์ได้ที่ /admin หัวข้อ "ช่วงเลนส์สต็อก"
 */
const NO_STOCK = { sphMinus: 0, sphPlus: 0, cylMinus: 0, cylPlus: 0 };
export const STOCK_DEFAULT = {
  sv: { sphMinus: 6, sphPlus: 6, cylMinus: 2, cylPlus: 2 },
  off: NO_STOCK,
  pal: NO_STOCK,
  bi: NO_STOCK,
};

/** ข้อความสถานะการผลิต */
export const PRODUCTION_LABEL = { none: 'ขึ้นกับค่าสายตา', lab: 'สั่งผลิต Lab', stock: 'เลนส์สต๊อก' };

/** ระยะที่มองชัดตามประเภทเลนส์ */
export const RANGE_LABEL = { sv: 'ระยะเดียว', off: 'กลาง-ใกล้', pal: 'ไกล-กลาง-ใกล้', bi: 'ไกล-ใกล้' };
