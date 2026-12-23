(function(){
'use strict';
function number(v){const n=Number(v);return Number.isFinite(n)?n:0}
const profiles=[
 {test:/carport|garasi/,zone:0,area:12,minSide:2.5,weight:1.45},
 {test:/tamu|keluarga|makan/,zone:0,area:9,minSide:2.7,weight:1.15},
 {test:/kamar tidur|bedroom/,zone:1,area:7.2,minSide:2.4,weight:1.05},
 {test:/dapur/,zone:2,area:4,minSide:1.8,weight:.85},
 {test:/mandi|toilet|wc/,zone:2,area:2.4,minSide:1.2,weight:.62},
 {test:/cuci|jemur/,zone:2,area:2.5,minSide:1.4,weight:.7},
 {test:/taman|void/,zone:0,area:4,minSide:1.8,weight:.8}
];
function profile(name){const n=String(name).toLowerCase();return profiles.find(p=>p.test.test(n))||{zone:1,area:6,minSide:1.8,weight:1};}
function kind(name){
 const n=String(name).toLowerCase();
 if(/mandi|toilet|wc/.test(n))return 'Kamar mandi';
 if(/kamar tidur|bedroom/.test(n))return 'Kamar tidur';
 if(/dapur/.test(n))return 'Dapur';
 if(/carport|garasi/.test(n))return 'Carport';
 if(/keluarga/.test(n))return 'Ruang keluarga';
 if(/tamu/.test(n))return 'Ruang tamu';
 if(/makan/.test(n))return 'Ruang makan';
 if(/cuci|jemur/.test(n))return 'Cuci / jemur';
 if(/taman|void/.test(n))return 'Taman / void';
 return String(name).trim();
}
function parseRequirements(value){
 const chunks=String(value||'').split(/[\\n,;]+/).map(x=>x.trim()).filter(Boolean),out=[];
 chunks.forEach(part=>{const m=part.match(/^(\\d+)\\s+(.+)$/),count=m?Math.max(1,Math.min(12,Number(m[1]))):1,name=kind(m?m[2]:part);for(let i=0;i<count;i++)out.push({name:name+(count>1?' '+(i+1):''),kind:name});});
 return out;
}
function generate(input){
 input=input||{};const plot=input.plot||{},W=number(plot.width||plot.w),H=number(plot.depth||plot.h),setback=Math.max(0,number(input.setback==null?.35:input.setback)),requirements=parseRequirements(input.requirements),errors=[],warnings=[];
 if(!Number.isFinite(W)||!Number.isFinite(H)||W<3||H<3)errors.push('Ukuran lahan minimal 3 × 3 meter untuk generator konsep.');
 if(!requirements.length)errors.push('Tuliskan minimal satu kebutuhan ruang.');
 if(requirements.length>18)errors.push('Maksimal 18 ruang per satu kali penyusunan awal.');
 const x0=Math.min(setback,W*.12),y0=Math.min(setback,H*.12),innerW=W-2*x0,innerH=H-2*y0;
 if(innerW<2.4||innerH<2.4)errors.push('Area efektif terlalu kecil setelah jarak tepi. Kurangi jarak tepi atau periksa ukuran lahan.');
 if(errors.length)return {ok:false,errors,warnings,rooms:[],plot:{width:W,depth:H},method:'local-constraint-layout'};
 // Keep related room types near one another; the first row is treated as the street/front zone.
 const ordered=requirements.map((r,i)=>Object.assign({},r,profile(r.name),{order:i})).sort((a,b)=>a.zone-b.zone||a.order-b.order);
 const cols=ordered.length<=2?ordered.length:Math.min(3,Math.max(2,Math.ceil(Math.sqrt(ordered.length*innerW/innerH))));
 const rows=Math.ceil(ordered.length/cols),rowH=innerH/rows,rooms=[];
 for(let row=0;row<rows;row++){
  const group=ordered.slice(row*cols,(row+1)*cols),targets=group.map(r=>r.area),sum=targets.reduce((a,b)=>a+b,0);
  let x=x0;
  group.forEach((r,col)=>{
   const w=col===group.length-1?x0+innerW-x:innerW*targets[col]/sum,h=row===rows-1?y0+innerH-(y0+row*rowH):rowH;
   const room={id:'auto-room-'+(rooms.length+1),name:r.name,kind:r.kind,x:Number(x.toFixed(3)),y:Number((y0+row*rowH).toFixed(3)),w:Number(w.toFixed(3)),h:Number(h.toFixed(3)),generated:true,targetArea:r.area,zone:r.zone};
   rooms.push(room);x+=w;
  });
 }
 rooms.forEach((r,i)=>{
  const p=profile(r.name),area=r.w*r.h;
  if(area+0.01<p.area)warnings.push(r.name+' hanya '+area.toFixed(2)+' m²; acuan awal fungsi ruang '+p.area.toFixed(1)+' m² belum tercapai.');
  if(Math.min(r.w,r.h)+.01<p.minSide)warnings.push(r.name+' memiliki sisi pendek '+Math.min(r.w,r.h).toFixed(2)+' m; periksa akses dan tata letak.');
  for(let j=i+1;j<rooms.length;j++){const q=rooms[j],overlap=Math.min(r.x+r.w,q.x+q.w)-Math.max(r.x,q.x)>.001&&Math.min(r.y+r.h,q.y+q.h)-Math.max(r.y,q.y)>.001;if(overlap)errors.push(r.name+' bertumpang tindih dengan '+q.name+'.');}
  if(r.x<-.001||r.y<-.001||r.x+r.w>W+.001||r.y+r.h>H+.001)errors.push(r.name+' keluar dari batas lahan.');
 });
 warnings.push('Urutan zona hanya pendekatan awal: area depan, area privat, lalu servis. Ini belum memastikan hubungan pintu, sirkulasi, privasi, pencahayaan, atau ventilasi.');
 warnings.push('Jarak tepi '+setback.toFixed(2)+' m adalah nilai konsep yang dapat diubah, bukan penetapan garis sempadan legal.');
 return {ok:errors.length===0,errors,warnings,rooms,plot:{width:W,depth:H},buildingBounds:{x:x0,y:y0,width:innerW,depth:innerH},method:'local-constraint-layout',version:'0.2.0'};
}
window.TukangKitPlanGenerator={version:'0.2.0',parseRequirements,generate};
})();