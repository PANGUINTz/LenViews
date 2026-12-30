// โหมดจำลองการมองเห็น 3 มิติ (Three.js) — หน้า #sim
// หมายเหตุ: ตอนนี้ไม่มีแท็บหรือปุ่มเข้าหน้านี้ (STEPS ใน config.js ไม่มี 'sim')
// เปิดใช้ได้โดยเพิ่ม ['sim', 'ลองสวม'] ใน STEPS
import * as THREE from 'three';
import { $, $$, G, esc, list, on, reducedMotion } from '../dom';
import { S, app, findLens } from '../state';
import { buildWorld } from './world';
import { FRAGMENT_SHADER, VERTEX_SHADER } from './shader';

/** ฉากให้เลือก: มุมกล้อง (yaw/pitch), มุมมอง (fov), กลางคืน, แดดจ้า */
const SCENES = [
  { id: 'far', t: 'มองไกล / ขับรถ', yaw: 0, pitch: 0.02, fov: 55, night: 0, sun: 0 },
  { id: 'mid', t: 'คอมพิวเตอร์', yaw: 0, pitch: -0.25, fov: 60, night: 0, sun: 0 },
  { id: 'near', t: 'อ่านหนังสือ', yaw: 0, pitch: -0.8, fov: 60, night: 0, sun: 0 },
  { id: 'night', t: 'ขับรถกลางคืน', yaw: 0, pitch: 0.02, fov: 55, night: 1, sun: 0 },
  { id: 'sun', t: 'กลางแจ้งแดดจ้า', yaw: 0.3, pitch: 0.05, fov: 55, night: 0, sun: 1 },
  { id: 'peri', t: 'โปรเกรสซีฟ: มองรอบด้าน', yaw: 0, pitch: -0.45, fov: 72, night: 0, sun: 0 },
];
/** แถบปรับเอฟเฟกต์ [key, ชื่อ] ค่า 0–2 (1 = ปกติ) */
const SLIDERS = [['blur', 'ความพร่ามัว'], ['con', 'ความคมชัด/คอนทราสต์'], ['dist', 'การบิดเบี้ยว (Distortion)'], ['inten', 'ความเข้มของเอฟเฟกต์']];
const DEFAULT_FX = { blur: 1, con: 1, dist: 1, inten: 1 };

// ตำแหน่งเลนส์บนจอ (สัดส่วนของ stage): ศูนย์กลาง, รัศมี, ความเหลี่ยมของกรอบ (superellipse)
const LENS_CENTER = [0.228, 0.5], LENS_RADIUS = [0.262, 0.6], LENS_POWER = 3;

const sim = {
  fx: { ...DEFAULT_FX },
  fxOn: true,
  scene: SCENES[0],
  mode: 'a', // 'off' = ถอดแว่น, 'a' / 'b' = เลนส์ A / B
  lensA: null,
  lensB: null,
  target: { yaw: 0, pitch: 0, fov: 55 },
};

/* ---------- Panel UI ---------- */

function renderSliders() {
  $('#sliders').innerHTML = list(SLIDERS, ([k, t]) => `<div class="sl"><label for="s_${k}">${t}<span>${Math.round(sim.fx[k] * 100)}%</span></label><input type="range" id="s_${k}" data-p="${k}" min="0" max="2" step="0.05" value="${sim.fx[k]}"></div>`);
}

function setMode(m) {
  sim.mode = m;
  $$('#mode button').forEach((b, i) => {
    b.classList.toggle('on', b.dataset.m === m);
    if (b.dataset.m === m) $('#mode .pill').style.transform = `translateX(${i * 100}%)`;
  });
  updateLabels();
}

function updateLabels() {
  const lens = findLens(sim.mode === 'a' ? sim.lensA : sim.lensB);
  $('#labL').textContent = sim.mode === 'off' ? 'ถอดแว่น: สายตาที่ไม่ได้แก้ไข' : 'สวมเลนส์ ' + (sim.mode === 'a' ? 'A' : 'B') + ': ' + lens.name;
  $('#labR').style.display = 'none';
  $('#frame').classList.toggle('off', sim.mode === 'off');
  if (G) G.fromTo('#labL', { opacity: 0, y: -6 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' });
}

function setScene(id) {
  sim.scene = SCENES.find((s) => s.id === id);
  $$('[data-sc]').forEach((b) => b.classList.toggle('on', b.dataset.sc === id));
  Object.assign(sim.target, { yaw: sim.scene.yaw, pitch: sim.scene.pitch, fov: sim.scene.fov });
  if (gl) applyLighting();
}

const lensOptions = (selected) => list(app.lenses, (l) => `<option value="${l.id}"${l.id === selected ? ' selected' : ''}>${esc(l.name)} · ${esc(l.brand)}</option>`);

/** ให้เลนส์ A/B ตรงกับผลแนะนำล่าสุด (เรียกหลังคำนวณใหม่ทุกครั้ง) */
export function syncSimLenses() {
  if (!app.lenses.length) return;
  const first = app.rec[0]?.l || app.lenses[0]; // ไม่มีเลนส์แนะนำ = ใช้ตัวแรกในร้าน
  if (!sim.lensA || !findLens(sim.lensA)) sim.lensA = first.id;
  if (!sim.lensB || sim.lensB === sim.lensA) sim.lensB = [...app.rec.map((x) => x.l), ...app.lenses].find((l) => l.id !== sim.lensA)?.id ?? sim.lensA;
  $('#lensA').innerHTML = lensOptions(sim.lensA);
  $('#lensB').innerHTML = lensOptions(sim.lensB);
  updateLabels();
}

export function clearSimLenses() {
  sim.lensA = sim.lensB = null;
}

export function resetSim() {
  sim.fx = { ...DEFAULT_FX };
  setMode('a');
  $('#fx').checked = sim.fxOn = true;
  renderSliders();
  setScene('far');
}

/** เปิดดูเลนส์ id นี้ในโหมดจำลอง (ปุ่ม "ลองสวม") */
export function showInSim(id) {
  sim.lensA = id;
  syncSimLenses();
}

/** กรอบแว่นสีดำที่วาดทับภาพ (SVG) */
function drawFrame() {
  const f = $('#frame'), W = f.clientWidth, H = f.clientHeight;
  if (!W) return;
  f.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const shape = (cx) => {
    let d = '';
    for (let i = 0; i <= 96; i++) {
      const t = (i / 96) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      const x = cx * W + LENS_RADIUS[0] * W * Math.sign(c) * Math.abs(c) ** (2 / LENS_POWER);
      const y = LENS_CENTER[1] * H + LENS_RADIUS[1] * H * Math.sign(s) * Math.abs(s) ** (2 / LENS_POWER);
      d += (i ? 'L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1);
    }
    return d + 'Z';
  };
  const cy = LENS_CENTER[1] * H, ch = LENS_RADIUS[1] * H * 0.85;
  const holes = `<path d="${shape(LENS_CENTER[0])}"/><path d="${shape(1 - LENS_CENTER[0])}"/><rect x="${W * 0.4}" y="${cy - ch}" width="${W * 0.2}" height="${ch * 2}" rx="${W * 0.04}"/>`;
  f.innerHTML = `<defs><filter id="nb" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${W * 0.016}"/></filter>
   <mask id="mk"><rect width="${W}" height="${H}" fill="#fff"/><g fill="#000">${holes}</g></mask>
   <radialGradient id="rimG" cx=".5" cy=".5" r=".7"><stop offset=".6" stop-color="#1a1a1a"/><stop offset="1" stop-color="#050505"/></radialGradient></defs>
  <g filter="url(#nb)"><rect x="${-W * 0.05}" y="${-H * 0.05}" width="${W * 1.1}" height="${H * 1.1}" fill="url(#rimG)" mask="url(#mk)" opacity=".92"/></g>`;
}

/* ---------- Optics (illustrative only) ---------- */

/**
 * ลักษณะการมองผ่านเลนส์ (ค่าสัมพัทธ์ ไม่ใช่การคำนวณทางแสงจริง)
 * z = ความพร่า [ใกล้, กลาง, ไกล], per = ความพร่าด้านข้าง, glare = แสงฟุ้ง, dim = ความมืดของเลนส์ออโต้
 * lensId = null คือสายตาที่ไม่ได้แก้ไข
 */
function profile(lensId) {
  const dist = { low: 0.45, mid: 0.75, high: 1 }[S.dist];
  const add = S.add === 'yes' ? 1 : S.add === 'unk' ? 0.5 : 0;
  if (!lensId) return { z: [0.15 + add * 0.85, dist * 0.5 + add * 0.35, dist], per: 0, glare: 1, dim: 1 };

  const l = findLens(lensId);
  let z, per = 0;
  if (l.type === 'sv') z = [add * 0.85, add * 0.3, 0];
  else if (l.type === 'off') { z = [0, 0.03, 0.75]; per = 0.35; }
  else { z = [0, 0, 0]; per = l.premium ? 0.45 : 0.9; }
  const glare = l.driving ? 0.25 : l.emi ? 0.35 : 0.8;
  return { z, per, glare, dim: l.photo && sim.scene.sun ? 0.6 : 1 };
}

/* ---------- WebGL ---------- */

let gl = null; // { renderer, scene, cam, rt, post, ortho, mat, world } หลังเริ่มครั้งแรก

function applyLighting() {
  const { world } = gl, s = sim.scene, night = s.night;
  world.desk.visible = ['mid', 'near', 'peri'].includes(s.id);
  world.amb.intensity = night ? 0.08 : s.sun ? 1.3 : 0.9;
  world.sun.intensity = night ? 0 : s.sun ? 1.6 : 0.8;
  world.sky.material.color.set(night ? 0x0a0f1e : s.sun ? 0xa9d4f5 : 0xbfd8ee);
  world.lights.forEach((l) => l.material.color.set(night ? 0xfff1c4 : 0x999999));
  if (night) world.lights.slice(-2).forEach((l) => l.material.color.set(0xff2020)); // ไฟท้ายรถ
}

const zoom = (d) => (sim.target.fov = Math.max(25, Math.min(80, sim.target.fov + d)));

function bindCamera(stage) {
  const pointers = new Map();
  let lastDist = 0;
  stage.addEventListener('pointerdown', (e) => {
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  stage.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const p = pointers.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      // บีบสองนิ้ว = ซูม
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (lastDist) zoom((lastDist - d) * 0.15);
      lastDist = d;
      return;
    }
    sim.target.yaw -= dx * 0.004;
    sim.target.pitch = Math.max(-1.3, Math.min(0.6, sim.target.pitch - dy * 0.004));
  });
  const up = (e) => { pointers.delete(e.pointerId); lastDist = 0; };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY * 0.03); }, { passive: false });
}

function startWebGL() {
  const renderer = new THREE.WebGLRenderer({ canvas: $('#cv'), antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(55, 4 / 3, 0.05, 200);
  cam.position.set(0, 1.2, 0);
  const world = buildWorld(scene);

  // วาดฉากลง render target (มี depth) แล้วใส่เอฟเฟกต์เลนส์ด้วย shader
  const rt = new THREE.WebGLRenderTarget(4, 4);
  rt.depthTexture = new THREE.DepthTexture();
  rt.depthTexture.type = THREE.UnsignedIntType;
  const u = (value) => ({ value });
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      tC: u(rt.texture), tD: u(rt.depthTexture), cn: u(0.05), cf: u(200),
      lc: u(new THREE.Vector2(...LENS_CENTER)), lr: u(new THREE.Vector2(...LENS_RADIUS)), lp: u(LENS_POWER),
      zA: u(new THREE.Vector3()), zB: u(new THREE.Vector3()), perA: u(0), perB: u(0), glA: u(1), glB: u(1), dmA: u(1), dmB: u(1),
      kBlur: u(1), kCon: u(1), kDist: u(1), kInt: u(1), fx: u(1), night: u(0), sun: u(0), asp: u(1.33),
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
  });
  const post = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  post.add(quad);
  gl = { renderer, scene, cam, rt, post, ortho: new THREE.Camera(), mat, world };

  const stage = $('#stage');
  new ResizeObserver(() => {
    drawFrame();
    const W = stage.clientWidth, H = stage.clientHeight, pr = renderer.getPixelRatio();
    renderer.setSize(W, H, false);
    rt.setSize(W * pr, H * pr);
    cam.aspect = W / H;
    cam.updateProjectionMatrix();
    mat.uniforms.asp.value = W / H;
  }).observe(stage);
  bindCamera(stage);
  setScene(sim.scene.id);
  loop();
}

let yaw = 0, pitch = 0, eased = null; // ค่าที่ค่อย ๆ เลื่อนเข้าหาเป้าหมาย

function loop() {
  requestAnimationFrame(loop);
  if (!$('#sim').classList.contains('on')) return;
  const { renderer, scene, cam, rt, post, ortho, mat } = gl;
  const t = sim.target, k = reducedMotion ? 1 : 0.12;

  yaw += (t.yaw - yaw) * k;
  pitch += (t.pitch - pitch) * k;
  if (Math.abs(t.fov - cam.fov) > 0.01) { cam.fov += (t.fov - cam.fov) * k; cam.updateProjectionMatrix(); }
  cam.rotation.set(pitch, yaw, 0, 'YXZ');

  const naked = profile(null);
  const goal = sim.mode === 'off' ? { ...naked, per: 0 } : profile(sim.mode === 'a' ? sim.lensA : sim.lensB);
  if (!eased) eased = structuredClone(goal);
  const ks = reducedMotion ? 1 : 0.09;
  for (let i = 0; i < 3; i++) eased.z[i] += (goal.z[i] - eased.z[i]) * ks;
  for (const key of ['per', 'glare', 'dim']) eased[key] += (goal[key] - eased[key]) * ks;

  const un = mat.uniforms;
  un.zA.value.set(...naked.z); un.zB.value.set(...eased.z);
  un.perA.value = naked.per; un.perB.value = eased.per;
  un.glA.value = naked.glare; un.glB.value = eased.glare;
  un.dmA.value = naked.dim; un.dmB.value = eased.dim;
  un.kBlur.value = sim.fx.blur; un.kCon.value = sim.fx.con; un.kDist.value = sim.fx.dist; un.kInt.value = sim.fx.inten;
  un.fx.value = sim.fxOn ? 1 : 0; un.night.value = sim.scene.night; un.sun.value = sim.scene.sun;

  renderer.setRenderTarget(rt);
  renderer.render(scene, cam);
  renderer.setRenderTarget(null);
  renderer.render(post, ortho);
}

/** เรียกเมื่อเข้าหน้า #sim — สร้าง WebGL ครั้งแรกเท่านั้น */
export function enterSim() {
  if (!gl) startWebGL();
  drawFrame();
}

export function initSim() {
  $('#scen').innerHTML = list(SCENES, (s) => `<button class="chip" data-sc="${s.id}">${s.t}</button>`);
  on('click', '[data-sc]', (b) => setScene(b.dataset.sc));
  $('#sliders').addEventListener('input', (e) => {
    const k = e.target.dataset.p;
    if (!k) return;
    sim.fx[k] = +e.target.value;
    e.target.previousElementSibling.lastChild.textContent = Math.round(sim.fx[k] * 100) + '%';
  });
  $('#mode').onclick = (e) => { const b = e.target.closest('[data-m]'); if (b) setMode(b.dataset.m); };
  $('#fx').onchange = (e) => (sim.fxOn = e.target.checked);
  $('#lensA').onchange = (e) => { sim.lensA = e.target.value; updateLabels(); };
  $('#lensB').onchange = (e) => { sim.lensB = e.target.value; updateLabels(); };
  $('#simReset').onclick = resetSim;
  renderSliders();
}
