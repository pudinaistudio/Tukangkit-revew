const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const window={};function load(p){vm.runInNewContext(fs.readFileSync(p,'utf8'),{window,Math,Number,String,Object,Array,JSON});}
load('engine/asset-library.js');load('engine/asset-catalog.js');load('engine/asset-plan-bridge.js');load('engine/asset-room-builder.js');load('engine/asset-room-completion.js');load('engine/asset-rab-bridge.js');load('engine/assets/bedroom/furniture.js');load('engine/assets/bedroom/interior.js');load('engine/assets/bedroom/electrical.js');load('engine/assets/bedroom/ventilation.js');load('engine/assets/bedroom/index.js');load('engine/asset-3d-viewer.js');
const scene=window.TukangKitRoomCompletion.build({width:4,depth:3,height:2.8,wallThickness:.12});
assert.equal(scene.ok,true,scene.errors.join('; '));
assert.equal(scene.summary.bedroomFurnitureCount,10);
const expected=['BD-BED-001','BD-MAT-001','BD-PIL-001','BD-WRD-001','BD-NSD-001','BD-DSK-001','BD-CHR-001','BD-MIR-001','BD-CRT-001'];
for(const code of expected)assert.ok(scene.instances.some(a=>a.code===code),'missing '+code);
assert.equal(scene.instances.filter(a=>a.code==='BD-NSD-001').length,2);
for(const a of scene.instances.filter(a=>a.code.indexOf('BD-')===0))assert.ok(Object.values(a.dimensions).every(v=>Number.isFinite(v)&&v>0),a.code);
const library=window.TukangKitAssetLibrary;
for(const code of expected)assert.ok(library.get(code), 'library '+code);
const catalog=window.TukangKitAssetCatalog.list();
for(const code of expected)assert.ok(catalog.some(a=>a.code===code),'catalog '+code);
const groups=window.TukangKitBedroomAssetGroups;
assert.equal(groups.id,'room.bedroom');
assert.equal(Array.from(groups.groups,function(g){return g.id;}).join(','),'furniture,interior,electrical,ventilation,structure,shell');
assert.equal(groups.list('furniture').length,7);
assert.ok(groups.list('interior').some(a=>a.code==='BD-MIR-001'));
assert.ok(groups.list('electrical').some(a=>a.code==='LMP-LED-001'));
assert.ok(groups.list('ventilation').some(a=>a.code==='KIP-PLF-001'));
assert.ok(groups.list('structure').some(a=>a.code==='KOL-BET-001'));\nassert.ok(groups.list('shell').some(a=>a.code==='PNT-STD-001'));
assert.equal(library.get('BD-WRD-001').assetGroup,'furniture');
assert.equal(library.get('LMP-LED-001').assetGroup,'electrical');
assert.equal(window.TukangKitAssetCatalog.get('BD-WRD-001').roomId,'bedroom');
const rab=window.TukangKitAssetRabBridge.build(scene.instances);
assert.equal(rab.unmapped.length,0,JSON.stringify(rab.unmapped));
for(const code of expected)assert.ok(rab.rows.some(row=>(row.sourceAssetCodes||[]).includes(code)),'RAB '+code);
for(const a of scene.instances.filter(x=>x.code.indexOf('BD-')===0)){
 const parts=window.TukangKit3DViewer.metadataParts(a);
 assert.ok(parts.length>=1,'3D parts '+a.code);
 assert.ok(parts.every(p=>p.size.every(n=>n>0)),'positive geometry '+a.code);
}
assert.equal(window.TukangKit3DViewer.metadataParts(scene.instances.find(a=>a.code==='BD-BED-001')).length,9);
assert.equal(window.TukangKit3DViewer.metadataParts(scene.instances.find(a=>a.code==='BD-WRD-001')).length,5);
console.log('PASS: bedroom master furniture assets, catalog registration, grouped 3D geometry and RAB rows.');
