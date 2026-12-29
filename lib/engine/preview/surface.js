// ภาพเทียบผิวเลนส์ Aspheric กับ Spherical: บิดภาพวิวตามรัศมีแล้วซ้อนชั้นพร่าที่ขอบ
// (ภาพสาธิต ไม่ใช่การคำนวณทางแสงจริง)
//
// สายตาสั้น (ลบ) = ภาพขอบโค้งป่องออก · สายตายาว (บวก) = ภาพขอบโค้งเว้าเข้า
// ค่าสายตายิ่งสูง ขอบยิ่งบิดและพร่า โดย Aspheric เกิดน้อยกว่า Spherical
import { $$, list } from '../dom';
import { sceneSource } from './scene';
import { coatClass } from './stage';

/** distort = สัดส่วนการบิดเทียบกับ Spherical · clear = รัศมีกลางภาพที่ชัด (%) · edge = ความพร่าขอบ (px) ที่สายตาสูงสุด */
export const SURFACES = [
  { id: 'asph', name: 'Aspheric', distort: 0.25, clear: 72, shrink: 14, edge: 2.5, side: 'ภาพขอบเลนส์บิดน้อย มองชัดได้กว้างกว่า และเลนส์บางแบนกว่า' },
  { id: 'sph', name: 'Spherical', distort: 1, clear: 52, shrink: 24, edge: 6, side: 'กลางเลนส์ชัดเท่ากัน แต่ขอบภาพโค้งบิดและพร่ากว่า' },
];

const MAX_POWER = 8;
const W = 1000, H = 750; // ขนาดภาพผลลัพธ์
const SCALE = 1.6; // ภาพต้นฉบับใหญ่กว่า เพื่อให้ตัวอักษรคมหลังบิด

const strength = (power) => Math.min(Math.abs(power), MAX_POWER) / MAX_POWER;

export function surfaceHtml({ power, own, wearing, grid, coat }) {
  const t = strength(power);
  return `<div class="pv-surf">${list(SURFACES, (s) => {
    const clear = s.clear - s.shrink * t;
    const blur = 1 + (s.edge - 1) * t;
    return `<figure class="pv-fig${s.id === own ? ' is' : ''}">
      <div class="pv-stage pv-warp${wearing ? '' : ' bare'}${coatClass(coat, wearing)}" style="--clear:${clear.toFixed(1)}%;--edge:${blur.toFixed(2)}px">
       <canvas width="${W}" height="${H}" data-surf="${s.id}" data-power="${power}" data-grid="${grid && wearing ? 1 : ''}" role="img" aria-label="ภาพจำลองการมองผ่านเลนส์ ${s.name}"></canvas>
       <canvas class="edge" width="${W}" height="${H}" aria-hidden="true"></canvas>
      </div>
      <figcaption><b>${s.name}${s.id === own ? ' <small>(เลนส์นี้)</small>' : ''}</b><span>${s.side}</span></figcaption>
     </figure>`;
  })}</div>`;
}

/** ภาพต้นฉบับ (ครอบเต็มกรอบ 4:3) พร้อมเส้นตาราง */
function sourcePixels(img, grid) {
  const c = document.createElement('canvas');
  c.width = W * SCALE;
  c.height = H * SCALE;
  const g = c.getContext('2d', { willReadFrequently: true });
  const k = Math.max(c.width / img.width, c.height / img.height);
  g.drawImage(img, (c.width - img.width * k) / 2, (c.height - img.height * k) / 2, img.width * k, img.height * k);
  if (grid) {
    const step = c.width / 12;
    g.beginPath();
    for (let x = step; x < c.width - 1; x += step) { g.moveTo(x, 0); g.lineTo(x, c.height); }
    for (let y = step; y < c.height - 1; y += step) { g.moveTo(0, y); g.lineTo(c.width, y); }
    g.strokeStyle = 'rgba(12,60,44,.6)';
    g.lineWidth = 3;
    g.stroke();
  }
  return g.getImageData(0, 0, c.width, c.height);
}

/** บิดภาพตามรัศมี: k > 0 ขอบป่องออก (สายตาสั้น) · k < 0 ขอบเว้าเข้า (สายตายาว) */
function warp(src, k) {
  const out = new ImageData(W, H);
  const from = new Uint32Array(src.data.buffer);
  const to = new Uint32Array(out.data.buffer);
  const cx = W / 2, cy = H / 2, r2max = cx * cx + cy * cy;
  const norm = k > 0 ? 1 + k : 1; // ให้มุมภาพอยู่ในกรอบเสมอ
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = x - cx, dy = y - cy;
      const f = (1 + (k * (dx * dx + dy * dy)) / r2max) / norm;
      const sx = Math.min(src.width - 1, ((cx + dx * f) * SCALE) | 0);
      const sy = Math.min(src.height - 1, ((cy + dy * f) * SCALE) | 0);
      to[y * W + x] = from[sy * src.width + sx];
    }
  }
  return out;
}

/** วาดภาพลง canvas ที่ surfaceHtml สร้างไว้ */
export async function paintSurfaces() {
  const img = await sceneSource();
  const sources = {};
  for (const c of $$('#pv canvas[data-surf]')) {
    const { surf, power, grid } = c.dataset;
    const src = (sources[grid] ??= sourcePixels(img, !!grid));
    const s = SURFACES.find((x) => x.id === surf);
    const k = -Math.sign(+power) * (0.04 + 0.34 * strength(+power)) * s.distort;
    c.getContext('2d').putImageData(warp(src, k), 0, 0);
    c.nextElementSibling.getContext('2d').drawImage(c, 0, 0);
  }
}
