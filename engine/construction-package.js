(function(){
'use strict';
function n(v,d){v=Number(v);return Number.isFinite(v)?v:d||0}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function rect(r){return {x:n(r.x),y:n(r.y),w:n(r.w),h:n(r.h)}}
function shared(a,b){
 let len=0,side='';
 if(Math.abs(a.x+a.w-b.x)<=.001){len=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));side='right'}
 else if(Math.abs(b.x+b.w-a.x)<=.001){len=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));side='left'}
 else if(Math.abs(a.y+a.h-b.y)<=.001){len=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x));side='bottom'}
 else if(Math.abs(b.y+b.h-a.y)<=.001){len=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x));side='top'}
 return {len,side};
}
function exposedEdges(r,rooms){
 const sides=[
  {side:'front',axis:'h',coord:r.y,start:r.x,end:r.x+r.w},
  {side:'back',axis:'h',coord:r.y+r.h,start:r.x,end:r.x+r.w},
  {side:'left',axis:'v',coord:r.x,start:r.y,end:r.y+r.h},
  {side:'right',axis:'v',coord:r.x+r.w,start:r.y,end:r.y+r.h}
 ];
 return sides.flatMap(edge=>{
  const cuts=[];
  rooms.forEach(q=>{
   if(q===r)return;
   const vertical=edge.axis==='v';
   const same=vertical?Math.abs((q.x+q.w)-edge.coord)<=.001||Math.abs(q.x-edge.coord)<=.001:Math.abs((q.y+q.h)-edge.coord)<=.001||Math.abs(q.y-edge.coord)<=.001;
   if(!same)return;
   const lo=Math.max(edge.start,vertical?q.y:q.x),hi=Math.min(edge.end,vertical?q.y+q.h:q.x+q.w);
   if(hi-lo>.001)cuts.push([lo,hi]);
  });
  cuts.sort((x,y)=>x[0]-y[0]);
  const segments=[];let cursor=edge.start;
  cuts.forEach(([lo,hi])=>{if(lo>cursor+.001)segments.push({side:edge.side,len:lo-cursor,start:cursor,end:lo,axis:edge.axis,coord:edge.coord});cursor=Math.max(cursor,hi);});
  if(edge.end>cursor+.001)segments.push({side:edge.side,len:edge.end-cursor,start:cursor,end:edge.end,axis:edge.axis,coord:edge.coord});
  return segments;
 });
}
function entryPoint(r,side){
 if(side==='back')return {x:r.x+r.w/2,y:r.y+r.h};
 if(side==='left')return {x:r.x,y:r.y+r.h/2};
 if(side==='right')return {x:r.x+r.w,y:r.y+r.h/2};
 return {x:r.x+r.w/2,y:r.y};
}
function derive(model,opts){
 const sourcePlot=model.plot||{};
 const plot={w:n(sourcePlot.width||sourcePlot.w),h:n(sourcePlot.depth||sourcePlot.h),polygon:Array.isArray(sourcePlot.polygon)?sourcePlot.polygon.map(p=>({x:n(p.x),y:n(p.y)})):null};
 const rooms=(model.rooms||[]).map((r,i)=>Object.assign({id:r.id||'r'+i,name:r.name||'Ruang '+(i+1)},rect(r)));
 const warnings=[],errors=[];
 if(!(plot.w>0&&plot.h>0))errors.push('Ukuran lahan tidak valid.');
 if(!rooms.length)errors.push('Tambahkan minimal satu ruang sebelum menyempurnakan gambar.');
 let checkedPolygon=null,plotOrigin={x:0,y:0};
 if(plot.polygon){
  const geometry=typeof window!=='undefined'?window.TukangKitPlotGeometry:null;
  if(!geometry)errors.push('Mesin geometri lahan belum tersedia; gambar dan estimasi untuk lahan poligon dihentikan.');
  else{const checked=geometry.validate(plot.polygon);if(!checked.ok)checked.errors.forEach(e=>errors.push('Batas lahan: '+e));else{checkedPolygon=checked.polygon;plotOrigin={x:checked.bounds.x,y:checked.bounds.y};}}
 }
 rooms.forEach((r,i)=>{
  if(r.x<plotOrigin.x-.001||r.y<plotOrigin.y-.001||r.w<=0||r.h<=0||r.x+r.w>plotOrigin.x+plot.w+.001||r.y+r.h>plotOrigin.y+plot.h+.001)errors.push(r.name+' berada di luar batas lahan atau ukurannya tidak valid.');
  if(checkedPolygon&& !window.TukangKitPlotGeometry.rectInside(checkedPolygon,r))errors.push(r.name+' berada di luar bentuk lahan sebenarnya atau melintasi area cekung.');
  for(let j=i+1;j<rooms.length;j++){const q=rooms[j];if(r.x<q.x+q.w-.001&&r.x+r.w>q.x+.001&&r.y<q.y+q.h-.001&&r.y+r.h>q.y+.001)errors.push(r.name+' bertumpang tindih dengan '+q.name+'.');}
 });
 if(checkedPolygon)warnings.push('Batas lahan poligon dipakai untuk memeriksa setiap ruang. Perhitungan sempadan legal, akses, drainase, dan aturan lokasi tetap memerlukan pemeriksaan terpisah.');
 const bounds=rooms.length?{x:Math.min(...rooms.map(r=>r.x)),y:Math.min(...rooms.map(r=>r.y)),right:Math.max(...rooms.map(r=>r.x+r.w)),bottom:Math.max(...rooms.map(r=>r.y+r.h))}:{x:0,y:0,right:0,bottom:0};
 const bw=Math.max(0,bounds.right-bounds.x),bh=Math.max(0,bounds.bottom-bounds.y),floorArea=rooms.reduce((s,r)=>s+r.w*r.h,0);
 const sharedWallTotal=rooms.reduce((sum,a,i)=>sum+rooms.slice(i+1).reduce((part,b)=>part+shared(a,b).len,0),0);const outerPerimeter=Math.max(0,rooms.reduce((sum,r)=>sum+2*(r.w+r.h),0)-2*sharedWallTotal),wallHeight=n(opts&&opts.wallHeight,3),floors=Math.max(1,Math.min(3,Math.round(n(opts&&opts.floors,1))));
 const sillInput=opts&&opts.windowSill,headInput=opts&&opts.windowHead;
 const sillValid=sillInput!==undefined&&sillInput!==null&&sillInput!==''&&Number.isFinite(Number(sillInput))&&Number(sillInput)>=0;
 const headValid=headInput!==undefined&&headInput!==null&&headInput!==''&&Number.isFinite(Number(headInput))&&Number(headInput)>0&&Number(headInput)<=wallHeight;
 const windowSill=sillValid?Number(sillInput):Math.min(1,Math.max(.2,wallHeight*.35));
 const windowHead=headValid?Number(headInput):Math.min(2.1,wallHeight-.1);
 const windowVerticalValid=wallHeight>.6&&windowHead-windowSill>=.5&&windowHead<=wallHeight;
 if(!windowVerticalValid)warnings.push('Bukaan jendela otomatis tidak dibuat: tinggi dinding atau jarak ambang-kepala tidak cukup. Periksa tinggi dinding dan level bukaan.');
 if((sillInput!==undefined&&sillInput!==null&&sillInput!==''&&!sillValid)||(headInput!==undefined&&headInput!==null&&headInput!==''&&!headValid))warnings.push('Input ambang/kepala jendela tidak valid; sistem memakai level kandidat yang dibatasi oleh tinggi dinding.');
 const doors=[],windows=[],connections=[];
 rooms.forEach((a,i)=>rooms.slice(i+1).forEach(b=>{const s=shared(a,b);if(s.len>=.85){const width=Math.min(.9,s.len*.8);const overlapStart=(s.side==='left'||s.side==='right')?Math.max(a.y,b.y):Math.max(a.x,b.x);const mid=overlapStart+s.len/2;const dx=s.side==='right'?a.x+a.w:s.side==='left'?a.x:s.side==='bottom'||s.side==='top'?mid:0;const dy=s.side==='bottom'?a.y+a.h:s.side==='top'?a.y:s.side==='left'||s.side==='right'?mid:0;doors.push({from:a.name,to:b.name,side:s.side,width:Number(width.toFixed(2)),wallLength:Number(s.len.toFixed(2)),x:dx,y:dy,swing:'perlu ditentukan saat gambar kerja'});connections.push({from:a.id,to:b.id,wall:s.len})}}));
 rooms.forEach(r=>{
  const exposed=exposedEdges(r,rooms);
  if(r.name.toLowerCase().includes('keluarga')||r.name.toLowerCase().includes('tamu')){
   const edge=exposed.find(e=>e.len>=.8&&((e.side==='front'&&Math.abs(e.coord-bounds.y)<.03)||(e.side==='back'&&Math.abs(e.coord-bounds.bottom)<.03)||(e.side==='left'&&Math.abs(e.coord-bounds.x)<.03)||(e.side==='right'&&Math.abs(e.coord-bounds.right)<.03)));
   if(edge){
    const width=Math.min(.9,edge.len*.8),center=(edge.start+edge.end)/2;
    const point=edge.axis==='v'?{x:edge.coord,y:center}:{x:center,y:edge.coord};
    doors.push({from:'Luar',to:r.name,side:edge.side,width:Number(width.toFixed(2)),wallLength:Number(edge.len.toFixed(2)),x:point.x,y:point.y,main:true,swing:'perlu ditentukan'});
   }
  }
  exposed.forEach(edge=>{
   const hasEntry=doors.some(d=>d.main&&d.to===r.name&&d.side===edge.side&&Math.abs(d.x-(edge.axis==='v'?edge.coord:(edge.start+edge.end)/2))<.001&&Math.abs(d.y-(edge.axis==='h'?edge.coord:(edge.start+edge.end)/2))<.001);
   if(edge.len>=.6&&!hasEntry){
    const width=Math.min(1.5,edge.len*.55),center=(edge.start+edge.end)/2;
    const point=edge.axis==='v'?{x:edge.coord,y:center}:{x:center,y:edge.coord};
    if(windowVerticalValid)windows.push({room:r.name,side:edge.side,width:Number(width.toFixed(2)),sill:Number(windowSill.toFixed(2)),head:Number(windowHead.toFixed(2)),x:point.x,y:point.y,area:Number((width*(windowHead-windowSill)).toFixed(2))});
   }
  });
 });
 const stairs=floors>1?{count:1,clearWidth:1,approxRun:3.2,approxRise:3.2,footprint:3.2,kind:'tangga lurus / L perlu dipilih',status:'lokasi dan tinggi antar-lantai wajib dikonfirmasi'}:null;
 if(floors>1)warnings.push('Tangga ditampilkan sebagai simbol dan kebutuhan ruang awal; posisi, jumlah anak tangga, bordes, tinggi riser, dan headroom belum dihitung tanpa tinggi lantai.');
 if(!doors.length)warnings.push('Belum ada hubungan ruang yang cukup panjang untuk kandidat pintu otomatis. Tambahkan ruang yang saling berbatasan atau tentukan pintu manual.');
 if(!windows.length)warnings.push('Belum ada jendela kandidat pada sisi dinding ruang yang terbuka; periksa kebutuhan bukaan ke halaman atau void.');
 warnings.push('Pintu dan jendela adalah kandidat otomatis dari geometri ruang. Arah ayun, kusen, ventilasi, privasi, dan ukuran final perlu disunting.');
 const wallOuter=outerPerimeter*wallHeight,partitionLength=connections.reduce((s,c)=>s+c.wall,0),wallPartition=partitionLength*wallHeight;
 const doorHeightInput=opts&&opts.doorHeight,doorHeightValid=doorHeightInput!==undefined&&doorHeightInput!==null&&doorHeightInput!==''&&Number.isFinite(Number(doorHeightInput))&&Number(doorHeightInput)>0&&Number(doorHeightInput)<=wallHeight;
 const assumedDoorHeight=doorHeightValid?Number(doorHeightInput):Math.min(2.1,Math.max(.1,wallHeight-.1));
 const openingAssumptions={doorHeightM:assumedDoorHeight,doorHeightSource:doorHeightValid?'user-input':'assumed-for-preliminary-quantity',windowDimensionsSource:(sillValid||headValid)?'user-input-or-wall-limited-candidate':'wall-limited-candidate',windowSillM:windowSill,windowHeadM:windowHead,windowLevelsValid:windowVerticalValid};
 const doorOpeningArea=doors.reduce((sum,d)=>sum+d.width*(d.height!==undefined&&d.height!==null&&d.height!==''&&Number.isFinite(Number(d.height))?Number(d.height):assumedDoorHeight),0);
 const windowOpeningArea=windows.reduce((sum,w)=>{const clear=Number(w.head)-Number(w.sill);return sum+w.width*(Number.isFinite(clear)&&clear>0?clear:(Number(w.area)||0)/Math.max(.001,Number(w.width)||1));},0);
 const openingArea=doorOpeningArea+windowOpeningArea;
 const grossWall=wallOuter+wallPartition,netWall=Math.max(0,grossWall-openingArea);
 const roomQuantities=rooms.map((r,i)=>{
  const exposedLength=exposedEdges(r,rooms).reduce((sum,e)=>sum+e.len,0);
  const sharedLength=connections.filter(c=>c.from===r.id||c.to===r.id).reduce((sum,c)=>sum+c.wall,0);
  const grossArea=(exposedLength+sharedLength/2)*wallHeight;
  const roomDoors=doors.filter(d=>d.to===r.name||d.from===r.name);
  const doorArea=roomDoors.reduce((sum,d)=>sum+(d.main?1:.5)*d.width*(d.height!==undefined&&d.height!==null&&d.height!==''&&Number.isFinite(Number(d.height))?Number(d.height):assumedDoorHeight),0);
  const roomWindows=windows.filter(w=>w.room===r.name);
  const windowArea=roomWindows.reduce((sum,w)=>sum+w.width*(w.head-w.sill),0);
  const openingNet=doorArea+windowArea;
  return {id:'R'+(i+1),name:r.name,areaM2:Number((r.w*r.h).toFixed(2)),exposedWallLengthM:Number(exposedLength.toFixed(2)),sharedPartitionLengthAllocatedM:Number((sharedLength/2).toFixed(2)),grossWallAreaM2:Number(grossArea.toFixed(3)),doorOpeningAreaM2:Number(doorArea.toFixed(3)),windowOpeningAreaM2:Number(windowArea.toFixed(3)),netWallAreaM2:Number(Math.max(0,grossArea-openingNet).toFixed(3)),brickApproxUnits:Math.ceil(Math.max(0,grossArea-openingNet)*70),hebelApproxUnits:Math.ceil(Math.max(0,grossArea-openingNet)*8.33),plasterBothSidesM2:Number((Math.max(0,grossArea-openingNet)*2).toFixed(3))};
 });
 const roomWallNetTotal=roomQuantities.reduce((sum,r)=>sum+r.netWallAreaM2,0);
 if(!doorHeightValid)warnings.push('Pengurangan luas dinding memakai tinggi pintu asumsi '+assumedDoorHeight.toFixed(2)+' m untuk estimasi awal saja; ukur tinggi aktual dan perbarui sebelum pembelian material.');
 if(doorHeightInput!==undefined&&doorHeightInput!==null&&doorHeightInput!==''&&!doorHeightValid)warnings.push('Input tinggi pintu tidak valid atau melebihi tinggi dinding; estimasi sementara kembali memakai asumsi '+assumedDoorHeight.toFixed(2)+' m.');
 const buildingFootprint=floorArea,roofArea=buildingFootprint*1.15,slabArea=floorArea*floors;
 const reserve=Math.max(0,Math.min(30,n(opts&&opts.reserve,10)))/100;
 const soilType=String(opts&&opts.soilType||'unknown'),terrain=String(opts&&opts.terrain||'flat'),water=String(opts&&opts.water||'unknown');
 const hardDepthRaw=opts&&opts.hardDepth,hardDepth=hardDepthRaw!==''&&hardDepthRaw!=null&&Number.isFinite(Number(hardDepthRaw))&&Number(hardDepthRaw)>=0?Number(hardDepthRaw):null;
 const sondirRaw=opts&&opts.sondir,sondir=sondirRaw!==''&&sondirRaw!=null&&Number.isFinite(Number(sondirRaw))&&Number(sondirRaw)>0?Number(sondirRaw):null;
 const soilLabels={dense:'Tanah keras / padat',medium:'Tanah sedang',soft:'Tanah lunak',fill:'Tanah bekas urugan',sand:'Tanah berpasir',clay:'Tanah lempung',unknown:'Belum diketahui'};
 const soilRisks={dense:'Risiko awal relatif lebih rendah, tetapi daya dukung tetap harus dibuktikan di lapangan.',medium:'Perlu pemeriksaan kepadatan dan kondisi lapisan tanah sebelum menetapkan pondasi.',soft:'Risiko penurunan tanah lebih tinggi; investigasi geoteknik dan desain pondasi wajib dilakukan.',fill:'Urugan dapat tidak seragam dan mudah mengalami penurunan; pastikan ketebalan, umur, dan pemadatannya.',sand:'Periksa kepadatan, potensi erosi/piping, dan muka air tanah; jangan menganggap semua pasir stabil.',clay:'Periksa konsistensi, perubahan kadar air, dan potensi kembang-susut/penurunan.',unknown:'Kondisi belum diketahui; jangan menetapkan dimensi pondasi atau biaya struktur dari asumsi.'};
 const soilNeedsReview=['soft','fill','clay'].includes(soilType)||water==='often'||terrain==='sloped'||soilType==='unknown';
 const soilAssessment={type:soilType,label:soilLabels[soilType]||soilLabels.unknown,terrain,water,hardDepth,sondir,initialRisk:soilNeedsReview?'Perlu pemeriksaan lanjutan':'Belum dapat dipastikan tanpa investigasi',riskNote:soilRisks[soilType]||soilRisks.unknown,foundationStatus:'Belum dihitung: data ini hanya penyaringan awal, bukan pengganti penyelidikan tanah dan desain struktur.',recommendations:[]};
 if(terrain==='sloped')soilAssessment.recommendations.push('Ukur beda elevasi, stabilitas lereng, kebutuhan retaining wall, dan arah drainase.');
 if(water==='often')soilAssessment.recommendations.push('Periksa muka air tanah, riwayat banjir, drainase, dan kebutuhan dewatering.');
 if(['soft','fill','clay'].includes(soilType))soilAssessment.recommendations.push('Pertimbangkan sondir/bor tanah dan evaluasi penurunan oleh tenaga geoteknik sebelum memilih pondasi.');
 if(hardDepth!==null)soilAssessment.recommendations.push('Kedalaman lapisan keras yang diinput ('+hardDepth+' m) adalah informasi pengguna dan perlu diverifikasi di beberapa titik.');
 if(sondir!==null)soilAssessment.recommendations.push('Nilai sondir '+sondir+' kg/cm² dicatat sebagai masukan; interpretasi profil dan kapasitas izin tetap perlu ahli geoteknik.');
 if(!soilAssessment.recommendations.length)soilAssessment.recommendations.push('Lakukan pemeriksaan visual dan konfirmasi kondisi tanah setempat sebelum pekerjaan pondasi.');
 const materialRows=[
  {stage:'Struktur awal',name:'Luas ruang terpetakan',unit:'m²',base:buildingFootprint,formula:'Jumlah luas ruang pada denah; belum termasuk teras, koridor/ruang penghubung yang belum digambar',reserve:0,confidence:'geometri'},
  {stage:'Dinding',name:'Bata merah (perkiraan)',unit:'buah',base:roomQuantities.reduce((sum,r)=>sum+r.brickApproxUnits,0),formula:'Luas dinding bersih setelah pengurangan bukaan; tinggi pintu '+assumedDoorHeight.toFixed(2)+' m adalah asumsi estimasi bila belum diinput; sesuaikan ukuran bata dan spesi',reserve,confidence:'perkiraan'},
  {stage:'Dinding',name:'Hebel 60×20 cm (alternatif)',unit:'buah',base:roomQuantities.reduce((sum,r)=>sum+r.hebelApproxUnits,0),formula:'Luas dinding bersih setelah pengurangan bukaan; tinggi pintu '+assumedDoorHeight.toFixed(2)+' m adalah asumsi estimasi bila belum diinput; tidak dijumlahkan dengan bata merah',reserve,confidence:'perkiraan'},
  {stage:'Dinding',name:'Plester + acian dua sisi',unit:'m²',base:roomQuantities.reduce((sum,r)=>sum+r.plasterBothSidesM2,0),formula:'Luas dinding bersih setelah pengurangan bukaan × 2 sisi; tinggi pintu asumsi '+assumedDoorHeight.toFixed(2)+' m bila belum diinput',reserve,confidence:'perkiraan'},
  {stage:'Lantai',name:'Penutup lantai',unit:'m²',base:slabArea,formula:'Jumlah luas ruang × jumlah lantai',reserve,confidence:'geometri'},
  {stage:'Plafon',name:'Plafon',unit:'m²',base:slabArea,formula:'Jumlah luas ruang × jumlah lantai',reserve,confidence:'geometri'},
  {stage:'Atap',name:'Penutup atap',unit:'m²',base:roofArea,formula:'Jumlah luas ruang terpetakan × faktor awal 1,15; bentuk, overstek, kemiringan, dan bidang penghubung belum dihitung',reserve,confidence:'perkiraan'},
  {stage:'Bukaan',name:'Pintu kandidat',unit:'unit',base:doors.length,formula:'Dari hubungan ruang yang berbatasan',reserve:0,confidence:'kandidat'},
  {stage:'Bukaan',name:'Jendela kandidat',unit:'unit',base:windows.length,formula:'Dari sisi ruang pada batas tapak',reserve:0,confidence:'kandidat'},
  {stage:'Tangga',name:'Tangga',unit:'unit',base:stairs?1:0,formula:'Hanya jika jumlah lantai lebih dari satu; detail wajib dirancang',reserve:0,confidence:'konsep'}
 ].map(r=>Object.assign(r,{purchase:Math.ceil(r.base*(1+r.reserve)*100)/100}));
 const stages=[
  {id:'site',name:'01 · Persiapan lahan',work:'Pembersihan, pengukuran, bouwplank, elevasi, dan pematokan sumbu bangunan.',drawing:'site'},
  {id:'foundation',name:'02 · Pondasi',work:'Galian, lantai kerja, pondasi batu kali atau footplat sesuai kondisi tanah, urugan dan pemadatan.',drawing:'foundation'},
  {id:'tiebeam',name:'03 · Sloof dan balok pengikat',work:'Bekisting, tulangan, pengecoran sloof dan pengikat pondasi.',drawing:'tiebeam'},
  {id:'frame',name:'04 · Kolom dan balok',work:'Kolom, balok, ring balok, sambungan dan struktur lantai atas bila ada.',drawing:'frame'},
  {id:'masonry',name:'05 · Dinding dan partisi',work:'Pasangan bata merah atau hebel, bukaan pintu/jendela, plester dan acian.',drawing:'masonry'},
  {id:'openings',name:'06 · Pintu, jendela dan tangga',work:'Kusen, daun pintu, jendela, ventilasi, tangga dan pengaman.',drawing:'openings'},
  {id:'utilities',name:'07 · Instalasi awal',work:'Jalur listrik, air bersih, air kotor, drainase dan titik peralatan sebelum ditutup.',drawing:'utilities'},
  {id:'floor',name:'08 · Lantai dan finishing',work:'Urugan lantai, lapisan dasar, waterproofing area basah, keramik dan finishing.',drawing:'floor'},
  {id:'ceiling',name:'09 · Plafon',work:'Rangka plafon, penutup, akses inspeksi dan finishing.',drawing:'ceiling'},
  {id:'roof',name:'10 · Rangka dan penutup atap',work:'Kuda-kuda/rangka, gording, reng, penutup atap, talang dan overstek.',drawing:'roof'}
 ];
 const structuralTakeoff=typeof window!=='undefined'&&window.TukangKitStructuralQuantityTakeoff?window.TukangKitStructuralQuantityTakeoff.calculate(opts&&opts.structuralSchedule||{}):null;
 const structural=[{name:'Dimensi pondasi',status:'Belum dihitung',why:'Perlu data sondir/jenis tanah, daya dukung, kedalaman tanah keras, beban dan jumlah lantai.'},{name:'Tulangan, sloof, kolom, balok',status:'Belum dihitung',why:'Perlu desain struktur, mutu beton/baja, bentang, beban, dan pemeriksaan insinyur.'},{name:'Volume beton dan bekisting',status:structuralTakeoff&&structuralTakeoff.status==='calculated'?'Hitungan awal tersedia':'Menunggu dimensi terverifikasi',why:structuralTakeoff&&structuralTakeoff.status==='calculated'?'Volume dihitung dari jadwal dimensi yang dimasukkan; wajib dicocokkan dengan gambar struktur disetujui.':'Masukkan jumlah dan dimensi dari gambar struktur yang disetujui; denah arsitektur tidak cukup untuk menentukan ukuran.'}];
 const constructionWorkflow=typeof window!=='undefined'&&window.TukangKitConstructionWorkflow?window.TukangKitConstructionWorkflow.create():null; return {workflow:constructionWorkflow,structuralTakeoff,plot,floors,wallHeight,reserve:reserve*100,soilAssessment,bounds:{x:bounds.x,y:bounds.y,w:bw,h:bh},floorArea,buildingFootprint,outerPerimeter,grossWallArea:grossWall,openingArea,openingAssumptions,wallArea:netWall,roomQuantities,roomWallNetTotal,doors,windows,stairs,connections,stages,materialRows,structural,warnings,errors};
}
function svg(model,pkg,stage){
 const W=Math.max(1,pkg.plot.w),H=Math.max(1,pkg.plot.h),rooms=model.rooms||[],b=pkg.bounds;
 const pad=86,top=76,bottom=112,usableW=900,usableH=650,scale=Math.min(usableW/W,usableH/H),sw=W*scale,sh=H*scale;
 const ox=pad+(usableW-sw)/2,oy=top+(usableH-sh)/2;
 const px0=pkg.plot.polygon&&pkg.plot.polygon.length?Math.min(...pkg.plot.polygon.map(p=>p.x)):0,py0=pkg.plot.polygon&&pkg.plot.polygon.length?Math.min(...pkg.plot.polygon.map(p=>p.y)):0;
 const X=v=>ox+(v-px0)*scale,Y=v=>oy+(v-py0)*scale,out=[];
 const parcelPath=pkg.plot.polygon&&pkg.plot.polygon.length>=3?'M'+pkg.plot.polygon.map(p=>X(p.x)+','+Y(p.y)).join(' L')+' Z':null;
 const line=(x1,y1,x2,y2,stroke,width,dash)=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+stroke+'" stroke-width="'+width+'"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';
 const txt=(x,y,t,size,anchor,weight,fill)=>'<text x="'+x+'" y="'+y+'" font-family="Arial,sans-serif" font-size="'+size+'" text-anchor="'+(anchor||'start')+'" font-weight="'+(weight||'normal')+'" fill="'+(fill||'#202820')+'">'+esc(t)+'</text>';
 const dimH=(x1,x2,y,label)=>{const yy=y<oy?y:y;return line(x1,yy,x2,yy,'#384d40',1,'')+line(x1,yy-7,x1,yy+7,'#384d40',1,'')+line(x2,yy-7,x2,yy+7,'#384d40',1,'')+txt((x1+x2)/2,yy-6,label,12,'middle','bold','#26392d')};
 const dimV=(y1,y2,x,label)=>line(x,y1,x,y2,'#384d40',1,'')+line(x-7,y1,x+7,y1,'#384d40',1,'')+line(x-7,y2,x+7,y2,'#384d40',1,'')+txt(x-8,(y1+y2)/2,label,12,'middle','bold','#26392d');
 const polygonDimensions=poly=>{
  if(!Array.isArray(poly)||poly.length<3)return '';
  let twiceArea=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];twiceArea+=a.x*b.y-b.x*a.y;}
  const orientation=twiceArea>=0?1:-1,parts=[];
  poly.forEach((p,i)=>{
   const q=poly[(i+1)%poly.length],x1=X(p.x),y1=Y(p.y),x2=X(q.x),y2=Y(q.y),dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy);
   if(len<1)return;
   const nx=orientation>0?dy/len:-dy/len,ny=orientation>0?-dx/len:dx/len,offset=25,worldLength=Math.hypot(q.x-p.x,q.y-p.y);
   const ax=x1+nx*offset,ay=y1+ny*offset,bx=x2+nx*offset,by=y2+ny*offset;
   parts.push(line(x1+nx*4,y1+ny*4,ax,ay,'#526457',1,''));
   parts.push(line(x2+nx*4,y2+ny*4,bx,by,'#526457',1,''));
   parts.push(line(ax,ay,bx,by,'#384d40',1,''));
   parts.push(line(ax-nx*5,ay-ny*5,ax+nx*5,ay+ny*5,'#384d40',1,''));
   parts.push(line(bx-nx*5,by-ny*5,bx+nx*5,by+ny*5,'#384d40',1,''));
   parts.push(txt((ax+bx)/2+nx*10,(ay+by)/2+ny*10,'S'+(i+1)+' · '+worldLength.toFixed(2)+' m',11,'middle','bold','#26392d'));
  });
  return parts.join('');
 };
 const title=stage.name||'Gambar kerja';
 out.push('<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="900" viewBox="0 0 1100 900"><rect width="1100" height="900" fill="#fff"/>');
 out.push(txt(64,42,'TUKANGKIT · '+title.toUpperCase(),22,'start','bold','#172c20'));
 out.push(txt(64,62,'MODEL: '+W.toFixed(2)+' × '+H.toFixed(2)+' m  |  SATUAN: METER  |  SKALA GRAFIS: 1:'+Math.max(1,Math.round(1000/scale)),12,'start','normal','#536257'));
 out.push(parcelPath?'<path d="'+parcelPath+'" fill="#fff" stroke="#263a2d" stroke-width="2"/>':'<rect x="'+ox+'" y="'+oy+'" width="'+sw+'" height="'+sh+'" fill="#fff" stroke="#263a2d" stroke-width="2"/>');
 // Sheet-specific geometry
 if(stage.drawing==='site'){
  out.push(parcelPath?'<path d="'+parcelPath+'" fill="#f7f8f3" stroke="#263a2d" stroke-width="4"/>':'<rect x="'+X(0)+'" y="'+Y(0)+'" width="'+(W*scale)+'" height="'+(H*scale)+'" fill="#f7f8f3" stroke="#263a2d" stroke-width="4"/>');
  out.push(txt(ox+sw/2,oy+sh/2,'BATAS LAHAN',16,'middle','bold','#718074'));
  if(parcelPath)out.push(polygonDimensions(pkg.plot.polygon));else{out.push(dimH(X(0),X(W),oy-26,W.toFixed(2)+' m'));out.push(dimV(Y(0),Y(H),ox-30,H.toFixed(2)+' m'));}
 }else{
  rooms.forEach(r=>{
   const x=X(r.x),y=Y(r.y),w=r.w*scale,h=r.h*scale;
   if(stage.drawing==='foundation'){
    out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#faf8f1" stroke="#9b7654" stroke-width="2" stroke-dasharray="8 5"/>');
   }else if(stage.drawing==='tiebeam'){
    out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="none" stroke="#a45d37" stroke-width="7"/>');
   }else if(stage.drawing==='frame'){
    out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="none" stroke="#657b6c" stroke-width="2"/>');
   }else if(stage.drawing==='roof'){
    // Show only mapped room footprints; never imply a roof spans empty gaps in an irregular plan.
    out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#fbf6ee" stroke="#a04f31" stroke-width="3" stroke-dasharray="8 5"/>');
    out.push(txt(x+w/2,y+h/2,'BIDANG ACUAN '+(rooms.indexOf(r)+1),Math.max(10,Math.min(13,w/18)),'middle','bold','#8b492f'));
   }else{
    out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#fff" stroke="#263a2d" stroke-width="4"/>');
   }
   if(['masonry','openings','utilities','floor','ceiling'].includes(stage.drawing)){
    const roomId='R'+(rooms.indexOf(r)+1);
    const roomArea=r.w*r.h;
    out.push(txt(x+w/2,y+h/2-19,roomId+' · '+r.name,Math.max(10,Math.min(14,w/18)), 'middle','bold','#263a2d'));
    out.push(txt(x+w/2,y+h/2+1,'BERSIH: '+r.w.toFixed(2)+' × '+r.h.toFixed(2)+' m',Math.max(9,Math.min(12,w/22)),'middle','bold','#536257'));
    out.push(txt(x+w/2,y+h/2+18,'LUAS: '+roomArea.toFixed(2)+' m²',Math.max(9,Math.min(11,w/24)),'middle','normal','#536257'));
   }
  });
  if(['foundation','tiebeam','frame'].includes(stage.drawing)){
   // Axes are derived from existing room-wall coordinates, not invented structural dimensions.
   const xs=[...new Set(rooms.flatMap(r=>[r.x,r.x+r.w]).map(v=>Number(v.toFixed(3))))].sort((a,b)=>a-b);
   const ys=[...new Set(rooms.flatMap(r=>[r.y,r.y+r.h]).map(v=>Number(v.toFixed(3))))].sort((a,b)=>a-b);
   xs.forEach((v,i)=>{out.push(line(X(v),oy-18,X(v),oy+sh+18,'#7c8b80',1,'5 5'));out.push('<circle cx="'+X(v)+'" cy="'+(oy-34)+'" r="13" fill="#fff" stroke="#506657"/>'+txt(X(v),oy-30,String.fromCharCode(65+i),12,'middle','bold','#304638'));});
   ys.forEach((v,i)=>{out.push(line(ox-18,Y(v),ox+sw+18,Y(v),'#7c8b80',1,'5 5'));out.push('<circle cx="'+(ox-34)+'" cy="'+Y(v)+'" r="13" fill="#fff" stroke="#506657"/>'+txt(ox-34,Y(v)+4,String(i+1),12,'middle','bold','#304638'));});
   xs.forEach((v,i)=>{if(i<xs.length-1)out.push(dimH(X(v),X(xs[i+1]),oy+sh+34,(xs[i+1]-v).toFixed(2)+' m'));});
   ys.forEach((v,i)=>{if(i<ys.length-1)out.push(dimV(Y(v),Y(ys[i+1]),ox+sw+36,(ys[i+1]-v).toFixed(2)+' m'));});
   if(stage.drawing==='foundation'){
    // Reference points only; actual footing type, size, depth and reinforcement require structural design.
    const nodes=[];
    rooms.forEach(r=>[[r.x,r.y],[r.x+r.w,r.y],[r.x,r.y+r.h],[r.x+r.w,r.y+r.h]].forEach(p=>{const k=p[0].toFixed(3)+','+p[1].toFixed(3);if(!nodes.some(n=>n.k===k))nodes.push({k,x:p[0],y:p[1]});}));
    nodes.forEach((p,i)=>{out.push('<circle cx="'+X(p.x)+'" cy="'+Y(p.y)+'" r="7" fill="#fff" stroke="#b54e2e" stroke-width="3"/>');out.push(txt(X(p.x)+10,Y(p.y)-9,'T'+(i+1),10,'start','bold','#9c3e25'));});
   }
   if(stage.drawing==='tiebeam')out.push(txt(ox+sw/2,oy+sh/2,'JALUR SLOOF / BALOK PENGIKAT — GEOMETRI ACUAN',14,'middle','bold','#9b4f2e'));
   if(stage.drawing==='frame')out.push(txt(ox+sw/2,oy+sh/2,'Sumbu ruang sebagai acuan koordinasi struktur',14,'middle','bold','#536b5b'));
  }
  if(stage.drawing==='masonry'||stage.drawing==='openings'){
   // Opening marks are candidates only. Their tags link to the opening schedule in the package data.
   (pkg.doors||[]).forEach((d,i)=>{
    const review=pkg.architecture&&pkg.architecture.doorReview?pkg.architecture.doorReview[i]:null;
    const passed=review?(review.positionValid&&review.withinWall&&(review.main?review.externalSource&&review.exteriorWallValid:review.connectsRooms)):null;
    const color=passed===false?'#bd7629':'#246a9a',xx=X(d.x),yy=Y(d.y),rr=Math.max(12,Math.min(30,d.width*scale/2)),vertical=d.side==='left'||d.side==='right';
    if(vertical){out.push(line(xx,yy-rr,xx,yy+rr,'#fff',9,''));out.push(line(xx,yy-rr,xx,yy+rr,color,2,'5 3'));}
    else{out.push(line(xx-rr,yy,xx+rr,yy,'#fff',9,''));out.push(line(xx-rr,yy,xx+rr,yy,color,2,'5 3'));}
    out.push(txt(xx+rr+5,yy-7,'P'+(i+1)+(passed===false?' !':'')+' '+Number(d.width).toFixed(2)+' m',11,'start','bold',color));
   });
   (pkg.windows||[]).forEach((w,i)=>{
    const review=pkg.architecture&&pkg.architecture.windowReview?pkg.architecture.windowReview[i]:null;
    const passed=review?(review.positionValid&&review.withinWall&&review.exteriorWallValid&&review.verticalDimensionsValid===true):null;
    const color=passed===false?'#bd7629':'#1686a4',xx=X(w.x),yy=Y(w.y),rr=Math.max(14,Math.min(34,w.width*scale/2));
    if(w.side==='left'||w.side==='right'){
     out.push(line(xx,yy-rr,xx,yy+rr,'#fff',9,''));
     out.push(line(xx-3,yy-rr,xx-3,yy+rr,color,2,''));
     out.push(line(xx+3,yy-rr,xx+3,yy+rr,color,2,''));
    }else{
     out.push(line(xx-rr,yy,xx+rr,yy,'#fff',9,''));
     out.push(line(xx-rr,yy-3,xx+rr,yy-3,color,2,''));
     out.push(line(xx-rr,yy+3,xx+rr,yy+3,color,2,''));
    }
    out.push(txt(xx+rr+5,yy+15,'J'+(i+1)+(passed===false?' !':'')+' '+Number(w.width).toFixed(2)+' m',11,'start','bold',color));
   });
  }
  if(stage.drawing==='roof'){
   out.push(txt(ox+sw/2,oy+sh+52,'BIDANG ACUAN ATAP BERDASARKAN RUANG TERPETAKAN',13,'middle','bold','#8b492f'));
  }
  if(!parcelPath){out.push(dimH(X(0),X(W),oy-26,W.toFixed(2)+' m'));out.push(dimV(Y(0),Y(H),ox-30,H.toFixed(2)+' m'));}
 }
 // Technical note block: no unverified structural values are fabricated.
 const notes={
  site:'Acuan batas lahan dan posisi ruang. Verifikasi ukuran lapangan dan elevasi.',
  foundation:'Titik T = acuan koordinasi dari sudut/pertemuan dinding, BUKAN ukuran atau keputusan pondasi. Jenis, dimensi, tebal, kedalaman, tulangan dan elevasi pondasi menunggu data tanah serta desain struktur.',
  tiebeam:'Jalur garis menunjukkan geometri koordinasi sloof. Dimensi penampang, elevasi, mutu beton dan tulangan belum ditentukan.',
  frame:'Sumbu ruang untuk koordinasi kolom/balok. Posisi dan ukuran elemen struktur wajib ditetapkan melalui analisis beban dan desain struktur.',
  masonry:'ID ruang, ukuran bersih, luas dan tanda P/J dicantumkan. Pintu/jendela masih kandidat; periksa ukuran bukaan, posisi, ayun, ketebalan dinding dan kondisi lapangan.',
  openings:'P = kandidat pintu beserta lebar awal; J = kandidat jendela beserta lebar awal. Verifikasi ukuran final, arah ayun, elevasi ambang, ventilasi dan detail kusen.',
  utilities:'Acuan koordinasi jalur instalasi. Rute pipa/kabel dan ukuran belum dirancang.',
  floor:'Acuan bidang lantai dari geometri ruang. Elevasi, kemiringan area basah dan detail waterproofing belum dirancang.',
  ceiling:'Acuan bidang plafon. Elevasi, rangka dan akses servis belum dirancang.',
  roof:'Garis putus-putus menunjukkan jejak ruang yang menjadi acuan luas awal, bukan bentuk bidang atau rangka atap. Bentuk, jurai, bubungan, overstek, kemiringan, sambungan dan drainase atap belum dihitung.'
 };
 const note=notes[stage.drawing]||'Gambar konsep untuk koordinasi awal.';
 out.push('<rect x="64" y="770" width="972" height="74" fill="#f5f6f2" stroke="#87958a"/>');
 out.push(txt(78,792,'CATATAN GAMBAR',12,'start','bold','#263a2d'));
 out.push(txt(78,814,note,11,'start','normal','#3f4c42'));
 out.push('<rect x="64" y="858" width="972" height="1" fill="#263a2d"/>');
 out.push(txt(64,880,'TUKANGKIT · GAMBAR KONSEP TERUKUR — BUKAN DOKUMEN STRUKTUR SIAP BANGUN',11,'start','bold','#263a2d'));
 out.push(txt(1036,880,'LEMBAR '+String(stage.id||'').toUpperCase(),11,'end','bold','#263a2d'));
 out.push('</svg>');return out.join('');
}
function detailSvg(kind,pkg){
 const head=kind==='foundation-detail'?'DETAIL POTONGAN PONDASI & STEK KOLOM':kind==='column-detail'?'DETAIL PENULANGAN KOLOM (SKEMA)': 'DETAIL HUBUNGAN KOLOM – SLOOF (SKEMA)';
 const out=['<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="900" viewBox="0 0 1100 900"><rect width="1100" height="900" fill="#fff"/>'];
 const t=(x,y,s,z)=>'<text x="'+x+'" y="'+y+'" font-family="Arial,sans-serif" font-size="'+z+'" fill="#26382d">'+esc(s)+'</text>';
 const ln=(x1,y1,x2,y2,col,w,d)=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+col+'" stroke-width="'+w+'"'+(d?' stroke-dasharray="'+d+'"':'')+'/>';
 out.push(t(64,42,'TUKANGKIT · '+head,22));
 if(kind==='foundation-detail'){
  out.push(ln(120,270,710,270,'#435849',3));
  out.push('<path d="M 300 270 L 300 500 L 600 500 L 600 270" fill="#eee9dc" stroke="#806b53" stroke-width="3"/>');
  out.push('<rect x="340" y="455" width="220" height="35" fill="#c9c9c2" stroke="#555" stroke-width="2"/>');
  out.push('<path d="M 350 455 L 380 405 L 520 405 L 550 455 Z" fill="#b8b8b2" stroke="#444" stroke-width="3"/>');
  out.push('<rect x="405" y="330" width="90" height="75" fill="#c6c6bf" stroke="#444" stroke-width="3"/>');
  out.push('<rect x="425" y="150" width="50" height="180" fill="#c6c6bf" stroke="#444" stroke-width="3"/>');
  [435,450,465].forEach(x=>out.push(ln(x,145,x,420,'#a33f2c',3)));
  out.push(ln(300,270,600,270,'#283d30',2,'8 5'));
  out.push(t(730,185,'KOLOM / STEK TULANGAN',15));out.push(ln(490,220,710,180,'#536b5b',2));
  out.push(t(730,280,'MUKA TANAH / ±0.00',15));out.push(ln(600,270,710,275,'#536b5b',2));
  out.push(t(730,425,'TELAPAK / PONDASI',15));out.push(ln(550,430,710,420,'#536b5b',2));
  out.push(t(730,480,'LANTAI KERJA',15));out.push(ln(560,470,710,475,'#536b5b',2));
  out.push(t(130,535,'Kedalaman galian: BELUM DITENTUKAN',16));
  out.push(t(130,565,'Ukuran / tebal telapak: BELUM DITENTUKAN',16));
  out.push(t(130,595,'Ukuran pedestal & kolom: BELUM DITENTUKAN',16));
  out.push(t(130,625,'Diameter / jumlah / jarak tulangan: BELUM DITENTUKAN',16));
 }else if(kind==='column-detail'){
  out.push('<rect x="250" y="150" width="220" height="430" fill="#f0eee7" stroke="#3d4d42" stroke-width="3"/>');
  [280,440].forEach(x=>out.push(ln(x,165,x,565,'#a13f2d',5)));
  [310,350,390,430].forEach(y=>out.push('<rect x="270" y="'+y+'" width="180" height="10" fill="none" stroke="#315b77" stroke-width="3"/>'));
  out.push('<rect x="610" y="180" width="180" height="180" fill="#f0eee7" stroke="#3d4d42" stroke-width="3"/>');
  [[635,205],[765,205],[635,335],[765,335]].forEach(p=>out.push('<circle cx="'+p[0]+'" cy="'+p[1]+'" r="8" fill="#a13f2d"/>'));
  out.push('<rect x="630" y="200" width="140" height="140" fill="none" stroke="#315b77" stroke-width="5"/>');
  out.push(t(250,620,'Dimensi kolom: BELUM DITENTUKAN',17));
  out.push(t(250,650,'Jumlah / diameter tulangan pokok: BELUM DITENTUKAN',17));
  out.push(t(250,680,'Diameter / jarak sengkang dan selimut: BELUM DITENTUKAN',17));
  out.push(t(610,390,'POTONGAN SKEMATIK',14));
 }else{
  out.push('<rect x="420" y="150" width="100" height="430" fill="#d0d0c9" stroke="#3d4d42" stroke-width="3"/>');
  out.push('<rect x="180" y="390" width="580" height="110" fill="#d0d0c9" stroke="#3d4d42" stroke-width="3"/>');
  [440,470,500].forEach(x=>out.push(ln(x,130,x,560,'#a13f2d',4)));
  [410,440,470].forEach(y=>out.push(ln(200,y,740,y,'#315b77',3)));
  out.push(t(180,620,'Dimensi sloof dan kolom: BELUM DITENTUKAN',17));
  out.push(t(180,650,'Tulangan, kait, panjang penyaluran dan sambungan: BELUM DITENTUKAN',17));
 }
 out.push('<rect x="64" y="750" width="972" height="95" fill="#fff7e8" stroke="#a36a35"/>');
 out.push(t(82,780,'PERINGATAN TEKNIS',15));
 out.push(t(82,808,'Ilustrasi ini hanya menunjukkan elemen dan hubungan geometrinya. Bukan detail untuk langsung dibangun.',14));
 out.push(t(82,830,'Semua dimensi, mutu bahan, kedalaman dan tulangan harus ditentukan dari data proyek serta desain struktur.',14));
 out.push(t(64,880,'TUKANGKIT · SKEMA DETAIL — WAJIB DISESUAIKAN DENGAN PERHITUNGAN STRUKTUR',12));
 out.push('</svg>');return out.join('');
}
function roomSheetSvg(model,pkg,room,index){
 const W=1100,H=900,wallH=pkg.wallHeight||3,scale=90;
 const id='R'+(index+1),rw=Number(room.w)||0,rh=Number(room.h)||0;
 const escText=esc;
 const t=(x,y,s,z,anchor)=>'<text x="'+x+'" y="'+y+'" font-family="Arial,sans-serif" font-size="'+z+'" text-anchor="'+(anchor||'start')+'" fill="#26382d">'+escText(s)+'</text>';
 const ln=(x1,y1,x2,y2,col,w,d)=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+col+'" stroke-width="'+w+'"'+(d?' stroke-dasharray="'+d+'"':'')+'/>';
 const rect=(x,y,w,h,fill,stroke,sw)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
 const out=['<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="900" viewBox="0 0 1100 900"><rect width="1100" height="900" fill="#fff"/>'];
 out.push(t(55,45,'TUKANGKIT · LEMBAR RUANG '+id,23));
 out.push(t(55,72,room.name+' | Ukuran bersih '+rw.toFixed(2)+' × '+rh.toFixed(2)+' m | Luas '+(rw*rh).toFixed(2)+' m²',14));
 out.push(t(55,112,'A · DENAH RUANG / TAMPAK ATAS',16));
 const px=100,py=145,pw=Math.max(120,rw*scale),ph=Math.max(100,rh*scale);
 out.push(rect(px,py,pw,ph,'#fff','#263a2d',5));
 out.push(t(px+pw/2,py+ph/2-8,id+' · '+room.name,15,'middle'));
 out.push(t(px+pw/2,py+ph/2+16,rw.toFixed(2)+' × '+rh.toFixed(2)+' m',13,'middle'));
 out.push(t(px+pw/2,py+ph+24,'SISI DEPAN / ACUAN',11,'middle'));
 out.push(t(55,py+ph+55,'B · TAMPAK DEPAN (SISI LUAR)',16));
 const ex=100,ey=py+ph+85,ew=Math.max(220,rw*scale),eh=160;
 out.push(rect(ex,ey,ew,eh,'#fff','#263a2d',4));
 out.push(ln(ex,ey+eh,ex+ew,ey+eh,'#263a2d',3));
 out.push(t(ex+ew+22,ey+24,'Lebar: '+rw.toFixed(2)+' m',12));
 out.push(t(ex+ew+22,ey+46,'Tinggi dinding input: '+wallH.toFixed(2)+' m',12));
 out.push(t(ex+ew+22,ey+68,'Bukaan: belum diposisikan',11));
 out.push(t(55,ey+eh+42,'C · TAMPAK DEPAN DARI DALAM',16));
 const ix=100,iy=ey+eh+70,iw=ew,ih=110;
 out.push(rect(ix,iy,iw,ih,'#fff','#536b5b',4));
 out.push(t(ix+iw/2,iy+ih/2+5,'Sisi dalam · geometri mengikuti sisi luar',13,'middle'));
 out.push(t(55,iy+ih+40,'D · POTONGAN HORIZONTAL DINDING / TAMPAK ATAS',16));
 const tx=100,ty=iy+ih+60,tw=Math.max(220,rw*scale),th=34;
 out.push(rect(tx,ty,tw,th,'#f3f1e9','#263a2d',2));
 out.push(ln(tx,ty+th/2,tx+tw,ty+th/2,'#7b887e',1,'7 5'));
 out.push(t(tx+tw+22,ty+23,'Ketebalan dinding: BELUM DITENTUKAN',12));
 out.push(t(55,858,'LEMBAR '+id+' · Tampilan saling terkait; spesifikasi bukaan dan dinding perlu dikonfirmasi sebelum gambar kerja.',11));
 out.push('</svg>');
 return out.join('');
}
function roomViewSvg(model,pkg,room,index,view){
 const W=1100,H=760,rw=Number(room.w)||0,rh=Number(room.h)||0,wallH=Number(pkg.wallHeight)||3,id='R'+(index+1);
 const scale=Math.min(760/Math.max(.1,rw),420/Math.max(.1,rh),150);
 const views={plan:'DENAH RUANG · TAMPAK ATAS',outside:'TAMPAK DEPAN · SISI LUAR',inside:'TAMPAK DEPAN · SISI DALAM',back:'TAMPAK BELAKANG',left:'TAMPAK SAMPING KIRI',right:'TAMPAK SAMPING KANAN',section:'POTONGAN HORIZONTAL DINDING · TAMPAK ATAS',openingElevation:'ELEVASI BUKAAN · BIDANG DINDING',verticalSection:'POTONGAN VERTIKAL DINDING · SKEMA'};
 const out=['<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'"><rect width="100%" height="100%" fill="#fff"/>'];
 const txt=(x,y,s,z,a)=>'<text x="'+x+'" y="'+y+'" font-family="Arial,sans-serif" font-size="'+z+'" text-anchor="'+(a||'start')+'" fill="#24382b">'+esc(s)+'</text>';
 const line=(x1,y1,x2,y2,col,w,d)=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+col+'" stroke-width="'+w+'"'+(d?' stroke-dasharray="'+d+'"':'')+'/>';
 const rect=(x,y,w,h,fill,stroke,sw)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
 const near=(a,b)=>Math.abs(a-b)<.045;
 function locate(o,isDoor){
  if(!isDoor){const side=o.side;return ['front','back','left','right'].includes(side)?{side,offset:(side==='front'||side==='back'?Number(o.x)-Number(room.x):Number(o.y)-Number(room.y))}:null;}
  const x=Number(o.x),y=Number(o.y);
  if(near(y,room.y))return {side:'front',offset:x-room.x};
  if(near(y,room.y+rh))return {side:'back',offset:x-room.x};
  if(near(x,room.x))return {side:'left',offset:y-room.y};
  if(near(x,room.x+rw))return {side:'right',offset:y-room.y};
  return null;
 }
 const windows=(pkg.windows||[]).map((o,originalIndex)=>({o,originalIndex})).filter(x=>x.o.room===room.name).map((x,i)=>{const review=pkg.architecture&&pkg.architecture.windowReview?pkg.architecture.windowReview[x.originalIndex]:null;return Object.assign({kind:'window',raw:x.o,tag:'J'+(x.originalIndex+1),review,validationPassed:review?(review.positionValid&&review.withinWall&&review.exteriorWallValid&&review.verticalDimensionsValid===true):null},locate(x.o,false)||{side:null,offset:null});});
 const doors=(pkg.doors||[]).map((o,originalIndex)=>({o,originalIndex})).filter(x=>x.o.from===room.name||x.o.to===room.name).map((x,i)=>{const review=pkg.architecture&&pkg.architecture.doorReview?pkg.architecture.doorReview[x.originalIndex]:null;const passed=review?(review.positionValid&&review.withinWall&&(review.main?review.externalSource&&review.exteriorWallValid:review.connectsRooms)):null;return Object.assign({kind:'door',raw:x.o,tag:'P'+(x.originalIndex+1),review,validationPassed:passed},locate(x.o,true)||{side:null,offset:null});});
 const valid=[...windows,...doors].filter(o=>o.side&&Number.isFinite(o.offset)&&o.offset>=0&&o.offset<=((o.side==='front'||o.side==='back')?rw:rh));
 out.push(txt(55,48,'TUKANGKIT · '+id+' · '+room.name,24));
 out.push(txt(55,78,views[view]+' | SATUAN METER',15));
 if(view==='plan'){
  const x=150,y=150,w=Math.max(160,rw*scale),h=Math.max(140,rh*scale);
  out.push(rect(x,y,w,h,'#fff','#263a2d',7));
  out.push(txt(x+w/2,y+h/2-10,id+' · '+room.name,18,'middle'));
  out.push(txt(x+w/2,y+h/2+18,rw.toFixed(2)+' × '+rh.toFixed(2)+' m',15,'middle'));
  out.push(txt(x+w/2,y+h+35,'SISI DEPAN / ACUAN',12,'middle'));
  out.push(txt(x+w/2,y-18,'LEBAR BERSIH '+rw.toFixed(2)+' m',13,'middle'));
  out.push(txt(x-12,y+h/2,'PANJANG '+rh.toFixed(2)+' m',13,'end'));
  valid.forEach((o,i)=>{
   const pos=o.offset*scale,len=Number(o.raw.width||0)*scale;
   let x1,y1,x2,y2,labelX,labelY;
   if(o.side==='front'||o.side==='back'){const yy=o.side==='front'?y:y+h;x1=x+pos-len/2;x2=x+pos+len/2;y1=y2=yy;labelX=x+pos;labelY=yy+(o.side==='front'?-12:22);}
   else{const xx=o.side==='left'?x:x+w;y1=y+pos-len/2;y2=y+pos+len/2;x1=x2=xx;labelX=xx+(o.side==='left'?-12:12);labelY=y+pos;}
   // Clear the wall stroke first so each opening reads as a real break in plan.
   out.push(line(x1,y1,x2,y2,'#fff',13));
   const caution=o.validationPassed===false;
   if(o.kind==='door'){
    out.push(line(x1,y1,x2,y2,caution?'#bd7629':'#246a9a',2,caution?'2 3':'5 3'));
   }else if(o.side==='left'||o.side==='right'){
    out.push(line(x1-3,y1,x2-3,y2,caution?'#bd7629':'#1686a4',2));
    out.push(line(x1+3,y1,x2+3,y2,caution?'#bd7629':'#1686a4',2));
   }else{
    out.push(line(x1,y1-3,x2,y2-3,caution?'#bd7629':'#1686a4',2));
    out.push(line(x1,y1+3,x2,y2+3,caution?'#bd7629':'#1686a4',2));
   }
   out.push(txt(labelX,labelY,o.tag+(caution?' !':'')+' '+Number(o.raw.width).toFixed(2)+' m',11,o.side==='left'?'end':'middle'));
  });
  out.push(txt(150,650,'Bukaan yang tergambar memakai koordinat kandidat pada model; periksa kembali sebelum gambar kerja.',12));
 }else if(['outside','inside','back','left','right'].includes(view)){
  const horizontal=view==='outside'||view==='inside'||view==='back';
  const side=view==='outside'||view==='inside'?'front':view;
  const span=horizontal?rw:rh;
  const x=150,y=170,w=Math.max(260,span*scale),h=Math.min(420,wallH*100),sy=h/wallH;
  out.push(rect(x,y,w,h,'#fff','#263a2d',5));
  out.push(line(x,y+h,x+w,y+h,'#263a2d',3));
  const openings=valid.filter(o=>o.side===side);
  openings.forEach((o)=>{
   const len=Number(o.raw.width)*scale,xx=x+o.offset*scale-len/2;
   const sill=o.kind==='window'?Number(o.raw.sill):0;
   const rawHead=o.kind==='window'?o.raw.head:(o.raw.height!=null?o.raw.height:o.raw.head);
   const head=rawHead==null?NaN:Number(rawHead);
   const verticalKnown=Number.isFinite(sill)&&Number.isFinite(head)&&head>sill&&head<=wallH;
   const caution=o.validationPassed!==true,stroke=caution?'#bd7629':(o.kind==='window'?'#1686a4':'#246a9a');
   if(verticalKnown){
    const top=y+h-head*sy,hh=(head-sill)*sy;
    out.push(rect(xx,top,len,hh,caution?'#fff3df':(o.kind==='window'?'#e7f3f5':'#f4eee4'),stroke,3));
    if(o.kind==='window')out.push(line(xx,top+hh/2,xx+len,top+hh/2,'#1686a4',2));
    out.push(txt(xx+len/2,top-8,o.tag+(caution?' !':''),12,'middle'));
    out.push(txt(xx+len/2,top+hh+16,o.kind==='window'?'AMBANG '+sill.toFixed(2)+' m · KEPALA '+head.toFixed(2)+' m':'TINGGI PINTU '+head.toFixed(2)+' m',9,'middle'));
   }else{
    const markerY=y+h*.5;
    out.push(line(xx,markerY,xx+len,markerY,stroke,4,'5 3'));
    out.push(txt(xx+len/2,markerY-10,o.tag+(caution?' !':'')+' · TINGGI BELUM DITENTUKAN',10,'middle'));
   }
  });
  out.push(txt(x+w+25,y+25,'Sisi: '+side.toUpperCase(),14));
  out.push(txt(x+w+25,y+50,'Panjang sisi: '+span.toFixed(2)+' m',14));
  out.push(txt(x+w+25,y+75,'Tinggi dinding input: '+wallH.toFixed(2)+' m',14));
  out.push(txt(x+w+25,y+100,'Bukaan terpetakan: '+openings.length,13));
  out.push(txt(x+w/2,y+h+35,view==='inside'?'Dilihat dari dalam':'Elevasi sisi '+side,13,'middle'));
  if(!openings.length)out.push(txt(x+w/2,y+h/2,'Tidak ada bukaan kandidat pada sisi ini',13,'middle'));
 }else if(view==='openingElevation'){
  const sides=['front','back','left','right'],wallX=280,wallMaxW=620,rowTop=132,rowGap=137,rowH=76;
  out.push(txt(125,108,'ELEVASI EMPAT SISI · SEMUA BUKAAN TERPETAKAN',15));
  sides.forEach((side,i)=>{
   const span=(side==='front'||side==='back')?rw:rh,wallW=Math.max(150,Math.min(wallMaxW,span*85)),wallY=rowTop+i*rowGap,base=wallY+rowH,sy=rowH/wallH;
   const openings=valid.filter(o=>o.side===side);
   out.push(txt(125,wallY+rowH/2+5,({front:'DEPAN',back:'BELAKANG',left:'KIRI',right:'KANAN'})[side],13));
   out.push(rect(wallX,wallY,wallW,rowH,'#fff','#263a2d',2));
   out.push(line(wallX,base,wallX+wallW,base,'#263a2d',2));
   out.push(txt(wallX+wallW+15,wallY+13,'Bentang '+span.toFixed(2)+' m',10));
   if(!openings.length)out.push(txt(wallX+wallW/2,wallY+rowH/2+4,'Tidak ada bukaan terpetakan',10,'middle'));
   openings.forEach(o=>{
    const width=Number(o.raw.width)||0,openingW=width/span*wallW,xx=wallX+(o.offset/span)*wallW-openingW/2;
    const sill=o.kind==='window'?Number(o.raw.sill):0,rawHead=o.kind==='window'?o.raw.head:(o.raw.height!=null?o.raw.height:o.raw.head),head=rawHead==null?NaN:Number(rawHead);
    const verticalKnown=Number.isFinite(sill)&&Number.isFinite(head)&&head>sill&&head<=wallH;
    const caution=o.validationPassed!==true,stroke=caution?'#bd7629':(o.kind==='window'?'#1686a4':'#246a9a');
    if(verticalKnown){
     const top=base-head*sy,hh=(head-sill)*sy;
     out.push(rect(xx,top,openingW,hh,o.kind==='window'?'#e7f3f5':'#f4eee4',stroke,2));
     out.push(txt(xx+openingW/2,top-4,o.tag+(caution?' !':''),9,'middle'));
     out.push(txt(xx+openingW/2,base+13,width.toFixed(2)+' m',9,'middle'));
     out.push(txt(xx+openingW/2,top+hh+11,o.kind==='window'?'A '+sill.toFixed(2)+' / K '+head.toFixed(2)+' m':'T '+head.toFixed(2)+' m',8,'middle'));
    }else{
     const markerY=base-rowH*.5;
     out.push(line(xx,markerY,xx+openingW,markerY,stroke,3,'5 3'));
     out.push(txt(xx+openingW/2,markerY-6,o.tag+' · TINGGI BELUM DIKETAHUI',8,'middle'));
     out.push(txt(xx+openingW/2,base+13,width.toFixed(2)+' m',9,'middle'));
    }
   });
  });
  out.push(txt(125,690,'A = ambang · K = kepala jendela · T = tinggi pintu. Ukuran vertikal yang tidak tersedia tidak diasumsikan.',11));
  out.push(txt(125,711,'Penanda lintel bukan desain struktur; ukuran, material, tulangan, dan sambungan wajib dihitung tenaga ahli.',11));
 }else if(view==='verticalSection'){
  const x=430,y=155,wallHpx=Math.min(360,wallH*100),base=y+wallHpx,wallThickness=Number(room.wallThickness)||0;
  const sectionWidth=wallThickness>0?Math.max(18,wallThickness*100):34;
  const openings=valid;
  const cutOpening=openings.find(o=>{
   const rawHead=o.kind==='window'?o.raw.head:(o.raw.height!=null?o.raw.height:o.raw.head);
   return rawHead!=null&&Number.isFinite(Number(rawHead))&&Number(rawHead)>0&&Number(rawHead)<=wallH;
  })||null;
  const cutSill=cutOpening&&cutOpening.kind==='window'?Number(cutOpening.raw.sill):0;
  const cutHead=cutOpening?(cutOpening.kind==='window'?Number(cutOpening.raw.head):Number(cutOpening.raw.height!=null?cutOpening.raw.height:cutOpening.raw.head)):NaN;
  const sy=wallHpx/wallH;
  out.push(txt(125,112,'POTONGAN VERTIKAL MELALUI BIDANG DINDING',15));
  out.push(rect(x,base,sectionWidth,28,'#e7e3d8','#263a2d',2));
  out.push(rect(x,y,sectionWidth,wallHpx,'#e8e5dc','#263a2d',2));
  out.push(line(x-70,base,x+sectionWidth+70,base,'#263a2d',3));
  if(cutOpening&&Number.isFinite(cutSill)&&cutHead>cutSill){
   const top=base-cutHead*sy,openingHeight=(cutHead-cutSill)*sy;
   out.push(rect(x-3,top,sectionWidth+6,openingHeight,'#fff','#246a9a',2));
   out.push(line(x-12,top-5,x+sectionWidth+12,top-5,'#bd7629',2,'4 4'));
   out.push(txt(x+sectionWidth+35,top+12,cutOpening.tag+' · '+cutOpening.side.toUpperCase()+' · '+(cutOpening.kind==='window'?'JENDELA':'PINTU'),12));
   out.push(txt(x+sectionWidth+35,top+34,'Kepala: '+cutHead.toFixed(2)+' m',12));
   out.push(txt(x+sectionWidth+35,top+54,'Lebar: '+Number(cutOpening.raw.width).toFixed(2)+' m',12));
   out.push(txt(x+sectionWidth+35,base-cutSill*sy+18,'Ambang: '+cutSill.toFixed(2)+' m',12));
   out.push(txt(x+sectionWidth+35,top-12,'Lintel: detail belum ditentukan',11));
  }else{
   out.push(line(x-12,y+wallHpx*.45,x+sectionWidth+12,y+wallHpx*.45,'#bd7629',3,'5 4'));
   out.push(txt(x+sectionWidth+35,y+wallHpx*.45,'Bukaan belum memiliki ukuran vertikal terverifikasi',11));
  }
  out.push(txt(x+sectionWidth/2,y-18,'DINDING',12,'middle'));
  out.push(txt(x+sectionWidth+35,y+wallHpx+12,'Lantai / acuan ±0.00',12));
  out.push(txt(125,610,'Tinggi dinding input: '+wallH.toFixed(2)+' m',13));
  out.push(txt(125,635,'Tebal dinding: '+(wallThickness>0?wallThickness.toFixed(3)+' m':'BELUM DITENTUKAN')+(wallThickness>0?' · data model':' · gambar skematik, tidak berskala'),12));
  out.push(txt(125,658,'Lintel: ukuran, material, dan penulangan BELUM DITENTUKAN; tidak dirancang oleh mesin.',12));
  out.push(txt(125,680,'Potongan ini adalah contoh satu bukaan terpetakan pada sisi '+(cutOpening?cutOpening.side.toUpperCase():'yang belum ditentukan')+'.',11));
  out.push(txt(125,700,'Detail struktur, sambungan, dan penulangan wajib dihitung serta disahkan tenaga ahli.',11));
 }else{
  const x=150,y=300,w=Math.max(260,rw*scale),th=Number(room.wallThickness)||0;
  if(th>0){out.push(rect(x,y,w,Math.max(12,th*scale),'#e8e5dc','#263a2d',2));out.push(txt(x+w+25,y+18,'Tebal dinding: '+th.toFixed(3)+' m',13));}
  else{out.push(rect(x,y,w,30,'#e8e5dc','#263a2d',2));out.push(txt(x+w+25,y+20,'Ketebalan dinding: BELUM DITENTUKAN',13));}
  out.push(txt(x+w/2,y+65,'Lapisan dan sambungan mengikuti spesifikasi yang dipilih',12,'middle'));
 }
 const reviewCount=valid.filter(o=>o.validationPassed===false).length,reviewLabel=pkg.architecture?reviewCount+' PERLU REVIEW':'VALIDASI BELUM DIJALANKAN';
 out.push(txt(55,700,'ID RUANG '+id+' · Bukaan kandidat: '+valid.length+' terpetakan; '+reviewLabel+'; '+(doors.length+windows.length-valid.length)+' belum terpetakan.',12));
 out.push('</svg>');return out.join('');
}
function generate(model,opts){const p=derive(model,opts||{});const drawings=p.stages.map(s=>({stage:s.id,name:s.name,svg:svg(model,p,s)}));(model.rooms||[]).forEach((room,i)=>['plan','outside','inside','back','left','right','section','openingElevation','verticalSection'].forEach(view=>drawings.push({stage:'room-'+(i+1)+'-'+view,roomId:'R'+(i+1),roomName:room.name||('Ruang '+(i+1)),view,name:'R'+(i+1)+' · '+(room.name||('Ruang '+(i+1)))+' · '+({plan:'Denah ruang',outside:'Tampak luar',inside:'Tampak dalam',back:'Tampak belakang',left:'Tampak samping kiri',right:'Tampak samping kanan',section:'Potongan horizontal',openingElevation:'Elevasi bukaan',verticalSection:'Potongan vertikal'}[view]),svg:roomViewSvg(model,p,room,i,view)})));drawings.push({stage:'foundation-detail',name:'11 · Detail potongan pondasi dan stek kolom',svg:detailSvg('foundation-detail',p)});drawings.push({stage:'column-detail',name:'12 · Detail penulangan kolom',svg:detailSvg('column-detail',p)});drawings.push({stage:'joint-detail',name:'13 · Detail hubungan kolom dan sloof',svg:detailSvg('joint-detail',p)});return Object.assign({schema:'tukangkit-construction-package-v1',createdAt:new Date().toISOString()},p,{drawings})}
window.TukangKitConstructionPackage={version:'1.3.10',generate,derive,svg,roomViewSvg};
})();