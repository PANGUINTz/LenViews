import { promises as fs } from 'fs';
import path from 'path';

export type LensType = 'sv' | 'off' | 'pal' | 'bi';

/** แบรนด์เลนส์ เก็บใน data/brands.json · lenses.json อ้างอิงด้วย brandId */
export interface Brand {
  id: string;
  name: string;
}

export interface Lens {
  id: string;
  name: string;
  brand: string;        // ชื่อแบรนด์ (ในไฟล์เก็บเป็น brandId → brands.json)
  cat: string;          // หมวดที่แสดงบนการ์ด
  type: LensType;       // sv = ชั้นเดียว, off = Office/Degressive, pal = Progressive
  premium?: boolean;    // โปรเกรสซีฟพรีเมียม (โซนพร่าด้านข้างน้อยกว่า)
  design: string;
  idx: number;          // Index เช่น 1.50, 1.60, 1.67
  uv: string;
  blue: boolean;        // กรองแสงสีฟ้า
  photo: boolean;       // ปรับแสง (Photochromic)
  emi: boolean;         // เคลือบ EMI
  driving: boolean;     // เลนส์ไดร์ฟ (ขับรถ)
  surface?: 'asph' | 'sph'; // ผิวเลนส์ Aspheric / Spherical · ไม่ใส่ = ไม่ระบุ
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
  stockAdd?: number;      // ADD สูงสุดที่มีสต็อก · ไม่ใส่ = ไม่มีสต็อก ADD (ชั้นเดียวไม่ตรวจ ADD)
}

export const STOCK_KEYS = ['stockSphMinus', 'stockSphPlus', 'stockCylMinus', 'stockCylPlus'] as const;

/**
 * แปลงข้อมูลรุ่นเก่า (ไฟล์จะเปลี่ยนตามเมื่อกดบันทึกใน /admin)
 * - stockSph/stockCyl ค่าเดียวใช้ทั้งสองฝั่ง → แยกลบ/บวก
 * - coat/scratch/ar เลิกใช้แล้ว · emi และ surface ตั้งต้นจากข้อความเดิมในช่องการเคลือบ/ดีไซน์
 */
function migrate(l: any): Lens {
  const { stockSph, stockCyl, coat, scratch, ar, ...rest } = l;
  rest.emi ??= /\bEMI\b/i.test(coat || '');
  rest.driving ??= false;
  if (coat !== undefined) rest.surface ??= /aspheric/i.test(rest.design) ? 'asph' : /spheric/i.test(rest.design) ? 'sph' : undefined;
  if (stockSph != null) { rest.stockSphMinus ??= stockSph; rest.stockSphPlus ??= stockSph; }
  if (stockCyl != null) { rest.stockCylMinus ??= stockCyl; rest.stockCylPlus ??= stockCyl; }
  return rest;
}

const FILE = path.join(process.cwd(), 'data', 'lenses.json');
const BRAND_FILE = path.join(process.cwd(), 'data', 'brands.json');

const writeJson = (file: string, data: unknown) => fs.writeFile(file, JSON.stringify(data, null, 2) + '\n', 'utf8');

export async function readBrands(): Promise<Brand[]> {
  return JSON.parse(await fs.readFile(BRAND_FILE, 'utf8'));
}

/** เปลี่ยนชื่อและค่าของฟิลด์ โดยคงลำดับฟิลด์เดิมในไฟล์ */
const swapKey = (o: object, from: string, to: string, fn: (v: any) => unknown) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => (k === from ? [to, fn(v)] : [k, v])));

/** อ่านเลนส์พร้อมแทน brandId ด้วยชื่อแบรนด์ (ถ้าไม่พบ id ใน brands.json จะแสดง id แทน) */
export async function readLenses(): Promise<Lens[]> {
  const [lenses, brands] = await Promise.all([fs.readFile(FILE, 'utf8').then(JSON.parse), readBrands()]);
  const names = new Map(brands.map((b) => [b.id, b.name]));
  return lenses.map((l: any) => migrate(swapKey(l, 'brandId', 'brand', (id) => (id ? names.get(id) ?? id : ''))));
}

function newBrandId(name: string, brands: Brand[]) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'brand';
  let id = base;
  for (let n = 2; brands.some((b) => b.id === id); n++) id = `${base}-${n}`;
  return id;
}

/** บันทึกเลนส์โดยเก็บแบรนด์เป็น brandId · ชื่อแบรนด์ที่ยังไม่มีจะถูกเพิ่มใน brands.json */
export async function writeLenses(lenses: Lens[]) {
  const brands = await readBrands();
  const known = brands.length;
  const toId = (value: unknown) => {
    const name = String(value ?? '').trim();
    if (!name) return null;
    let brand = brands.find((b) => b.name.toLowerCase() === name.toLowerCase());
    if (!brand) brands.push((brand = { id: newBrandId(name, brands), name }));
    return brand.id;
  };
  const rows = lenses.map((l) => swapKey(l, 'brand', 'brandId', toId));
  if (brands.length > known) await writeJson(BRAND_FILE, brands); // เขียนแบรนด์ก่อน ไม่ให้เลนส์อ้าง id ที่ยังไม่มี
  await writeJson(FILE, rows);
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
    if (typeof l.price !== 'number') errs.push(`${at}: ต้องกรอกราคา`);
    else if (!(l.price >= 0)) errs.push(`${at}: ราคาต้องไม่ติดลบ`);
    if (l.surface != null && !['asph', 'sph'].includes(l.surface)) errs.push(`${at}: ผิวเลนส์ต้องเป็น Aspheric หรือ Spherical`);
    for (const k of STOCK_KEYS) if (l[k] != null && !(l[k] >= 0 && l[k] <= 30)) errs.push(`${at}: ช่วงสต็อก ${k} ต้องเป็น 0–30`);
    if (l.stockAdd != null && !(l.stockAdd >= 0 && l.stockAdd <= 3)) errs.push(`${at}: ADD ในช่วงสต็อกต้องเป็น 0–3`);
    for (const k of ['pros', 'cons']) if (!Array.isArray(l[k])) errs.push(`${at}: ${k} ต้องเป็นรายการ`);
  });
  return errs;
}
