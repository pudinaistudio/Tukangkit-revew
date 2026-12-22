(function(){
'use strict';
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function draw(model,pkg){
 const pw=Number(pkg.plot.w)||1,ph=Number(pkg.plot.h)||1,s=Math.min(620/pw,620/ph),pad=58,W=pw*s+pad*2,H=ph*s+pad*2+34;
 const x=v=>pad+v*s,y=v=>pad+v*s,out=[];
 out.push('<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'"><rect width="100%" height="100%" fill="#fff"/>');
 out.push('<text x="'+pad+'" y="22" font-size="14" font-weight="bold" fill="#172d22">TUKANGKIT · DENAH ARSITEKTURAL KONSEP</text>');
 // Plot boundary and perimeter fence
 out.push('<rect x="'+x(0)+'" y="'+y(0)+'" width="'+(pw*s)+'" height="'+(ph*s)+'" fill="#fbfaf6" stroke="#263d30" stroke-width="5"/>');
 out.push('<rect x="'+(x(0)+4)+'" y="'+(y(0)+4)+'" width="'+(pw*s-8)+'" height="'+(ph*s-8)+'" fill="none" stroke="#89968c" stroke-width="1.5" stroke-dasharray="5 4"/>');
 const rooms=model.rooms||[];
 rooms.forEach((r,i)=>{
  const rx=x(r.x),ry=y(r.y),rw=r.w*s,rh=r.h*s;
  out.push('<rect x="'+rx+'" y="'+ry+'" width="'+rw+'" height="'+rh+'" fill="#fff" stroke="#24392d" stroke-width="5"/>');
  out.push('<rect x="'+(rx+4)+'" y="'+(ry+4)+'" width="'+Math.max(0,rw-8)+'" height="'+Math.max(0,rh-8)+'" fill="none" stroke="#b9c2b8" stroke-width="1"/>');
  out.push('<text x="'+(rx+rw/2)+'" y="'+(ry+Math.min(20,rh/2))+'" text-anchor="middle" font-size="11" font-weight="bold" fill="#25382b">'+esc(r.name)+'</text>');
  out.push('<text x="'+(rx+rw/2)+'" y="'+(ry+Math.min(33,rh/2+12))+'" text-anchor="middle" font-size="9" fill="#5a665e">'+r.w.toFixed(1)+' × '+r.h.toFixed(1)+' m</text>');
  const name=String(r.name||'').toLowerCase(),cx=rx+rw/2,cy=ry+rh/2+Math.min(13,rh*.12);
  // Furniture and sanitary symbols are schematic, sized to the available room.
  if(/mandi|toilet|wc/.test(name)){
   const fx=rx+rw*.12,fy=ry+rh*.52,fw=Math.min(rw*.25,24),fh=Math.min(rh*.24,22);
   out.push('<rect x="'+fx+'" y="'+fy+'" width="'+fw+'" height="'+fh+'" rx="4" fill="#e8f4f7" stroke="#43849a" stroke-width="1.5"/><ellipse cx="'+(fx+fw/2)+'" cy="'+(fy+fh*.65)+'" rx="'+(fw*.35)+'" ry="'+(fh*.25)+'" fill="white" stroke="#43849a"/><rect x="'+(rx+rw*.58)+'" y="'+(ry+rh*.52)+'" width="'+Math.min(rw*.25,25)+'" height="'+Math.min(rh*.2,18)+'" rx="3" fill="#d9edf1" stroke="#43849a"/><text x="'+(rx+rw*.7)+'" y="'+(ry+rh*.68)+'" font-size="7" text-anchor="middle" fill="#27677b">WASTAFEL</text>');
  }else if(/kamar tidur|bedroom/.test(name)){
   const fw=Math.min(rw*.56,75),fh=Math.min(rh*.43,54),fx=cx-fw/2,fy=cy-fh/2;
   out.push('<rect x="'+fx+'" y="'+fy+'" width="'+fw+'" height="'+fh+'" rx="3" fill="#eee6d8" stroke="#927d61" stroke-width="1.5"/><rect x="'+(fx+4)+'" y="'+(fy+4)+'" width="'+(fw-8)+'" height="'+Math.min(12,fh*.25)+'" fill="#fff" stroke="#927d61"/><path d="M '+fx+' '+(fy+fh*.72)+' h '+fw+'" stroke="#927d61"/>');
  }else if(/dapur/.test(name)){
   const fx=rx+rw*.12,fy=ry+rh*.57,fw=rw*.76,fh=Math.min(18,rh*.18);
   out.push('<rect x="'+fx+'" y="'+fy+'" width="'+fw+'" height="'+fh+'" fill="#eee9df" stroke="#786e5c" stroke-width="1.5"/><circle cx="'+(fx+fw*.25)+'" cy="'+(fy+fh/2)+'" r="'+Math.min(5,fh*.28)+'" fill="none" stroke="#786e5c"/><circle cx="'+(fx+fw*.42)+'" cy="'+(fy+fh/2)+'" r="'+Math.min(5,fh*.28)+'" fill="none" stroke="#786e5c"/><rect x="'+(fx+fw*.7)+'" y="'+(fy+2)+'" width="'+(fw*.2)+'" height="'+(fh-4)+'" fill="#dce9e4" stroke="#786e5c"/>');
  }else if(/keluarga|tamu/.test(name)){
   const fw=Math.min(rw*.52,78),fh=Math.min(rh*.23,25);
   out.push('<rect x="'+(cx-fw/2)+'" y="'+(cy-fh/2)+'" width="'+fw+'" height="'+fh+'" rx="5" fill="#e8e1d6" stroke="#8a7762" stroke-width="1.5"/><rect x="'+(cx-fw/2+5)+'" y="'+(cy-fh/2+4)+'" width="'+(fw-10)+'" height="'+(fh-8)+'" rx="3" fill="none" stroke="#8a7762"/>');
  }else if(/makan/.test(name)){
   out.push('<rect x="'+(cx-16)+'" y="'+(cy-12)+'" width="32" height="24" rx="3" fill="#eee5d5" stroke="#8b775c"/><circle cx="'+(cx-24)+'" cy="'+cy+'" r="5" fill="#eee5d5" stroke="#8b775c"/><circle cx="'+(cx+24)+'" cy="'+cy+'" r="5" fill="#eee5d5" stroke="#8b775c"/>');
  }else if(/carport/.test(name)){
   out.push('<rect x="'+(rx+rw*.2)+'" y="'+(ry+rh*.28)+'" width="'+(rw*.6)+'" height="'+(rh*.48)+'" rx="8" fill="#e8ecec" stroke="#68777a" stroke-width="1.5"/><circle cx="'+(rx+rw*.32)+'" cy="'+(ry+rh*.77)+'" r="4" fill="#39474a"/><circle cx="'+(rx+rw*.68)+'" cy="'+(ry+rh*.77)+'" r="4" fill="#39474a"/>');
  }
 });
 // Door openings on shared room boundaries; marked in blue for site verification.
 (pkg.doors||[]).forEach(d=>{
  const dx=x(d.x),dy=y(d.y);
  out.push('<circle cx="'+dx+'" cy="'+dy+'" r="4" fill="#fff" stroke="#2473a6" stroke-width="2"/><path d="M '+dx+' '+dy+' l 0 -'+Math.min(15,s*.45)+'" stroke="#2473a6" stroke-width="2"/>');
 });
 // Windows are shown as cyan double lines on exterior edges.
 (pkg.windows||[]).forEach(w=>{
  const wx=x(w.x),wy=y(w.y),len=Math.max(12,w.width*s*.55);
  if(w.side==='left'||w.side==='right')out.push('<path d="M '+wx+' '+(wy-len/2)+' v '+len+' m 4 0 v -'+len+'" stroke="#1686a4" stroke-width="3"/>');
  else out.push('<path d="M '+(wx-len/2)+' '+wy+' h '+len+' m 0 4 h -'+len+'" stroke="#1686a4" stroke-width="3"/>');
 });
 // Dimension strings around site.
 out.push('<text x="'+(pad+pw*s/2)+'" y="'+(pad+ph*s+20)+'" text-anchor="middle" font-size="11" fill="#24392d">LEBAR LAHAN '+pw.toFixed(2)+' m</text>');
 out.push('<text x="15" y="'+(pad+ph*s/2)+'" transform="rotate(-90 15 '+(pad+ph*s/2)+')" text-anchor="middle" font-size="11" fill="#24392d">PANJANG '+ph.toFixed(2)+' m</text>');
 out.push('<text x="'+pad+'" y="'+(H-7)+'" font-size="9" fill="#65736a">Simbol furnitur, sanitair, bukaan dan pagar bersifat konsep; verifikasi akses, ventilasi, privasi, struktur dan aturan setempat.</text></svg>');
 return out.join('');
}
function refine(model,pkg){
 const svg=draw(model,pkg);
 pkg.architecturalReview={
  status:'conceptual-complete',
  title:'Denah arsitektural konsep hasil penyempurnaan sketsa',
  generatedElements:['Dinding dan batas ruang','Pintu dan jendela kandidat','Pagar batas lahan konseptual','Simbol furnitur kamar tidur dan ruang keluarga','Perlengkapan dapur','Kloset dan wastafel untuk kamar mandi','Dimensi lahan dan label ruang'],
  limitations:['Tata ruang dan ukuran ruang mengikuti geometri sketsa yang diberikan; mesin belum melakukan pemindahan ruang otomatis.','Bukaan pintu/jendela adalah kandidat dan wajib diperiksa arah ayun, privasi, ventilasi serta akses.','Simbol furnitur dan sanitair adalah tata letak awal, bukan spesifikasi produk atau gambar kerja.','Belum membaca foto/sketsa raster; masukan saat ini adalah objek ruang digital pada kanvas.']
 };
 pkg.drawings=pkg.drawings.map(d=>Object.assign({},d,{svg:svg}));
 return pkg;
}
window.TukangKitArchitectRefinement={version:'1.0.0',refine,draw};
})();