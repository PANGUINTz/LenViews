// Shared mutable state. Objects keep the same identity so modules can import them directly.
import { newSession } from './config';

/** คำตอบของลูกค้าคนปัจจุบัน */
export const S = newSession();

/** ผลลัพธ์ที่คำนวณแล้วและสิ่งที่พนักงานเลือกบนหน้าจอ */
export const app = {
  lenses: [], // จาก data/lenses.json
  rec: [], // 3 อันดับ: { l, s, r, outside? }
  recNote: '', // ข้อความอธิบายตัวกรองแบรนด์/บลู/ออโต้
  picked: null, // id เลนส์ที่ลูกค้าเลือก (หน้าสรุป)
  cmpIds: [], // id เลนส์ในแต่ละคอลัมน์ของตารางเปรียบเทียบ
};

export const findLens = (id) => app.lenses.find((l) => l.id === id);

/** ตัวเลือกที่แนะนำ เรียงราคามากไปน้อยสำหรับแสดงผล · rank = อันดับตามคะแนน (0 = แนะนำที่สุด) */
export const recByPrice = () => app.rec.map((x, rank) => ({ ...x, rank })).sort((a, b) => b.l.price - a.l.price);

const STORE = 'lensel-session';

/** เก็บคำตอบของลูกค้าคนนี้ไว้ในแท็บ (sessionStorage): รีเฟรชหรือไป /admin แล้วกลับมาค่าไม่หาย · ปิดแท็บ = ล้าง */
export function saveSession() {
  try {
    sessionStorage.setItem(STORE, JSON.stringify({ S, picked: app.picked, cmpIds: app.cmpIds }));
  } catch {}
}

/**
 * โหลดคำตอบที่เก็บไว้เข้า S และ app.picked (เรียกหลังตั้ง app.lenses)
 * @returns {string[] | null} คอลัมน์ในตารางเปรียบเทียบที่เลือกไว้ ถ้าเลนส์ยังอยู่ครบ
 */
export function restoreSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORE));
    if (!saved?.S) return null;
    for (const [k, def] of Object.entries(newSession())) {
      const v = saved.S[k];
      if (v === undefined) continue;
      S[k] = def && typeof def === 'object' && !Array.isArray(def) ? { ...def, ...v } : v;
    }
    // แบรนด์ที่ถูกลบหรือเปลี่ยนชื่อใน /admin ไม่มีปุ่มให้กดออกแล้ว
    S.brands = S.brands.filter((b) => app.lenses.some((l) => (l.brand || '').trim() === b));
    app.picked = saved.picked ?? null;
    return saved.cmpIds?.length && saved.cmpIds.every(findLens) ? saved.cmpIds : null;
  } catch {
    return null;
  }
}

/** ล้างคำตอบกลับเป็นค่าเริ่มต้น (ใช้ตอนเริ่มลูกค้าใหม่) */
export function resetSession() {
  for (const k of Object.keys(S)) delete S[k];
  Object.assign(S, newSession());
  app.picked = null;
}
