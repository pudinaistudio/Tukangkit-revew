const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync('engine/plan-project-store.js','utf8');
const sandbox={};vm.runInNewContext(source,{window:sandbox,Date:Date,JSON:JSON,Number:Number,Array:Array,Math:Math,RegExp:RegExp});
const store=sandbox.TukangKitPlanProjectStore;
assert.ok(store,'Project store should expose its API.');
function memoryStorage(){const data=new Map();return {setItem:(k,v)=>data.set(k,String(v)),getItem:k=>data.has(k)?data.get(k):null,removeItem:k=>data.delete(k),data};}
const storage=memoryStorage(),marks=[{type:'rect',x1:10,y1:20,x2:90,y2:120},{type:'text',text:'Kamar 4 x 3',x:30,y:40}];
const saved=store.save({marks,pxPerMeter:75,viewScale:1.5,viewX:-12,viewY:8,baseDataUrl:'data:image/jpeg;base64,AAAA'},storage);
assert.equal(saved.ok,true);
const loaded=store.load(storage);
assert.equal(loaded.ok,true);assert.equal(loaded.state.marks.length,2);assert.equal(loaded.state.pxPerMeter,75);assert.equal(loaded.state.viewScale,1.5);assert.equal(loaded.state.viewX,-12);assert.equal(loaded.state.baseDataUrl,'data:image/jpeg;base64,AAAA');

const assets=[{id:'wall-1',code:'DIND-BATA-001',dimensions:{length:4,height:3,thickness:.12},position:{x:2,y:0,z:0}},{id:'door-1',code:'PNT-STD-001',dimensions:{width:.9,height:2.1}}];
const assetRab={'ARS-DINDING-PASANG|m2':{specification:'Bata merah',brand:'Contoh',unitPrice:125000}};
assert.equal(store.save({marks,assets,assetRab,assetRabProjectName:'Rumah uji'},storage).ok,true);
const workspace=store.load(storage).state;
assert.deepEqual(JSON.parse(JSON.stringify(workspace.assets)),assets,'guest local save must retain 3D asset geometry and positions');
assert.deepEqual(JSON.parse(JSON.stringify(workspace.assetRab)),assetRab,'guest local save must retain RAB specifications and prices');
assert.equal(workspace.assetRabProjectName,'Rumah uji');
assert.equal(store.save({marks,assets:new Array(1001).fill({id:'x'})},storage).ok,false,'excessive asset collections must be rejected');
assert.equal(store.save({marks,assetRab:[]},storage).ok,false,'RAB selections must be a keyed object');

assert.equal(store.save({marks:'not-an-array'},storage).ok,false);
assert.equal(store.save({marks:new Array(8001).fill({})},storage).ok,false);
assert.equal(store.save({marks,baseDataUrl:'https://example.com/image.jpg'},storage).ok,true);
assert.equal(store.load(storage).state.baseDataUrl,null);
storage.setItem(store.key,'{broken');assert.equal(store.load(storage).ok,false);
storage.setItem(store.key,JSON.stringify({version:99,marks:[]}));assert.equal(store.load(storage).error,'unsupported-version');
assert.equal(store.clear(storage).ok,true);assert.equal(store.load(storage).state,null);
const fullStorage={setItem(){throw new Error('quota')},getItem(){return null},removeItem(){}};
assert.equal(store.save({marks},fullStorage).error,'storage-unavailable');
console.log('PASS: plan project persistence, state validation, image limits, recovery, and storage failure handling.');
