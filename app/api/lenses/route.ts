import { NextResponse } from 'next/server';
import { readLenses, writeLenses, validateLenses, type Lens } from '@/lib/lenses';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(await readLenses());
}

export async function PUT(req: Request) {
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ errors: ['JSON ไม่ถูกต้อง'] }, { status: 400 }); }
  const errors = validateLenses(body);
  if (errors.length) return NextResponse.json({ errors }, { status: 422 });
  await writeLenses(body as Lens[]);
  return NextResponse.json({ ok: true });
}
