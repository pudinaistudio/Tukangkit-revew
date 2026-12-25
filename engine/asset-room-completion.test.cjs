const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const window={};function load(p){vm.runInNewContext(fs.readFileSync(p,'utf8'),{window,Math,Number,String,Object,Array,JSON});}
load('engine/asset-library.js');load('engine/asset-plan-bridge.js');load('engine/asset-room-builder.js');load('engine/asset-room-completion.js');load('engine/asset-assembly.js');load('engine/asset-rab-bridge.js');
const scene=window.TukangKitRoomCompletion.build({width:4,depth:3,height:2.8,wallThickness:.12});
assert.equal(scene.ok,true,scene.errors.join('; '));assert.equal(scene.room.area,12);
assert.equal(scene.summary.footingCount,4);assert.equal(scene.summary.columnCount,4);assert.equal(scene.summary.beamCount,4);assert.equal(scene.summary.ceilingCount,1);assert.equal(scene.summary.roofDeckCount,1);
for(const code of ['POND-SET-001','KOL-BET-001','BAL-BET-001'])assert.equal(scene.instances.filter(a=>a.code===code).length,4,code);
assert.equal(scene.instances.filter(a=>a.code==='PEL-BET-001').length,3,'floor, ceiling and roof deck');
const checked=window.TukangKitAssetAssembly.assemble(scene);assert.equal(checked.ok,true,checked.errors.join('; '));assert.equal(checked.summary.assetCount,scene.instances.length);
const rab=window.TukangKitAssetRabBridge.build(scene.instances);assert.equal(rab.unmapped.length,0,JSON.stringify(rab.unmapped));assert.ok(rab.rows.some(x=>x.itemCode==='STR-BETON-KOLOM'));assert.ok(rab.rows.some(x=>x.itemCode==='STR-BETON-BALOK'));assert.ok(rab.rows.some(x=>x.itemCode==='STR-BETON-PONDASI'));
for(const bad of [{width:1,depth:3,height:2.8},{width:4,depth:3,height:7}])assert.equal(window.TukangKitRoomCompletion.build(bad).ok,false);
console.log('PASS: completed 4x3 room includes four conceptual footings, four columns, four perimeter beams, ceiling and roof deck; assembly and RAB mapping validate.');