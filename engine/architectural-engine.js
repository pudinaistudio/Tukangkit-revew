(function(){
'use strict';
function num(v){v=Number(v);return Number.isFinite(v)?v:0}
function analyze(model,pkg){
 const W=num(pkg.plot.w),H=num(pkg.plot.h),polygon=Array.isArray(pkg.plot.polygon)?pkg.plot.polygon:null,geometry=typeof window!=='undefined'?window.TukangKitPlotGeometry:null,rooms=(model.rooms||[]).map((r,i)=>({id:r.id||'room-'+i,name:String(r.name||'Ruang '+(i+1)),x:num(r.x),y:num(r.y),w:num(r.w),h:num(r.h),area:num(r.w)*num(r.h)}));
 const errors=[],warnings=[],adjacency=[];
 const sharedWallTolerance=0.001; // metres: 1 mm coordinate tolerance, not a design clearance.
 const nameCounts={};rooms.forEach(r=>{nameCounts[r.name]=(nameCounts[r.name]||0)+1;});
 const duplicateRoomNames=Object.keys(nameCounts).filter(name=>nameCounts[name]>1);
 duplicateRoomNames.forEach(name=>errors.push({code:'DUPLICATE_ROOM_NAME',room:name,message:'Nama ruang "'+name+'" digunakan lebih dari sekali. Beri nama unik agar pintu dan jalur sirkulasi tidak salah menghubungkan ruang.'}));
 let parcelValid=true,parcelBounds={x:0,y:0,width:W,depth:H};
 if(polygon){
  if(!geometry){parcelValid=false;errors.push({code:'PARCEL_ENGINE_MISSING',message:'Mesin geometri lahan belum dimuat; pemeriksaan denah poligon tidak dapat dilakukan.'});}
  else{const checked=geometry.validate(polygon);if(!checked.ok){parcelValid=false;checked.errors.forEach(message=>errors.push({code:'INVALID_PARCEL',message:'Batas lahan: '+message}));}else parcelBounds=checked.bounds;}
 }
 rooms.forEach((r,i)=>{
  if(r.w<=0||r.h<=0||r.x<parcelBounds.x-.001||r.y<parcelBounds.y-.001||r.x+r.w>parcelBounds.x+parcelBounds.width+.001||r.y+r.h>parcelBounds.y+parcelBounds.depth+.001)errors.push({code:'ROOM_OUT_OF_BOUNDS',room:r.name,message:r.name+' berada di luar batas lahan atau memiliki ukuran tidak valid.'});
  if(polygon&&geometry&&parcelValid&&!geometry.rectInside(polygon,r))errors.push({code:'ROOM_OUTSIDE_PARCEL_SHAPE',room:r.name,message:r.name+' berada di luar bentuk lahan sebenarnya atau menempati area cekung.'});
  for(let j=i+1;j<rooms.length;j++){const q=rooms[j];const ox=Math.min(r.x+r.w,q.x+q.w)-Math.max(r.x,q.x),oy=Math.min(r.y+r.h,q.y+q.h)-Math.max(r.y,q.y);if(ox>.001&&oy>.001)errors.push({code:'ROOM_OVERLAP',rooms:[r.name,q.name],message:r.name+' bertumpang tindih dengan '+q.name+'.'});}
  const profile=window.TukangKitRoomStandards?window.TukangKitRoomStandards.get(r.name):null;
  if(profile&&r.area+0.001<profile.area)warnings.push({code:'ROOM_AREA_REVIEW',room:r.name,message:r.name+' luasnya '+r.area.toFixed(2)+' m²; target luas konsep bersama mesin adalah '+profile.area.toFixed(2)+' m². Periksa kembali kecukupan ruang dan standar yang berlaku.'});
  if(profile&&(Math.min(r.w,r.h)+.001<Math.min(profile.minW,profile.minH)||Math.max(r.w,r.h)+.001<Math.max(profile.minW,profile.minH)))warnings.push({code:'ROOM_DIMENSION_REVIEW',room:r.name,message:r.name+' berukuran '+r.w.toFixed(2)+' × '+r.h.toFixed(2)+' m; dimensi minimum konsep bersama mesin adalah '+profile.minW.toFixed(2)+' × '+profile.minH.toFixed(2)+' m (arah dapat diputar). Perlu ditinjau.'});
  if(Math.min(r.w,r.h)<1.2)warnings.push({code:'ROOM_NARROW',room:r.name,message:r.name+' memiliki sisi pendek kurang dari 1,20 m; periksa fungsi dan akses.'});
 });
 for(let i=0;i<rooms.length;i++)for(let j=i+1;j<rooms.length;j++){
  const a=rooms[i],b=rooms[j];let length=0,axis='',coordinate=0,start=0,end=0;
  if(Math.abs(a.x+a.w-b.x)<=sharedWallTolerance||Math.abs(b.x+b.w-a.x)<=sharedWallTolerance){start=Math.max(a.y,b.y);end=Math.min(a.y+a.h,b.y+b.h);length=Math.max(0,end-start);axis='vertical';coordinate=Math.abs(a.x+a.w-b.x)<.025?a.x+a.w:a.x;}
  else if(Math.abs(a.y+a.h-b.y)<=sharedWallTolerance||Math.abs(b.y+b.h-a.y)<=sharedWallTolerance){start=Math.max(a.x,b.x);end=Math.min(a.x+a.w,b.x+b.w);length=Math.max(0,end-start);axis='horizontal';coordinate=Math.abs(a.y+a.h-b.y)<.025?a.y+a.h:a.y;}
  if(length>.001)adjacency.push({a:a.id,b:b.id,roomA:a.name,roomB:b.name,axis,coordinate,start,end,length:Number(length.toFixed(3)),doorCandidate:length>=.85});
 }
 const roomRows=rooms.map(r=>({id:r.id,name:r.name,width:Number(r.w.toFixed(2)),depth:Number(r.h.toFixed(2)),area:Number(r.area.toFixed(2)),center:{x:Number((r.x+r.w/2).toFixed(3)),y:Number((r.y+r.h/2).toFixed(3))}}));
 const doorReview=(pkg.doors||[]).map((d,i)=>{const heightProvided=d.height!==undefined&&d.height!==null&&d.height!=='';const height=heightProvided?Number(d.height):null;const wallHeight=num(pkg.wallHeight);const heightValid=heightProvided&&Number.isFinite(height)&&height>0&&(!wallHeight||height<=wallHeight);const widthProvided=d.width!==undefined&&d.width!==null&&d.width!=='';const width=widthProvided?Number(d.width):null;return {id:'door-'+i,from:d.from,to:d.to,width,widthProvided,height,heightProvided,heightValid:heightProvided?heightValid:null,wallLength:num(d.wallLength),x:num(d.x),y:num(d.y),main:!!d.main,candidate:true,widthReview:widthProvided&&Number.isFinite(width)&&width>=.8?'minimum-konsep-terpenuhi':widthProvided?'lebar-perlu-ditinjau':'belum-diisi',swingVerified:false,review:'Kandidat saja: periksa arah ayun, benturan furnitur, privasi, lebar akses, dan jalur evakuasi.'};});
 const windowReview=(pkg.windows||[]).map((w,i)=>({id:'window-'+i,room:w.room,side:w.side,width:num(w.width),sill:num(w.sill),head:num(w.head),x:num(w.x),y:num(w.y),candidate:true,review:'Kandidat saja: periksa ventilasi silang, pencahayaan, privasi, orientasi matahari, dan aturan setempat.'}));
 const roomByName={};rooms.forEach(r=>{roomByName[r.name]=r;});
 const invalidReferences=[];
 const openingSegments=[];
 const segmentOnRoom=(r,x,y,width,kind,id)=>{
  if(!r)return null;
  const eps=.04;let axis='',coordinate=0,center=0,lo=0,hi=0,wallStart=0,wallEnd=0;
  if(Math.abs(y-r.y)<eps){axis='h';coordinate=r.y;center=x;wallStart=r.x;wallEnd=r.x+r.w;}
  else if(Math.abs(y-(r.y+r.h))<eps){axis='h';coordinate=r.y+r.h;center=x;wallStart=r.x;wallEnd=r.x+r.w;}
  else if(Math.abs(x-r.x)<eps){axis='v';coordinate=r.x;center=y;wallStart=r.y;wallEnd=r.y+r.h;}
  else if(Math.abs(x-(r.x+r.w))<eps){axis='v';coordinate=r.x+r.w;center=y;wallStart=r.y;wallEnd=r.y+r.h;}
  else return null;
  lo=center-width/2;hi=center+width/2;
  return {room:r.name,wall:axis+':'+coordinate.toFixed(3),lo,hi,wallStart,wallEnd,kind,id,positionValid:true,withinWall:width>0&&lo>=wallStart-.001&&hi<=wallEnd+.001};
 };
 const onParcelEdge=seg=>{
  if(!seg)return false;
  const a=seg.wall.charAt(0)==='h'?{x:seg.lo,y:Number(seg.wall.slice(2))}:{x:Number(seg.wall.slice(2)),y:seg.lo};
  const b=seg.wall.charAt(0)==='h'?{x:seg.hi,y:Number(seg.wall.slice(2))}:{x:Number(seg.wall.slice(2)),y:seg.hi};
  if(polygon&&geometry&&parcelValid&&typeof geometry.segmentOnBoundary==='function')return geometry.segmentOnBoundary(polygon,a,b,.01);
  const eps=.01;
  return seg.wall.charAt(0)==='h'?(Math.abs(a.y-parcelBounds.y)<eps||Math.abs(a.y-(parcelBounds.y+parcelBounds.depth))<eps):(Math.abs(a.x-parcelBounds.x)<eps||Math.abs(a.x-(parcelBounds.x+parcelBounds.width))<eps);
 };
 doorReview.forEach(d=>{
  const externalRef=/^(luar|eksterior|exterior|outside|outdoor)$/i.test(String(d.from||'').trim());
  d.toReferenceValid=(nameCounts[d.to]||0)===1;
  d.fromReferenceValid=externalRef||(nameCounts[d.from]||0)===1;
  if(!d.toReferenceValid){invalidReferences.push({kind:'door-target',id:d.id,reference:d.to});warnings.push({code:'DOOR_ROOM_REFERENCE_INVALID',door:d.id,message:'Ruang tujuan pada '+d.id+' tidak ditemukan atau namanya ganda; hubungan pintu tidak dapat divalidasi.'});}
  if(!d.fromReferenceValid){invalidReferences.push({kind:'door-source',id:d.id,reference:d.from});warnings.push({code:'DOOR_ROOM_REFERENCE_INVALID',door:d.id,message:'Asal pintu '+d.id+' bukan nama ruang yang unik atau sumber luar yang dikenal; hubungan pintu tidak dapat divalidasi.'});}
  const room=d.toReferenceValid?roomByName[d.to]:null;
  const seg=segmentOnRoom(room,d.x,d.y,d.width,'door',d.id);
  d.positionValid=!!seg;
  d.withinWall=d.width>0&&d.width<=d.wallLength+.001&&!!seg&&seg.withinWall;
  if(!d.positionValid)warnings.push({code:'DOOR_POSITION_REVIEW',door:d.id,message:'Posisi kandidat '+d.id+' tidak tepat pada batas ruang tujuan; koreksi koordinat bukaan.'});
  if(!d.withinWall)warnings.push({code:'DOOR_LENGTH_REVIEW',door:d.id,message:'Lebar kandidat '+d.id+' tidak muat seluruhnya pada dinding atau melebihi panjang dinding yang tersedia.'});
  const fromRoom=d.fromReferenceValid&&!externalRef?roomByName[d.from]:null;
  const fromSeg=fromRoom?segmentOnRoom(fromRoom,d.x,d.y,d.width,'door',d.id):null;
  if(fromSeg)openingSegments.push(fromSeg);
  if(seg)openingSegments.push(seg);
  if(d.main){
   const overlapsPartition=!!seg&&adjacency.some(edge=>{
    const belongs=edge.roomA===d.to||edge.roomB===d.to;
    if(!belongs)return false;
    const sameWall=edge.axis==='vertical'?seg.wall==='v:'+edge.coordinate.toFixed(3):seg.wall==='h:'+edge.coordinate.toFixed(3);
    return sameWall&&Math.min(seg.hi,edge.end)-Math.max(seg.lo,edge.start)>.001;
   });
   d.parcelBoundaryValid=onParcelEdge(seg); // Informasi batas lahan, bukan syarat dinding luar bangunan.
   d.exteriorWallValid=!!seg&&d.withinWall&&!overlapsPartition;
   if(overlapsPartition)warnings.push({code:'EXTERIOR_ENTRY_NOT_EXTERNAL',door:d.id,message:'Pintu masuk utama '+d.id+' berada pada segmen dinding yang berbatasan dengan ruang lain, bukan dinding luar yang bebas.'});
  }
  if(fromRoom&&room&&d.fromReferenceValid&&d.toReferenceValid){
   const physical=adjacency.find(edge=>{
    const pair=(edge.roomA===d.from&&edge.roomB===d.to)||(edge.roomA===d.to&&edge.roomB===d.from);
    if(!pair||!seg||!fromSeg||seg.wall!==fromSeg.wall)return false;
    const sameWall=edge.axis==='vertical'?seg.wall==='v:'+edge.coordinate.toFixed(3):seg.wall==='h:'+edge.coordinate.toFixed(3);
    return sameWall&&seg.lo>=edge.start-.001&&seg.hi<=edge.end+.001;
   });
   d.connectsRooms=!!physical&&d.positionValid&&d.withinWall&&!!fromSeg&&fromSeg.withinWall;
   if(!d.connectsRooms)warnings.push({code:'DOOR_NO_SHARED_WALL',door:d.id,message:'Kandidat '+d.id+' tidak berada sepenuhnya pada dinding bersama kedua ruang; koneksi tidak dihitung sebagai jalur akses.'});
  }else d.connectsRooms=false;
 });
 windowReview.forEach(w=>{
  w.roomReferenceValid=(nameCounts[w.room]||0)===1;
  if(!w.roomReferenceValid){invalidReferences.push({kind:'window-room',id:w.id,reference:w.room});warnings.push({code:'WINDOW_ROOM_REFERENCE_INVALID',window:w.id,message:'Ruang pemilik jendela '+w.id+' tidak ditemukan atau namanya ganda; posisi bukaan tidak dapat divalidasi.'});}
  const room=w.roomReferenceValid?roomByName[w.room]:null;
  let sideValid=false;
  if(room&&w.side==='front')sideValid=Math.abs(w.y-room.y)<.04&&w.x>=room.x-.04&&w.x<=room.x+room.w+.04;
  if(room&&w.side==='back')sideValid=Math.abs(w.y-(room.y+room.h))<.04&&w.x>=room.x-.04&&w.x<=room.x+room.w+.04;
  if(room&&w.side==='left')sideValid=Math.abs(w.x-room.x)<.04&&w.y>=room.y-.04&&w.y<=room.y+room.h+.04;
  if(room&&w.side==='right')sideValid=Math.abs(w.x-(room.x+room.w))<.04&&w.y>=room.y-.04&&w.y<=room.y+room.h+.04;
  const seg=sideValid?segmentOnRoom(room,w.x,w.y,w.width,'window',w.id):null;
  w.positionValid=!!seg;
  w.withinWall=!!seg&&seg.withinWall;
  const overlapsSharedWall=!!seg&&adjacency.some(edge=>{
   const belongs=edge.roomA===w.room||edge.roomB===w.room;
   if(!belongs)return false;
   const sameWall=edge.axis==='vertical'?seg.wall==='v:'+edge.coordinate.toFixed(3):seg.wall==='h:'+edge.coordinate.toFixed(3);
   return sameWall&&Math.min(seg.hi,edge.end)-Math.max(seg.lo,edge.start)>.001;
  });
  w.parcelBoundaryValid=onParcelEdge(seg); // Informasi batas lahan, bukan syarat fasad bangunan.
  w.exteriorWallValid=!!seg&&w.withinWall&&!overlapsSharedWall;
  if(!w.positionValid)warnings.push({code:'WINDOW_POSITION_REVIEW',window:w.id,message:'Posisi kandidat '+w.id+' tidak tepat pada sisi ruang yang dinyatakan.'});
  if(!w.withinWall)warnings.push({code:'WINDOW_LENGTH_REVIEW',window:w.id,message:'Lebar kandidat '+w.id+' tidak muat seluruhnya pada sisi dinding yang tersedia.'});
  if(overlapsSharedWall)warnings.push({code:'WINDOW_ON_PARTITION',window:w.id,message:'Kandidat jendela '+w.id+' berada pada dinding bersama antarruang, bukan bidang fasad luar.'});
  const verticalProvided=w.sill!==undefined&&w.sill!==null&&w.head!==undefined&&w.head!==null;
  w.verticalDimensionsProvided=verticalProvided;
  w.clearHeight=verticalProvided?Number((w.head-w.sill).toFixed(3)):null;
  const wallHeight=num(pkg.wallHeight);
  w.verticalDimensionsValid=verticalProvided?Number.isFinite(w.sill)&&Number.isFinite(w.head)&&w.sill>=0&&w.head>w.sill&&(!wallHeight||w.head<=wallHeight):null;
  if(verticalProvided&&!w.verticalDimensionsValid)warnings.push({code:'WINDOW_VERTICAL_REVIEW',window:w.id,message:'Dimensi vertikal jendela '+w.id+' tidak valid; periksa elevasi ambang dan kepala jendela.'});
  if(seg)openingSegments.push(seg);
 });
 const doorClearanceReview=doorReview.map((door,i)=>{
  const segment=openingSegments.find(s=>s.kind==='door'&&s.id===door.id);
  const furniture=(model.objects||[]).filter(o=>o&&o.id&&['bed','sofa','kitchen','toilet','sink','table','chair','wardrobe','fridge','stove'].includes(String(o.kind||'').toLowerCase())&&[o.x,o.y,o.w,o.h].every(v=>Number.isFinite(Number(v))));
  const obstructions=segment?furniture.filter(o=>{
   const x=Number(o.x),y=Number(o.y),w=Number(o.w),h=Number(o.h);
   if(w<=0||h<=0)return false;
   if(segment.wall.charAt(0)==='h'){
    const wallY=Number(segment.wall.slice(2));
    return y<=wallY+.001&&y+h>=wallY-.001&&Math.min(x+w,segment.hi)-Math.max(x,segment.lo)>.001;
   }
   const wallX=Number(segment.wall.slice(2));
   return x<=wallX+.001&&x+w>=wallX-.001&&Math.min(y+h,segment.hi)-Math.max(y,segment.lo)>.001;
  }).map(o=>({id:o.id,name:o.name||o.kind})):[];
  const status=!segment?'not-assessable':obstructions.length?'opening-obstructed':'opening-plane-clear';
  if(obstructions.length)warnings.push({code:'DOOR_OPENING_OBSTRUCTED',door:door.id,objects:obstructions.map(o=>o.id),message:'Area bukaan '+door.id+' berpotongan dengan elemen '+obstructions.map(o=>o.name).join(', ')+'. Pindahkan elemen atau tinjau ulang posisi bukaan.'});
  return {door:door.id,status,obstructions,swingArc:'not-assessed',clearWidth:'not-assessed',note:'Pemeriksaan ini hanya mendeteksi perpotongan geometri elemen dengan bidang bukaan; arah ayun, area sapuan daun pintu, lebar bersih lintasan, dan aksesibilitas belum dinilai.'};
 });
 for(let i=0;i<openingSegments.length;i++){
  for(let j=i+1;j<openingSegments.length;j++){
   const a=openingSegments[i],b=openingSegments[j];
   const overlap=Math.min(a.hi,b.hi)-Math.max(a.lo,b.lo);
   if(a.id!==b.id&&a.room===b.room&&a.wall===b.wall&&overlap>.001){
    warnings.push({code:'OPENING_OVERLAP',room:a.room,openings:[a.id,b.id],message:'Bukaan '+a.id+' dan '+b.id+' bertumpang tindih pada dinding ruang '+a.room+'. Atur ulang posisi atau lebarnya.'});
   }
  }
 }
 const windowClearanceReview=windowReview.map((w)=>{
  const segment=openingSegments.find(s=>s.kind==='window'&&s.id===w.id);
  const furniture=(model.objects||[]).filter(o=>o&&o.id&&['bed','sofa','kitchen','toilet','sink','table','chair','wardrobe','fridge','stove'].includes(String(o.kind||'').toLowerCase())&&[o.x,o.y,o.w,o.h].every(v=>Number.isFinite(Number(v))));
  const obstructions=segment?furniture.filter(o=>{
   const x=Number(o.x),y=Number(o.y),width=Number(o.w),height=Number(o.h);
   if(width<=0||height<=0)return false;
   if(segment.wall.charAt(0)==='h'){
    const wallY=Number(segment.wall.slice(2));
    return y<=wallY+.001&&y+height>=wallY-.001&&Math.min(x+width,segment.hi)-Math.max(x,segment.lo)>.001;
   }
   const wallX=Number(segment.wall.slice(2));
   return x<=wallX+.001&&x+width>=wallX-.001&&Math.min(y+height,segment.hi)-Math.max(y,segment.lo)>.001;
  }).map(o=>({id:o.id,name:o.name||o.kind})):[];
  const status=!segment?'not-assessable':obstructions.length?'opening-obstructed':'opening-plane-clear';
  if(obstructions.length)warnings.push({code:'WINDOW_OPENING_OBSTRUCTED',window:w.id,objects:obstructions.map(o=>o.id),message:'Area jendela '+w.id+' berpotongan dengan elemen '+obstructions.map(o=>o.name).join(', ')+'. Jauhkan elemen dari bidang bukaan atau tinjau ulang posisi jendela.'});
  return {window:w.id,status,obstructions,verticalClearance:'not-assessed',note:'Pemeriksaan ini hanya mendeteksi perpotongan tapak objek dengan bidang bukaan; tinggi furnitur, ruang operasi daun/jendela, ventilasi, dan akses pemeliharaan belum dinilai.'};
 });
 const graph={};rooms.forEach(r=>{graph[r.name]=[];});
 const graphEdges=[];
 const isExteriorSource=value=>/^(luar|eksterior|exterior|outside|outdoor)$/i.test(String(value||'').trim());
 doorReview.forEach(d=>{
  d.externalSource=isExteriorSource(d.from);
  if(d.main&&!d.externalSource)warnings.push({code:'MAIN_ENTRY_SOURCE_REVIEW',door:d.id,message:'Pintu utama '+d.id+' belum dinyatakan berasal dari luar bangunan; koneksi ke ruang tidak boleh dianggap sebagai akses masuk tapak.'});
 });
 const mainEntries=doorReview.filter(d=>d.main&&d.externalSource&&d.toReferenceValid&&roomByName[d.to]&&d.positionValid&&d.withinWall&&d.exteriorWallValid);
  doorReview.forEach(d=>{
   if(d.connectsRooms){
    graph[d.from].push(d.to);graph[d.to].push(d.from);
    graphEdges.push({from:d.from,to:d.to,doorId:d.id});
   }
  });
 const relationRules=[
  {key:'kitchen-dining',a:/dapur/,b:/makan/,label:'Dapur dan ruang makan'},
  {key:'family-dining',a:/keluarga/,b:/makan/,label:'Ruang keluarga dan ruang makan'},
  {key:'bath-laundry',a:/mandi|toilet|wc/,b:/cuci|jemur/,label:'Kamar mandi dan area cuci/jemur'}
 ];
 const functionalRelationships=relationRules.map(rule=>{
  const left=rooms.filter(r=>rule.a.test(r.name.toLowerCase())),right=rooms.filter(r=>rule.b.test(r.name.toLowerCase()));
  if(!left.length||!right.length)return {key:rule.key,label:rule.label,status:'not-applicable',pairs:[]};
  const pairs=[];
  left.forEach(a=>right.forEach(b=>{
   const edge=adjacency.find(x=>(x.a===a.id&&x.b===b.id)||(x.a===b.id&&x.b===a.id));
   const doors=doorReview.filter(d=>d.connectsRooms&&((d.from===a.name&&d.to===b.name)||(d.from===b.name&&d.to===a.name)));
   const adjacent=!!edge&&edge.length>=.6;
   pairs.push({roomA:a.name,roomB:b.name,sharedWall:Number(edge?edge.length:0),adjacent,doorConnected:doors.length>0,doorIds:doors.map(d=>d.id),accessStatus:doors.length?'connected-by-valid-door':adjacent?'adjacent-without-validated-door':'not-adjacent'});
  }));
  const adjacent=pairs.some(p=>p.adjacent);
  const connected=pairs.some(p=>p.doorConnected);
  if(!adjacent)warnings.push({code:'FUNCTIONAL_ADJACENCY_REVIEW',relationship:rule.key,message:rule.label+' belum berbatasan langsung. Periksa jarak, akses, dan kebutuhan penghuni; hubungan ini adalah rekomendasi tata ruang, bukan aturan wajib.'});
  else if(!connected)warnings.push({code:'FUNCTIONAL_ACCESS_REVIEW',relationship:rule.key,message:rule.label+' sudah berdekatan, tetapi belum ada pintu yang tervalidasi menghubungkan keduanya. Kedekatan bukan bukti akses.'});
  return {key:rule.key,label:rule.label,status:connected?'connected-by-valid-door':adjacent?'adjacent-without-validated-door':'not-adjacent',adjacent,connectedByDoor:connected,pairs};
 });
 const reached={},accessPaths={};
 const entryCounts={};mainEntries.forEach(d=>{entryCounts[d.to]=(entryCounts[d.to]||0)+1;});
 // Trace the shortest valid door path independently from every exterior entry.
 // This preserves alternate entry routes instead of silently assigning a room to
 // whichever entrance happened to be visited first.
 mainEntries.forEach(entry=>{
  const visited={},queue=[entry.to],routes={};
  visited[entry.to]=true;
  routes[entry.to]={entryDoor:entry.id,entryRoom:entry.to,rooms:[entry.to],doors:[],distance:0};
  while(queue.length){
   const name=queue.shift();
   (graph[name]||[]).forEach(next=>{
    if(!visited[next]){
     const edge=graphEdges.find(e=>(e.from===name&&e.to===next)||(e.from===next&&e.to===name));
     visited[next]=true;
     routes[next]={entryDoor:entry.id,entryRoom:entry.to,rooms:routes[name].rooms.concat(next),doors:routes[name].doors.concat(edge?[edge.doorId]:[]),distance:routes[name].distance+1};
     queue.push(next);
    }
   });
  }
  Object.keys(routes).forEach(name=>{
   reached[name]=true;
   if(!accessPaths[name])accessPaths[name]={entryDoor:routes[name].entryDoor,entryRoom:routes[name].entryRoom,rooms:routes[name].rooms,doors:routes[name].doors,distance:routes[name].distance,entryRoutes:[]};
   accessPaths[name].entryRoutes.push(routes[name]);
  });
 });
 Object.keys(accessPaths).forEach(name=>{
  accessPaths[name].entryRoutes.forEach(route=>{
   const routeDoorIds=[route.entryDoor].concat(route.doors||[]);
   const routeDoors=routeDoorIds.map(id=>doorReview.find(d=>d.id===id)).filter(Boolean);
   const widths=routeDoors.filter(d=>d.widthProvided&&Number.isFinite(d.width)&&d.width>0);
   const missing=routeDoors.filter(d=>!d.widthProvided||!Number.isFinite(d.width)||d.width<=0);
   route.doorWidthReview={
    doors:routeDoors.map(d=>({id:d.id,nominalWidth:d.widthProvided&&Number.isFinite(d.width)?d.width:null,status:!d.widthProvided||!Number.isFinite(d.width)||d.width<=0?'not-provided':d.width<.8?'review-below-0.80m':'nominal-width-at-least-0.80m'})),
    minimumNominalWidth:widths.length?Math.min.apply(null,widths.map(d=>d.width)):null,
    missingWidthDoorIds:missing.map(d=>d.id),
    narrowDoorIds:widths.filter(d=>d.width<.8).map(d=>d.id),
    status:missing.length?'incomplete':widths.some(d=>d.width<.8)?'review-required':'nominal-width-screened',
    clearWidth:'not-assessed',
    note:'Lebar yang tercatat adalah lebar nominal input, bukan lebar bersih setelah kusen/daun pintu. Ukur lebar bersih aktual dan periksa ayunan serta aksesibilitas di gambar kerja.'
   };
   if(route.doorWidthReview.narrowDoorIds.length)warnings.push({code:'ACCESS_ROUTE_NARROW_DOOR',room:name,entryDoor:route.entryDoor,doors:route.doorWidthReview.narrowDoorIds,message:'Jalur menuju '+name+' memiliki pintu kandidat dengan lebar nominal di bawah 0,80 m. Periksa fungsi ruang dan lebar bersih sesuai aturan yang berlaku.'});
   if(missing.length)warnings.push({code:'ACCESS_ROUTE_DOOR_WIDTH_MISSING',room:name,entryDoor:route.entryDoor,doors:route.doorWidthReview.missingWidthDoorIds,message:'Lebar nominal satu atau lebih pintu pada jalur menuju '+name+' belum diisi; pemeriksaan lebar jalur belum lengkap.'});
  });
  accessPaths[name].entryRoutes.sort((a,b)=>a.distance-b.distance);
 });
 const unreachable=rooms.filter(r=>!reached[r.name]).map(r=>r.name);
 const corridorRooms=rooms.filter(r=>/(koridor|selasar|lorong|hallway|\bhall\b)/i.test(r.name));
 const corridorDiagnostics=corridorRooms.map(r=>{
  const connectedRooms=Array.from(new Set(graph[r.name]||[]));
  const entryDoors=mainEntries.filter(d=>d.to===r.name).map(d=>d.id);
  const corridorWidth=Number(Math.min(r.w,r.h).toFixed(2));
  const corridorLength=Number(Math.max(r.w,r.h).toFixed(2));
  const circulationConnections=connectedRooms.length+entryDoors.length;
  const deadEndCandidate=!!reached[r.name]&&circulationConnections<=1;
  return {room:r.name,reachable:!!reached[r.name],entryDoors,connectedRooms,connectedRoomCount:connectedRooms.length,circulationConnectionCount:circulationConnections,accessPath:accessPaths[r.name]||null,geometry:{widthM:corridorWidth,lengthM:corridorLength,widthSource:'room rectangle short side',clearWidth:'not-assessed'},deadEndCandidate,circulationStatus:!reached[r.name]?'unreachable':deadEndCandidate?'potential-dead-end':circulationConnections===2&&connectedRooms.length===2?'through-route':circulationConnections===2&&entryDoors.length===1&&connectedRooms.length===1?'entry-and-room-link':'multi-connection',status:!reached[r.name]?'unreachable':connectedRooms.length===0?'entry-only':'connected',limitations:'Graf hanya memakai pintu kandidat yang tervalidasi. Lebar bersih, ayunan pintu, hambatan, jarak tempuh aktual, arah evakuasi, dan ketentuan koridor belum dinilai.'};
 });
 corridorDiagnostics.filter(c=>c.status==='unreachable').forEach(c=>warnings.push({code:'CORRIDOR_UNREACHABLE',room:c.room,message:'Koridor '+c.room+' tidak memiliki jalur pintu tervalidasi dari pintu masuk luar.'}));
 corridorDiagnostics.filter(c=>c.deadEndCandidate).forEach(c=>warnings.push({code:'CORRIDOR_POTENTIAL_DEAD_END',room:c.room,connectedRooms:c.connectedRooms,message:'Koridor '+c.room+' hanya memiliki '+c.connectedRoomCount+' hubungan ruang melalui pintu yang tervalidasi; periksa apakah ini memang jalan buntu yang disengaja dan apakah ruang yang dilayani sudah memiliki akses memadai.'}));
 const duplicateEntryRooms=Object.keys(entryCounts).filter(name=>entryCounts[name]>1);
 if(duplicateEntryRooms.length)warnings.push({code:'DUPLICATE_EXTERIOR_ENTRY',rooms:duplicateEntryRooms,message:'Ada lebih dari satu pintu masuk utama yang tervalidasi menuju ruang yang sama: '+duplicateEntryRooms.join(', ')+'. Periksa apakah ini memang disengaja.'});
 const roomConnectivity={hasExteriorEntry:mainEntries.length>0,entryCount:mainEntries.length,connected:mainEntries.length>0&&unreachable.length===0&&duplicateRoomNames.length===0,entryRooms:mainEntries.map(d=>d.to),duplicateEntryRooms,unreachable,duplicateRoomNames,accessPaths,corridorDiagnostics,graph,graphEdges};
 doorReview.filter(d=>!d.heightProvided).forEach(d=>warnings.push({code:'DOOR_HEIGHT_NOT_PROVIDED',door:d.id,message:'Tinggi pintu '+d.id+' belum diisi; elevasi hanya menandai lokasi bukaan dan tidak menggambar tinggi asumsi.'}));
 doorReview.filter(d=>d.heightProvided&&!d.heightValid).forEach(d=>warnings.push({code:'DOOR_HEIGHT_REVIEW',door:d.id,message:'Tinggi pintu '+d.id+' tidak valid atau melebihi tinggi dinding input.'}));
 doorReview.filter(d=>d.width<.8).forEach(d=>warnings.push({code:'DOOR_WIDTH_REVIEW',door:d.id,message:'Kandidat pintu '+d.id+' hanya '+d.width.toFixed(2)+' m; periksa dan sesuaikan lebar bersih sesuai fungsi, aksesibilitas, dan aturan setempat.'}));
 if(!doorReview.length)warnings.push({code:'NO_DOOR_CANDIDATE',message:'Belum ada kandidat pintu. Tentukan akses ruang secara manual.'});
 if(!mainEntries.length)warnings.push({code:'NO_EXTERIOR_ENTRY',message:'Belum ada pintu masuk dari luar yang terhubung ke ruang. Tentukan akses utama secara manual.'});
 if(unreachable.length)warnings.push({code:'ROOMS_NOT_REACHABLE',message:'Ruang belum terhubung melalui kandidat pintu dari akses luar: '+unreachable.join(', ')+'. Perlu koridor atau bukaan yang dirancang ulang.'});
 if(!windowReview.length)warnings.push({code:'NO_WINDOW_CANDIDATE',message:'Belum ada kandidat jendela. Tentukan bukaan dan ventilasi secara manual.'});
 if(pkg.soilAssessment&&pkg.soilAssessment.foundationStatus)warnings.push({code:'STRUCTURAL_REVIEW',message:'Gambar pondasi dan struktur harus menunggu data geoteknik serta desain struktur.'});
  const dimensionWarnings=warnings.filter(x=>x.code==='ROOM_AREA_REVIEW'||x.code==='ROOM_DIMENSION_REVIEW'||x.code==='ROOM_NARROW');
  const boundsOk=!errors.some(x=>x.code==='ROOM_OUT_OF_BOUNDS'||x.code==='ROOM_OUTSIDE_PARCEL_SHAPE');
  const overlapOk=!errors.some(x=>x.code==='ROOM_OVERLAP');
  const dimensionsOk=dimensionWarnings.length===0;
  const geometryOk=boundsOk&&overlapOk;
  return {version:'1.10.6',units:'meter',plot:{width:W,depth:H,area:Number(((polygon&&geometry&&parcelValid)?geometry.area(polygon):W*H).toFixed(2)),polygon:polygon||null},rooms:roomRows,adjacency,doorReview,doorClearanceReview,windowReview,windowClearanceReview,roomConnectivity,invalidReferences,functionalRelationships,errors,warnings,checks:{bounds:boundsOk,overlap:overlapOk,parcelBoundary:parcelValid,geometry:geometryOk&&parcelValid,roomDimensions:dimensionsOk,roomDimensionStatus:dimensionsOk?'no-basic-issue-detected':'review-required',roomDimensionWarnings:dimensionWarnings.map(x=>x.message),openings:'candidate-review-required',roomConnectivity:roomConnectivity.connected&&!duplicateRoomNames.length,accessPathStatus:mainEntries.length===0?'no-exterior-entry':unreachable.length?'disconnected-rooms':mainEntries.length>1?'multiple-exterior-entries':'single-exterior-entry',functionalAdjacency:functionalRelationships.every(x=>x.status!=='not-adjacent'),circulation:'review-required',ventilation:'not-validated',accessibility:'not-validated',structure:'not-calculated'},readiness:errors.length?'needs-correction':warnings.length?'needs-review':'geometry-checked'};
}
window.TukangKitArchitecturalEngine={version:'1.10.5',analyze};
})();