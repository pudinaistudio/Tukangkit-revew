(function(){
'use strict';
function number(v){const n=Number(v);return Number.isFinite(n)?n:0}
function weight(name){
 const n=String(name).toLowerCase();
 if(/mandi|toilet|wc/.test(n))return .62;
 if(/cuci|jemur/.test(n))return .72;
 if(/dapur/.test(n))return .86;
 if(/carport|garasi/.test(n))return 1.28;
 if(/kamar tidur/.test(n))return 1.08;
 if(/taman|void/.test(n))return .8;
 return 1;
}
function kind(name){
 const n=String(name).toLowerCase();
 if(/mandi|toilet|wc/.test(n))return 'Kamar mandi';
 if(/kamar tidur/.test(n))return 'Kamar tidur';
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
 const chunks=String(value||'').split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean),out=[];
 chunks.forEach(part=>{
  const m=part.match(/^(\d+)\s+(.+)$/);
  const count=m?Math.max(1,Math.min(12,Number(m[1]))):1;
  const name=kind(m?m[2]:part);
  for(let i=0;i<count;i++)out.push({name:name+(count>1?' '+(i+1):''),kind:name});
 });
 return out;
}
function generate(input){
 input=input||{};
 const plot=input.plot||{},W=number(plot.width||plot.w),H=number(plot.depth||plot.h),setback=Math.max(0,number(input.setback==null?.35:input.setback));
 const requirements=parseRequirements(input.requirements);
 const errors=[],warnings=[];
 if(W<3||H<3)errors.push('Ukuran lahan minimal 3 × 3 meter untuk generator konsep.');
 if(!requirements.length)errors.push('Tuliskan minimal satu kebutuhan ruang.');
 if(requirements.length>18)errors.push('Maksimal 18 ruang per satu kali penyusunan awal.');
 const x0=Math.min(setback,W*.12),y0=Math.min(setback,H*.12),innerW=W-2*x0,innerH=H-2*y0;
 if(innerW<2.4||innerH<2.4)errors.push('Area efektif terlalu kecil setelah jarak tepi. Kurangi jarak tepi atau periksa ukuran lahan.');
 if(errors.length)return {ok:false,errors,warnings,rooms:[],plot:{width:W,depth:H},method:'local-constraint-layout'};
 const aspect=innerW/innerH;
 const cols=requirements.length<=2?requirements.length:(aspect>=1.45?Math.min(3,Math.ceil(Math.sqrt(requirements.length*aspect/1.5))):2);
 const rows=Math.ceil(requirements.length/cols),rowH=innerH/rows,rooms=[];
 for(let row=0;row<rows;row++){
  const group=requirements.slice(row*cols,(row+1)*cols),weights=group.map(r=>weight(r.name)),sum=weights.reduce((a,b)=>a+b,0);
  let x=x0;
  group.forEach((r,col)=>{
   const w=col===group.length-1?x0+innerW-x:innerW*weights[col]/sum;
   const h=row===rows-1?y0+innerH-(y0+row*rowH):rowH;
   rooms.push({id:'auto-room-'+(rooms.length+1),name:r.name,kind:r.kind,x:Number(x.toFixed(3)),y:Number((y0+row*rowH).toFixed(3)),w:Number(w.toFixed(3)),h:Number(h.toFixed(3)),generated:true});
   x+=w;
  });
 }
 rooms.forEach((r,i)=>{
  if(r.w<1.5||r.h<1.5)warnings.push(r.name+' berukuran relatif kecil; perlu ditinjau ulang.');
  for(let j=i+1;j<rooms.length;j++){
   const q=rooms[j],overlap=Math.min(r.x+r.w,q.x+q.w)-Math.max(r.x,q.x)>0.001&&Math.min(r.y+r.h,q.y+q.h)-Math.max(r.y,q.y)>0.001;
   if(overlap)errors.push(r.name+' bertumpang tindih dengan '+q.name+'.');
  }
  if(r.x<-.001||r.y<-.001||r.x+r.w>W+.001||r.y+r.h>H+.001)errors.push(r.name+' keluar dari batas lahan.');
 });
 warnings.push('Susunan ruang dibuat otomatis dari nama dan jumlah ruang dengan pembagian geometri lokal. Ini konsep awal, belum memahami kebutuhan detail penghuni atau aturan sempadan setempat.');
 warnings.push('Jarak tepi '+setback.toFixed(2)+' m adalah nilai awal yang dapat diubah, bukan penetapan garis sempadan legal.');
 return {ok:errors.length===0,errors,warnings,rooms,plot:{width:W,depth:H},buildingBounds:{x:x0,y:y0,width:innerW,depth:innerH},method:'local-constraint-layout',version:'0.1.0'};
}
window.TukangKitPlanGenerator={version:'0.1.0',parseRequirements,generate};
})();