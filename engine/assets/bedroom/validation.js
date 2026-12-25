(function(){
'use strict';
function bounds(a){
 var d=a.dimensions||{},p=a.position||{},w=Number(d.width)||0,h=Number(d.height)||0,dep=Number(d.depth)||0;if(a.code==='BD-MIR-001'&&(Number(a.rotation)===90||Number(a.rotation)===270)){var swap=w;w=dep;dep=swap;}
 if(!w||!h||!dep)return null;
 return {left:(Number(p.x)||0)-w/2,right:(Number(p.x)||0)+w/2,front:(Number(p.y)||0)-dep/2,back:(Number(p.y)||0)+dep/2,bottom:Number(p.z)||0,top:(Number(p.z)||0)+h};
}
function overlap(a,b,eps){return Math.min(a.right,b.right)-Math.max(a.left,b.left)>eps&&Math.min(a.back,b.back)-Math.max(a.front,b.front)>eps&&Math.min(a.top,b.top)-Math.max(a.bottom,b.bottom)>eps;}
function validate(scene){
 var errors=[],warnings=[],items=(scene&&scene.instances)||[],room=(scene&&scene.room)||{};
 var primary=items.filter(function(a){return /^BD-/.test(a.code);});
 var boxes=primary.map(function(a){return {asset:a,b:bounds(a)};}).filter(function(x){return x.b;});
 boxes.forEach(function(x){
  var b=x.b;
  var margin=Math.max(0,(Number(room.wallThickness)||0)/2);if(b.left<margin-.005||b.front<margin-.005||b.right>room.width-margin+.005||b.back>room.depth-margin+.005)errors.push(x.asset.id+': aset keluar dari batas ruang bersih atau menembus bidang dinding.');
  if(b.bottom<-.005)errors.push(x.asset.id+': elevasi bawah aset berada di bawah lantai.');
  if(b.top>room.height+.005)errors.push(x.asset.id+': tinggi aset melewati plafon.');
 });
 for(var i=0;i<boxes.length;i++)for(var j=i+1;j<boxes.length;j++){
  var a=boxes[i],b=boxes[j];
  if(a.asset.code==='BD-BED-001'&&b.asset.code==='BD-MAT-001'||a.asset.code==='BD-MAT-001'&&b.asset.code==='BD-BED-001'||a.asset.code==='BD-MAT-001'&&b.asset.code==='BD-PIL-001'||a.asset.code==='BD-PIL-001'&&b.asset.code==='BD-MAT-001')continue;
  if(overlap(a.b,b.b,.015))errors.push(a.asset.id+' bertabrakan dengan '+b.asset.id+'.');
 }
 var bed=items.find(function(a){return a.code==='BD-BED-001';}),mat=items.find(function(a){return a.code==='BD-MAT-001';}),pill=items.find(function(a){return a.code==='BD-PIL-001';});
 if(bed&&mat){
  var top=(Number(bed.position&&bed.position.z)||0)+(Number(bed.dimensions&&bed.dimensions.height)||0);
  var bottom=Number(mat.position&&mat.position.z)||0;
  if(Math.abs(bottom-top)>.025)errors.push('Kasur tidak bertumpu pada rangka tempat tidur (selisih '+(bottom-top).toFixed(3)+' m).');
 }
 if(mat&&pill){
  var mt=(Number(mat.position&&mat.position.z)||0)+(Number(mat.dimensions&&mat.dimensions.height)||0);
  var pb=Number(pill.position&&pill.position.z)||0;
  if(Math.abs(pb-mt)>.035)warnings.push('Bantal perlu disetel agar menempel pada permukaan kasur.');
 }
 var door=items.find(function(a){return a.code==='PNT-STD-001';});
 if(door&&room.doorSwing!=='outward'){
  var dp=door.position||{},dd=door.dimensions||{},cx=Number(dp.x)||0,cy=Number(dp.y)||0;
  var swing={left:cx-(Number(dd.width)||.9)/2,right:cx+(Number(dd.width)||.9)/2,front:cy-.02,back:cy+Math.max(.85,Number(dd.width)||.9),bottom:0,top:2.1};
  boxes.forEach(function(x){if(overlap(x.b,swing,.03))warnings.push(x.asset.id+': periksa ruang ayun dan akses pintu.');});
 }
 if(!boxes.length)warnings.push('Belum ada aset furnitur utama yang dapat divalidasi.');
 return {ok:errors.length===0,errors:errors,warnings:warnings,checkedAssetCount:boxes.length,checks:['batas ruang bersih dan bidang dinding','elevasi dasar','tabrakan seluruh aset furnitur/interior','tumpuan kasur','ruang ayun pintu'],version:'1.0.0'};
}
window.TukangKitBedroomValidation={version:'1.0.0',validate:validate,bounds:bounds};
})();