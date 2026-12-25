(function(){
'use strict';
function complete(scene){
 if(!scene||!scene.ok||!scene.room)return scene;
 var r=scene.room,w=r.width,d=r.depth,h=r.height;
 var instances=scene.instances;
 function add(id,code,dimensions,position,rotation){
  instances.push({id:id,code:code,dimensions:dimensions,position:position,rotation:rotation||0});
 }
 // Conceptual foundation pads below the four corner supports.
 var pad={length:.6,width:.6,thickness:.2};
 [[.15,.15],[w-.15,.15],[.15,d-.15],[w-.15,d-.15]].forEach(function(p,i){
  add('room-footing-'+(i+1),'POND-SET-001',pad,{x:p[0],y:p[1],z:-.2});
 });
 // Four corner columns, aligned with the perimeter beam axes.
 var col={width:.2,depth:.2,height:h};
 [[.15,.15],[w-.15,.15],[.15,d-.15],[w-.15,d-.15]].forEach(function(p,i){
  add('room-column-'+(i+1),'KOL-BET-001',col,{x:p[0],y:p[1],z:0});
 });
 // Perimeter beams are shown as conceptual framing only.
 var beamX={length:w-.3,width:.2,depth:.25};
 add('room-beam-front','BAL-BET-001',beamX,{x:w/2,y:.15,z:h-.25});
 add('room-beam-back','BAL-BET-001',beamX,{x:w/2,y:d-.15,z:h-.25});
 var beamY={length:d-.3,width:.2,depth:.25};
 add('room-beam-left','BAL-BET-001',beamY,{x:.15,y:d/2,z:h-.25},90);
 add('room-beam-right','BAL-BET-001',beamY,{x:w-.15,y:d/2,z:h-.25},90);
 // Separate ceiling and roof layers make the cutaway and layer inspection useful.
 add('room-ceiling-001','PEL-BET-001',{length:w,width:d,thickness:.06},{x:w/2,y:d/2,z:h-.16});
 add('room-roof-deck-001','PEL-BET-001',{length:w,width:d,thickness:.1},{x:w/2,y:d/2,z:h+.02});
 // Basic electrical and ventilation fixtures for the room-services test.
 add('room-ceiling-light-001','LMP-LED-001',{width:.3,depth:.3,height:.06},{x:w*.28,y:d/2,z:h-.22});
 add('room-ceiling-fan-001','KIP-PLF-001',{width:1,depth:1,height:.15},{x:w*.72,y:d/2,z:h-.31});
 add('room-light-switch-001','SKR-LST-001',{width:.08,depth:.04,height:.12},{x:.35,y:.04,z:1.2});
 add('room-power-outlet-001','STP-LST-001',{width:.08,depth:.04,height:.12},{x:.35,y:.04,z:.35});
 add('room-vent-grille-001','GRL-VNT-001',{width:.25,depth:.06,height:.25},{x:w-.45,y:d-r.wallThickness/2-.03,z:2.2});
 scene.summary=scene.summary||{};
 scene.summary.footingCount=4;scene.summary.columnCount=4;scene.summary.beamCount=4;
 scene.summary.ceilingCount=1;scene.summary.roofDeckCount=1;
 scene.summary.lightCount=1;scene.summary.fanCount=1;scene.summary.switchCount=1;scene.summary.outletCount=1;scene.summary.ventGrilleCount=1;
 scene.summary.assetCount=instances.length;
 scene.warnings=scene.warnings||[];
 scene.warnings.push('Struktur contoh (pondasi, kolom, balok, pelat atas) hanya untuk pengujian tampilan dan hubungan aset. Ukuran, posisi, tulangan, sambungan, dan kelayakan wajib ditentukan dari data tanah serta desain insinyur; bukan gambar kerja konstruksi.');
 return scene;
}
function build(input){var base=window.TukangKitRoomBuilder;if(!base)return {ok:false,errors:['Pembentuk ruang dasar belum dimuat.'],instances:[]};return complete(base.build(input));}
window.TukangKitRoomCompletion={version:'0.1.1',complete:complete,build:build};
})();