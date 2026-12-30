'use client';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import type { Lens, LensType } from '@/lib/lenses';

const TYPES: [LensType, string][] = [['sv', 'ชั้นเดียว (Single Vision)'], ['off', 'Office / Degressive'], ['pal', 'โปรเกรสซีฟ (Progressive)'], ['bi', 'สองชั้น (Bifocal)']];
const SURFACES = [['asph', 'Aspheric'], ['sph', 'Spherical']] as const;
type StockKey = 'stockSphMinus' | 'stockSphPlus' | 'stockCylMinus' | 'stockCylPlus';
/** ตารางช่วงสต็อก: แถว ลบ/บวก × คอลัมน์ SPH/CYL [ชื่อแถว, เครื่องหมาย, ฟิลด์ SPH, ฟิลด์ CYL] */
const STOCK_ROWS: [string, string, StockKey, StockKey][] = [
  ['ลบ', '−', 'stockSphMinus', 'stockCylMinus'],
  ['บวก', '+', 'stockSphPlus', 'stockCylPlus'],
];
const fmt = (n: number | null) => (n == null ? '—' : '฿' + n.toLocaleString('th-TH'));

/** ข้อมูลระหว่างแก้ไข: ช่องตัวเลขเว้นว่างได้ (null) แต่ต้องกรอกให้ครบก่อนบันทึก */
type Draft = Omit<Lens, 'price' | 'idx'> & { price: number | null; idx: number | null };

const blank = (n: number): Draft => ({
  id: `lens-${n}`, name: 'เลนส์ใหม่', brand: '', cat: 'ชั้นเดียว (Single Vision)', type: 'sv', premium: false,
  design: '', idx: 1.6, uv: 'UV400', blue: false, photo: false, emi: false, driving: false,
  price: null, war: '1 ปี', pros: [], cons: [], use: '',
});

const NO_BRANDS: string[] = [];

export default function LensEditor({ initial, brandNames = NO_BRANDS }: { initial: Lens[]; brandNames?: string[] }) {
  const [list, setList] = useState<Draft[]>(initial);
  const [sel, setSel] = useState(0);
  const itemsRef = useRef<HTMLDivElement>(null);
  // เลื่อนรายการฝั่งซ้ายให้เห็นตัวที่เลือก เช่น หลังเพิ่มหรือทำสำเนา (เลื่อนเฉพาะในกรอบ ไม่ขยับทั้งหน้า)
  useEffect(() => {
    const box = itemsRef.current;
    const item = box?.children[sel] as HTMLElement | undefined;
    if (!box || !item) return;
    const top = item.offsetTop, bottom = top + item.offsetHeight;
    if (top < box.scrollTop) box.scrollTop = top;
    else if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight;
  }, [sel]);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [errors, setErrors] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  const dirty = useMemo(() => JSON.stringify(list) !== saved, [list, saved]);
  const cur = list[sel];
  /** แบรนด์จาก brands.json + ที่เพิ่งเพิ่มในเลนส์ตัวอื่น (ของเลนส์ที่กำลังแก้ BrandSelect รวมให้เอง) */
  const brands = useMemo(
    () => [...new Set([...brandNames, ...list.filter((_, i) => i !== sel).map((l) => (l.brand || '').trim())].filter(Boolean))],
    [brandNames, list, sel],
  );

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) =>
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
        <div className="adm-grid">
          <aside className="card adm-list">
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
              <b>เลนส์ทั้งหมด ({list.length})</b>
              <button className="btn" onClick={add}>+ เพิ่ม</button>
            </div>
            <div className="adm-items" ref={itemsRef}>
            {list.map((l, i) => (
              <button key={i} className={'adm-item' + (i === sel ? ' on' : '')} onClick={() => setSel(i)}>
                <span><b>{l.name || '(ไม่มีชื่อ)'}</b><small>{TYPES.find((t) => t[0] === l.type)?.[1]} · {l.idx?.toFixed(2) ?? '—'}</small></span>
                <span className="adm-price">{fmt(l.price)}</span>
              </button>
            ))}
            </div>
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
                <F label="แบรนด์"><BrandSelect key={sel} value={cur.brand} brands={brands} onChange={(v) => set('brand', v)} /></F>
                <F label="รหัส (id)" hint="a-z 0-9 - _ ห้ามซ้ำ"><input value={cur.id} onChange={(e) => set('id', e.target.value)} /></F>
                <F label="ประเภท (ใช้คำนวณคำแนะนำ)">
                  <select value={cur.type} onChange={(e) => set('type', e.target.value as LensType)}>
                    {TYPES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                  </select>
                </F>
                <F label="หมวดที่แสดงบนการ์ด"><input value={cur.cat} onChange={(e) => set('cat', e.target.value)} /></F>
                <F label="ดีไซน์"><input value={cur.design} onChange={(e) => set('design', e.target.value)} /></F>
                <F label="ราคา (บาท)"><NumInput key={sel} value={cur.price} placeholder="เช่น 3100" onChange={(v) => set('price', v)} /></F>
                <F label="การรับประกัน"><input value={cur.war} onChange={(e) => set('war', e.target.value)} /></F>
              </div>

              <h3>คุณสมบัติทางเลนส์</h3>
              <div className="adm-fields">
                <F label="Index"><NumInput key={sel} hundreds value={cur.idx} placeholder="1.40–1.90" onChange={(v) => set('idx', v)} /></F>
                <F label="UV"><input value={cur.uv} onChange={(e) => set('uv', e.target.value)} /></F>
              </div>
              <p className="note" style={{ margin: '12px 0 8px' }}>แตะเลือกคุณสมบัติที่เลนส์นี้มี (ใช้คำนวณคำแนะนำ) · Aspheric กับ Spherical เลือกได้อย่างเดียว</p>
              <div className="chips">
                <Toggle on={cur.blue} onClick={() => set('blue', !cur.blue)}>บลู (กรองแสงสีฟ้า)</Toggle>
                <Toggle on={cur.photo} onClick={() => set('photo', !cur.photo)}>ออโต้ (Photochromic)</Toggle>
                <Toggle on={cur.emi} onClick={() => set('emi', !cur.emi)}>EMI</Toggle>
                <Toggle on={cur.driving} onClick={() => set('driving', !cur.driving)}>ไดร์ฟ (ขับรถ)</Toggle>
                {SURFACES.map(([v, t]) => <Toggle key={v} on={cur.surface === v} onClick={() => set('surface', cur.surface === v ? undefined : v)}>{t}</Toggle>)}
                {cur.type === 'pal' && <Toggle on={!!cur.premium} onClick={() => set('premium', !cur.premium)}>โปรเกรสซีฟพรีเมียม (โซนพร่าน้อย)</Toggle>}
              </div>
              <h3>ช่วงเลนส์สต็อก</h3>
              <div className="adm-stock">
                <span /><b>SPH</b><b>CYL</b>
                {STOCK_ROWS.map(([row, sign, sphKey, cylKey]) => (
                  <Fragment key={row}>
                    <span className="adm-stock-row">{row}</span>
                    {([[sphKey, '0.00'], [cylKey, '0.00']] as const).map(([k, def]) => (
                      <div className="adm-signed" key={k}><span>{sign}</span>
                        <NumInput key={sel} hundreds aria-label={`${k === sphKey ? 'SPH' : 'CYL'} ${row}`}
                          value={cur[k]} placeholder={cur.type === 'sv' ? def : '0'}
                          onChange={(v) => set(k, v ?? undefined)} />
                      </div>
                    ))}
                  </Fragment>
                ))}
                <span /><b>ADD</b><span />
                <span className="adm-stock-row">สูงสุด</span>
                <div className="adm-signed"><span>+</span>
                  <NumInput key={sel} hundreds aria-label="ADD สูงสุด" value={cur.stockAdd} placeholder={cur.type === 'sv' ? 'ไม่ใช้' : '0'}
                    onChange={(v) => set('stockAdd', v ?? undefined)} />
                </div>
              </div>

              <h3>ข้อความสำหรับนำเสนอ</h3>
              <div className="adm-fields">
                <F label="เหมาะกับ" wide><input value={cur.use} onChange={(e) => set('use', e.target.value)} /></F>
                <F label="ข้อดี (บรรทัดละ 1 ข้อ)"><textarea rows={4} defaultValue={cur.pros.join('\n')} key={'p' + sel} onBlur={(e) => set('pros', lines(e.target.value))} /></F>
                <F label="ข้อจำกัด (บรรทัดละ 1 ข้อ)"><textarea rows={4} defaultValue={cur.cons.join('\n')} key={'c' + sel} onBlur={(e) => set('cons', lines(e.target.value))} /></F>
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

const parseNum = (t: string) => (t === '' || t === '.' ? null : Number(t));
/** พิมพ์แบบไม่ใส่จุดทศนิยม: ตั้งแต่ 100 ขึ้นไปหาร 100 เช่น 150 = 1.50 (เหมือนช่องค่าสายตาในหน้านำเสนอ) */
const fromHundreds = (n: number | null) => (n != null && n >= 100 ? Math.round(n) / 100 : n);

/** ช่องกรอกตัวเลข: รับเฉพาะตัวเลขและทศนิยมไม่เกิน 2 ตำแหน่ง ลบจนว่างได้ (ส่งค่า null)
 *  hundreds = หาร 100 เมื่อพิมพ์ตั้งแต่ 100 ขึ้นไป ตัวเลขในช่องเปลี่ยนเมื่อออกจากช่อง */
function NumInput({ value, onChange, hundreds, ...rest }: {
  value: number | null | undefined; onChange: (v: number | null) => void; hundreds?: boolean; placeholder?: string; 'aria-label'?: string;
}) {
  const read = (t: string) => (hundreds ? fromHundreds(parseNum(t)) : parseNum(t));
  // เก็บข้อความที่พิมพ์ไว้ ไม่ให้ค่าระหว่างพิมพ์ เช่น "1." ถูกแปลงกลับเป็น "1"
  const [text, setText] = useState(value == null ? '' : String(value));
  const shown = read(text) === (value ?? null) ? text : value == null ? '' : String(value);
  return (
    <input {...rest} type="text" inputMode="decimal" autoComplete="off" value={shown}
      onChange={(e) => {
        const t = e.target.value.trim().replace(/,(?=\d{3}(\D|$))/g, ''); // วาง "3,100" ได้
        if (!/^\d*(\.\d{0,2})?$/.test(t)) return;
        setText(t); onChange(read(t));
      }}
      onBlur={() => setText(value == null ? '' : String(value))} />
  );
}

const NEW_BRAND = '__new__';

/** เลือกแบรนด์จากที่มีอยู่ หรือเลือก "เพิ่มแบรนด์ใหม่" เพื่อพิมพ์ชื่อเอง */
function BrandSelect({ value, brands, onChange }: { value: string; brands: string[]; onChange: (v: string) => void }) {
  const [adding, setAdding] = useState(false);
  const [prev, setPrev] = useState(value);
  const options = (adding || !value || brands.includes(value) ? [...brands] : [...brands, value]).sort((a, b) => a.localeCompare(b, 'th'));
  return (
    <>
      <select value={adding ? NEW_BRAND : value} onChange={(e) => {
        const isNew = e.target.value === NEW_BRAND;
        if (isNew) setPrev(value);
        setAdding(isNew);
        onChange(isNew ? '' : e.target.value);
      }}>
        <option value="">— เลือกแบรนด์ —</option>
        {options.map((b) => <option key={b} value={b}>{b}</option>)}
        <option value={NEW_BRAND}>+ เพิ่มแบรนด์ใหม่…</option>
      </select>
      {adding && (
        <input autoFocus aria-label="ชื่อแบรนด์ใหม่" placeholder="พิมพ์ชื่อแบรนด์ใหม่" value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          onBlur={() => { onChange(value.trim() || prev); setAdding(false); }} />
      )}
    </>
  );
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" className={'chip' + (on ? ' on' : '')} aria-pressed={on} onClick={onClick}>{children}</button>;
}
