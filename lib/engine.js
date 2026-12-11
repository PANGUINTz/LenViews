// @ts-nocheck
// LensView presentation engine (ported from the HTML prototype).
// Renders into the markup in components/markup.ts. Lens data comes from data/lenses.json.
import * as THREE from 'three';
import { gsap } from 'gsap';

let mounted = false;
export function mount(lensData) {
  if (mounted) return; mounted = true;
  // Hot reload (npm run dev) loads a new copy of this file while the page is still open.
  // Starting a second engine would double every listener (taps toggle twice = "stuck" UI),
  // so reload the page instead to start clean with the new code.
  if (window.__lenselEngine) { location.reload(); return; }
  window.__lenselEngine = true;

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>'฿'+n.toLocaleString('th-TH');
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,G=!RM?gsap:null;
function reveal(root,dir=1){
  const items=[...root.querySelectorAll(':scope > h1,:scope > .lead,:scope > .steplab,.card,.cmp-wrap,fieldset')];
  root.querySelectorAll('.score b').forEach(b=>{b.style.setProperty('--w',0);requestAnimationFrame(()=>requestAnimationFrame(()=>b.style.setProperty('--w',b.dataset.w)))});
  if(!G)return;
  G.killTweensOf(items);
  G.fromTo(root,{opacity:0,x:40*dir},{opacity:1,x:0,duration:.45,ease:'power3.out',clearProps:'transform'});
  const cards=items.filter(e=>e.classList.contains('card')&&!e.closest('.cmp')),rest=items.filter(e=>!cards.includes(e));
  G.fromTo(rest,{opacity:0,y:14},{opacity:1,y:0,duration:.4,ease:'power2.out',stagger:{each:.025,amount:.35},delay:.05,clearProps:'transform,opacity'});
  G.fromTo(cards,{opacity:0,y:22,scale:.95},{opacity:1,y:0,scale:1,duration:.55,ease:'back.out(1.4)',stagger:.08,delay:.12,clearProps:'transform,opacity'});
  root.querySelectorAll('.price[data-n]').forEach(p=>{const o={v:0};G.to(o,{v:+p.dataset.n,duration:.9,ease:'power2.out',delay:.25,onUpdate:()=>p.textContent=fmt(Math.round(o.v/10)*10)})});
}

/* ---------- Mock catalog (ตัวอย่าง: ต้องแทนด้วยข้อมูลจริงจากผู้ผลิต) ---------- */
const LENSES=lensData;
const L=id=>LENSES.find(l=>l.id===id);

/* ---------- Session state (temporary) ---------- */
const DEF=()=>({screen:'mid',drive:'no',outdoor:'some',budget:'mid',prefs:[],brands:[],dist:'mid',add:'no',
  rx:{rs:null,rc:null,ls:null,lc:null},sg:{rs:-1,rc:-1,ls:-1,lc:-1}});
const BRANDS=[...new Set(LENSES.map(l=>(l.brand||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
let S=DEF(),picked=null,cmpIds=[];

const Q=[
 {k:'screen',t:'ใช้หน้าจอต่อวัน',o:[['low','น้อยกว่า 2 ชม.'],['mid','2–6 ชม.'],['high','มากกว่า 6 ชม.']]},
 {k:'drive',t:'ขับรถ',o:[['no','ไม่ค่อยขับ'],['day','กลางวัน'],['night','กลางคืนด้วย']]},
 {k:'outdoor',t:'อยู่กลางแจ้ง',o:[['low','น้อย'],['some','บางครั้ง'],['high','บ่อยมาก']]},
 {k:'budget',t:'งบประมาณเลนส์',o:[['low','ไม่เกิน ฿5,000'],['mid','฿5,000–10,000'],['high','มากกว่า ฿10,000']]},
 {k:'prefs',t:'สิ่งที่ให้ความสำคัญ <small>เลือกได้หลายข้อ</small>',multi:1,o:[['thin','เลนส์บาง'],['glare','ลดแสงสะท้อน'],['photo','เปลี่ยนสีกลางแจ้ง'],['one','แว่นเดียวทุกระยะ']]},
 {k:'brands',t:'แบรนด์ที่สนใจ <small>ไม่เลือก = ทุกแบรนด์</small>',multi:1,o:BRANDS.map(b=>[b,b])}
];
const RX=[
 {k:'add',t:'มีค่า ADD (ช่วยมองใกล้) ไหม',o:[['no','ไม่มี'],['yes','มี'],['unk','ยังไม่ทราบ']]}
];
const chipset=(q)=>q.o.length?`<fieldset><legend>${q.t}</legend><div class="chips">${q.o.map(([v,t])=>{const on=q.multi?S[q.k].includes(v):S[q.k]===v;return `<button class="chip${on?' on':''}" data-k="${esc(q.k)}" data-v="${esc(v)}" ${q.multi?'data-multi="1"':''}>${esc(t)}</button>`}).join('')}</div></fieldset>`:'';
/* ---------- ค่าสายตา (กรอกเอง) ---------- */
// SPH = สายตาสั้น(−)/ยาว(+) · CYL = สายตาเอียง · ค่าว่าง = ยังไม่กรอก
const RXF=[['rs','rc','ขวา (R)'],['ls','lc','ซ้าย (L)']];
const f2=n=>(n>0?'+':n<0?'−':'')+Math.abs(n).toFixed(2);
function rxField(k,label){return `<div class="rxf"><button type="button" class="sgn" data-sgn="${k}" aria-label="สลับเครื่องหมาย ${label}">${S.sg[k]<0?'−':'+'}</button><input id="rx_${k}" data-rx="${k}" inputmode="decimal" autocomplete="off" placeholder="0.00" aria-label="${label}" value="${S.rx[k]==null?'':Math.abs(S.rx[k]).toFixed(2)}"></div>`}
function rxBlock(){
  return `<fieldset class="rx"><legend>ค่าสายตาจากใบสั่ง <small>เว้นว่างได้ถ้ายังไม่มี</small></legend>
   <div class="rx-grid"><span></span><span class="rx-h">สั้น / ยาว <b>SPH</b></span><span class="rx-h">สายตาเอียง <b>CYL</b></span>
   ${RXF.map(([a,b,e])=>`<span class="rx-eye">${e}</span>${rxField(a,'SPH ตา'+e)}${rxField(b,'CYL ตา'+e)}`).join('')}</div>
   <p class="rx-read" id="rxRead" aria-live="polite"></p></fieldset>`;
}
// สรุปค่าสายตา: กำลังสูงสุดของเลนส์ = max(|SPH|, |SPH+CYL|) ของแต่ละตา
function rxInfo(){
  const r=S.rx,eyes=[[r.rs,r.rc],[r.ls,r.lc]];
  const entered=Object.values(r).some(v=>v!=null);
  let max=0,sph=0,cyl=0;const warn=[];
  eyes.forEach(([a,c])=>{a=a||0;c=c||0;sph=Math.max(sph,Math.abs(a));cyl=Math.max(cyl,Math.abs(c));max=Math.max(max,Math.abs(a),Math.abs(a+c))});
  Object.values(r).forEach(v=>{if(v!=null&&Math.abs(Math.round(v*4)-v*4)>1e-6)warn.push('ค่าสายตามักลงท้าย .00 .25 .50 .75 ตรวจตัวเลขอีกครั้ง')});
  if(sph>25||cyl>8)warn.push('ค่าเกินช่วงที่พบทั่วไป ตรวจตัวเลขอีกครั้ง');
  return {entered,max,sph,cyl,warn:[...new Set(warn)],level:!entered?'mid':max<=2?'low':max<=4?'mid':'high'};
}
// เลนส์สต๊อก vs สั่งผลิต Lab — ช่วงสต๊อกต่อเลนส์ตั้งได้ที่ /admin (stockSph, stockCyl; 0 = ไม่มีสต๊อก)
const STOCK_DEF={sv:[6,2],off:[0,0],pal:[0,0]};
function labInfo(l){
  const [ds,dc]=STOCK_DEF[l.type]||[0,0],ms=l.stockSph??ds,mc=l.stockCyl??dc,x=rxInfo();
  if(!ms)return {lab:true,why:l.type==='sv'?'เลนส์รุ่นนี้ไม่มีสต๊อก':'โปรเกรสซีฟ/Office ผลิตตามค่าสายตาเฉพาะคน'};
  if(!x.entered)return {lab:null,why:`มีสต๊อกถึง SPH ±${ms.toFixed(2)} · CYL ${mc.toFixed(2)}`};
  if(x.sph>ms)return {lab:true,why:`ค่าสายตา ${x.sph.toFixed(2)} เกินช่วงสต๊อก (±${ms.toFixed(2)})`};
  if(x.cyl>mc)return {lab:true,why:`สายตาเอียง ${x.cyl.toFixed(2)} เกินช่วงสต๊อก (${mc.toFixed(2)})`};
  return {lab:false,why:'อยู่ในช่วงเลนส์สต๊อก'};
}
// สถานะการผลิตที่แสดงทุกจุด (ตาราง, ผลแนะนำสด, สรุป) — แสดงเป็นข้อความธรรมดา ไม่ใช่ badge
// เลนส์ที่ไม่มีสต๊อก (โปรเกรสซีฟ/Office) ต้องสั่งผลิต Lab เสมอ แม้ยังไม่กรอกค่าสายตา
const prodState=l=>{const v=labInfo(l).lab;return v===true?'lab':v===false?'stock':'none'};
const PROD={none:'ขึ้นกับค่าสายตา',lab:'สั่งผลิต Lab',stock:'เลนส์สต๊อก'};
const prodTag=l=>`${PROD[prodState(l)]}<span class="note why-lab">${esc(labInfo(l).why)}</span><button type="button" class="linkbtn" data-pv="${l.id}" data-pvlab="1">Lab กับสต๊อกต่างกันอย่างไร?</button>`;
function renderRxRead(){
  const x=rxInfo(),el=$('#rxRead');if(!el)return;
  const lv={low:'น้อย',mid:'กลาง',high:'สูง'}[x.level];
  el.innerHTML=!x.entered?'ยังไม่กรอก: ระบบใช้ระดับ "กลาง" ไปก่อน':
   `ระดับค่าสายตา <b>${lv}</b> (กำลังเลนส์สูงสุด ${x.max.toFixed(2)})`+(x.cyl?` · สายตาเอียงสูงสุด <b>${x.cyl.toFixed(2)}</b>`:'')
   +(x.cyl>=2.25?'<span class="rx-note">สายตาเอียงสูง: เลนส์ส่วนใหญ่ต้องสั่งผลิตจาก Lab</span>':'')
   +x.warn.map(w=>`<span class="rx-warn">${w}</span>`).join('');
}
function rxSet(k){
  const inp=$('#rx_'+k);let t=inp.value.trim().replace(',','.').replace('−','-');
  if(/^[-+]/.test(t)){S.sg[k]=t[0]==='-'?-1:1;t=t.slice(1);inp.value=t;$(`[data-sgn="${k}"]`).textContent=S.sg[k]<0?'−':'+'}
  const n=parseFloat(t);S.rx[k]=t===''||isNaN(n)?null:S.sg[k]*Math.abs(n);
}
document.addEventListener('input',e=>{const k=e.target.dataset?.rx;if(!k)return;rxSet(k);compute()});
document.addEventListener('focusout',e=>{const k=e.target.dataset?.rx;if(k&&S.rx[k]!=null)e.target.value=Math.abs(S.rx[k]).toFixed(2)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-sgn]');if(!b)return;const k=b.dataset.sgn;S.sg[k]*=-1;b.textContent=S.sg[k]<0?'−':'+';rxSet(k);compute()});

function renderForms(){
  const q=k=>Q.find(x=>x.k===k);
  $('#lifeForm').innerHTML='<h2 class="grp">การใช้งานประจำวัน</h2>'+['screen','drive','outdoor','prefs'].map(k=>chipset(q(k))).join('');
  $('#rxForm').innerHTML='<h2 class="grp">ใบสั่งสายตาและงบ</h2>'+rxBlock()+RX.map(chipset).join('')+chipset(q('budget'))+chipset(q('brands'))+'<p class="note">ใช้ตามใบสั่งจากผู้ตรวจวัดเท่านั้น ถ้า ADD "ยังไม่ทราบ" ระบบจะแนะนำให้ตรวจวัดก่อนยืนยัน</p>';
}
document.addEventListener('click',e=>{
  const c=e.target.closest('.chip[data-k]');if(!c)return;
  const k=c.dataset.k,v=c.dataset.v;
  if(c.dataset.multi){S[k]=S[k].includes(v)?S[k].filter(x=>x!==v):[...S[k],v]}else S[k]=v;
  $$('.chip[data-k]').filter(b=>b.dataset.k===k).forEach(b=>b.classList.toggle('on',c.dataset.multi?S[k].includes(b.dataset.v):S[k]===b.dataset.v));
  if(G)G.fromTo(c,{scale:.92},{scale:1,duration:.5,ease:'back.out(3)',clearProps:'transform'});compute();
});

/* ---------- Recommendation logic ---------- */
const BUD={low:5000,mid:10000,high:1e9};
function evalLens(l){
  const r=[];let s=0;
  // 1. Vision need fit (40)
  let v;
  if(S.add==='yes'){v=l.type==='pal'?40:l.type==='off'?(S.drive!=='no'?14:30):8;
    r.push([l.type==='pal'?'ครอบคลุมทุกระยะตามค่า ADD':l.type==='off'?'ช่วยระยะกลาง-ใกล้ แต่ไม่ใช่มองไกล':'ไม่ช่วยมองใกล้ตามค่า ADD',v,40]);}
  else if(S.add==='unk'){v=l.type==='sv'?28:22;r.push(['ยังไม่ทราบค่า ADD: ต้องยืนยันกับผู้ตรวจวัด',v,40]);}
  else{v=l.type==='sv'?40:l.type==='off'?18:6;r.push([l.type==='sv'?'ตรงกับความต้องการระยะเดียว':'มีโซนมองใกล้ที่ใบสั่งไม่ได้ระบุ',v,40]);}
  s+=v;
  // 2. Activities (30)
  let a=10;
  if(S.screen!=='low'){a+=l.ar>=3?6:2; if(l.type==='off')a+=S.screen==='high'?6:3;}
  if(S.drive==='night'){a+=l.ar>=4?8:l.ar>=3?5:0; if(l.type==='off')a-=10;}
  if(S.drive==='day'&&l.type==='off')a-=8;
  if(S.outdoor==='high')a+=l.photo?8:0;
  a=Math.max(0,Math.min(30,a));s+=a;
  r.push(['เข้ากับกิจกรรม'+(S.drive==='night'?' (ขับกลางคืน: ให้น้ำหนักการลดแสงสะท้อน)':'')+(l.type==='off'&&S.drive!=='no'?' · ห้ามใช้ขับรถ':''),a,30]);
  // 3. Budget (20) – price never adds points above budget fit
  const b=l.price<=BUD[S.budget]?20:l.price<=BUD[S.budget]*1.3?10:0;s+=b;
  r.push([b===20?'อยู่ในงบ':b?'เกินงบเล็กน้อย':'เกินงบ',b,20]);
  // 4. Preferences + optical fit (10)
  let p=4;
  if(S.prefs.includes('thin')||S.dist==='high')p+=l.idx>=1.67?4:l.idx>=1.6?2:-2;
  if(S.prefs.includes('glare'))p+=l.ar>=4?2:0;
  if(S.prefs.includes('photo'))p+=l.photo?3:-1;
  if(S.prefs.includes('one'))p+=l.type==='pal'?3:-1;
  p=Math.max(0,Math.min(10,p));s+=p;
  r.push([S.dist==='high'?'ค่าสายตาสูง: ดัชนีสูงช่วยให้บางกว่า':'ตรงกับสิ่งที่ลูกค้าให้ความสำคัญ',p,10]);
  return {l,s,r};
}
let REC=[],BRANDNOTE='';
function compute(){
  S.dist=rxInfo().level;renderRxRead();
  const ranked=LENSES.map(evalLens).sort((a,b)=>b.s-a.s||a.l.price-b.l.price);
  const inBrand=x=>!S.brands.length||S.brands.includes((x.l.brand||'').trim());
  const pool=ranked.filter(inBrand);
  // ถ้าแบรนด์ที่เลือกมีเลนส์ไม่ถึง 3 ตัว เติมจากแบรนด์อื่นที่คะแนนสูงสุด และติดป้ายบอกลูกค้า
  const all=pool.length>=3?pool:[...pool,...ranked.filter(x=>!inBrand(x)).map(x=>({...x,outside:true}))];
  BRANDNOTE=!S.brands.length?'':pool.length>=3?`แสดงเฉพาะแบรนด์ ${S.brands.join(', ')}`:`แบรนด์ ${S.brands.join(', ')} มีเลนส์ที่เข้าเกณฑ์ ${pool.length} ตัว จึงเติมตัวเลือกจากแบรนด์อื่นให้ครบ 3 ตัว`;
  const best=all[0],alt=all[1];
  let val=all.slice(1).filter(x=>x.l.price<best.l.price&&x!==alt).sort((a,b)=>b.s-a.s)[0]||all[2];
  if(alt.l.price<best.l.price&&!all.slice(2).some(x=>x.l.price<best.l.price)){val=all[2]}
  REC=[{...best,lab:'เหมาะที่สุด',sub:'คะแนนรวมสูงสุดตามเกณฑ์'},{...alt,lab:'ทางเลือกรอง',sub:'เหมาะรองลงมา ต่างกันตามจุดเน้น'},{...val,lab:'คุ้มค่า',sub:val.l.price<best.l.price?'ราคาต่ำกว่าอันดับ 1 และยังตอบโจทย์หลัก':'ทางเลือกเพิ่มเติม'}];
  cmpIds=REC.map(x=>x.l.id);picked=null;
  renderRec();renderCmp();renderSum();renderLive();syncSimLenses();
  const on=$('section.on');if(on&&['rec','cmp','sum'].includes(on.id))on.querySelectorAll('.score b').forEach(b=>b.style.setProperty('--w',b.dataset.w));
}
const LABS=['แนะนำที่สุด','ทางเลือกรอง','คุ้มค่า'];
function recCard(x,i){
  const l=x.l;
  return `<article class="card opt${i===0?' best':''}">
   <div class="opt-top"><span class="badge">${LABS[i]}</span><span class="fit">เหมาะ <b>${x.s}</b>/100</span></div>
   <div class="score"><b data-w="${x.s/100}"></b></div>
   <h3>${esc(l.name)}</h3>
   <p class="by">${esc(l.brand)}${x.outside?' · <span class="tag warn">นอกแบรนด์ที่เลือก</span>':''}</p>
   <div class="price" data-n="${l.price}">${fmt(l.price)}</div>
   <p class="use"><b>เหมาะกับ</b> ${esc(l.use)}</p>
   <ul class="c pro">${l.pros.map(p=>`<li>${esc(p)}</li>`).join('')}</ul>
   <ul class="c con">${l.cons.map(p=>`<li>${esc(p)}</li>`).join('')}</ul>
   <details class="why"><summary>ทำไมได้ ${x.s} คะแนน</summary>${x.r.map(([t,v,m])=>`<div><span>${esc(t)}</span><span>${v}/${m}</span></div>`).join('')}</details>
   <div class="opt-act"><button class="btn p" data-choose="${l.id}">ลูกค้าเลือกตัวนี้</button>${isProg(l)?`<button class="btn view" data-pv="${l.id}">${EYE} ดูภาพการมองเห็น</button>`:''}${TABS.some(t=>t[0]==='sim')?`<button class="btn" data-sim="${l.id}">ลองสวม</button>`:''}</div>
  </article>`;
}
function renderLive(){
  const b=REC[0];if(!$('#livePick'))return;
  $('#livePick').innerHTML=`<p class="eyebrow">ผลแนะนำตอนนี้</p>
   <h3>${esc(b.l.name)}</h3><p class="by">${esc(b.l.brand)} · ${esc(b.l.cat)}</p>
   <div class="price">${fmt(b.l.price)}</div>
   <ol class="mini">${REC.map((x,i)=>`<li><span>${LABS[i]}${prodState(x.l)==='lab'?' · สั่งผลิต Lab':''}</span><b>${esc(x.l.name)}</b><em>${fmt(x.l.price)}</em></li>`).join('')}</ol>
   ${S.add==='unk'?'<p class="alert">ยังไม่ทราบค่า ADD: ควรตรวจวัดก่อนยืนยัน</p>':''}
   <button class="btn p wide" data-go="rec">ดู 3 ตัวเลือก →</button>`;
}
function renderRec(){
  $('#recCards').innerHTML=REC.map((x,i)=>recCard(x,i)).join('');
  const d=REC[0].l.price-REC[2].l.price;
  $('#recSum').textContent=(S.add==='unk'?'ยังไม่ทราบค่า ADD: แนะนำให้ตรวจวัดสายตาก่อนยืนยัน · ':'')+'แตะ "ลูกค้าเลือกตัวนี้" เพื่อไปหน้าสรุปทันที'+(d>0?` · ตัวเลือกคุ้มค่าถูกกว่าอันดับ 1 ${fmt(d)}`:'')+(BRANDNOTE?` · ${BRANDNOTE}`:'');
}
document.addEventListener('click',e=>{
  const s=e.target.closest('[data-sim]');if(s){simA=s.dataset.sim;go('sim');syncSimLenses();return}
  const c=e.target.closest('[data-choose]');if(c){picked=c.dataset.choose;renderSum();go('sum');return}
  const p=e.target.closest('[data-pick]');if(p){picked=p.dataset.pick;renderSum();reveal($('#sum'),1)}
});

/* ---------- Comparison ---------- */
const dots=n=>`<span class="dots" aria-label="${n} จาก 5">${[1,2,3,4,5].map(i=>`<i class="${i<=n?'f':''}"></i>`).join('')}</span>`;
const yn=b=>b?'<span style="color:var(--ok)">✓ มี</span>':'<span class="note">— ไม่มี</span>';
const ROWS=[['ประเภท',l=>esc(l.cat)],['ดีไซน์',l=>esc(l.design)],['Index (ความบาง)',l=>`${l.idx.toFixed(2)} ${dots(Math.round((l.idx-1.45)*20))}`],['การเคลือบ',l=>esc(l.coat)],['UV',l=>esc(l.uv)],['กรองแสงฟ้า',l=>yn(l.blue)],['ปรับแสง',l=>yn(l.photo)],['ทนรอยขีดข่วน',l=>dots(l.scratch)],['ลดแสงสะท้อน',l=>dots(l.ar)],
 ['ระยะที่ชัด',l=>({sv:'ระยะเดียว',off:'กลาง-ใกล้',pal:'ไกล-กลาง-ใกล้ (มีโซนพร่าด้านข้าง)'}[l.type])],['การผลิต',l=>prodTag(l)],['ราคา',l=>`<b>${fmt(l.price)}</b>`]]; //,['รับประกัน',l=>esc(l.war)]];
function renderCmp(anim){
  $('#cmpPick').innerHTML=cmpIds.map((id,i)=>`<label class="fld"><span>คอลัมน์ ${i+1}</span><select data-slot="${i}">${LENSES.map(l=>`<option value="${l.id}"${l.id===id?' selected':''}>${esc(l.name)} · ${esc(l.brand)}</option>`).join('')}</select></label>`).join('');
  const ls=cmpIds.map(L);
  $('#cmpGrid').innerHTML=`<div class="h k"></div>${ls.map(l=>`<div class="h">${esc(l.name)}</div>`).join('')}`+ROWS.map(([k,f])=>`<div class="k">${k}</div>${ls.map(l=>`<div>${f(l)}</div>`).join('')}`).join('');
}
document.addEventListener('change',e=>{if(e.target.dataset.slot!=null){const i=+e.target.dataset.slot;cmpIds[i]=e.target.value;renderCmp();
  if(G){const cells=[...$$('#cmpGrid > div')].filter((d,j)=>j%4===i+1);G.fromTo(cells,{opacity:0,y:8},{opacity:1,y:0,duration:.35,ease:'power2.out',stagger:.02,clearProps:'all'})}}});

/* ---------- Summary ---------- */
function renderSum(){
  const ch=REC.find(x=>x.l.id===picked)||(picked&&{l:L(picked),s:evalLens(L(picked)).s})||REC[0],l=ch.l;
  const spec=[['ประเภท',esc(l.cat)],['ระยะที่ชัด',{sv:'ระยะเดียว',off:'กลาง-ใกล้',pal:'ไกล-กลาง-ใกล้'}[l.type]],['Index',l.idx.toFixed(2)],['การเคลือบ',esc(l.coat)],['UV',esc(l.uv)],['การผลิต',prodTag(l)]]; //,['รับประกัน',esc(l.war)]
  $('#sumCards').innerHTML=`<article class="card chosen">
    <p class="eyebrow">${picked?'ลูกค้าเลือก':'แนะนำที่สุด (ยังไม่ได้เลือก)'}</p>
    <div class="chosen-head"><div><h2>${esc(l.name)}</h2><p class="by">${esc(l.brand)}</p></div><div class="price" data-n="${l.price}">${fmt(l.price)}</div></div>
    ${rxInfo().entered?`<p class="rx-sum">${RXF.map(([a,b,e])=>`<span><b>${e}</b> SPH ${S.rx[a]==null?'–':f2(S.rx[a])} · CYL ${S.rx[b]==null?'–':f2(S.rx[b])}</span>`).join('')}</p>`:''}
    ${isProg(l)?`<button class="pv-cta" data-pv="${l.id}"><span class="pv-thumb" aria-hidden="true">${EYE}</span><span><b>ดูภาพการมองเห็นผ่านเลนส์นี้</b><small>โซนมองไกล · กลาง · ใกล้ และขอบที่พร่า</small></span><span aria-hidden="true">→</span></button>`:''}
    <dl class="spec">${spec.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <div class="two"><ul class="c pro">${l.pros.map(p=>`<li>${esc(p)}</li>`).join('')}</ul><ul class="c con">${l.cons.map(p=>`<li>${esc(p)}</li>`).join('')}</ul></div>
    <p class="alert soft">ขั้นต่อไป: ผู้ตรวจวัดสายตายืนยันค่าสายตาและความเหมาะสมก่อนสั่งเลนส์</p>
  </article>
  <div class="alts"><p class="eyebrow">ตัวเลือกอื่น · แตะเพื่อเปลี่ยน</p>${REC.filter(x=>x.l.id!==l.id).map(x=>`<button class="alt" data-pick="${x.l.id}"><b>${esc(x.l.name)}</b><span>${esc(x.l.brand)}</span><em>${fmt(x.l.price)}</em></button>`).join('')}</div>`;
}

/* ---------- ภาพตัวอย่างการมองเห็น (โปรเกรสซีฟ/Office) + อธิบาย Lab vs สต๊อก ---------- */
// ใช้รูปของร้านเองได้: วางไฟล์ไว้ที่ public/vision/progressive.jpg (ภาพมุมมองจากโต๊ะทำงาน: วิวไกลด้านบน จอกลาง หนังสือด้านล่าง)
// ถ้าไม่มีไฟล์ ระบบใช้ภาพวาดในตัวแทน
const isProg=l=>l.type==='pal'||l.type==='off';
const EYE='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
let PV_IMG=null;{const im=new Image();im.onload=()=>{PV_IMG=im.src};im.src='/vision/progressive.jpg'}
const SCENE=`<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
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
// รูปทรงโซนชัด (0–100 ตามกว้าง/สูงของภาพ): w = ความกว้างช่องมองกลาง, n = ความกว้างโซนใกล้
function pvShape(l){
  const wide=/wide|freeform|กว้าง/i.test(l.design||'')||l.premium;
  if(l.type==='off')return {far:null,mid:wide?72:62,near:wide?80:70,top:24,
    zones:[['มองกลาง','จอคอม / หน้าเคาน์เตอร์',46],['มองใกล้','อ่านหนังสือ / มือถือ',84]],side:'ไม่เหมาะมองไกลหรือขับรถ'};
  return {far:wide?86:76,mid:wide?20:12,near:wide?46:34,top:0,
    zones:[['มองไกล','ป้าย วิวนอกหน้าต่าง ขับรถ',22],['มองกลาง','จอคอม',62],['มองใกล้','หนังสือ มือถือ',90]],side:wide?'ขอบพร่าน้อยกว่ารุ่นมาตรฐาน':'ขอบซ้าย-ขวาพร่า หันศีรษะแทนการกลอกตา'};
}
function pvMask(sh){
  const f=sh.far,m=sh.mid,n=sh.near,c=50;
  // ทรงนาฬิกาทราย: บนกว้าง (ไกล) → คอดตรงกลาง (กลาง) → ล่างกว้างขึ้น (ใกล้)
  const d=sh.far==null
   ?`M${c-m/2} ${sh.top} L${c+m/2} ${sh.top} L${c+n/2} 100 L${c-n/2} 100 Z`
   :`M${c-f/2} 0 L${c+f/2} 0 C${c+f/2} 30 ${c+m/2} 36 ${c+m/2} 50 L${c+m/2} 62 C${c+m/2} 72 ${c+n/2} 74 ${c+n/2} 84 L${c+n/2} 100 L${c-n/2} 100 L${c-n/2} 84 C${c-n/2} 74 ${c-m/2} 72 ${c-m/2} 62 L${c-m/2} 50 C${c-m/2} 36 ${c-f/2} 30 ${c-f/2} 0 Z`;
  return {d,url:`url('data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><filter id="b"><feGaussianBlur stdDeviation="2.2"/></filter><path d="${d}" fill="#fff" filter="url(#b)"/></svg>`)}')`};
}
const pvLayer=()=>PV_IMG?`<img src="${PV_IMG}" alt="">`:SCENE;
let pvId=null,pvMode='on',pvZones=true;
function pvRender(scrollLab){
  const l=L(pvId),dlg=$('#pv');if(!l||!dlg)return;
  const prog=isProg(l),st=prodState(l),why=labInfo(l).why,progs=LENSES.filter(isProg);
  let stage='';
  if(prog){
    const sh=pvShape(l),mk=pvMask(sh);
    stage=`<div class="pv-stage${pvMode==='off'?' bare':''}" style="--mask:${mk.url}">
      <div class="pv-l blur">${pvLayer()}</div><div class="pv-l sharp">${pvLayer()}</div>
      ${pvZones&&pvMode==='on'?`<svg class="pv-outline" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${mk.d}"/></svg>
      ${sh.zones.map(([t,s,y])=>`<span class="pv-zone" style="top:${y}%"><b>${t}</b>${s}</span>`).join('')}
      <span class="pv-side l">พร่า</span><span class="pv-side r">พร่า</span>`:''}
    </div>
    <p class="pv-cap${pvMode==='off'?' off':''}">${pvMode==='off'?'ภาพเมื่อไม่ได้สวมแว่น: พร่าทุกระยะ':'สวมเลนส์นี้: '+esc(sh.side)}</p>
    <div class="pv-ctl">
      <div class="seg pv-seg"><button data-pvm="off" class="${pvMode==='off'?'on':''}">ไม่สวมแว่น</button><button data-pvm="on" class="${pvMode==='on'?'on':''}">สวมเลนส์นี้</button></div>
      <label class="sw">แสดงโซน <input type="checkbox" id="pvZ" ${pvZones?'checked':''}></label>
    </div>
    ${progs.length>1?`<div class="pv-pick"><span class="note">เทียบรุ่นอื่น</span>${progs.map(x=>`<button class="chip${x.id===l.id?' on':''}" data-pvl="${x.id}">${esc(x.name)}</button>`).join('')}</div>`:''}
    <ol class="pv-how"><li><b>มองไกล</b> เงยหน้า มองผ่านส่วนบนของเลนส์</li><li><b>มองจอ</b> ลดสายตาลงเล็กน้อย</li><li><b>อ่านหนังสือ</b> ก้มตามองผ่านส่วนล่าง</li><li><b>มองด้านข้าง</b> หันศีรษะไปทางนั้น แทนการกลอกตา</li></ol>
    <p class="note">ภาพสาธิตหลักการเท่านั้น ไม่ใช่ภาพการมองเห็นจริง · ส่วนใหญ่ปรับตัวได้ภายใน 1–2 สัปดาห์</p>`;
  }
  const yes=k=>st===k?' is':'';
  dlg.innerHTML=`<div class="pv-box">
   <header class="pv-head"><div><p class="eyebrow">${prog?'ภาพตัวอย่างการมองเห็น':'การผลิตเลนส์'}</p><h2 id="pvTitle">${esc(l.name)}</h2><p class="by">${esc(l.brand)} · ${esc(l.design||l.cat)}</p></div>
   <button class="ico" data-pvclose aria-label="ปิด"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header>
   ${stage}
   <div class="pv-lab" id="pvLab">
    <h3>เลนส์ Lab กับ เลนส์สต๊อก ต่างกันอย่างไร</h3>
    <p class="note">เปรียบง่าย ๆ เหมือน <b>เสื้อสำเร็จรูป</b> กับ <b>เสื้อตัดตามตัว</b></p>
    <div class="pv-two">
     <div class="pv-opt${yes('stock')}"><span class="pv-ic" aria-hidden="true">📦</span><h4>เลนส์สต๊อก</h4><p class="pv-sub">เหมือนเสื้อสำเร็จรูป</p>
      <ul><li>ผลิตไว้ล่วงหน้าตามค่าสายตาที่พบบ่อย</li><li>มีของพร้อม <b>รับแว่นได้เร็ว</b></li><li>เหมาะกับเลนส์ระยะเดียว ค่าสายตาไม่สูงมาก</li></ul></div>
     <div class="pv-opt${yes('lab')}"><span class="pv-ic" aria-hidden="true">🔬</span><h4>เลนส์สั่งผลิต Lab</h4><p class="pv-sub">เหมือนเสื้อตัดตามตัว</p>
      <ul><li>ฝนเลนส์ใหม่ตามค่าสายตาของลูกค้าคนนี้โดยเฉพาะ</li><li>จำเป็นสำหรับ <b>โปรเกรสซีฟ / Office</b> และสายตาสูงหรือเอียงมาก</li><li>ต้อง <b>รอผลิตหลายวัน</b> ร้านจะแจ้งวันรับแว่น</li></ul></div>
    </div>
    <p class="pv-verdict ${st}">เลนส์นี้สำหรับลูกค้า: <b>${PROD[st]}</b><span>${esc(why)}</span></p>
    <p class="note">คุณภาพการมองเห็นเท่ากันทั้งสองแบบ ต่างกันที่ช่วงค่าสายตาที่รองรับและเวลารอ</p>
   </div></div>`;
  if(!dlg.open)dlg.showModal();
  if(scrollLab)requestAnimationFrame(()=>$('#pvLab').scrollIntoView({block:'start'}));
  if(G&&!scrollLab)G.fromTo('#pv .pv-stage .sharp',{opacity:pvMode==='on'?0:1},{opacity:pvMode==='on'?1:0,duration:.6,ease:'power2.out',clearProps:'opacity'});
}
document.addEventListener('click',e=>{
  const o=e.target.closest('[data-pv]');if(o){pvId=o.dataset.pv;pvMode='on';pvRender(!!o.dataset.pvlab);return}
  const dlg=$('#pv');if(!dlg||!dlg.open)return;
  if(e.target===dlg||e.target.closest('[data-pvclose]')){dlg.close();return}
  const m=e.target.closest('[data-pvm]');if(m){pvMode=m.dataset.pvm;pvRender();return}
  const k=e.target.closest('[data-pvl]');if(k){pvId=k.dataset.pvl;pvMode='on';pvRender()}
});
document.addEventListener('change',e=>{if(e.target.id==='pvZ'){pvZones=e.target.checked;pvRender()}});

/* ---------- Routing ---------- */
const TABS=[['needs','ข้อมูลลูกค้า'],['rec','แนะนำและเปรียบเทียบ'],['sum','สรุป']];
$('#nav').innerHTML=TABS.map(([id,t])=>`<a href="#${id}" data-id="${id}"><span>${t}</span></a>`).join('');
TABS.forEach(([id,t],i)=>{const sec=$('#'+id);if(sec&&id!=='sim')sec.insertAdjacentHTML('afterbegin',`<div class="steplab">ขั้นที่ ${i+1} จาก ${TABS.length}</div>`)});
let cur=0;
$('#back').onclick=()=>cur>0&&go(TABS[cur-1][0]);$('#next').onclick=()=>cur<TABS.length-1?go(TABS[cur+1][0]):restart();
let prevIdx=0;function go(id){location.hash=id}
function route(){const isDoc=location.hash==='#doc',id=TABS.some(t=>t[0]===location.hash.slice(1))?location.hash.slice(1):'needs';
  const id2=isDoc?'doc':id;
  const ni=Math.max(0,TABS.findIndex(t=>t[0]===id)),dir=ni>=prevIdx?1:-1;prevIdx=ni;
  const old=$('section.on'),show=()=>{$$('section').forEach(s=>s.classList.toggle('on',s.id===id2));window.scrollTo(0,0);reveal($('#'+id2),dir);if(id==='sim'){startSim();drawFrame()}};
  if(G&&old&&old.id!==id2)G.to(old,{opacity:0,x:-24*dir,duration:.2,ease:'power1.in',onComplete:()=>{G.set(old,{clearProps:'all'});show()}});else show();
  cur=ni;
  $$('#nav a').forEach((a,i)=>{a.classList.toggle('on',i===cur&&id2!=='doc');a.classList.toggle('done',i<cur)});
  $('#foot').style.display=id2==='doc'?'none':'';
  $('#back').disabled=cur===0;$('#next').textContent=cur===TABS.length-1?'เริ่มลูกค้าคนใหม่':(id==='needs'?'ดู 3 ตัวเลือก':'ไปขั้นถัดไป: '+TABS[cur+1][1])+' →';$('#back').style.visibility=cur===0?'hidden':'';
  $('#progb').style.transform=`scaleX(${cur/(TABS.length-1)})`;
}
addEventListener('hashchange',route);
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g)go(g.dataset.go)});
function restart(){S=DEF();simA=simB=null;renderForms();compute();simReset();if(location.hash==='#needs')route();else go('needs')}
$('#restart').onclick=restart;
$('#fs').onclick=()=>{try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}};

/* ---------- Simulator ---------- */
const SCEN=[
 {id:'far',t:'มองไกล / ขับรถ',yaw:0,pitch:0.02,fov:55,night:0,sun:0},
 {id:'mid',t:'คอมพิวเตอร์',yaw:0,pitch:-0.25,fov:60,night:0,sun:0},
 {id:'near',t:'อ่านหนังสือ',yaw:0,pitch:-0.8,fov:60,night:0,sun:0},
 {id:'night',t:'ขับรถกลางคืน',yaw:0,pitch:0.02,fov:55,night:1,sun:0},
 {id:'sun',t:'กลางแจ้งแดดจ้า',yaw:0.3,pitch:0.05,fov:55,night:0,sun:1},
 {id:'peri',t:'โปรเกรสซีฟ: มองรอบด้าน',yaw:0,pitch:-0.45,fov:72,night:0,sun:0}
];
const SL=[['blur','ความพร่ามัว',1],['con','ความคมชัด/คอนทราสต์',1],['dist','การบิดเบี้ยว (Distortion)',1],['inten','ความเข้มของเอฟเฟกต์',1]];
let P={blur:1,con:1,dist:1,inten:1},scen=SCEN[0],mode='a',simA=null,simB=null,fxOn=true;
$('#scen').innerHTML=SCEN.map(s=>`<button class="chip" data-sc="${s.id}">${s.t}</button>`).join('');
function renderSliders(){$('#sliders').innerHTML=SL.map(([k,t])=>`<div class="sl"><label for="s_${k}">${t}<span>${Math.round(P[k]*100)}%</span></label><input type="range" id="s_${k}" data-p="${k}" min="0" max="2" step="0.05" value="${P[k]}"></div>`).join('')}
$('#sliders').addEventListener('input',e=>{const k=e.target.dataset.p;if(!k)return;P[k]=+e.target.value;e.target.previousElementSibling.lastChild.textContent=Math.round(P[k]*100)+'%'});
document.addEventListener('click',e=>{const b=e.target.closest('[data-sc]');if(b)setScen(b.dataset.sc)});
function setMode(m){mode=m;const bs=$$('#mode button');bs.forEach((x,i)=>{x.classList.toggle('on',x.dataset.m===m);if(x.dataset.m===m)$('#mode .pill').style.transform=`translateX(${i*100}%)`});updLabels()}
$('#mode').onclick=e=>{const b=e.target.closest('[data-m]');if(b)setMode(b.dataset.m)};
$('#fx').onchange=e=>{fxOn=e.target.checked};
const opts=sel=>LENSES.map(l=>`<option value="${l.id}"${l.id===sel?' selected':''}>${esc(l.name)} · ${esc(l.brand)}</option>`).join('');
function syncSimLenses(){if(!simA||!L(simA))simA=REC[0].l.id;if(!simB||simB===simA)simB=REC.find(x=>x.l.id!==simA).l.id;$('#lensA').innerHTML=opts(simA);$('#lensB').innerHTML=opts(simB);updLabels()}
$('#lensA').onchange=e=>{simA=e.target.value;updLabels()};$('#lensB').onchange=e=>{simB=e.target.value;updLabels()};
function updLabels(){
  $('#labL').textContent=mode==='off'?'ถอดแว่น: สายตาที่ไม่ได้แก้ไข':'สวมเลนส์ '+(mode==='a'?'A':'B')+': '+L(mode==='a'?simA:simB).name;
  $('#labR').style.display='none';$('#frame').classList.toggle('off',mode==='off');
  if(G)G.fromTo('#labL',{opacity:0,y:-6},{opacity:1,y:0,duration:.35,ease:'power2.out'});
}
function drawFrame(){const f=$('#frame'),W=f.clientWidth,H=f.clientHeight;if(!W)return;f.setAttribute('viewBox',`0 0 ${W} ${H}`);
  const shape=cx=>{let d='';for(let i=0;i<=96;i++){const t=i/96*Math.PI*2,c=Math.cos(t),s2=Math.sin(t),x=cx*W+LR[0]*W*Math.sign(c)*Math.abs(c)**(2/LP),y=LC[1]*H+LR[1]*H*Math.sign(s2)*Math.abs(s2)**(2/LP);d+=(i?'L':'M')+x.toFixed(1)+','+y.toFixed(1)}return d+'Z'};
  const pa=shape(LC[0]),pb=shape(1-LC[0]),bl=W*.016,cy=LC[1]*H,ch=LR[1]*H*.85;
  const ap=`<path d="${pa}"/><path d="${pb}"/><rect x="${W*.4}" y="${cy-ch}" width="${W*.2}" height="${ch*2}" rx="${W*.04}"/>`;
  f.innerHTML=`<defs><filter id="nb" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${bl}"/></filter>
   <mask id="mk"><rect width="${W}" height="${H}" fill="#fff"/><g fill="#000">${ap}</g></mask>
   <radialGradient id="rimG" cx=".5" cy=".5" r=".7"><stop offset=".6" stop-color="#1a1a1a"/><stop offset="1" stop-color="#050505"/></radialGradient></defs>
  <g filter="url(#nb)"><rect x="${-W*.05}" y="${-H*.05}" width="${W*1.1}" height="${H*1.1}" fill="url(#rimG)" mask="url(#mk)" opacity=".92"/></g>`}
const LC=[.228,.5],LR=[.262,.6],LP=3;
function simReset(){P={blur:1,con:1,dist:1,inten:1};setMode('a');$('#fx').checked=fxOn=true;renderSliders();setScen('far')}

/* lens -> optical demo profile (relative, illustrative only) */
const distLv={low:.45,mid:.75,high:1}[0]||0;
function profile(lensId){
  const dv={low:.45,mid:.75,high:1}[S.dist],ad=S.add==='yes'?1:S.add==='unk'?.5:0;
  if(!lensId)return {z:[.15+ad*.85,dv*.5+ad*.35,dv],per:0,glare:1,dim:1};
  const l=L(lensId);let z,per=0;
  if(l.type==='sv')z=[ad*.85,ad*.3,0];
  else if(l.type==='off')z=[0,.03,.75];
  else{z=[0,0,0];per=l.premium?.45:.9}
  if(l.type==='off')per=.35;
  const glare=[1,1,.8,.55,.35,.25][l.ar];
  return {z,per,glare,dim:l.photo&&scen.sun?.6:1};
}
let tY=0,tP=0,tF=55,cur3=null;
function setScen(id){scen=SCEN.find(s=>s.id===id);$$('[data-sc]').forEach(b=>b.classList.toggle('on',b.dataset.sc===id));tY=scen.yaw;tP=scen.pitch;tF=scen.fov;if(cam)applyLight()}

let desk,renderer,scene,cam,rt,post,pmat,yaw=0,pitch=0,started=false,lights=[],amb,sunL,sky;
function tex(draw,w=512,h=512){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t}
function startSim(){
  if(started)return;
  started=true;
  const cv=$('#cv');renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(55,4/3,.05,200);cam.position.set(0,1.2,0);
  amb=new THREE.HemisphereLight(0xffffff,0x667788,.9);scene.add(amb);
  sunL=new THREE.DirectionalLight(0xffffff,.8);sunL.position.set(5,10,3);scene.add(sunL);
  sky=new THREE.Mesh(new THREE.SphereGeometry(150,24,12),new THREE.MeshBasicMaterial({color:0xbfd8ee,side:THREE.BackSide}));scene.add(sky);
  const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.8,...o});
  let tgt=scene;const add=(g,m,x,y,z,ry=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=ry;tgt.add(o);return o};
  // ground + road
  add(new THREE.PlaneGeometry(200,200),M(0x8a9a7a),0,0,0).rotation.x=-Math.PI/2;
  const road=add(new THREE.PlaneGeometry(8,200),M(0x3b3d42),0,.01,-60);road.rotation.x=-Math.PI/2;
  for(let i=0;i<30;i++){const s=add(new THREE.PlaneGeometry(.2,2),M(0xffffff),0,.02,-4-i*5);s.rotation.x=-Math.PI/2}
  // buildings, trees, lamps
  for(let i=0;i<14;i++){const h=4+((i*37)%9),side=i%2?1:-1;add(new THREE.BoxGeometry(6,h,6),M([0xd9d2c5,0xb8c4cc,0xe6e0d6][i%3]),side*10,h/2,-10-i*7)}
  for(let i=0;i<16;i++){const side=i%2?1:-1,z=-6-i*6;add(new THREE.CylinderGeometry(.12,.15,1.6),M(0x6b4f3a),side*5.5,.8,z);add(new THREE.SphereGeometry(1),M(0x4f7d4a),side*5.5,2.1,z)}
  for(let i=0;i<8;i++){const side=i%2?-1:1,z=-8-i*12;add(new THREE.CylinderGeometry(.06,.06,5),M(0x555555),side*4.6,2.5,z);const b=add(new THREE.SphereGeometry(.25),new THREE.MeshBasicMaterial({color:0xfff1c4}),side*4.2,5,z);lights.push(b)}
  // road sign with text (far target)
  const signT=tex((g,w,h)=>{g.fillStyle='#1f6b3a';g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=10;g.strokeRect(14,14,w-28,h-28);g.fillStyle='#fff';g.font='bold 92px sans-serif';g.textAlign='center';g.fillText('สุขุมวิท',w/2,h*.45);g.font='bold 60px sans-serif';g.fillText('Sukhumvit 2 km',w/2,h*.75)},512,320);
  add(new THREE.PlaneGeometry(4,2.5),new THREE.MeshBasicMaterial({map:signT}),2.5,4.5,-22);
  add(new THREE.CylinderGeometry(.08,.08,4),M(0x777777),2.5,2,-22.05);
  // car tail lights (night glare)
  const car=add(new THREE.BoxGeometry(1.8,1,4),M(0x2c4f7c,{roughness:.4}),-1.6,.6,-16);
  [-.6,.6].forEach(x=>lights.push(add(new THREE.BoxGeometry(.35,.15,.05),new THREE.MeshBasicMaterial({color:0xff3030}),-1.6+x,.8,-13.98)));
  // desk, monitor (mid) and book (near)
  desk=new THREE.Group();scene.add(desk);tgt=desk;
  add(new THREE.BoxGeometry(1.6,.05,.8),M(0xc8a57a),0,.72,-.55);
  const mon=tex((g,w,h)=>{g.fillStyle='#f4f6fb';g.fillRect(0,0,w,h);g.fillStyle='#1d2bd8';g.fillRect(0,0,w,46);g.fillStyle='#fff';g.font='bold 26px sans-serif';g.fillText('รายงานยอดขาย Q3',18,32);g.fillStyle='#222';g.font='20px sans-serif';for(let i=0;i<12;i++)g.fillText('รายการที่ '+(i+1)+'  ·  สาขาสยาม  ·  1,2'+i+'5 ชิ้น',18,84+i*30)});
  add(new THREE.BoxGeometry(.62,.4,.03),M(0x111111),0,1.08,-.85);
  add(new THREE.PlaneGeometry(.58,.36),new THREE.MeshBasicMaterial({map:mon}),0,1.08,-.834);
  add(new THREE.BoxGeometry(.05,.3,.05),M(0x222222),0,.88,-.87);
  const pg=tex((g,w,h)=>{g.fillStyle='#fbf8f1';g.fillRect(0,0,w,h);g.fillStyle='#222';g.font='bold 30px serif';g.fillText('บทที่ 3',30,56);g.font='19px serif';const s='เลนส์แต่ละชนิดมีจุดเด่นต่างกัน การเลือกให้เหมาะกับการใช้งานจริงสำคัญกว่าราคา';for(let i=0;i<17;i++)g.fillText(s.slice((i*7)%20,(i*7)%20+34),30,100+i*24)});
  const book=add(new THREE.PlaneGeometry(.34,.24),new THREE.MeshBasicMaterial({map:pg}),0,.752,-.42);book.rotation.x=-Math.PI/2;
  tgt=scene;
  // render target with depth
  rt=new THREE.WebGLRenderTarget(4,4);rt.depthTexture=new THREE.DepthTexture();rt.depthTexture.type=THREE.UnsignedIntType;
  pmat=new THREE.ShaderMaterial({uniforms:{tC:{value:rt.texture},tD:{value:rt.depthTexture},cn:{value:.05},cf:{value:200},lc:{value:new THREE.Vector2(.228,.5)},lr:{value:new THREE.Vector2(.262,.6)},lp:{value:3.},
    zA:{value:new THREE.Vector3()},zB:{value:new THREE.Vector3()},perA:{value:0},perB:{value:0},glA:{value:1},glB:{value:1},dmA:{value:1},dmB:{value:1},
    kBlur:{value:1},kCon:{value:1},kDist:{value:1},kInt:{value:1},fx:{value:1},night:{value:0},sun:{value:0},asp:{value:1.33}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
precision highp float;varying vec2 v;uniform sampler2D tC,tD;uniform vec2 lc,lr;uniform float lp,cn,cf,perA,perB,glA,glB,dmA,dmB,kBlur,kCon,kDist,kInt,fx,night,sun,asp;uniform vec3 zA,zB;
float lin(vec2 u){float z=texture2D(tD,u).x*2.-1.;return 2.*cn*cf/(cf+cn-z*(cf-cn));}
float zone(vec3 z,float d){return mix(mix(z.x,z.y,smoothstep(.55,1.1,d)),z.z,smoothstep(1.6,4.,d));}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){
 vec2 sv=vec2(v.x,1.-v.y);
 vec2 cA=vec2(lc.x,lc.y),cB=vec2(1.-lc.x,lc.y);bool sideB=sv.x>.5;vec2 cc=sideB?cB:cA;
 vec2 q=(sv-cc)/lr;
 vec2 qa=max(abs((sv-cA)/lr),vec2(1e-4)),qb=max(abs((sv-cB)/lr),vec2(1e-4));
 float la=pow(pow(qa.x,lp)+pow(qa.y,lp),1./lp),lb=pow(pow(qb.x,lp)+pow(qb.y,lp),1./lp);
 float ld=min(min(la,lb),max(abs(sv.x-.5)/.1,abs(sv.y-lc.y)/(lr.y*.85)));
 bool lens=ld<1.;
 vec3 z=lens?zB:zA;float per=lens?perB:0.,gl=lens?glB:glA,dm=lens?dmB:dmA;
 vec2 u=v;float k=fx*kInt;
 if(lens){float ew=smoothstep(.72,1.,ld)*.035*kDist*k;vec2 gc=vec2(.5,lc.y);vec2 sw2=gc+(sv-gc)*(1.-ew);u=vec2(sw2.x,1.-sw2.y);}
 float m=smoothstep(.18,.62,abs(q.x))*smoothstep(-.05,.55,q.y);
 float pm=per*m;
 u.x+=sin(v.y*28.)*.006*pm*kDist*k;u.y+=(v.x-.5)*.03*pm*kDist*k;
 float d=lin(u);
 float b=(zone(z,d)*1.+pm*.8)*kBlur*k;
 float r=b*.011;
 vec3 c=texture2D(tC,u).rgb;float w=1.;
 for(int i=0;i<16;i++){float a=float(i)*2.39996;float rr=r*sqrt(float(i+1)/16.);vec2 o=vec2(cos(a)/asp,sin(a))*rr;c+=texture2D(tC,u+o).rgb;w+=1.;}
 c/=w;
 if(night>.5){vec3 h=vec3(0.);for(int i=0;i<12;i++){float a=float(i)*.5236;vec2 o=vec2(cos(a)/asp,sin(a))*.035;vec3 s=texture2D(tC,u+o).rgb;h+=max(s-vec3(.7),0.);
   vec2 o2=o*.5;s=texture2D(tC,u+o2).rgb;h+=max(s-vec3(.7),0.)*1.5;}c+=h*.35*gl*(.4+k*.6);}
 if(sun>.5)c=mix(c,c*dm,k);
 float cs=mix(1.,kCon,fx);float loss=b*.25;c=(c-.5)*cs*(1.-loss)+.5;
 if(lens){float e=smoothstep(.75,1.,ld);c=c*mix(vec3(1.),vec3(.95,.98,1.),.6)+e*.035;
}
 else{c*=.82;}
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`});
  post=new THREE.Scene();const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),pmat);q.frustumCulled=false;post.add(q);
  const ortho=new THREE.Camera();
  const st=$('#stage');
  const ro=new ResizeObserver(()=>{drawFrame();const W=st.clientWidth,H=st.clientHeight;renderer.setSize(W,H,false);const pr=renderer.getPixelRatio();rt.setSize(W*pr,H*pr);cam.aspect=W/H;cam.updateProjectionMatrix();pmat.uniforms.asp.value=W/H});ro.observe(st);
  // touch: rotate / pinch zoom / split drag
  const pts=new Map();let lastD=0;
  st.addEventListener('pointerdown',e=>{st.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY})});
  st.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const p=pts.get(e.pointerId),dx=e.clientX-p.x,dy=e.clientY-p.y;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pts.size===2){const [a,b]=[...pts.values()];const D=Math.hypot(a.x-b.x,a.y-b.y);if(lastD)zoom((lastD-D)*.15);lastD=D;return}
    tY-=dx*.004;tP=Math.max(-1.3,Math.min(.6,tP-dy*.004))});
  const up=e=>{pts.delete(e.pointerId);lastD=0};st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
  st.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY*.03)},{passive:false});
  setScen(scen.id);
  const loop=()=>{requestAnimationFrame(loop);if(!$('#sim').classList.contains('on'))return;
    const kk=RM?1:.12;yaw+=(tY-yaw)*kk;pitch+=(tP-pitch)*kk;if(Math.abs(tF-cam.fov)>.01){cam.fov+=(tF-cam.fov)*kk;cam.updateProjectionMatrix()}
    cam.rotation.set(pitch,yaw,0,'YXZ');
    const off=mode==='off',pa=profile(null),tg=off?{...pa,per:0}:profile(mode==='a'?simA:simB),u=pmat.uniforms;
    if(!cur3)cur3=JSON.parse(JSON.stringify(tg));const ks=RM?1:.09;
    for(let i=0;i<3;i++)cur3.z[i]+=(tg.z[i]-cur3.z[i])*ks;['per','glare','dim'].forEach(k=>cur3[k]+=(tg[k]-cur3[k])*ks);
    const pb=cur3;
    u.zA.value.set(...pa.z);u.zB.value.set(...pb.z);u.perA.value=pa.per;u.perB.value=pb.per;u.glA.value=pa.glare;u.glB.value=pb.glare;u.dmA.value=pa.dim;u.dmB.value=pb.dim;
    u.kBlur.value=P.blur;u.kCon.value=P.con;u.kDist.value=P.dist;u.kInt.value=P.inten;u.fx.value=fxOn?1:0;u.night.value=scen.night;u.sun.value=scen.sun;
    renderer.setRenderTarget(rt);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(post,ortho)};
  loop();
}
function zoom(d){tF=Math.max(25,Math.min(80,tF+d))}
function applyLight(){desk.visible=['mid','near','peri'].includes(scen.id);const n=scen.night;amb.intensity=n?.08:scen.sun?1.3:.9;sunL.intensity=n?0:scen.sun?1.6:.8;sky.material.color.set(n?0x0a0f1e:scen.sun?0xa9d4f5:0xbfd8ee);lights.forEach(l=>l.material.color.set(n?0xfff1c4:0x999999));if(n)lights.slice(-2).forEach(l=>l.material.color.set(0xff2020))}
$('#simReset').onclick=simReset;

/* ---------- Design doc ---------- */
$('#docBody').innerHTML=`
<h3>Part 1 · Product Concept</h3>
<p><b>Lensel</b> คือเครื่องมือนำเสนอบน Tablet ที่พนักงานขายเป็นผู้ควบคุม เปลี่ยน "สเปกเลนส์ที่จับต้องไม่ได้" ให้เป็นภาพที่ลูกค้าเห็นและเปรียบเทียบได้ภายใน 5–10 นาที</p>
<ul><li><b>ผู้ใช้หลัก:</b> พนักงานขาย (ควบคุม) · <b>ผู้ชม:</b> ลูกค้า (ดูและมีส่วนร่วม เช่น ลากเส้นก่อน/หลัง)</li>
<li><b>Value:</b> ลูกค้าเข้าใจความต่างเร็วขึ้น ตัดสินใจมั่นใจขึ้น · พนักงานนำเสนอได้มาตรฐานเดียวกัน · ร้านได้ความน่าเชื่อถือจากเหตุผลที่โปร่งใส (รวมข้อจำกัด)</li></ul>
<h3>Part 2 · User Journey</h3>
<ol><li>เริ่ม (1 แตะ) → 2. ถามไลฟ์สไตล์ 5 ข้อแบบชิป → 3. กรอกระดับค่าสายตาและค่า ADD จากใบสั่ง (แยกส่วน) → 4. ระบบแสดง 3 ตัวเลือกทันที → 5. อธิบายอันดับ 1 พร้อมเหตุผลเป็นคะแนนย่อย → 6. แตะ "ลองจำลอง" → 7. สลับ Scenario, ลากก่อน/หลัง, เทียบ A/B → 8. ตารางเปรียบเทียบแบบ visual → 9. สรุป 3 ตัว ลูกค้าแตะเลือก → 10. ส่งต่อผู้ตรวจวัดยืนยัน แล้วกด "เริ่มใหม่" (ล้างข้อมูล)</li></ol>
<p>แท็บด้านบนให้กระโดดได้ทุกขั้น ไม่บังคับลำดับ และการเปลี่ยนคำตอบจะคำนวณคำแนะนำใหม่ทันที</p>
<h3>Part 3 · Feature Breakdown</h3>
<div class="scroll"><table><tr><th>ระยะ</th><th>Feature</th><th>เหตุผล</th></tr>
<tr><td>MVP (ต้นแบบนี้)</td><td>ฟอร์มชิป, Recommendation 3 อันดับพร้อมคะแนนย่อย, Comparison 3 ช่องเปลี่ยนได้, 3D Simulator 6 Scenario, Before/After, A/B, slider 4 ตัว, Reset, Fullscreen, Restart</td><td>ครบวงจรขายหนึ่งรอบ และ demo กับร้านได้จริงโดยไม่ต้องมี backend</td></tr>
<tr><td>Phase 2</td><td>Catalog จริงจาก CMS/JSON ของร้าน, ภาพจำลองความหนาขอบเลนส์ตามค่าสายตาจริงและขนาดกรอบ, โหมดจอที่สอง (ลูกค้าดูทีวี พนักงานคุมบน tablet), ภาษาอังกฤษ, ปรับน้ำหนักเกณฑ์โดยผู้จัดการ</td><td>ต้องมีข้อมูลผู้ผลิตที่ยืนยันแล้วและสูตรคำนวณความหนาที่ถูกต้อง จึงไม่ควรอยู่ใน MVP</td></tr>
<tr><td>Future</td><td>แผนที่โซนมองชัดของโปรเกรสซีฟแต่ละรุ่นจากข้อมูลผู้ผลิต, AR ลองกรอบผ่านกล้อง, เชื่อมระบบ POS/ใบเสนอราคา, analytics ว่าส่วนไหนช่วยปิดการขาย</td><td>มูลค่าสูงแต่พึ่งพาข้อมูลภายนอก กล้อง และการเชื่อมระบบ</td></tr></table></div>
<p><b>Scenario ที่ตัดออกจาก MVP:</b> Peripheral vision แบบทั่วไป (ซ้ำกับโปรเกรสซีฟ) และ Lens thickness 3D (ต้องมีสูตรจริง ไม่อย่างนั้นจะเป็น claim ที่ไม่มีข้อมูลรองรับ) · "แสงน้อย" รวมเข้ากับ "ขับรถกลางคืน"</p>
<h3>Part 4 · UX/UI Structure</h3>
<ul><li><b>Header:</b> แท็บ 7 ส่วน + เต็มจอ + เริ่มใหม่ (เข้าถึงได้ตลอด)</li>
<li><b>เริ่ม:</b> ข้อความเดียว ปุ่มหลัก 2 ปุ่ม · <b>ความต้องการ:</b> 2 การ์ด (ไลฟ์สไตล์ | ใบสั่ง) · <b>แนะนำ:</b> 3 การ์ดเรียงอันดับ คะแนน+เหตุผล+ข้อดี/ข้อจำกัด · <b>เปรียบเทียบ:</b> ตัวเลือกช่อง + grid แถวคุณสมบัติด้วยจุดระดับและ ✓ · <b>จำลอง:</b> stage 4:3 ซ้าย, control panel ขวา (แนวตั้งย้ายลงล่าง) · <b>สรุป:</b> การ์ดแตะเลือกได้</li>
<li><b>Control panel:</b> ชั้นบน = โหมดและเลนส์ (ใช้บ่อย) · ชั้นกลาง = slider 4 ตัวแสดง % · ชั้นล่าง = รีเซ็ต · Preset อยู่ใต้ภาพเป็นชิป เพื่อให้นิ้วอยู่ใกล้ภาพที่ลูกค้ากำลังดู</li></ul>
<h3>Part 5 · UI Design</h3>
<p>พื้นขาว/กลางคืนน้ำเงินเข้ม, สีหลัก ultramarine #1d2bd8 สื่อความเป็นเทคโนโลยีออปติก, Inter + IBM Plex Sans Thai, การ์ดมุมโค้ง 20px, ทุกปุ่ม ≥44px, หนึ่งงานต่อหนึ่งหน้าจอ, transition fade-up สั้น ๆ (ปิดเมื่อผู้ใช้ตั้ง reduced motion), ไม่มีรถเข็นหรือปุ่มซื้อ เพื่อไม่ให้รู้สึกเป็น e‑commerce</p>
<h3>Part 7 · Recommendation Logic</h3>
<div class="scroll"><table><tr><th>เกณฑ์</th><th>น้ำหนัก</th><th>วิธีคิด</th></tr>
<tr><td>ความต้องการระยะการมอง</td><td>40</td><td>มีค่า ADD → โปรเกรสซีฟ 40, Office 30 (14 หากขับรถ), ชั้นเดียว 8 · ไม่มี ADD → ชั้นเดียว 40 · ไม่ทราบ → คะแนนกลาง + คำเตือนให้ตรวจวัด</td></tr>
<tr><td>กิจกรรม</td><td>30</td><td>หน้าจอ/ขับกลางคืน → ให้น้ำหนัก AR · กลางแจ้งมาก → ปรับแสง · Office หักคะแนนหากขับรถ</td></tr>
<tr><td>งบประมาณ</td><td>20</td><td>ในงบ 20, เกินไม่ถึง 30% 10, เกินกว่านั้น 0 · <b>ราคาไม่เคยเพิ่มคะแนน</b></td></tr>
<tr><td>ความชอบ/ความบาง</td><td>10</td><td>ค่าสายตาสูงหรือต้องการบาง → index สูงได้เพิ่ม, ความต้องการ AR/ปรับแสง/แว่นเดียว</td></tr></table></div>
<p>คะแนนเท่ากันให้ตัวที่ถูกกว่าชนะ · อันดับ 3 "คุ้มค่า" เลือกตัวที่คะแนนสูงสุดในกลุ่มที่ถูกกว่าอันดับ 1 · ทุกการ์ดแสดงคะแนนย่อยและข้อจำกัด เพื่อไม่ให้เป็นการดันขายของแพง · น้ำหนักทั้งหมดอยู่ในฟังก์ชันเดียว ปรับได้เมื่อมีข้อมูลผลิตภัณฑ์ที่ตรวจสอบแล้ว</p>
<h3>Part 8 · Limitations & Risks</h3>
<ul><li><b>Simulation:</b> ใช้ depth-of-field และ distortion แบบเชิงสัญลักษณ์ ระดับความพร่าเป็นค่าสัมพัทธ์ ไม่ได้คำนวณจากค่าสายตาจริงหรือ ray tracing ของเลนส์ โซนพร่าของโปรเกรสซีฟเป็นรูปแบบทั่วไป ไม่ใช่แผนที่ของรุ่นใดรุ่นหนึ่ง แสงฟุ้งกลางคืนลดลงตามระดับ AR เพื่ออธิบายหลักการเท่านั้น</li>
<li><b>Recommendation:</b> ไม่ใช่การวินิจฉัย ใช้เพียงระดับค่าสายตาแบบหยาบ ไม่รวมสายตาเอียง ค่า prism หรือโรคตา ต้องให้ผู้ตรวจวัดยืนยันทุกครั้ง</li>
<li><b>Optical data:</b> ข้อมูลในต้นแบบเป็น mock ทั้งหมด (ชื่อ แบรนด์ ราคา คะแนนทนรอย การรับประกัน) ก่อนใช้จริงต้องแทนด้วยข้อมูลจากผู้ผลิต และห้ามแสดงคุณสมบัติที่ผู้ผลิตไม่ได้รับรอง เช่น ประโยชน์ทางสุขภาพของการกรองแสงฟ้า</li>
<li><b>การใช้งานจริง:</b> แสง/ความสว่างจอ tablet ต่างกันทำให้ภาพจำลองดูต่างกัน · พนักงานต้องอ่านข้อความ disclaimer ให้ลูกค้าเห็น · WebGL บน tablet รุ่นเก่าอาจช้า (ลด pixel ratio ได้) · ไม่มีการเก็บข้อมูล จึงไม่มีความเสี่ยงด้าน PDPA ในต้นแบบนี้</li>
<li><b>เทคโนโลยี:</b> Three.js (WebGL) + post-process shader ที่อ่าน depth buffer: เบา รองรับ Safari/Chrome บน iPad และ Android tablet ไม่ต้อง build step · โปรดักชันแนะนำ Vue 3/React + TypeScript แยก catalog เป็น JSON</li></ul>`;

renderForms();renderSliders();compute();setMode('a');route();setScen('far');

}
