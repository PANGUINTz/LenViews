import { promises as fs } from 'fs';
import path from 'path';

export type LensType = 'sv' | 'off' | 'pal' | 'bi';

export interface Lens {
  id: string;
  name: string;
  brand: string;
  cat: string;          // หมวดที่แสดงบนการ์ด
  type: LensType;       // sv = ชั้นเดียว, off = Office/Degressive, pal = Progressive
  premium?: boolean;    // โปรเกรสซีฟพรีเมียม (โซนพร่าด้านข้างน้อยกว่า)
  design: string;
  idx: number;          // Index เช่น 1.50, 1.60, 1.67
  coat: string;
  uv: string;
  blue: boolean;        // กรองแสงสีฟ้า
  photo: boolean;       // ปรับแสง (Photochromic)
  scratch: number;      // 1–5
  ar: number;           // ระดับลดแสงสะท้อน 1–5
  price: number;        // บาท
  war: string;          // การรับประกัน
  pros: string[];
  cons: string[];
  use: string;          // เหมาะกับ
  // ช่วงเลนส์สต็อก แยกฝั่งลบ/บวก เก็บเป็นตัวเลขไม่มีเครื่องหมาย (6 = ถึง −6.00 หรือ +6.00)
  // 0 = ไม่มีสต็อกฝั่งนั้น ต้องสั่งผลิต Lab · ไม่ใส่ = ใช้ค่าเริ่มต้นตามประเภทเลนส์
  stockSphMinus?: number; // SPH ลบ (สายตาสั้น)
  stockSphPlus?: number;  // SPH บวก (สายตายาว)
  stockCylMinus?: number; // CYL ลบ
  stockCylPlus?: number;  // CYL บวก
}

export const STOCK_KEYS = ['stockSphMinus', 'stockSphPlus', 'stockCylMinus', 'stockCylPlus'] as const;

/** ข้อมูลรุ่นเก่ามี stockSph/stockCyl ค่าเดียวใช้ทั้งสองฝั่ง: แปลงเป็นแบบแยกลบ/บวก */
function migrate(l: any): Lens {
  const { stockSph, stockCyl, ...rest } = l;
  if (stockSph != null) { rest.stockSphMinus ??= stockSph; rest.stockSphPlus ??= stockSph; }
  if (stockCyl != null) { rest.stockCylMinus ??= stockCyl; rest.stockCylPlus ??= stockCyl; }
  return rest;
}

const FILE = path.join(process.cwd(), 'data', 'lenses.json');

export async function readLenses(): Promise<Lens[]> {
  return JSON.parse(await fs.readFile(FILE, 'utf8')).map(migrate);
}

export async function writeLenses(lenses: Lens[]) {
  await fs.writeFile(FILE, JSON.stringify(lenses, null, 2) + '\n', 'utf8');
}

/** Returns a list of problems; empty means valid. */
export function validateLenses(input: unknown): string[] {
  if (!Array.isArray(input)) return ['ข้อมูลต้องเป็นรายการ (array)'];
  const errs: string[] = [];
  const ids = new Set<string>();
  if (input.length < 3) errs.push('ต้องมีเลนส์อย่างน้อย 3 ตัว เพื่อให้แนะนำได้ 3 ตัวเลือก');
  input.forEach((l: any, i: number) => {
    const at = `แถวที่ ${i + 1}`;
    if (!l || typeof l !== 'object') return errs.push(`${at}: ข้อมูลไม่ถูกต้อง`);
    if (!/^[a-z0-9-_]+$/i.test(l.id || '')) errs.push(`${at}: รหัส (id) ใช้ได้เฉพาะ a-z 0-9 - _`);
    if (ids.has(l.id)) errs.push(`${at}: รหัส "${l.id}" ซ้ำ`);
    ids.add(l.id);
    if (!String(l.name || '').trim()) errs.push(`${at}: ต้องมีชื่อเลนส์`);
    if (!['sv', 'off', 'pal', 'bi'].includes(l.type)) errs.push(`${at}: ประเภทไม่ถูกต้อง`);
    if (!(l.idx >= 1.4 && l.idx <= 1.9)) errs.push(`${at}: Index ควรอยู่ระหว่าง 1.40–1.90`);
    if (!(l.price >= 0)) errs.push(`${at}: ราคาต้องไม่ติดลบ`);
    for (const k of ['scratch', 'ar']) if (!(Number.isInteger(l[k]) && l[k] >= 1 && l[k] <= 5)) errs.push(`${at}: ${k} ต้องเป็น 1–5`);
    for (const k of STOCK_KEYS) if (l[k] != null && !(l[k] >= 0 && l[k] <= 30)) errs.push(`${at}: ช่วงสต็อก ${k} ต้องเป็น 0–30`);
    for (const k of ['pros', 'cons']) if (!Array.isArray(l[k])) errs.push(`${at}: ${k} ต้องเป็นรายการ`);
  });
  return errs;
}
