(function(){
'use strict';
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function draw(model,pkg){
 const polygon=Array.isArray(pkg.plot.polygon)&&pkg.plot.polygon.length>=3?pkg.plot.polygon:null;
 const originX=polygon?Math.min(...polygon.map(p=>Number(p.x))):0,originY=polygon?Math.min(...polygon.map(p=>Number(p.y))):0;
 const pw=Number(pkg.plot.w)||1,ph=Number(pkg.plot.h)||1,s=Math.min(620/pw,620/ph),pad=58,W=pw*s+pad*2,H=ph*s+pad*2+34;
 const x=v=>pad+(v-originX)*s,y=v=>pad+(v-originY)*s,out=[];
 const boundary=polygon?'M'+polygon.map(p=>x(p.x)+','+y(p.y)).join(' L')+' Z':null;
 out.push('<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'"><rect width="100%" height="100%" fill="#fff"/>');
 out.push('<text x="'+pad+'" y="22" font-size="14" font-weight="bold" fill="#172d22">TUKANGKIT · DENAH ARSITEKTURAL KONSEP</text>');
 // Plot boundary follows the surveyed parcel polygon when supplied.
 if(boundary){out.push('<path d="'+boundary+'" fill="#fbfaf6" stroke="#263d30" stroke-width="5"/><path d="'+boundary+'" fill="none" stroke="#89968c" stroke-width="1.5" stroke-dasharray="5 4"/>');}
 else{out.push('<rect x="'+x(0)+'" y="'+y(0)+'" width="'+(pw*s)+'" height="'+(ph*s)+'" fill="#fbfaf6" stroke="#263d30" stroke-width="5"/><rect x="'+(x(0)+4)+'" y="'+(y(0)+4)+'" width="'+(pw*s-8)+'" height="'+(ph*s-8)+'" fill="none" stroke="#89968c" stroke-width="1.5" stroke-dasharray="5 4"/>');}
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
 // Opening symbols reuse the architectural engine review by their source-array index.
 (pkg.doors||[]).forEach((d,i)=>{
  const review=pkg.architecture&&pkg.architecture.doorReview?pkg.architecture.doorReview[i]:null;
  const passed=review?(review.positionValid&&review.withinWall&&(review.main?review.externalSource&&review.exteriorWallValid:review.connectsRooms)):null;
  const color=passed===false?'#bd7629':'#2473a6',dx=x(d.x),dy=y(d.y);
  out.push('<circle cx="'+dx+'" cy="'+dy+'" r="4" fill="#fff" stroke="'+color+'" stroke-width="2"/><path d="M '+dx+' '+dy+' l 0 -'+Math.min(15,s*.45)+'" stroke="'+color+'" stroke-width="2"/>');
  out.push('<text x="'+(dx+7)+'" y="'+(dy-7)+'" font-size="9" fill="'+color+'">P'+(i+1)+(passed===false?' !':'')+'</text>');
 });
 // Window symbols use the same validation result as the room elevations.
 (pkg.windows||[]).forEach((w,i)=>{
  const review=pkg.architecture&&pkg.architecture.windowReview?pkg.architecture.windowReview[i]:null;
  const passed=review?(review.positionValid&&review.withinWall&&review.exteriorWallValid&&review.verticalDimensionsValid===true):null;
  const color=passed===false?'#bd7629':'#1686a4',wx=x(w.x),wy=y(w.y),len=Math.max(12,w.width*s*.55);
  if(w.side==='left'||w.side==='right')out.push('<path d="M '+wx+' '+(wy-len/2)+' v '+len+' m 4 0 v -'+len+'" stroke="'+color+'" stroke-width="3"/>');
  else out.push('<path d="M '+(wx-len/2)+' '+wy+' h '+len+' m 0 4 h -'+len+'" stroke="'+color+'" stroke-width="3"/>');
  out.push('<text x="'+(wx+7)+'" y="'+(wy-7)+'" font-size="9" fill="'+color+'">J'+(i+1)+(passed===false?' !':'')+'</text>');
 });
 // Dimension strings around site.
 out.push('<text x="'+(pad+pw*s/2)+'" y="'+(pad+ph*s+20)+'" text-anchor="middle" font-size="11" fill="#24392d">LEBAR LAHAN '+pw.toFixed(2)+' m</text>');
 out.push('<text x="15" y="'+(pad+ph*s/2)+'" transform="rotate(-90 15 '+(pad+ph*s/2)+')" text-anchor="middle" font-size="11" fill="#24392d">PANJANG '+ph.toFixed(2)+' m</text>');
 out.push('<text x="'+pad+'" y="'+(H-7)+'" font-size="9" fill="#65736a">Simbol furnitur, sanitair, bukaan dan pagar bersifat konsep; verifikasi akses, ventilasi, privasi, struktur dan aturan setempat.</text></svg>');
 return out.join('');
}

function editableObjects(model,pkg){
 const out=[];
 (pkg.doors||[]).forEach((d,i)=>out.push({id:'ai-door-'+i,kind:'door',name:'Pintu '+(i+1),x:d.x-.45,y:d.y-.06,w:.9,h:.12,room:d.to||'',from:d.from||'Luar',to:d.to||'',height:d.height}));
 (pkg.windows||[]).forEach((w,i)=>out.push({id:'ai-window-'+i,kind:'window',name:'Jendela '+(i+1),x:w.x-(w.side==='left'||w.side==='right'?.06:w.width/2),y:w.y-(w.side==='left'||w.side==='right'?w.width/2:.06),w:w.side==='left'||w.side==='right'?.12:w.width,h:w.side==='left'||w.side==='right'?w.width:.12,room:w.room||'',sill:w.sill,head:w.head}));
 (model.rooms||[]).forEach((r,i)=>{const n=String(r.name||'').toLowerCase();
  if(/mandi|toilet|wc/.test(n)){out.push({id:'ai-toilet-'+i,kind:'toilet',name:'Kloset · '+r.name,x:r.x+r.w*.18,y:r.y+r.h*.58,w:Math.min(.55,r.w*.3),h:Math.min(.65,r.h*.3)});out.push({id:'ai-sink-'+i,kind:'sink',name:'Wastafel · '+r.name,x:r.x+r.w*.58,y:r.y+r.h*.58,w:Math.min(.55,r.w*.28),h:Math.min(.4,r.h*.2)});}
  else if(/kamar tidur|bedroom/.test(n))out.push({id:'ai-bed-'+i,kind:'bed',name:'Tempat tidur · '+r.name,x:r.x+r.w*.22,y:r.y+r.h*.25,w:r.w*.56,h:r.h*.42});
  else if(/dapur/.test(n))out.push({id:'ai-kitchen-'+i,kind:'kitchen',name:'Kitchen set · '+r.name,x:r.x+r.w*.12,y:r.y+r.h*.68,w:r.w*.76,h:Math.min(.55,r.h*.18)});
  else if(/keluarga|tamu/.test(n))out.push({id:'ai-sofa-'+i,kind:'sofa',name:'Sofa · '+r.name,x:r.x+r.w*.24,y:r.y+r.h*.58,w:r.w*.52,h:Math.min(.65,r.h*.22)});
 });
 out.push({id:'ai-fence',kind:'fence',name:'Pagar batas lahan',x:0,y:0,w:Number(pkg.plot.w),h:Number(pkg.plot.h)});
 return out;
}
function structuralGridSvg(grid,b){
 if(!grid||!Array.isArray(grid.nodes)||!Array.isArray(grid.beams)||!grid.nodes.length)return '';
 const w=b.w,h=b.h,pad=64,scale=Math.min(620/w,440/h),W=w*scale+pad*2,H=h*scale+pad*2+44;
 const X=v=>pad+(v-b.x)*scale,Y=v=>pad+(v-b.y)*scale,out=[];
 out.push('<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'"><rect width="100%" height="100%" fill="#fff"/>');
 out.push('<text x="'+pad+'" y="25" font-size="15" font-weight="bold" fill="#24392d">TUKANGKIT · GARIS KOORDINASI STRUKTUR KONSEP</text>');
 out.push('<rect x="'+pad+'" y="'+pad+'" width="'+(w*scale)+'" height="'+(h*scale)+'" fill="#faf9f5" stroke="#263d30" stroke-width="3"/>');
 grid.beams.forEach(seg=>{
  const a=grid.nodes.find(n=>n.id===seg.from),z=grid.nodes.find(n=>n.id===seg.to);
  if(!a||!z)return;
  out.push('<path d="M '+X(a.x)+' '+Y(a.y)+' L '+X(z.x)+' '+Y(z.y)+'" stroke="#3976a5" stroke-width="3" stroke-dasharray="7 4"/>');
 });
 grid.nodes.forEach(node=>{
  out.push('<circle cx="'+X(node.x)+'" cy="'+Y(node.y)+'" r="5" fill="#fff" stroke="#bd7629" stroke-width="2.5"/>');
  out.push('<text x="'+(X(node.x)+7)+'" y="'+(Y(node.y)-7)+'" font-size="9" fill="#76501f">'+esc(node.id)+'</text>');
 });
 out.push('<text x="'+pad+'" y="'+(H-26)+'" font-size="10" fill="#765c36">Garis biru hanya segmen kandidat yang mengikuti tepi geometri terpetakan.</text>');
 out.push('<text x="'+pad+'" y="'+(H-10)+'" font-size="9" fill="#65736a">Bukan penetapan balok/kolom final; wajib dihitung dan disahkan insinyur struktur.</text></svg>');
 return out.join('');
}
function refine(model,pkg){
 pkg.editableObjects=editableObjects(model,pkg);
 // Run parcel/room geometry validation before deriving any structural candidates.
 pkg.architecture=window.TukangKitArchitecturalEngine?window.TukangKitArchitecturalEngine.analyze(Object.assign({},model,{objects:pkg.editableObjects}),pkg):null;
 const rooms=model.rooms||[];
 const blockingGeometryCodes=['INVALID_PARCEL','ROOM_OUT_OF_BOUNDS','ROOM_OUTSIDE_PARCEL_SHAPE','ROOM_OVERLAP'];
 const structuralGeometryBlocked=!pkg.architecture||pkg.architecture.errors.some(e=>blockingGeometryCodes.includes(e.code));
 if(window.TukangKitStructuralGrid&&rooms.length&&!structuralGeometryBlocked){
  const bx=Math.min.apply(null,rooms.map(r=>Number(r.x))),by=Math.min.apply(null,rooms.map(r=>Number(r.y)));
  const br=Math.max.apply(null,rooms.map(r=>Number(r.x)+Number(r.w))),bb=Math.max.apply(null,rooms.map(r=>Number(r.y)+Number(r.h)));
  const bounds={x:bx,y:by,w:br-bx,h:bb-by};
  pkg.structuralGrid=window.TukangKitStructuralGrid.build({building:bounds,rooms:rooms});
  const gridSvg=structuralGridSvg(pkg.structuralGrid,bounds);
  if(gridSvg)pkg.drawings=pkg.drawings||[];
  if(gridSvg)pkg.drawings.unshift({stage:'structure-grid',name:'01 · Grid struktur konseptual',svg:gridSvg});
  if(window.TukangKitStructuralElements){
   pkg.structuralElements=window.TukangKitStructuralElements.build(pkg.structuralGrid);
   const registerSvg=window.TukangKitStructuralElements.svg(pkg.structuralElements,pkg.structuralGrid,bounds);
   if(registerSvg)pkg.drawings.unshift({stage:'structure-register',name:'02 · Register titik dukung dan garis balok kandidat',svg:registerSvg});
  }else{pkg.structuralElements={status:'unavailable',limitations:['Register elemen struktur belum tersedia.']};}
 }else{
  pkg.structuralGrid={status:structuralGeometryBlocked?'blocked-by-geometry-review':'unavailable',warnings:structuralGeometryBlocked?['Grid struktur ditahan karena validasi batas lahan atau geometri ruang belum lolos. Perbaiki geometri terlebih dahulu.']:['Modul grid struktur belum dimuat atau denah belum memiliki ruang.'],limitations:['Grid struktur tidak dibuat dari geometri yang belum tervalidasi.']};
  pkg.structuralElements={status:'not-generated',limitations:['Register elemen struktur menunggu geometri lahan dan ruang lolos validasi.']};
 }

 const svg=draw(model,pkg);
 if(pkg.architecture&&window.TukangKitConstructionPackage){
  pkg.drawings=(pkg.drawings||[]).map(d=>{
   if(d.stage==='masonry'||d.stage==='openings'){
    const stage=(pkg.stages||[]).find(x=>x.id===d.stage);
    return stage?Object.assign({},d,{svg:window.TukangKitConstructionPackage.svg(model,pkg,stage)}):d;
   }
   if(!d.roomId||!d.view||typeof window.TukangKitConstructionPackage.roomViewSvg!=='function')return d;
   const i=Number(String(d.roomId).replace(/^R/,''))-1,room=(model.rooms||[])[i];
   return room?Object.assign({},d,{svg:window.TukangKitConstructionPackage.roomViewSvg(model,pkg,room,i,d.view)}):d;
  });
 }
 if(pkg.architecture&&pkg.architecture.errors.length)pkg.errors=pkg.errors.concat(pkg.architecture.errors.map(x=>x.message));
 pkg.architecturalReview={
  status:pkg.architecture?pkg.architecture.readiness:'conceptual-complete',
  title:'Denah arsitektural konsep · hasil analisis geometri',
  generatedElements:['Dinding dan batas ruang','Pintu dan jendela kandidat','Pagar batas lahan konseptual','Simbol furnitur kamar tidur dan ruang keluarga','Perlengkapan dapur','Kloset dan wastafel untuk kamar mandi','Dimensi lahan dan label ruang'],
  limitations:['Tata ruang dan ukuran ruang masih mengikuti geometri sketsa; pengaturan ulang otomatis berdasarkan kebutuhan belum diterapkan.','Bukaan pintu/jendela adalah kandidat; pemeriksaan bidang bukaan terhadap furnitur belum memvalidasi arah ayun, area sapuan daun pintu, lebar bersih lintasan, privasi, ventilasi, atau jalur evakuasi.','Simbol furnitur dan sanitair adalah tata letak awal, bukan spesifikasi produk atau gambar kerja final.','Analisis geometri tidak menggantikan pemeriksaan arsitek/insinyur dan peraturan bangunan setempat.','Belum membaca foto/sketsa raster; masukan saat ini adalah objek ruang digital pada kanvas.'],
  geometrySummary:pkg.architecture?{readiness:pkg.architecture.readiness,roomCount:pkg.architecture.rooms.length,adjacencyCount:pkg.architecture.adjacency.length,errorCount:pkg.architecture.errors.length,warningCount:pkg.architecture.warnings.length}:null,
  structuralGridSummary:pkg.structuralGrid?pkg.structuralGrid.summary||{status:pkg.structuralGrid.status}:null,
  structuralElementSummary:pkg.structuralElements?pkg.structuralElements.summary||{status:pkg.structuralElements.status}:null
 };
 pkg.drawings.unshift({stage:'architecture',name:'00 · Denah arsitektur',svg:svg});
 return pkg;
}
window.TukangKitArchitectRefinement={version:'1.2.5',refine,draw,editableObjects};
})();