(function(){
'use strict';
function n(v,d){v=Number(v);return Number.isFinite(v)?v:d||0}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function rect(r){return {x:n(r.x),y:n(r.y),w:n(r.w),h:n(r.h)}}
function shared(a,b){
 let len=0,side='';
 if(Math.abs(a.x+a.w-b.x)<.03){len=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));side='right'}
 else if(Math.abs(b.x+b.w-a.x)<.03){len=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));side='left'}
 else if(Math.abs(a.y+a.h-b.y)<.03){len=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x));side='bottom'}
 else if(Math.abs(b.y+b.h-a.y)<.03){len=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x));side='top'}
 return {len,side};
}
function derive(model,opts){
 const plot={w:n(model.plot&& (model.plot.width||model.plot.w)),h:n(model.plot&&(model.plot.depth||model.plot.h))};
 const rooms=(model.rooms||[]).map((r,i)=>Object.assign({id:r.id||'r'+i,name:r.name||'Ruang '+(i+1)},rect(r)));
 const warnings=[],errors=[];
 if(!(plot.w>0&&plot.h>0))errors.push('Ukuran lahan tidak valid.');
 if(!rooms.length)errors.push('Tambahkan minimal satu ruang sebelum menyempurnakan gambar.');
 rooms.forEach((r,i)=>{if(r.x<0||r.y<0||r.w<=0||r.h<=0||r.x+r.w>plot.w+.001||r.y+r.h>plot.h+.001)errors.push(r.name+' berada di luar batas lahan atau ukurannya tidak valid.');for(let j=i+1;j<rooms.length;j++){const q=rooms[j];if(r.x<q.x+q.w-.001&&r.x+r.w>q.x+.001&&r.y<q.y+q.h-.001&&r.y+r.h>q.y+.001)errors.push(r.name+' bertumpang tindih dengan '+q.name+'.')}})
 const bounds=rooms.length?{x:Math.min(...rooms.map(r=>r.x)),y:Math.min(...rooms.map(r=>r.y)),right:Math.max(...rooms.map(r=>r.x+r.w)),bottom:Math.max(...rooms.map(r=>r.y+r.h))}:{x:0,y:0,right:0,bottom:0};
 const bw=Math.max(0,bounds.right-bounds.x),bh=Math.max(0,bounds.bottom-bounds.y),floorArea=rooms.reduce((s,r)=>s+r.w*r.h,0);
 const outerPerimeter=2*(bw+bh),wallHeight=n(opts&&opts.wallHeight,3),floors=Math.max(1,Math.min(3,Math.round(n(opts&&opts.floors,1))));
 const doors=[],windows=[],connections=[];
 rooms.forEach((a,i)=>rooms.slice(i+1).forEach(b=>{const s=shared(a,b);if(s.len>=.85){const width=Math.min(.9,s.len*.8);const overlapStart=(s.side==='left'||s.side==='right')?Math.max(a.y,b.y):Math.max(a.x,b.x);const mid=overlapStart+s.len/2;const dx=s.side==='right'?a.x+a.w:s.side==='left'?a.x:s.side==='bottom'||s.side==='top'?mid:0;const dy=s.side==='bottom'?a.y+a.h:s.side==='top'?a.y:s.side==='left'||s.side==='right'?mid:0;doors.push({from:a.name,to:b.name,side:s.side,width:Number(width.toFixed(2)),wallLength:Number(s.len.toFixed(2)),x:dx,y:dy,swing:'perlu ditentukan saat gambar kerja'});connections.push({from:a.id,to:b.id,wall:s.len})}}));
 rooms.forEach(r=>{
  if(r.name.toLowerCase().includes('keluarga')||r.name.toLowerCase().includes('tamu')){
   const edge=[{side:'front',len:Math.max(0,Math.min(r.x+r.w,bounds.right)-Math.max(r.x,bounds.x)),touch:Math.abs(r.y-bounds.y)<.03},{side:'back',len:r.w,touch:Math.abs(r.y+r.h-bounds.bottom)<.03}].find(e=>e.touch&&e.len>=.8);
   if(edge)doors.push({from:'Luar',to:r.name,side:edge.side,width:.9,wallLength:edge.len,x:r.x+r.w/2,y:r.y,main:true,swing:'perlu ditentukan'});
  }
  const sides=[];
  if(Math.abs(r.x-bounds.x)<.03)sides.push({side:'left',length:r.h});
  if(Math.abs(r.x+r.w-bounds.right)<.03)sides.push({side:'right',length:r.h});
  if(Math.abs(r.y-bounds.y)<.03)sides.push({side:'front',length:r.w});
  if(Math.abs(r.y+r.h-bounds.bottom)<.03)sides.push({side:'back',length:r.w});
  sides.forEach(s=>{if(s.length>=.6)windows.push({room:r.name,side:s.side,width:Number(Math.min(1.5,s.length*.55).toFixed(2)),sill:1.0,head:2.1,x:s.side==='left'?r.x:s.side==='right'?r.x+r.w:r.x+r.w/2,y:s.side==='front'?r.y:s.side==='back'?r.y+r.h:r.y+r.h/2,area:Number((Math.min(1.5,s.length*.55)*1.1).toFixed(2))})});
 });
 const stairs=floors>1?{count:1,clearWidth:1,approxRun:3.2,approxRise:3.2,footprint:3.2,kind:'tangga lurus / L perlu dipilih',status:'lokasi dan tinggi antar-lantai wajib dikonfirmasi'}:null;
 if(floors>1)warnings.push('Tangga ditampilkan sebagai simbol dan kebutuhan ruang awal; posisi, jumlah anak tangga, bordes, tinggi riser, dan headroom belum dihitung tanpa tinggi lantai.');
 if(!doors.length)warnings.push('Belum ada hubungan ruang yang cukup panjang untuk kandidat pintu otomatis. Tambahkan ruang yang saling berbatasan atau tentukan pintu manual.');
 if(!windows.length)warnings.push('Belum ada jendela otomatis pada batas tapak ruang; periksa bukaan ke halaman atau void.');
 warnings.push('Pintu dan jendela adalah kandidat otomatis dari geometri ruang. Arah ayun, kusen, ventilasi, privasi, dan ukuran final perlu disunting.');
 const wallOuter=outerPerimeter*wallHeight,partitionLength=connections.reduce((s,c)=>s+c.wall,0),wallPartition=partitionLength*wallHeight;
 const openingArea=doors.reduce((s,d)=>s+d.width*2.1,0)+windows.reduce((s,w)=>s+w.area,0);
 const grossWall=wallOuter+wallPartition,netWall=Math.max(0,grossWall-openingArea);
 const roofArea=bw*bh*1.15,slabArea=floorArea*floors;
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
  {stage:'Struktur awal',name:'Luas tapak bangunan',unit:'m²',base:bw*bh,formula:'Panjang × lebar batas luar ruang',reserve:0,confidence:'geometri'},
  {stage:'Dinding',name:'Bata merah (perkiraan)',unit:'buah',base:Math.ceil(netWall*70),formula:'Luas dinding bersih × 70 buah/m²; sesuaikan ukuran bata dan spesi',reserve,confidence:'perkiraan'},
  {stage:'Dinding',name:'Hebel 60×20 cm (alternatif)',unit:'buah',base:Math.ceil(netWall*8.33),formula:'Luas dinding bersih × 8,33 blok/m²; tidak dijumlahkan dengan bata merah',reserve,confidence:'perkiraan'},
  {stage:'Dinding',name:'Plester + acian dua sisi',unit:'m²',base:netWall*2,formula:'Luas dinding bersih × 2 sisi',reserve,confidence:'perkiraan'},
  {stage:'Lantai',name:'Penutup lantai',unit:'m²',base:slabArea,formula:'Jumlah luas ruang × jumlah lantai',reserve,confidence:'geometri'},
  {stage:'Plafon',name:'Plafon',unit:'m²',base:slabArea,formula:'Jumlah luas ruang × jumlah lantai',reserve,confidence:'geometri'},
  {stage:'Atap',name:'Penutup atap',unit:'m²',base:roofArea,formula:'Luas tapak luar × faktor awal 1,15; perlu bentuk dan kemiringan atap',reserve,confidence:'perkiraan'},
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
 const structural=[{name:'Dimensi pondasi',status:'Belum dihitung',why:'Perlu data sondir/jenis tanah, daya dukung, kedalaman tanah keras, beban dan jumlah lantai.'},{name:'Tulangan, sloof, kolom, balok',status:'Belum dihitung',why:'Perlu desain struktur, mutu beton/baja, bentang, beban, dan pemeriksaan insinyur.'},{name:'Volume beton dan bekisting',status:'Belum dihitung',why:'Tidak boleh mengambil ukuran struktur secara acak dari denah arsitektur.'}];
 return {plot,floors,wallHeight,reserve:reserve*100,soilAssessment,bounds:{x:bounds.x,y:bounds.y,w:bw,h:bh},floorArea,outerPerimeter,wallArea:netWall,doors,windows,stairs,connections,stages,materialRows,structural,warnings,errors};
}
function svg(model,pkg,stage){
 const W=Math.max(1,pkg.plot.w),H=Math.max(1,pkg.plot.h),scale=520/Math.max(W,H),pad=34,sw=W*scale,sh=H*scale,rooms=model.rooms||[],b=pkg.bounds;
 const out=['<svg xmlns="http://www.w3.org/2000/svg" width="'+(sw+pad*2)+'" height="'+(sh+pad*2+28)+'" viewBox="0 0 '+(sw+pad*2)+' '+(sh+pad*2+28)+'"><rect width="100%" height="100%" fill="#fffdf7"/><text x="'+pad+'" y="18" font-size="12" font-weight="bold" fill="#25382b">TUKANGKIT · '+esc(stage.name)+'</text><g transform="translate('+pad+' '+(pad+12)+')">'];
 out.push('<rect x="0" y="0" width="'+(W*scale)+'" height="'+(H*scale)+'" fill="#faf8f0" stroke="#303d34" stroke-width="2"/>');
 rooms.forEach(r=>{const x=r.x*scale,y=r.y*scale,w=r.w*scale,h=r.h*scale;out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#e8eadf" stroke="#34483a" stroke-width="2"/>');out.push('<text x="'+(x+w/2)+'" y="'+(y+h/2-3)+'" text-anchor="middle" font-size="11" fill="#26362b">'+esc(r.name)+'</text><text x="'+(x+w/2)+'" y="'+(y+h/2+10)+'" text-anchor="middle" font-size="8" fill="#536257">'+r.w.toFixed(1)+' × '+r.h.toFixed(1)+' m</text>');});
 if(stage.drawing==='foundation'||stage.drawing==='tiebeam'||stage.drawing==='frame'){const x=b.x*scale,y=b.y*scale,w=b.w*scale,h=b.h*scale;out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="none" stroke="#9a6944" stroke-width="'+(stage.drawing==='foundation'?7:4)+'" stroke-dasharray="'+(stage.drawing==='foundation'?'7 4':'none')+'"/>');const nx=Math.max(2,Math.round(b.w/3)+1),ny=Math.max(2,Math.round(b.h/3)+1);for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const cx=x+w*i/(nx-1),cy=y+h*j/(ny-1);out.push('<rect x="'+(cx-4)+'" y="'+(cy-4)+'" width="8" height="8" fill="#b65d37"/>');}}
 if(stage.drawing==='openings'){pkg.doors.forEach(d=>{const x=d.x*scale,y=d.y*scale;out.push('<circle cx="'+x+'" cy="'+y+'" r="5" fill="#fff" stroke="#225f9a" stroke-width="2"/><path d="M '+(x-5)+' '+y+' h 10" stroke="#225f9a" stroke-width="2"/>')});pkg.windows.forEach(w=>{const x=w.x*scale,y=w.y*scale;out.push('<circle cx="'+x+'" cy="'+y+'" r="5" fill="#8ed3e8" stroke="#176d8b" stroke-width="2"/>')});pkg.doors.forEach((d,i)=>out.push('<text x="5" y="'+(16+i*14)+'" font-size="9" fill="#205a9b">Pintu '+(i+1)+': '+esc(d.from)+' ↔ '+esc(d.to)+' ('+d.width+'m)</text>'));pkg.windows.forEach((w,i)=>out.push('<text x="250" y="'+(16+i*14)+'" font-size="9" fill="#247b9a">Jendela '+(i+1)+': '+esc(w.room)+' ('+w.side+')</text>'));if(pkg.stairs){const sx=Math.max(0,(b.x+b.w-1.1)*scale),sy=Math.max(0,(b.y+b.h-3.4)*scale);out.push('<rect x="'+sx+'" y="'+sy+'" width="'+Math.min(1.0,b.w)*scale+'" height="'+Math.min(3.0,b.h)*scale+'" fill="#f4dfbd" stroke="#9a4e32" stroke-width="2"/>');for(let k=1;k<8;k++){const yy=sy+Math.min(3.0,b.h)*scale*k/8;out.push('<path d="M '+sx+' '+yy+' h '+Math.min(1.0,b.w)*scale+'" stroke="#9a4e32" stroke-width="1"/>')}out.push('<text x="'+(sx+4)+'" y="'+(sy-4)+'" font-size="9" fill="#743e29">TANGGA KONSEP</text>')}}
 if(stage.drawing==='roof')out.push('<path d="M '+(b.x*scale)+' '+(b.y*scale)+' L '+((b.x+b.w/2)*scale)+' '+((b.y-0.45)*scale)+' L '+((b.x+b.w)*scale)+' '+(b.y*scale)+' M '+(b.x*scale)+' '+((b.y+b.h)*scale)+' L '+((b.x+b.w/2)*scale)+' '+((b.y+b.h+0.45)*scale)+' L '+((b.x+b.w)*scale)+' '+((b.y+b.h)*scale)+'" fill="none" stroke="#9b5537" stroke-width="3"/>');
 out.push('</g><text x="'+pad+'" y="'+(sh+pad*2+7)+'" font-size="10" fill="#4a554c">Skematik konsept · bukan gambar struktur siap bangun · ukuran dalam meter</text></svg>');
 return out.join('');
}
function generate(model,opts){const p=derive(model,opts||{});return Object.assign({schema:'tukangkit-construction-package-v1',createdAt:new Date().toISOString()},p,{drawings:p.stages.map(s=>({stage:s.id,name:s.name,svg:svg(model,p,s)}))})}
window.TukangKitConstructionPackage={version:'1.0.0',generate,derive,svg};
})();