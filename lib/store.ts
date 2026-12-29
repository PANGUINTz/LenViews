// ที่เก็บข้อมูล JSON (เลนส์และแบรนด์)
// - มี KV_REST_API_URL / KV_REST_API_TOKEN (Upstash Redis จาก Vercel Marketplace) → เก็บในฐานข้อมูล
// - ไม่มี → ไฟล์ใน data/ (เครื่องตัวเองหรือเซิร์ฟเวอร์ของร้าน)
// Vercel เขียนไฟล์ลงดิสก์ไม่ได้ จึงต้องใช้ฐานข้อมูล
import { promises as fs } from 'fs';
import path from 'path';

export type StoreName = 'lenses' | 'brands';

/** ข้อผิดพลาดที่แสดงข้อความให้ผู้ใช้อ่านได้ */
export class StoreError extends Error {}

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const useDb = !!(URL_ && TOKEN);

// เขียนชื่อไฟล์เต็ม เพื่อให้ Next.js รู้ว่าต้องรวมไฟล์เหล่านี้ไปตอน deploy
const FILES: Record<StoreName, string> = {
  lenses: path.join(process.cwd(), 'data', 'lenses.json'),
  brands: path.join(process.cwd(), 'data', 'brands.json'),
};
const key = (name: StoreName) => `lensview:${name}`;

/** ส่งคำสั่ง Redis ผ่าน REST เช่น ['GET', 'key'] */
async function redis(command: string[]): Promise<any> {
  const res = await fetch(URL_!, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}` },
    body: JSON.stringify(command),
    cache: 'no-store',
  }).catch(() => null);
  const body = await res?.json().catch(() => null);
  if (!res?.ok || !body || body.error) {
    console.error('Redis', command[0], res?.status, body?.error);
    throw new StoreError('เชื่อมต่อฐานข้อมูลไม่ได้ ลองอีกครั้ง');
  }
  return body.result;
}

/** อ่านข้อมูล · ฐานข้อมูลที่ยังไม่เคยบันทึกจะเริ่มจากไฟล์ใน data/ */
export async function readStore<T>(name: StoreName): Promise<T> {
  const saved = useDb ? await redis(['GET', key(name)]) : null;
  return JSON.parse(saved ?? (await fs.readFile(FILES[name], 'utf8')));
}

/** บันทึกหลายชุดตามลำดับที่ส่งมา (ฐานข้อมูลบันทึกพร้อมกันในคำสั่งเดียว) */
export async function writeStore(entries: [StoreName, unknown][]) {
  if (useDb) {
    await redis(['MSET', ...entries.flatMap(([name, data]) => [key(name), JSON.stringify(data)])]);
    return;
  }
  if (process.env.VERCEL) throw new StoreError('ยังไม่ได้เชื่อมฐานข้อมูลบน Vercel จึงบันทึกไม่ได้ (ดูวิธีตั้งค่าใน README)');
  for (const [name, data] of entries) await fs.writeFile(FILES[name], JSON.stringify(data, null, 2) + '\n', 'utf8');
}
