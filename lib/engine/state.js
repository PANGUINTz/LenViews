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

/** ล้างคำตอบกลับเป็นค่าเริ่มต้น (ใช้ตอนเริ่มลูกค้าใหม่) */
export function resetSession() {
  for (const k of Object.keys(S)) delete S[k];
  Object.assign(S, newSession());
}
