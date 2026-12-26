const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const window={};
for(const path of ['engine/asset-plan-bridge.js','engine/asset-rab-bridge.js']){
 vm.runInNewContext(fs.readFileSync(path,'utf8'),{window,Math,Number,Object,String,Array});
}
const plan={rooms:[{name:'Ruang uji',x:0,y:0,w:4,h:3}],objects:[
 {id:'door-front',kind:'door',name:'Pintu depan',room:'Ruang uji',from:'Luar',to:'Ruang uji',x:1.55,y:-.06,w:.9,h:.12,height:2.1},
 {id:'window-back',kind:'window',name:'Jendela belakang',room:'Ruang uji',x:1.4,y:2.94,w:1.2,h:.12,sill:.9,head:2.1}
]};
function rabAt(height){
 const scene=window.TukangKitAssetPlanBridge.build(plan,{wallHeight:height});
 assert.equal(scene.ok,true);
 return {scene,rab:window.TukangKitAssetRabBridge.build(scene.instances)};
}
const first=rabAt(3);
const wall=first.rab.rows.find(x=>x.itemCode==='ARS-DINDING-PASANG');
assert.ok(wall,'generated wall panels must become a billable RAB wall row');
assert.equal(wall.quantity,38.67,'wall area must deduct the measured door and window openings');
assert.equal(first.rab.rows.find(x=>x.itemCode==='ARS-UNIT-PINTU').quantity,1);
assert.equal(first.rab.rows.find(x=>x.itemCode==='ARS-UNIT-JENDELA').quantity,1);
const taller=rabAt(3.2);
const tallerWall=taller.rab.rows.find(x=>x.itemCode==='ARS-DINDING-PASANG');
assert.equal(tallerWall.quantity,41.47,'changing generated wall height must recalculate the RAB quantity');
assert.notEqual(tallerWall.quantity,wall.quantity);
console.log('PASS: generated plan openings, wall-area deductions, door/window unit rows, and wall-height-to-RAB recalculation.');
