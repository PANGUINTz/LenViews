'use client';
import { Fragment, useMemo, useState } from 'react';
import type { Lens, LensType } from '@/lib/lenses';

const TYPES: [LensType, string][] = [['sv', 'ชั้นเดียว (Single Vision)'], ['off', 'Office / Degressive'], ['pal', 'โปรเกรสซีฟ (Progressive)'], ['bi', 'สองชั้น (Bifocal)']];
type StockKey = 'stockSphMinus' | 'stockSphPlus' | 'stockCylMinus' | 'stockCylPlus';
/** ตารางช่วงสต็อก: แถว ลบ/บวก × คอลัมน์ SPH/CYL [ชื่อแถว, เครื่องหมาย, ฟิลด์ SPH, ฟิลด์ CYL] */
const STOCK_ROWS: [string, string, StockKey, StockKey][] = [
  ['ลบ', '−', 'stockSphMinus', 'stockCylMinus'],
  ['บวก', '+', 'stockSphPlus', 'stockCylPlus'],
];
const fmt = (n: number) => '฿' + (n || 0).toLocaleString('th-TH');

const blank = (n: number): Lens => ({
  id: `lens-${n}`, name: 'เลนส์ใหม่', brand: '', cat: 'ชั้นเดียว (Single Vision)', type: 'sv', premium: false,
  design: 'Aspheric', idx: 1.6, coat: 'Hard coat', uv: 'UV400', blue: false, photo: false,
  scratch: 3, ar: 3, price: 0, war: '1 ปี', pros: [], cons: [], use: '',
});

export default function LensEditor({ initial }: { initial: Lens[] }) {
  const [list, setList] = useState<Lens[]>(initial);
  const [sel, setSel] = useState(0);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [errors, setErrors] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  const dirty = useMemo(() => JSON.stringify(list) !== saved, [list, saved]);
  const cur = list[sel];

  const set = <K extends keyof Lens>(k: K, v: Lens[K]) =>
    setList((l) => l.map((x, i) => (i === sel ? { ...x, [k]: v } : x)));

  const add = () => { setList((l) => [...l, blank(l.length + 1)]); setSel(list.length); };
  const dup = () => { if (!cur) return; setList((l) => [...l, { ...cur, id: cur.id + '-copy', name: cur.name + ' (สำเนา)' }]); setSel(list.length); };
  const del = () => {
    if (!cur) return;
    setList((l) => l.filter((_, i) => i !== sel));
    setSel((s) => Math.max(0, s - 1));
  };
  const move = (d: number) => {
    const j = sel + d; if (j < 0 || j >= list.length) return;
    setList((l) => { const n = [...l]; [n[sel], n[j]] = [n[j], n[sel]]; return n; }); setSel(j);
  };

  async function save() {
    setStatus('กำลังบันทึก…'); setErrors([]);
    if (!navigator.onLine) { setErrors(['ตอนนี้ออฟไลน์ บันทึกไม่ได้ ต่อเน็ตแล้วกดบันทึกอีกครั้ง (การแก้ไขยังอยู่ในหน้านี้)']); setStatus(''); return; }
    let r: Response;
    try {
      r = await fetch('/api/lenses', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(list) });
    } catch {
      setErrors(['เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ลองอีกครั้งเมื่อออนไลน์ (การแก้ไขยังอยู่ในหน้านี้)']); setStatus(''); return;
    }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErrors(j.errors || ['บันทึกไม่สำเร็จ']); setStatus(''); return; }
    setSaved(JSON.stringify(list)); setStatus('บันทึกแล้ว · หน้านำเสนอจะใช้ข้อมูลใหม่ทันที');
  }

  const num = (v: string) => (v === '' ? 0 : Number(v));
  const lines = (v: string) => v.split('\n').map((s) => s.trim()).filter(Boolean);

  return (
    <div className="adm">
      <header className="glass">
        <div className="brand">Lensel</div>
        <h1 className="adm-title">จัดการข้อมูลเลนส์</h1>
        <div className="row" style={{ marginLeft: 'auto' }}>
          <a className="btn" href="/">กลับหน้านำเสนอ</a>
          <button className="btn p" onClick={save} disabled={!dirty}>{dirty ? 'บันทึกการแก้ไข' : 'บันทึกแล้ว'}</button>
        </div>
      </header>

      <main>
        {status && <p className="adm-status">{status}</p>}
        {errors.length > 0 && (
          <div className="card adm-err" role="alert"><b>ยังบันทึกไม่ได้</b><ul>{errors.map((e) => <li key={e}>{e}</li>)}</ul></div>
        )}
        <p className="note">ข้อมูลเก็บในไฟล์ <code>data/lenses.json</code> · ใส่เฉพาะข้อมูลที่ผู้ผลิตรับรอง ห้ามใส่ข้อกล่าวอ้างที่ไม่มีข้อมูลรองรับ</p>

        <div className="adm-grid">
          <aside className="card adm-list">
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
              <b>เลนส์ทั้งหมด ({list.length})</b>
              <button className="btn" onClick={add}>+ เพิ่ม</button>
            </div>
            {list.map((l, i) => (
              <button key={i} className={'adm-item' + (i === sel ? ' on' : '')} onClick={() => setSel(i)}>
                <span><b>{l.name || '(ไม่มีชื่อ)'}</b><small>{TYPES.find((t) => t[0] === l.type)?.[1]} · {l.idx.toFixed(2)}</small></span>
                <span className="adm-price">{fmt(l.price)}</span>
              </button>
            ))}
          </aside>

          {cur ? (
            <section className="card adm-form" style={{ display: 'block' }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h2 style={{ margin: 0 }}>{cur.name || 'เลนส์'}</h2>
                <div className="row">
                  <button className="btn" onClick={() => move(-1)} aria-label="เลื่อนขึ้น">↑</button>
                  <button className="btn" onClick={() => move(1)} aria-label="เลื่อนลง">↓</button>
                  <button className="btn" onClick={dup}>ทำสำเนา</button>
                  <button className="btn adm-del" onClick={del}>ลบ</button>
                </div>
              </div>

              <h3>ข้อมูลหลัก</h3>
              <div className="adm-fields">
                <F label="ชื่อเลนส์"><input value={cur.name} onChange={(e) => set('name', e.target.value)} /></F>
                <F label="แบรนด์"><input value={cur.brand} onChange={(e) => set('brand', e.target.value)} /></F>
                <F label="รหัส (id)" hint="a-z 0-9 - _ ห้ามซ้ำ"><input value={cur.id} onChange={(e) => set('id', e.target.value)} /></F>
                <F label="ประเภท (ใช้คำนวณคำแนะนำ)">
                  <select value={cur.type} onChange={(e) => set('type', e.target.value as LensType)}>
                    {TYPES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                  </select>
                </F>
                <F label="หมวดที่แสดงบนการ์ด"><input value={cur.cat} onChange={(e) => set('cat', e.target.value)} /></F>
                <F label="ดีไซน์"><input value={cur.design} onChange={(e) => set('design', e.target.value)} /></F>
                <F label="ราคา (บาท)"><input type="number" min={0} step={100} value={cur.price} onChange={(e) => set('price', num(e.target.value))} /></F>
                <F label="การรับประกัน"><input value={cur.war} onChange={(e) => set('war', e.target.value)} /></F>
              </div>

              <h3>คุณสมบัติทางเลนส์</h3>
              <div className="adm-fields">
                <F label="Index"><input type="number" step={0.01} min={1.4} max={1.9} value={cur.idx} onChange={(e) => set('idx', num(e.target.value))} /></F>
                <F label="การเคลือบ"><input value={cur.coat} onChange={(e) => set('coat', e.target.value)} /></F>
                <F label="UV"><input value={cur.uv} onChange={(e) => set('uv', e.target.value)} /></F>
                <F label={`ทนรอยขีดข่วน: ${cur.scratch}/5`}><input type="range" min={1} max={5} value={cur.scratch} onChange={(e) => set('scratch', num(e.target.value))} /></F>
                <F label={`ลดแสงสะท้อน (AR): ${cur.ar}/5`} hint="มีผลกับแสงฟุ้งในฉากกลางคืน"><input type="range" min={1} max={5} value={cur.ar} onChange={(e) => set('ar', num(e.target.value))} /></F>
              </div>
              <div className="chips" style={{ marginTop: 8 }}>
                <Toggle on={cur.blue} onClick={() => set('blue', !cur.blue)}>บลู (กรองแสงสีฟ้า)</Toggle>
                <Toggle on={cur.photo} onClick={() => set('photo', !cur.photo)}>ออโต้ (Photochromic)</Toggle>
                {cur.type === 'pal' && <Toggle on={!!cur.premium} onClick={() => set('premium', !cur.premium)}>โปรเกรสซีฟพรีเมียม (โซนพร่าน้อย)</Toggle>}
              </div>
              <h3>ช่วงเลนส์สต็อก</h3>
              <p className="note">ใส่ตัวเลขสูงสุดที่มีสต็อกแยกฝั่งลบและบวก · 0 = ไม่มีสต็อกฝั่งนั้น (ต้องสั่งผลิต Lab) · เว้นว่าง = ใช้ค่าเริ่มต้น</p>
              <div className="adm-stock">
                <span /><b>SPH</b><b>CYL</b>
                {STOCK_ROWS.map(([row, sign, sphKey, cylKey]) => (
                  <Fragment key={row}>
                    <span className="adm-stock-row">{row}</span>
                    {([[sphKey, '6.00'], [cylKey, '2.00']] as const).map(([k, def]) => (
                      <div className="adm-signed" key={k}><span>{sign}</span>
                        <input type="number" step={0.25} min={0} max={30} aria-label={`${k === sphKey ? 'SPH' : 'CYL'} ${row}`}
                          value={cur[k] ?? ''} placeholder={cur.type === 'sv' ? def : '0'}
                          onChange={(e) => set(k, e.target.value === '' ? undefined : Math.abs(num(e.target.value)))} />
                      </div>
                    ))}
                  </Fragment>
                ))}
              </div>

              <h3>ข้อความสำหรับนำเสนอ</h3>
              <div className="adm-fields">
                <F label="เหมาะกับ" wide><input value={cur.use} onChange={(e) => set('use', e.target.value)} /></F>
                <F label="ข้อดี (บรรทัดละ 1 ข้อ)"><textarea rows={4} defaultValue={cur.pros.join('\n')} key={'p' + sel} onBlur={(e) => set('pros', lines(e.target.value))} /></F>
                <F label="ข้อจำกัด (บรรทัดละ 1 ข้อ)" hint="แสดงอย่างเป็นธรรมทุกตัว"><textarea rows={4} defaultValue={cur.cons.join('\n')} key={'c' + sel} onBlur={(e) => set('cons', lines(e.target.value))} /></F>
              </div>
            </section>
          ) : (
            <section className="card adm-form" style={{ display: 'block' }}><p>ยังไม่มีเลนส์ กด “+ เพิ่ม”</p></section>
          )}
        </div>
      </main>
    </div>
  );
}

function F({ label, hint, wide, children }: { label: string; hint?: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={'adm-f' + (wide ? ' wide' : '')}>
      <span>{label}</span>{children}{hint && <small className="note">{hint}</small>}
    </label>
  );
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" className={'chip' + (on ? ' on' : '')} aria-pressed={on} onClick={onClick}>{children}</button>;
}
