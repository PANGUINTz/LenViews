// ภาพวิวจากโต๊ะทำงาน (วาดด้วย SVG) ใช้ในหน้าต่างภาพตัวอย่างการมองเห็น
// ด้านบน = วิวไกล (ป้ายรถเมล์) · กลาง = จอคอม · ล่าง = หนังสือ/มือถือ
//
// ใช้รูปถ่ายของร้านแทนได้: วางไฟล์ที่ public/vision/progressive.jpg
// (มุมมองจากโต๊ะ: วิวไกลด้านบน จอตรงกลาง หนังสือด้านล่าง) ระบบจะเลือกใช้รูปนั้นอัตโนมัติ

const PHOTO_URL = '/vision/progressive.jpg';
let photo = null;

/** ลองโหลดรูปของร้านครั้งเดียวตอนเริ่ม ถ้าไม่มีไฟล์จะใช้ภาพวาดด้านล่าง */
export function loadScenePhoto() {
  const img = new Image();
  img.onload = () => (photo = img.src);
  img.src = PHOTO_URL;
}

let uid = 0;
/** HTML ของภาพ (รูปของร้าน หรือภาพวาด) · id ของ gradient ไม่ซ้ำกัน เพราะภาพแสดงได้หลายที่ในหน้าเดียว */
export function sceneHtml() {
  if (photo) return `<img src="${photo}" alt="">`;
  const n = ++uid;
  return SCENE.replace(/pv(Sky|Desk)/g, `pv$1${n}`);
}

let source = null;
/** ภาพเดียวกันในรูปแบบ Image สำหรับวาดลง canvas (โหลดครั้งเดียว) */
export function sceneSource() {
  const url = photo || `data:image/svg+xml,${encodeURIComponent(SCENE.replace('<svg ', '<svg width="1600" height="1200" '))}`;
  if (source?.url !== url) {
    const img = new Image();
    img.src = url;
    source = { url, ready: img.decode().then(() => img) };
  }
  return source.ready;
}

export const SCENE = `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
 <defs><linearGradient id="pvSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd3f2"/><stop offset="1" stop-color="#e3f3fb"/></linearGradient>
 <linearGradient id="pvDesk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c99a6b"/><stop offset="1" stop-color="#a87a50"/></linearGradient></defs>
 <rect width="800" height="600" fill="#efe9df"/>
 <rect x="40" y="20" width="720" height="250" rx="6" fill="#d9d2c6"/><rect x="56" y="34" width="688" height="222" fill="url(#pvSky)"/>
 <g fill="#8aa6b8"><rect x="70" y="120" width="70" height="136"/><rect x="150" y="90" width="56" height="166"/><rect x="590" y="100" width="64" height="156"/><rect x="664" y="135" width="70" height="121"/></g>
 <g fill="#eaf4fa" opacity=".9"><rect x="80" y="132" width="10" height="12"/><rect x="100" y="132" width="10" height="12"/><rect x="120" y="132" width="10" height="12"/><rect x="80" y="156" width="10" height="12"/><rect x="100" y="156" width="10" height="12"/><rect x="160" y="104" width="10" height="12"/><rect x="180" y="104" width="10" height="12"/><rect x="160" y="128" width="10" height="12"/><rect x="602" y="114" width="10" height="12"/><rect x="622" y="114" width="10" height="12"/><rect x="602" y="138" width="10" height="12"/><rect x="676" y="148" width="10" height="12"/><rect x="700" y="148" width="10" height="12"/></g>
 <circle cx="300" cy="190" r="46" fill="#5f9e6e"/><rect x="295" y="200" width="10" height="56" fill="#7a5a3a"/><circle cx="520" cy="200" r="36" fill="#6fae7c"/><rect x="516" y="210" width="8" height="46" fill="#7a5a3a"/>
 <rect x="330" y="70" width="170" height="64" rx="8" fill="#1f6f54"/><text x="415" y="102" fill="#fff" font-size="26" font-weight="700" text-anchor="middle" font-family="sans-serif">สถานี 25</text><text x="415" y="124" fill="#d6f0e4" font-size="14" text-anchor="middle" font-family="sans-serif">BUS STOP · 120 m</text>
 <rect x="410" y="134" width="8" height="122" fill="#55606a"/>
 <rect x="236" y="282" width="328" height="196" rx="12" fill="#2b2f36"/><rect x="250" y="296" width="300" height="168" rx="4" fill="#f7fafc"/>
 <rect x="250" y="296" width="300" height="26" fill="#1f6f54"/><text x="264" y="314" fill="#fff" font-size="14" font-weight="700" font-family="sans-serif">Lensel · ใบเสนอราคา</text>
 <g font-family="sans-serif" font-size="13" fill="#2b2f36"><text x="264" y="346">ลูกค้า: คุณสมชาย</text><text x="264" y="368">เลนส์โปรเกรสซีฟ 1.67</text><text x="264" y="390">เคลือบกันแสงสะท้อน</text><text x="264" y="412">ราคารวม 16,500 บาท</text></g>
 <g fill="#cfd8df"><rect x="430" y="336" width="104" height="10" rx="3"/><rect x="430" y="358" width="84" height="10" rx="3"/><rect x="430" y="380" width="96" height="10" rx="3"/></g>
 <rect x="372" y="478" width="56" height="22" fill="#3a3f47"/>
 <rect x="0" y="490" width="800" height="110" fill="url(#pvDesk)"/>
 <g transform="translate(250 505) rotate(-3)"><rect width="300" height="120" rx="6" fill="#fffdf6" stroke="#ddd3bf"/><line x1="150" y1="4" x2="150" y2="116" stroke="#e2d8c4"/>
 <g font-family="serif" font-size="11" fill="#3b3b3b"><text x="14" y="22">บทที่ 3 การดูแลแว่นตา</text><text x="14" y="38">เช็ดเลนส์ด้วยผ้าไมโครไฟเบอร์</text><text x="14" y="52">ล้างด้วยน้ำสะอาดก่อนเช็ด</text><text x="14" y="66">หลีกเลี่ยงความร้อนสูง</text><text x="164" y="22">Reading text 8pt</text><text x="164" y="38">ตัวอักษรเล็กสำหรับทดสอบ</text><text x="164" y="52">การมองใกล้ระยะ 40 ซม.</text><text x="164" y="66">ใบยา · ฉลากสินค้า</text></g></g>
 <g transform="translate(600 520) rotate(8)"><rect width="70" height="120" rx="10" fill="#22262c"/><rect x="5" y="8" width="60" height="100" rx="4" fill="#e9f5ef"/><text x="35" y="34" font-size="10" text-anchor="middle" fill="#1f6f54" font-family="sans-serif" font-weight="700">LINE</text><text x="35" y="52" font-size="8" text-anchor="middle" fill="#333" font-family="sans-serif">นัดรับแว่น</text><text x="35" y="64" font-size="8" text-anchor="middle" fill="#333" font-family="sans-serif">วันเสาร์ 10:00</text></g>
 <circle cx="140" cy="560" r="34" fill="#f4f1ea" stroke="#d2c8b6"/><circle cx="140" cy="560" r="24" fill="#6b4226"/>
</svg>`;
