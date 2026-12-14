// ฉาก 3 มิติของโหมดจำลอง: ถนน ตึก ต้นไม้ ป้าย รถ (มองไกล) และโต๊ะ จอ หนังสือ (มองกลาง/ใกล้)
import * as THREE from 'three';

/** Texture จาก canvas 2D */
function canvasTexture(draw, w = 512, h = 512) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

const solid = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...opts });
const flat = (opts) => new THREE.MeshBasicMaterial(opts);

/**
 * สร้างทุกอย่างลงใน scene
 * @returns {{ desk: THREE.Group, amb, sun, sky, lights: THREE.Mesh[] }} สิ่งที่ต้องปรับตามฉาก
 */
export function buildWorld(scene) {
  let parent = scene;
  const add = (geo, mat, x, y, z, ry = 0) => {
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z);
    o.rotation.y = ry;
    parent.add(o);
    return o;
  };
  const lights = []; // หลอดไฟถนน + ไฟท้ายรถ (สว่างตอนกลางคืน)

  const amb = new THREE.HemisphereLight(0xffffff, 0x667788, 0.9);
  const sun = new THREE.DirectionalLight(0xffffff, 0.8);
  sun.position.set(5, 10, 3);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 24, 12), flat({ color: 0xbfd8ee, side: THREE.BackSide }));
  scene.add(amb, sun, sky);

  // พื้นและถนน
  add(new THREE.PlaneGeometry(200, 200), solid(0x8a9a7a), 0, 0, 0).rotation.x = -Math.PI / 2;
  add(new THREE.PlaneGeometry(8, 200), solid(0x3b3d42), 0, 0.01, -60).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 30; i++) add(new THREE.PlaneGeometry(0.2, 2), solid(0xffffff), 0, 0.02, -4 - i * 5).rotation.x = -Math.PI / 2;

  // ตึก ต้นไม้ เสาไฟ สองข้างทาง
  for (let i = 0; i < 14; i++) {
    const h = 4 + ((i * 37) % 9), side = i % 2 ? 1 : -1;
    add(new THREE.BoxGeometry(6, h, 6), solid([0xd9d2c5, 0xb8c4cc, 0xe6e0d6][i % 3]), side * 10, h / 2, -10 - i * 7);
  }
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1, z = -6 - i * 6;
    add(new THREE.CylinderGeometry(0.12, 0.15, 1.6), solid(0x6b4f3a), side * 5.5, 0.8, z);
    add(new THREE.SphereGeometry(1), solid(0x4f7d4a), side * 5.5, 2.1, z);
  }
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? -1 : 1, z = -8 - i * 12;
    add(new THREE.CylinderGeometry(0.06, 0.06, 5), solid(0x555555), side * 4.6, 2.5, z);
    lights.push(add(new THREE.SphereGeometry(0.25), flat({ color: 0xfff1c4 }), side * 4.2, 5, z));
  }

  // ป้ายบอกทาง (เป้าหมายมองไกล)
  const sign = canvasTexture((g, w, h) => {
    g.fillStyle = '#1f6b3a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#fff'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#fff'; g.textAlign = 'center';
    g.font = 'bold 92px sans-serif'; g.fillText('สุขุมวิท', w / 2, h * 0.45);
    g.font = 'bold 60px sans-serif'; g.fillText('Sukhumvit 2 km', w / 2, h * 0.75);
  }, 512, 320);
  add(new THREE.PlaneGeometry(4, 2.5), flat({ map: sign }), 2.5, 4.5, -22);
  add(new THREE.CylinderGeometry(0.08, 0.08, 4), solid(0x777777), 2.5, 2, -22.05);

  // รถ + ไฟท้าย (แสงฟุ้งตอนกลางคืน)
  add(new THREE.BoxGeometry(1.8, 1, 4), solid(0x2c4f7c, { roughness: 0.4 }), -1.6, 0.6, -16);
  for (const x of [-0.6, 0.6]) lights.push(add(new THREE.BoxGeometry(0.35, 0.15, 0.05), flat({ color: 0xff3030 }), -1.6 + x, 0.8, -13.98));

  // โต๊ะ จอ (มองกลาง) และหนังสือ (มองใกล้)
  const desk = new THREE.Group();
  scene.add(desk);
  parent = desk;
  add(new THREE.BoxGeometry(1.6, 0.05, 0.8), solid(0xc8a57a), 0, 0.72, -0.55);
  const screen = canvasTexture((g, w, h) => {
    g.fillStyle = '#f4f6fb'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1d2bd8'; g.fillRect(0, 0, w, 46);
    g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif'; g.fillText('รายงานยอดขาย Q3', 18, 32);
    g.fillStyle = '#222'; g.font = '20px sans-serif';
    for (let i = 0; i < 12; i++) g.fillText('รายการที่ ' + (i + 1) + '  ·  สาขาสยาม  ·  1,2' + i + '5 ชิ้น', 18, 84 + i * 30);
  });
  add(new THREE.BoxGeometry(0.62, 0.4, 0.03), solid(0x111111), 0, 1.08, -0.85);
  add(new THREE.PlaneGeometry(0.58, 0.36), flat({ map: screen }), 0, 1.08, -0.834);
  add(new THREE.BoxGeometry(0.05, 0.3, 0.05), solid(0x222222), 0, 0.88, -0.87);
  const page = canvasTexture((g) => {
    g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, 512, 512);
    g.fillStyle = '#222'; g.font = 'bold 30px serif'; g.fillText('บทที่ 3', 30, 56);
    g.font = '19px serif';
    const s = 'เลนส์แต่ละชนิดมีจุดเด่นต่างกัน การเลือกให้เหมาะกับการใช้งานจริงสำคัญกว่าราคา';
    for (let i = 0; i < 17; i++) g.fillText(s.slice((i * 7) % 20, ((i * 7) % 20) + 34), 30, 100 + i * 24);
  });
  add(new THREE.PlaneGeometry(0.34, 0.24), flat({ map: page }), 0, 0.752, -0.42).rotation.x = -Math.PI / 2;

  return { desk, amb, sun, sky, lights };
}
