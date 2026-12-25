(function(){
'use strict';
function number(v,fallback){var n=Number(v);return Number.isFinite(n)?n:fallback;}
function build(input){
 input=input||{};
 var width=number(input.width,4),depth=number(input.depth,3),height=number(input.height,2.8),thickness=number(input.wallThickness,.12),floorThickness=number(input.floorThickness,.1);
 var errors=[],warnings=[];
 if(width<1.5||width>20)errors.push('Lebar ruang harus 1,5–20 m.');
 if(depth<1.5||depth>20)errors.push('Panjang ruang harus 1,5–20 m.');
 if(height<2||height>6)errors.push('Tinggi ruang harus 2–6 m.');
 if(thickness<.06||thickness>.3)errors.push('Tebal dinding harus 0,06–0,30 m.');
 if(floorThickness<.06||floorThickness>.5)errors.push('Tebal pelat lantai harus 0,06–0,50 m.');
 var doorWidth=number(input.doorWidth,.9),doorHeight=number(input.doorHeight,2.1),windowWidth=number(input.windowWidth,1.2),windowHeight=number(input.windowHeight,1.2),windowSill=number(input.windowSill,.9);
 if(doorWidth<.5||doorWidth>1.5||doorWidth>=width-.2)errors.push('Lebar pintu tidak sesuai ukuran ruang.');
 if(doorHeight<1.5||doorHeight>3||doorHeight>=height)errors.push('Tinggi pintu tidak sesuai tinggi dinding.');
 if(windowWidth<.3||windowWidth>3||windowWidth>=width-.2)errors.push('Lebar jendela tidak sesuai ukuran ruang.');
 if(windowHeight<.3||windowHeight>2.5||windowSill<0||windowSill+windowHeight>height)errors.push('Posisi/tinggi jendela berada di luar bidang dinding.');
 if(errors.length)return {ok:false,errors:errors,warnings:warnings,instances:[],connections:[],summary:null};
 var room={name:'Ruang Uji',x:0,y:0,w:width,h:depth};
 var bridge=window.TukangKitAssetPlanBridge;
 if(!bridge)return {ok:false,errors:['Mesin pembentuk dinding belum dimuat.'],warnings:[],instances:[],connections:[],summary:null};
 var wall=bridge.build({rooms:[room]},{wallHeight:height,wallThickness:thickness,doors:[{from:'Luar',to:room.name,x:width/2,y:0,width:doorWidth,height:doorHeight}],windows:[{room:room.name,x:width/2,y:depth,width:windowWidth,sill:windowSill,head:windowSill+windowHeight}]});
 if(!wall.ok)return {ok:false,errors:wall.errors,warnings:wall.warnings,instances:[],connections:[],summary:null};
 var instances=wall.instances.slice();
 instances.push({id:'room-floor-001',code:'PEL-BET-001',dimensions:{length:width,width:depth,thickness:floorThickness},position:{x:width/2,y:depth/2,z:-floorThickness}});
 instances.push({id:'room-door-001',code:'PNT-STD-001',dimensions:{width:doorWidth,height:doorHeight,thickness:.04},position:{x:width/2,y:0,z:0}});
 instances.push({id:'room-window-001',code:'JND-STD-001',dimensions:{width:windowWidth,height:windowHeight,thickness:.06},position:{x:width/2,y:depth,z:windowSill}});
 instances.push({id:'room-door-frame-001',code:'KUS-PNT-001',dimensions:{width:doorWidth,height:doorHeight,thickness:.05},position:{x:width/2,y:0,z:0}});
 [1,2,3].forEach(function(n){instances.push({id:'room-door-hinge-'+n,code:'ENG-PNT-001',dimensions:{width:.08,height:.1,thickness:.003},position:{x:width/2-doorWidth/2+.04,y:0,z:doorHeight*n/4}});});
 instances.push({id:'room-door-handle-001',code:'HND-PNT-001',dimensions:{width:.12,height:.12,thickness:.03},position:{x:width/2+doorWidth/2-.08,y:0,z:1.05}});
 instances.push({id:'room-window-frame-001',code:'KUS-JND-001',dimensions:{width:windowWidth,height:windowHeight,thickness:.05},position:{x:width/2,y:depth,z:windowSill}});
 instances.push({id:'room-window-glass-001',code:'KCA-JND-001',dimensions:{width:Math.max(.2,windowWidth-.1),height:Math.max(.2,windowHeight-.1),thickness:.005},position:{x:width/2,y:depth,z:windowSill+.05}});

 warnings=warnings.concat(wall.warnings||[]);
 warnings.push('Pintu contoh memakai arah ayun keluar untuk menjaga ruang gerak di dalam kamar; area koridor luar tetap harus diperiksa.');
 warnings.push('Ini model geometri satu ruang untuk uji mesin. Pelat lantai, dinding, pintu, dan jendela bukan gambar kerja konstruksi atau verifikasi struktur.');
 return {ok:true,room:{name:room.name,width:width,depth:depth,height:height,wallThickness:thickness,floorThickness:floorThickness,doorWidth:doorWidth,doorHeight:doorHeight,windowWidth:windowWidth,windowHeight:windowHeight,windowSill:windowSill,doorSwing:'outward',area:Number((width*depth).toFixed(3))},instances:instances,connections:[],openings:wall.openings,errors:[],warnings:warnings,summary:{roomCount:1,wallPanelCount:wall.instances.length,floorCount:1,doorCount:1,windowCount:1,assetCount:instances.length,doorFrameCount:1,hingeCount:3,doorHandleCount:1,windowFrameCount:1,glassPanelCount:1,openingCount:wall.openings.length,wallHeight:height,wallThickness:thickness,floorThickness:floorThickness,doorWidth:doorWidth,doorHeight:doorHeight,windowWidth:windowWidth,windowHeight:windowHeight,windowSill:windowSill,floorArea:Number((width*depth).toFixed(3))}};
}
window.TukangKitRoomBuilder={version:'0.1.0',build:build};
})();