(function(){
'use strict';
function n(v){var x=Number(v);return Number.isFinite(x)?x:0;}
function unique(a){return Array.from(new Set(a.map(function(x){return Number(x.toFixed(3));}))).sort(function(x,y){return x-y;});}
function edgeFor(room,x,y,eps){
 eps=eps||.05;
 if(Math.abs(y-room.y)<=eps)return {axis:'h',coordinate:room.y,start:room.x,end:room.x+room.w};
 if(Math.abs(y-(room.y+room.h))<=eps)return {axis:'h',coordinate:room.y+room.h,start:room.x,end:room.x+room.w};
 if(Math.abs(x-room.x)<=eps)return {axis:'v',coordinate:room.x,start:room.y,end:room.y+room.h};
 if(Math.abs(x-(room.x+room.w))<=eps)return {axis:'v',coordinate:room.x+room.w,start:room.y,end:room.y+room.h};
 return null;
}
function build(plan,options){
 options=options||{};plan=plan||{};
 var rooms=Array.isArray(plan.rooms)?plan.rooms:[],wallHeight=n(options.wallHeight)||3,thickness=n(options.wallThickness)||.12,errors=[],warnings=[],walls=Object.create(null),openings=[],connections=[];
 if(!rooms.length)return {ok:false,errors:['Denah belum memiliki ruang untuk dibentuk menjadi aset dinding.'],warnings:[],instances:[],connections:[],openings:[]};
 if(wallHeight<.2||wallHeight>6)return {ok:false,errors:['Tinggi dinding harus 0,20–6 m.'],warnings:[],instances:[],connections:[],openings:[]};
 if(thickness<.06||thickness>.3)return {ok:false,errors:['Tebal dinding harus 0,06–0,30 m.'],warnings:[],instances:[],connections:[],openings:[]};
 function wallIdentity(room,side){var owner=String(room.id||room.name||'room').trim().replace(/[^a-zA-Z0-9_-]+/g,'-');return 'wall:'+owner+':'+side;}
 function wallSpec(room,side){var sides=room.wallSides||room.wallProperties||{},spec=sides[side]||{},t=n(spec.thickness)||n(room.wallThickness)||thickness,h=n(spec.height)||n(room.wallHeight)||wallHeight;if(t<.06||t>.3){warnings.push('Tebal dinding '+(room.name||'ruang')+' sisi '+side+' di luar 0,06–0,30 m; nilai bawaan digunakan.');t=thickness;}if(h<.2||h>6){warnings.push('Tinggi dinding '+(room.name||'ruang')+' sisi '+side+' di luar 0,20–6 m; nilai bawaan digunakan.');h=wallHeight;}return {thickness:t,height:h,material:String(spec.material||room.wallMaterial||'bata-merah'),finish:String(spec.finish||room.wallFinish||'')};}
 function addWall(room,side,axis,coordinate,start,end){
  if(end-start<.2)return;
  var spec=wallSpec(room,side),key=axis+':'+coordinate.toFixed(3)+':'+start.toFixed(3)+':'+end.toFixed(3),identity=wallIdentity(room,side);
  if(!walls[key])walls[key]={key:key,axis:axis,coordinate:coordinate,start:start,end:end,rooms:[],ids:[],cuts:[],thickness:spec.thickness,height:spec.height,material:spec.material,finish:spec.finish};
  if(walls[key].rooms.indexOf(room.name)<0)walls[key].rooms.push(room.name);
  if(walls[key].ids.indexOf(identity)<0)walls[key].ids.push(identity);
 }
 rooms.forEach(function(r){
  addWall(r,'top','h',r.y,r.x,r.x+r.w);
  addWall(r,'bottom','h',r.y+r.h,r.x,r.x+r.w);
  addWall(r,'left','v',r.x,r.y,r.y+r.h);
  addWall(r,'right','v',r.x+r.w,r.y,r.y+r.h);
 });
 var rawWalls=Object.keys(walls).map(function(k){return walls[k];}),wallList=[];rawWalls.sort(function(a,b){return a.axis.localeCompare(b.axis)||a.coordinate-b.coordinate||a.start-b.start;});rawWalls.forEach(function(w){var last=wallList[wallList.length-1];if(last&&last.axis===w.axis&&Math.abs(last.coordinate-w.coordinate)<.001&&w.start<=last.end+.001&&Math.abs(last.thickness-w.thickness)<.0001&&Math.abs(last.height-w.height)<.0001&&last.material===w.material&&last.finish===w.finish){last.end=Math.max(last.end,w.end);w.rooms.forEach(function(name){if(last.rooms.indexOf(name)<0)last.rooms.push(name);});(w.ids||[]).forEach(function(id){if(last.ids.indexOf(id)<0)last.ids.push(id);});}else wallList.push({key:w.key,axis:w.axis,coordinate:w.coordinate,start:w.start,end:w.end,rooms:w.rooms.slice(),ids:w.ids.slice(),cuts:[],thickness:w.thickness,height:w.height,material:w.material,finish:w.finish});});wallList.forEach(function(w){w.key=w.axis+':'+w.coordinate.toFixed(3)+':'+w.start.toFixed(3)+':'+w.end.toFixed(3);w.id=w.ids[0]||('wall:'+w.key);});
 wallList.forEach(function(a,i){wallList.slice(i+1).forEach(function(b){if(a.axis===b.axis)return;var h=a.axis==='h'?a:b,v=a.axis==='v'?a:b,x=v.coordinate,y=h.coordinate;if(x<h.start-.001||x>h.end+.001||y<v.start-.001||y>v.end+.001)return;var hEnd=Math.abs(x-h.start)<.001||Math.abs(x-h.end)<.001,vEnd=Math.abs(y-v.start)<.001||Math.abs(y-v.end)<.001,type=hEnd&&vEnd?'corner':(hEnd||vEnd?'tee':'cross'),key=x.toFixed(3)+':'+y.toFixed(3);if(!connections.some(function(c){return c.key===key;}))connections.push({id:'joint-'+(connections.length+1),key:key,type:type,x:x,y:y,angle:90,wallIds:[h.id,v.id],rooms:Array.from(new Set(h.rooms.concat(v.rooms)))});});});
 function addOpening(roomName,x,y,width,bottom,top,kind,id,attachment){
  attachment=attachment||{};
  var attachedWall=attachment.wallId?wallList.find(function(w){return w.key===attachment.wallId||w.id===attachment.wallId||(w.ids||[]).indexOf(attachment.wallId)>=0;}):null;
  if(attachedWall&&Number.isFinite(Number(attachment.offset))){var along=Number(attachment.offset);if(attachedWall.axis==='h'){x=attachedWall.start+along;y=attachedWall.coordinate;}else{x=attachedWall.coordinate;y=attachedWall.start+along;}roomName=roomName||attachedWall.rooms[0];}
  var room=rooms.find(function(r){return r.name===roomName;});
  if(!room){warnings.push(id+': ruang bukaan tidak ditemukan; bukaan tidak dibuat.');return;}
  var edge=edgeFor(room,n(x),n(y));
  if(!edge){warnings.push(id+': koordinat tidak berada pada tepi ruang; bukaan tidak dipotong dari dinding.');return;}
  var lo=n(edge.axis==='h'?x:y)-n(width)/2,hi=n(edge.axis==='h'?x:y)+n(width)/2;
  var wall=wallList.find(function(w){return w.axis===edge.axis&&Math.abs(w.coordinate-edge.coordinate)<.025&&lo>=w.start-.001&&hi<=w.end+.001;});
  if(!wall||!(width>0)||!Number.isFinite(width)||bottom<0||top<=bottom||(wall&&top>wall.height+.001)){warnings.push(id+': ukuran/posisi bukaan belum valid terhadap tinggi dinding; dinding dipertahankan utuh.');return;}
  var overlapsExisting=wall&&wall.cuts.some(function(c){var horizontal=Math.min(hi,c.hi)-Math.max(lo,c.lo),vertical=Math.min(top,c.top)-Math.max(bottom,c.bottom);return horizontal>.001&&vertical>.001;});
  if(overlapsExisting){warnings.push(id+': bukaan bertumpuk dengan pintu/jendela lain pada dinding yang sama; bukaan baru ditolak agar geometri dinding dan RAB tidak terhitung ganda.');return;}
  if(!wall.cuts.some(function(c){return c.id===id;})){wall.cuts.push({lo:lo,hi:hi,bottom:bottom,top:top,kind:kind,id:id});openings.push({id:id,kind:kind,room:roomName,wall:wall.key,wallId:wall.id,axis:edge.axis,x:n(x),y:n(y),offset:Number((((edge.axis==='h'?x:y)-wall.start)).toFixed(3)),width:width,sill:bottom,head:top,height:top-bottom,hingeSide:attachment.hingeSide||null,swingDirection:attachment.swingDirection||null,swingAngle:attachment.swingAngle==null?null:n(attachment.swingAngle),handleSide:attachment.handleSide||null,hingeCount:attachment.hingeCount==null?null:n(attachment.hingeCount),frameThickness:attachment.frameThickness==null?null:n(attachment.frameThickness),leafThickness:attachment.leafThickness==null?null:n(attachment.leafThickness),glazing:attachment.glazing||null,glazingThickness:attachment.glazingThickness==null?null:n(attachment.glazingThickness),frameMaterial:attachment.frameMaterial||null});}
 }
var planObjects=Array.isArray(plan.objects)?plan.objects:[];
 var planDoorObjects=planObjects.filter(function(o){return o&&o.kind==='door';});
 var planWindowObjects=planObjects.filter(function(o){return o&&o.kind==='window';});
 function objectCenter(o){return {x:n(o.x)+Math.max(0,n(o.w))/2,y:n(o.y)+Math.max(0,n(o.h))/2};}
 var doorInputs=Array.isArray(options.doors)?options.doors.slice():planDoorObjects.map(function(o){var c=objectCenter(o);return {from:o.from||'Luar',to:o.to||o.room||'',x:c.x,y:c.y,width:Math.max(n(o.w),n(o.h)),height:o.height,wallId:o.wallId||o.attachedWallId||null,offset:o.wallOffset==null?o.offset:o.wallOffset,sourceObjectId:o.id,hingeSide:o.hingeSide,swingDirection:o.swingDirection,swingAngle:o.swingAngle,handleSide:o.handleSide,hingeCount:o.hingeCount,frameThickness:o.frameThickness,leafThickness:o.leafThickness,frameMaterial:o.frameMaterial};});
 var windowInputs=Array.isArray(options.windows)?options.windows.slice():planWindowObjects.map(function(o){var c=objectCenter(o);return {room:o.room||'',x:c.x,y:c.y,width:Math.max(n(o.w),n(o.h)),sill:o.sill,head:o.head,wallId:o.wallId||o.attachedWallId||null,offset:o.wallOffset==null?o.offset:o.wallOffset,sourceObjectId:o.id,frameThickness:o.frameThickness,glazingThickness:o.glazingThickness,frameMaterial:o.frameMaterial,glazing:o.glazing};});
 if(!Array.isArray(options.doors)){
  var seenPairs=Object.create(null);
  doorInputs.forEach(function(d){if(d.from&&d.to)seenPairs[[String(d.from),String(d.to)].sort().join('|')]=true;});
  rooms.forEach(function(a,i){rooms.slice(i+1).forEach(function(b){
   var axis='',coordinate=0,start=0,end=0;
   if(Math.abs(a.x+a.w-b.x)<.025||Math.abs(b.x+b.w-a.x)<.025){axis='v';coordinate=Math.abs(a.x+a.w-b.x)<.025?a.x+a.w:a.x;start=Math.max(a.y,b.y);end=Math.min(a.y+a.h,b.y+b.h);}
   else if(Math.abs(a.y+a.h-b.y)<.025||Math.abs(b.y+b.h-a.y)<.025){axis='h';coordinate=Math.abs(a.y+a.h-b.y)<.025?a.y+a.h:a.y;start=Math.max(a.x,b.x);end=Math.min(a.x+a.w,b.x+b.w);}
   var length=end-start,key=[a.name,b.name].sort().join('|');
   if(axis&&length>=.85&&!seenPairs[key]){seenPairs[key]=true;var width=Math.min(.9,length*.8),d={from:a.name,to:b.name,width:width,x:axis==='h'?(start+end)/2:coordinate,y:axis==='h'?coordinate:(start+end)/2,height:n(options.defaultDoorHeight)||2.1};doorInputs.push(d);}
  });});
  var entry=plan.mainEntryCandidate;
  if(entry&&entry.room&&entry.side&&!doorInputs.some(function(d){return String(d.to)===String(entry.room)&&/^(luar|eksterior|exterior|outside|outdoor)$/i.test(String(d.from||''));})){var r=rooms.find(function(x){return x.name===entry.room;});if(r){var side=String(entry.side).toLowerCase(),w=Math.min(.9,n(entry.nominalWidthM)||.9),d={from:'Luar',to:r.name,width:w,height:n(options.defaultDoorHeight)||2.1};if(side==='front'){d.x=r.x+r.w/2;d.y=r.y;}else if(side==='back'){d.x=r.x+r.w/2;d.y=r.y+r.h;}else if(side==='left'){d.x=r.x;d.y=r.y+r.h/2;}else if(side==='right'){d.x=r.x+r.w;d.y=r.y+r.h/2;}else d=null;if(d)doorInputs.unshift(d);}}
  if(doorInputs.length)warnings.push('Pintu yang dibuat otomatis adalah kandidat visual dari hubungan ruang; lebar/tinggi, posisi, arah ayun, kusen, dan akses wajib diperiksa. Tinggi default '+(n(options.defaultDoorHeight)||2.1).toFixed(2)+' m hanya asumsi pratinjau, bukan ukuran final.');
 }
 doorInputs.forEach(function(d,i){
  var id='door-'+i,attachedDoorWall=d.wallId?wallList.find(function(w){return w.key===d.wallId||w.id===d.wallId||(w.ids||[]).indexOf(d.wallId)>=0;}):null,roomsToTry=[d.to,d.from].concat(attachedDoorWall?attachedDoorWall.rooms:[]).filter(function(x){return x&&!/^(luar|eksterior|exterior|outside|outdoor)$/i.test(String(x));});
  var h=d.height==null||d.height===''?wallHeight:n(d.height);
  if(d.height==null||d.height==='')warnings.push(id+': tinggi pintu belum diisi; pratinjau memakai bukaan penuh setinggi dinding agar pintu tidak digambar dengan ukuran asumsi.');
  roomsToTry.forEach(function(name){addOpening(name,d.x,d.y,d.width,0,h,'door',id,d);});
 });
 windowInputs.forEach(function(w,i){
  var sill=n(w.sill),head=n(w.head);
  if(w.sill==null||w.sill===''||w.head==null||w.head===''){warnings.push('window-'+i+': tinggi ambang/kepala belum lengkap; dinding dipertahankan utuh.');return;}
  addOpening(w.room,w.x,w.y,w.width,sill,head,'window','window-'+i,w);
 });
 var instances=[];
 wallList.forEach(function(w,wi){
  var xs=[w.start,w.end],zs=[0,w.height];
  w.cuts.forEach(function(c){xs.push(Math.max(w.start,c.lo),Math.min(w.end,c.hi));zs.push(c.bottom,c.top);});
  xs=unique(xs.filter(function(x){return x>=w.start-.001&&x<=w.end+.001;}));
  zs=unique(zs.filter(function(z){return z>=0&&z<=w.height+.001;}));
  for(var i=0;i<xs.length-1;i++)for(var j=0;j<zs.length-1;j++){
   var x0=xs[i],x1=xs[i+1],z0=zs[j],z1=zs[j+1],cx=(x0+x1)/2,cz=(z0+z1)/2;
   var cut=w.cuts.some(function(c){return cx>c.lo-.001&&cx<c.hi+.001&&cz>c.bottom-.001&&cz<c.top+.001;});
   if(cut||x1-x0<.2||z1-z0<.2)continue;
   var id='wall-'+(wi+1)+'-'+(i+1)+'-'+(j+1),pos=w.axis==='h'?{x:cx,y:w.coordinate,z:z0}:{x:w.coordinate,y:cx,z:z0};
   var hasStartJoint=connections.some(function(j){return j.wallIds.indexOf(w.id)>=0&&Math.abs((w.axis==='h'?j.x:j.y)-x0)<.001&&Math.abs((w.axis==='h'?j.y:j.x)-w.coordinate)<.001;});var hasEndJoint=connections.some(function(j){return j.wallIds.indexOf(w.id)>=0&&Math.abs((w.axis==='h'?j.x:j.y)-x1)<.001&&Math.abs((w.axis==='h'?j.y:j.x)-w.coordinate)<.001;});instances.push({id:id,code:'DIND-BATA-001',dimensions:{length:Number((x1-x0).toFixed(3)),height:Number((z1-z0).toFixed(3)),thickness:w.thickness},position:pos,rotation:w.axis==='v'?90:0,wallId:w.id,wallFinish:w.finish||'',wallEndCaps:{start:!hasStartJoint,end:!hasEndJoint}});
  }
 });
 doorInputs.forEach(function(d,i){
  var opening=openings.find(function(o){return o.id==='door-'+i;});if(!opening)return;
  var room=rooms.find(function(r){return r.name===d.to||r.name===d.from;});
  var edge=room?edgeFor(room,n(d.x),n(d.y)):null;
  var doorRotation=opening.axis==='v'?90:0,doorMeta=opening;
  instances.push({id:'door-leaf-'+i,code:'PNT-STD-001',dimensions:{width:opening.width,height:opening.height,thickness:opening.leafThickness||.04},position:{x:opening.x,y:opening.y,z:0},rotation:doorRotation,sourceObjectId:d.sourceObjectId||null,openingMetadata:{hingeSide:opening.hingeSide,swingDirection:opening.swingDirection,swingAngle:opening.swingAngle,handleSide:opening.handleSide,hingeCount:opening.hingeCount,frameThickness:opening.frameThickness,leafThickness:opening.leafThickness,frameMaterial:opening.frameMaterial}});
  instances.push({id:'door-frame-'+i,code:'KUS-PNT-001',dimensions:{width:opening.width,height:opening.height,thickness:opening.frameThickness||.05},position:{x:opening.x,y:opening.y,z:0},rotation:doorRotation,sourceObjectId:d.sourceObjectId||null,openingMetadata:{frameMaterial:opening.frameMaterial}});
  var hingeCount=Math.max(2,Math.min(5,Math.round(Number(opening.hingeCount)||3))),hingeX=opening.x+(String(opening.hingeSide||'left').toLowerCase()==='right'?1:-1)*(opening.width/2-.04);
  for(var hingeIndex=0;hingeIndex<hingeCount;hingeIndex++){var hingeZ=opening.height*(hingeIndex+1)/(hingeCount+1);instances.push({id:'door-hinge-'+i+'-'+hingeIndex,code:'ENG-PNT-001',dimensions:{width:.08,height:.1,thickness:.012},position:{x:hingeX,y:opening.y,z:hingeZ},rotation:doorRotation,sourceObjectId:d.sourceObjectId||null,openingMetadata:{hingeSide:opening.hingeSide,index:hingeIndex+1,count:hingeCount}});}
  var handleX=opening.x+(String(opening.handleSide||'right').toLowerCase()==='left'?-1:1)*opening.width/2;
  instances.push({id:'door-handle-'+i,code:'HND-PNT-001',dimensions:{width:.12,height:.12,thickness:.03},position:{x:handleX,y:opening.y,z:Math.min(1.05,opening.height*.48)},rotation:doorRotation,sourceObjectId:d.sourceObjectId||null,openingMetadata:{handleSide:opening.handleSide}});
 });
 windowInputs.forEach(function(w,i){
  var opening=openings.find(function(o){return o.id==='window-'+i;});if(!opening)return;
  var room=rooms.find(function(r){return r.name===w.room;}),edge=room?edgeFor(room,n(w.x),n(w.y)):null;
  var windowRotation=opening.axis==='v'?90:0,windowFrame=Number(opening.frameThickness)||.05,glassThickness=Number(opening.glazingThickness)||.006;
  instances.push({id:'window-unit-'+i,code:'JND-STD-001',dimensions:{width:opening.width,height:opening.height,thickness:.06},position:{x:opening.x,y:opening.y,z:opening.sill},rotation:windowRotation,sourceObjectId:w.sourceObjectId||null,openingMetadata:{frameThickness:windowFrame,frameMaterial:opening.frameMaterial,glazing:opening.glazing,glazingThickness:glassThickness}});
  instances.push({id:'window-frame-'+i,code:'KUS-JND-001',dimensions:{width:opening.width,height:opening.height,thickness:windowFrame},position:{x:opening.x,y:opening.y,z:opening.sill},rotation:windowRotation,sourceObjectId:w.sourceObjectId||null,openingMetadata:{frameMaterial:opening.frameMaterial}});
  instances.push({id:'window-glass-'+i,code:'KCA-JND-001',dimensions:{width:Math.max(.1,opening.width-2*windowFrame),height:Math.max(.1,opening.height-2*windowFrame),thickness:glassThickness},position:{x:opening.x,y:opening.y,z:opening.sill+windowFrame},rotation:windowRotation,sourceObjectId:w.sourceObjectId||null,openingMetadata:{glazing:opening.glazing,glazingThickness:glassThickness}});
 });
 var objectCode={bed:'BD-BED-001',mattress:'BD-MAT-001',pillow:'BD-PIL-001',table:'BD-DSK-001',chair:'BD-CHR-001',closet:'BD-WRD-001',nightstand:'BD-NSD-001',mirror:'BD-MIR-001',curtain:'BD-CRT-001',toilet:'KLOSET-001',sink:'WASTAFEL-001',sofa:'FURN-SOFA-001',fridge:'FURN-FRIDGE-001',stove:'FURN-STOVE-001',car:'VEH-CAR-001',motorcycle:'VEH-MOTO-001',fence:'PAGAR-PANEL-001',tree:'SITE-TREE-001',pool:'SITE-POOL-001',fishpond:'SITE-FISHPOND-001',carport:'SITE-CARPORT-001',gate:'SITE-GATE-001',garden:'SITE-GARDEN-001',stairs:'SITE-STAIR-001',washingmachine:'BATH-WASHER-001',shower:'BATH-SHOWER-001',tv:'FURN-TV-001',lamp:'LMP-LED-001',ceilingfan:'KIP-PLF-001',switch:'SKR-LST-001',socket:'STP-LST-001',vent:'GRL-VNT-001'};
 planObjects.forEach(function(o,i){
  if(!o||!objectCode[o.kind]){if(o&&['door','window'].indexOf(o.kind)<0)warnings.push('Objek "'+String(o.name||o.kind||'tanpa nama')+'" belum memiliki aset 3D terhubung; tetap dipertahankan pada denah 2D.');return;}
  var code=objectCode[o.kind],width=Math.max(0,n(o.w)),depth=Math.max(0,n(o.h)),dimensions;
  if(o.kind==='bed'){
   dimensions={width:width,depth:depth,height:.38};
   if(width<1||width>2.2||depth<1.8||depth>2.4)warnings.push('Ukuran tempat tidur di luar rentang katalog umum; ukuran denah 2D tetap dipertahankan pada model 3D dan perlu pemeriksaan bentuk aset.');
  }else if(o.kind==='table'){
   dimensions={width:width,depth:depth,height:.75};
  }else if(o.kind==='chair'){
   dimensions={width:width,depth:depth,height:.85};
  }else if(o.kind==='closet'){
   dimensions={width:width,depth:depth,height:2};
  }else if(o.kind==='sofa'){
   dimensions={width:width,depth:depth,height:.85};
  }else if(o.kind==='fridge'){
   dimensions={width:width,depth:depth,height:1.7};
  }else if(o.kind==='stove'){
   dimensions={width:width,depth:depth,height:.15};
  }else if(o.kind==='car'){
   dimensions={width:width,depth:depth,height:1.5};
  }else if(o.kind==='motorcycle'){
   dimensions={width:width,depth:depth,height:1.2};
  }else if(o.kind==='fence'){
   dimensions={width:width,depth:.12,height:1.5};
  }else if(o.kind==='tree'){
   dimensions={width:Math.max(.5,width),depth:Math.max(.5,depth),height:Math.max(1,Math.min(8,Math.max(width,depth)*1.5))};
  }else if(o.kind==='pool'||o.kind==='fishpond'){
   dimensions={width:width,depth:depth,height:o.kind==='pool'?1.2:.8};
  }else if(o.kind==='carport'){
   dimensions={width:width,depth:depth,height:2.6};
  }else if(o.kind==='gate'){
   dimensions={width:width,depth:Math.max(.08,depth),height:2};
  }else if(o.kind==='garden'){
   dimensions={width:width,depth:depth,height:.15};
  }else if(o.kind==='stairs'){
   dimensions={width:width,depth:depth,height:Math.max(2.2,Math.min(3.5,depth*.7))};
  }else if(o.kind==='washingmachine'){
   dimensions={width:width,depth:depth,height:.85};
  }else if(o.kind==='shower'){
   dimensions={width:width,depth:depth,height:2.1};
  }else if(o.kind==='tv'){
   dimensions={width:width,depth:Math.max(.08,depth),height:.75};
  }else if(o.kind==='toilet'){
   dimensions={width:width,depth:depth,height:.42};
    if(width<.3||width>.8||depth<.5||depth>1)warnings.push('Ukuran kloset di luar rentang katalog umum; ukuran denah 2D tetap dipertahankan pada model 3D dan perlu pemeriksaan bentuk aset.');
  }else if(o.kind==='mattress'){
   dimensions={width:width,depth:depth,height:.18};
  }else if(o.kind==='pillow'){
   dimensions={width:width,depth:depth,height:.14};
  }else if(o.kind==='nightstand'){
   dimensions={width:width,depth:depth,height:.52};
  }else if(o.kind==='mirror'){
   dimensions={width:width,depth:Math.max(.025,depth),height:1.2};
  }else if(o.kind==='curtain'){
   dimensions={width:width,depth:Math.max(.025,depth),height:1.5};
  }else if(o.kind==='lamp'){
   dimensions={width:width,depth:depth,height:.12};
  }else if(o.kind==='ceilingfan'){
   dimensions={width:width,depth:depth,height:.22};
  }else if(o.kind==='switch'||o.kind==='socket'){
   dimensions={width:width,depth:Math.max(.025,depth),height:.04};
  }else if(o.kind==='vent'){
   dimensions={width:width,depth:Math.max(.025,depth),height:.16};
  }else{
   dimensions={width:width,depth:depth,height:.18};
  }
  if(Number.isFinite(Number(o.height))&&Number(o.height)>0)dimensions.height=Number(o.height);
  var center=objectCenter(o),rawRotation=Number(o.rotation),rotation=Number.isFinite(rawRotation)?((rawRotation%360)+360)%360:0;
  instances.push({id:'plan-object-'+i,code:code,dimensions:dimensions,position:{x:center.x,y:center.y,z:0},rotation:rotation,sourceObjectId:o.id||null});
 });
 if(!openings.length)warnings.push('Belum ada bukaan pintu/jendela yang lolos posisi; seluruh dinding ditampilkan utuh.');
 if(wallList.some(function(w){return w.rooms.length>1;}))warnings.push('Dinding bersama antar ruang digabung agar tidak tergambar dua kali.');
 return {ok:errors.length===0,errors:errors,warnings:warnings,instances:instances,connections:connections,openings:openings,walls:wallList.map(function(w,i){return {id:w.id,aliases:w.ids.slice(),key:w.key,axis:w.axis,coordinate:w.coordinate,start:w.start,end:w.end,length:Number((w.end-w.start).toFixed(3)),thickness:w.thickness,height:w.height,material:w.material,finish:w.finish,rooms:w.rooms.slice(),openings:w.cuts.map(function(c){return {id:c.id,kind:c.kind,start:c.lo,end:c.hi,width:Number((c.hi-c.lo).toFixed(3)),sill:c.bottom,head:c.top};})};}),schemaVersion:'1.0.0',summary:{roomCount:rooms.length,uniqueWallCount:wallList.length,wallPanelCount:instances.filter(function(a){return a.code==='DIND-BATA-001';}).length,openingCount:openings.length,doorAssetCount:instances.filter(function(a){return a.code==='PNT-STD-001';}).length,windowAssetCount:instances.filter(function(a){return a.code==='JND-STD-001';}).length,objectAssetCount:instances.filter(function(a){return ['BD-BED-001','BD-DSK-001','BD-CHR-001','BD-WRD-001','KLOSET-001','WASTAFEL-001','FURN-SOFA-001','FURN-FRIDGE-001','FURN-STOVE-001','VEH-CAR-001','VEH-MOTO-001','PAGAR-PANEL-001','SITE-TREE-001','SITE-POOL-001','SITE-FISHPOND-001','SITE-CARPORT-001','SITE-GATE-001','SITE-GARDEN-001','SITE-STAIR-001','BATH-WASHER-001','BATH-SHOWER-001','FURN-TV-001'].indexOf(a.code)>=0;}).length,assetCount:instances.length,wallHeight:wallHeight,wallThickness:thickness,wallPropertyCount:wallList.filter(function(w){return w.height!==wallHeight||w.thickness!==thickness||w.material!=='bata-merah'||!!w.finish;}).length,wallJointCount:connections.length}};
}
window.TukangKitAssetPlanBridge={version:'0.8.0',build:build};
})();