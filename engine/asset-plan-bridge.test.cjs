const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');const window={};vm.runInNewContext(fs.readFileSync('engine/asset-plan-bridge.js','utf8'),{window,Math,Number,String,Object,Array});const api=window.TukangKitAssetPlanBridge;assert.ok(api);assert.equal(api.version,'0.4.0');const plan={rooms:[{name:'Ruang keluarga',x:0,y:0,w:4,h:3},{name:'Kamar tidur',x:4,y:0,w:3,h:3}],mainEntryCandidate:{room:'Ruang keluarga',side:'front',nominalWidthM:.9}};let r=api.build(plan);assert.equal(r.ok,true);assert.equal(r.summary.uniqueWallCount,5,'continuous collinear wall runs should merge and shared partition must be represented once');assert.ok(r.instances.length>0);assert.ok(r.openings.some(x=>x.kind==='door'),'adjacent rooms should receive a visual internal door candidate');assert.ok(r.openings.some(x=>x.room==='Ruang keluarga'),'exterior entry candidate should be included when generator supplies one');r=api.build(plan,{doors:[{from:'Luar',to:'Ruang keluarga',x:2,y:0,width:.9,height:2.1},{from:'Ruang keluarga',to:'Kamar tidur',x:4,y:1.5,width:.8,height:2.1}],wallHeight:3});assert.equal(r.openings.length,2,'internal door is one opening even though it serves both rooms');assert.ok(r.instances.filter(x=>x.code==='DIND-BATA-001').length>0);assert.ok(r.instances.filter(x=>x.code==='DIND-BATA-001').every(x=>x.dimensions.length>=.2&&x.dimensions.height>=.2));assert.ok(r.instances.filter(x=>x.code==='DIND-BATA-001').every(x=>x.dimensions.length>=.2&&x.dimensions.height>=.2));assert.ok(r.instances.some(x=>x.position.z>0),'door head panel must remain above a measured opening');r=api.build({rooms:[{name:'Ruang keluarga',x:0,y:0,w:4,h:3},{name:'Ruang makan',x:3,y:1,w:3,h:3}]});assert.equal(r.summary.uniqueWallCount,8,'crossing room footprints without a coincident boundary must retain their distinct wall runs');r=api.build({rooms:[{name:'Ruang keluarga',x:0,y:0,w:4,h:3}]},{windows:[{room:'Ruang keluarga',x:2,y:0,width:1.2,sill:.9,head:2.1}],wallHeight:3});assert.equal(r.openings.length,1);assert.ok(r.instances.length>4,'window must split wall into sill, head and side panels');r=api.build({rooms:[]});assert.equal(r.ok,false);
const objectPlan={rooms:[{name:'Ruang Uji',x:0,y:0,w:4,h:3}],objects:[
{id:'door-manual',kind:'door',name:'Pintu depan',room:'Ruang Uji',from:'Luar',to:'Ruang Uji',x:1.55,y:-.06,w:.9,h:.12,height:2.1},
{id:'window-manual',kind:'window',name:'Jendela belakang',room:'Ruang Uji',x:1.4,y:2.94,w:1.2,h:.12,sill:.9,head:2.1},
{id:'bed-manual',kind:'bed',name:'Tempat tidur',x:1,y:.7,w:1.6,h:1.9,height:1.85},
{id:'mattress',kind:'mattress',x:.5,y:.5,w:1.6,h:1.9,height:.12},
{id:'pillow',kind:'pillow',x:.5,y:.5,w:.5,h:.35,height:.15},
{id:'nightstand',kind:'nightstand',x:.5,y:.5,w:.5,h:.45,height:.5},
{id:'mirror',kind:'mirror',x:.5,y:.5,w:.55,h:.03,height:1.2},
{id:'curtain',kind:'curtain',x:.5,y:.5,w:1.5,h:.04,height:1.5},
{id:'lamp',kind:'lamp',x:.5,y:.5,w:.3,h:.3,height:.06},
{id:'ceilingfan',kind:'ceilingfan',x:.5,y:.5,w:1.2,h:1.2,height:.2},
{id:'switch',kind:'switch',x:.5,y:.5,w:.08,h:.03,height:.03},
{id:'socket',kind:'socket',x:.5,y:.5,w:.08,h:.03,height:.03},
{id:'vent',kind:'vent',x:.5,y:.5,w:.3,h:.1,height:.15},
{id:'toilet-manual',kind:'toilet',name:'Kloset',x:.3,y:1.8,w:.55,h:.65},
{id:'sink-manual',kind:'sink',name:'Wastafel',x:2.8,y:1.8,w:.55,h:.4},
{id:'table-manual',kind:'table',name:'Meja',x:1,y:2,w:1.2,h:.7},
{id:'chair-manual',kind:'chair',name:'Kursi',x:2,y:2,w:.45,h:.45},
{id:'closet-manual',kind:'closet',name:'Lemari',x:3,y:2,w:1.2,h:.6},
{id:'sofa-manual',kind:'sofa',name:'Sofa',x:1,y:1,w:1.8,h:.8},
{id:'fridge-manual',kind:'fridge',name:'Kulkas',x:2,y:1,w:.7,h:.7},
{id:'stove-manual',kind:'stove',name:'Kompor',x:2,y:2,w:.6,h:.6},
{id:'car-manual',kind:'car',name:'Mobil',x:5,y:5,w:1.8,h:4.5},
{id:'moto-manual',kind:'motorcycle',name:'Motor',x:7,y:5,w:.8,h:2},
{id:'fence-manual',kind:'fence',name:'Pagar',x:0,y:0,w:4,h:.15},
{id:'tree',kind:'tree',x:5,y:5,w:2.5,h:2.5},{id:'pool',kind:'pool',x:8,y:3,w:4,h:8},{id:'fish',kind:'fishpond',x:2,y:8,w:2,h:3},{id:'carport',kind:'carport',x:4,y:8,w:3,h:5},{id:'gate',kind:'gate',x:0,y:0,w:3,h:.25},{id:'garden',kind:'garden',x:9,y:9,w:3,h:4},{id:'stairs',kind:'stairs',x:1,y:1,w:2.5,h:4},{id:'washer',kind:'washingmachine',x:2,y:2,w:.6,h:.6},{id:'shower',kind:'shower',x:2,y:2,w:.9,h:.9},{id:'tv',kind:'tv',x:2,y:2,w:1.2,h:.15},
{id:'counter',kind:'counter',x:1,y:1,w:1.8,h:.6},{id:'island',kind:'island',x:2,y:1,w:1.2,h:.8},{id:'dishwasher',kind:'dishwasher',x:1,y:1,w:.6,h:.6},{id:'microwave',kind:'microwave',x:1,y:1,w:.5,h:.4},{id:'bathtub',kind:'bathtub',x:1,y:1,w:1.5,h:.7},{id:'floordrain',kind:'floordrain',x:1,y:1,w:.1,h:.1},{id:'septic',kind:'septic',x:1,y:1,w:1.5,h:2},{id:'pump',kind:'pump',x:1,y:1,w:.3,h:.3}
]};
const linked=api.build(objectPlan,{wallHeight:3});
assert.equal(linked.ok,true);
assert.equal(linked.openings.length,2,'2D door and window objects should cut matching wall openings.');
const byCode=code=>linked.instances.filter(x=>x.code===code);
assert.equal(byCode('PNT-STD-001').length,1,'Door leaf should be passed into the 3D scene.');
assert.equal(byCode('JND-STD-001').length,1,'Window unit should be passed into the 3D scene.');
assert.equal(byCode('BD-BED-001').length,1,'Bedroom furniture should be passed into the 3D scene.');
assert.equal(byCode('BD-BED-001')[0].dimensions.height,1.85,'editable 2D object height must carry through to the 3D asset.');
assert.equal(byCode('BD-MAT-001').length,1,'Mattress catalog items should project into 3D.');
assert.equal(byCode('BD-PIL-001').length,1,'Pillow catalog items should project into 3D.');
assert.equal(byCode('BD-NSD-001').length,1,'Nightstands should project into 3D.');
assert.equal(byCode('BD-MIR-001').length,1,'Mirrors should project into 3D.');
assert.equal(byCode('BD-CRT-001').length,1,'Curtains should project into 3D.');
assert.equal(byCode('LMP-LED-001').length,1,'Lights should project into 3D.');
assert.equal(byCode('KIP-PLF-001').length,1,'Ceiling fans should project into 3D.');
assert.equal(byCode('SKR-LST-001').length,1,'Switches should project into 3D.');
assert.equal(byCode('STP-LST-001').length,1,'Sockets should project into 3D.');
assert.equal(byCode('GRL-VNT-001').length,1,'Vent grilles should project into 3D.');
assert.equal(byCode('KLOSET-001').length,1,'Toilet asset should be passed into the 3D scene.');
assert.equal(byCode('WASTAFEL-001').length,1,'Sink asset should be passed into the 3D scene.');
assert.equal(byCode('KITCHEN-COUNTER-001').length,1,'counter plan object should project into the 3D scene.');
assert.equal(byCode('KITCHEN-ISLAND-001').length,1,'island plan object should project into the 3D scene.');
assert.equal(byCode('KITCHEN-DISHWASHER-001').length,1,'dishwasher plan object should project into the 3D scene.');
assert.equal(byCode('KITCHEN-MICROWAVE-001').length,1,'microwave plan object should project into the 3D scene.');
assert.equal(byCode('BATH-TUB-001').length,1,'bathtub plan object should project into the 3D scene.');
assert.equal(byCode('PLUMB-FLOORDRAIN-001').length,1,'floordrain plan object should project into the 3D scene.');
assert.equal(byCode('PLUMB-SEPTIC-001').length,1,'septic plan object should project into the 3D scene.');
assert.equal(byCode('PLUMB-PUMP-001').length,1,'pump plan object should project into the 3D scene.');
assert.equal(byCode('BD-DSK-001').length,1,'Table should be passed into the 3D scene.');
assert.equal(byCode('BD-CHR-001').length,1,'Chair should be passed into the 3D scene.');
assert.equal(byCode('BD-WRD-001').length,1,'Closet should be passed into the 3D scene.');
assert.equal(byCode('FURN-SOFA-001').length,1,'Sofa should be passed into the 3D scene.');
assert.equal(byCode('FURN-FRIDGE-001').length,1,'Fridge should be passed into the 3D scene.');
assert.equal(byCode('FURN-STOVE-001').length,1,'Stove should be passed into the 3D scene.');
assert.equal(byCode('VEH-CAR-001').length,1,'Car should be passed into the 3D scene.');
assert.equal(byCode('VEH-MOTO-001').length,1,'Motorcycle should be passed into the 3D scene.');
assert.equal(byCode('PAGAR-PANEL-001').length,1,'Fence should be passed into the 3D scene.');
assert.equal(byCode('PNT-STD-001')[0].dimensions.height,2.1);
assert.equal(byCode('JND-STD-001')[0].position.z,.9);
assert.equal(linked.summary.objectAssetCount,30,'All supported furniture, bathroom, and site objects should be counted in the scene summary.');
for(const code of ['SITE-TREE-001','SITE-POOL-001','SITE-FISHPOND-001','SITE-CARPORT-001','SITE-GATE-001','SITE-GARDEN-001','SITE-STAIR-001','BATH-WASHER-001','BATH-SHOWER-001','FURN-TV-001'])assert.equal(byCode(code).length,1,code+' should be bridged into the 3D scene.');
assert.equal(linked.summary.doorAssetCount,1);assert.equal(linked.summary.windowAssetCount,1);
const noWindowHeight=api.build({rooms:objectPlan.rooms,objects:[{kind:'window',room:'Ruang Uji',x:1,y:2.94,w:1,h:.12}]},{wallHeight:3});
assert.equal(noWindowHeight.instances.some(x=>x.code==='JND-STD-001'),false,'A window without explicit sill/head must not invent vertical dimensions.');


const dimensionParity=api.build({rooms:[{name:'Ruang Uji',x:0,y:0,w:5,h:5}],objects:[
{id:'bed-wide',kind:'bed',x:1,y:1,w:2.4,h:1.5,rotation:90},
{id:'toilet-wide',kind:'toilet',x:2,y:2,w:.95,h:1.1},
{id:'sink-custom',kind:'sink',x:3,y:3,w:.72,h:.46}
]},{wallHeight:3});
const dimensionAsset=id=>dimensionParity.instances.find(x=>x.sourceObjectId===id);
assert.deepEqual(JSON.parse(JSON.stringify(dimensionAsset('bed-wide').dimensions)),{width:2.4,depth:1.5,height:.38},'3D bed dimensions must preserve the exact 2D footprint rather than silently clamp it');
assert.equal(dimensionAsset('bed-wide').rotation,90,'3D object rotation must preserve the plan rotation');
assert.deepEqual(JSON.parse(JSON.stringify(dimensionAsset('toilet-wide').dimensions)),{width:.95,depth:1.1,height:.42},'3D toilet dimensions must preserve the exact 2D footprint');
assert.deepEqual(JSON.parse(JSON.stringify(dimensionAsset('sink-custom').dimensions)),{width:.72,depth:.46,height:.18},'3D fixture dimensions must preserve the exact 2D footprint');
assert.ok(dimensionParity.warnings.some(x=>x.includes('Ukuran tempat tidur di luar rentang katalog umum')),'out-of-range furniture must be disclosed without changing its footprint');


vm.runInNewContext(fs.readFileSync('engine/asset-rab-bridge.js','utf8'),{window,Math,Number,Object,String,Array});
const expandedRab=window.TukangKitAssetRabBridge.build([
 {id:'counter',code:'KITCHEN-COUNTER-001',dimensions:{width:1.8,depth:.6,height:.9}},
 {id:'island',code:'KITCHEN-ISLAND-001',dimensions:{width:1.2,depth:.8,height:.9}},
 {id:'dishwasher',code:'KITCHEN-DISHWASHER-001',dimensions:{width:.6,depth:.6,height:.85}},
 {id:'microwave',code:'KITCHEN-MICROWAVE-001',dimensions:{width:.5,depth:.4,height:.3}},
 {id:'tub',code:'BATH-TUB-001',dimensions:{width:1.5,depth:.7,height:.55}},
 {id:'drain',code:'PLUMB-FLOORDRAIN-001',dimensions:{width:.1,depth:.1,height:.015}},
 {id:'septic',code:'PLUMB-SEPTIC-001',dimensions:{width:1.5,depth:2,height:1.5}},
 {id:'pump',code:'PLUMB-PUMP-001',dimensions:{width:.3,depth:.3,height:.4}}
 ]);
 assert.equal(expandedRab.rows.length,8,'all new kitchen and plumbing assets should map to RAB rows');
 assert.equal(expandedRab.unmapped.length,0,'new assets should not be left unmapped in RAB');
 const rabPlan={rooms:[{name:'Ruang uji',x:0,y:0,w:4,h:3}],objects:[
{id:'door-front',kind:'door',name:'Pintu depan',room:'Ruang uji',from:'Luar',to:'Ruang uji',x:1.55,y:-.06,w:.9,h:.12,height:2.1},
{id:'window-back',kind:'window',name:'Jendela belakang',room:'Ruang uji',x:1.4,y:2.94,w:1.2,h:.12,sill:.9,head:2.1}
]};
function buildPlanRab(height){const scene=api.build(rabPlan,{wallHeight:height});assert.equal(scene.ok,true);return {scene,rab:window.TukangKitAssetRabBridge.build(scene.instances)};}
const measured=buildPlanRab(3),measuredWall=measured.rab.rows.find(x=>x.itemCode==='ARS-DINDING-PASANG');
assert.ok(measuredWall,'generated wall panels must become a billable RAB wall row');
assert.equal(measuredWall.quantity,38.67,'wall area must deduct the measured door and window openings');
assert.equal(measured.rab.rows.find(x=>x.itemCode==='ARS-UNIT-PINTU').quantity,1);
assert.equal(measured.rab.rows.find(x=>x.itemCode==='ARS-UNIT-JENDELA').quantity,1);
const taller=buildPlanRab(3.2),tallerWall=taller.rab.rows.find(x=>x.itemCode==='ARS-DINDING-PASANG');
assert.equal(tallerWall.quantity,41.47,'changing generated wall height must recalculate RAB quantity');
assert.notEqual(tallerWall.quantity,measuredWall.quantity);

const dimensionAssetFrom=(scene,id)=>scene.instances.find(x=>x.sourceObjectId===id);

const centerParity=api.build({rooms:[{name:'Ruang Uji',x:0,y:0,w:6,h:5}],objects:[
{id:'center-0',kind:'bed',x:1.25,y:2.1,w:1.6,h:2,rotation:0},
{id:'center-90',kind:'bed',x:2.2,y:1.4,w:1.6,h:2,rotation:90},
{id:'center-180',kind:'bed',x:3.1,y:2.2,w:1.6,h:2,rotation:180},
{id:'center-270',kind:'bed',x:4.1,y:1.1,w:1.6,h:2,rotation:270}
]},{wallHeight:3});
for(const [id,x,y,rotation] of [
 ['center-0',2.05,3.1,0],
 ['center-90',3,2.4,90],
 ['center-180',3.9,3.2,180],
 ['center-270',4.9,2.1,270]
]){
 const asset=dimensionAssetFrom(centerParity,id);
 assert.ok(asset,'every 2D object must remain linked to its 3D asset: '+id);
 assert.ok(Math.abs(asset.position.x-x)<1e-9,'3D asset must use the exact 2D object centre on X: '+id);
 assert.ok(Math.abs(asset.position.y-y)<1e-9,'3D asset must use the exact 2D object centre on Y: '+id);
 assert.equal(asset.rotation,rotation,'2D rotation must carry through without changing the centre: '+id);
 assert.deepEqual(JSON.parse(JSON.stringify(asset.dimensions)),{width:1.6,depth:2,height:.38},'rotation must not silently swap stored footprint dimensions: '+id);
}

// Structural catalog objects added in 2D must become the same coded 3D assets,
// retaining dimensions, elevation, and a stable link back to their plan object.
vm.runInNewContext(fs.readFileSync('engine/asset-library.js','utf8'),{window,Math,Number,String,Object,Array});
const structuralInputs=[
 ['POND-GALIAN-001',{width:1.2,depth:1.2,height:1},-1],
 ['BET-KURUS-001',{width:1.4,depth:1.4,height:.05},-.05],
 ['POND-SET-001',{length:1.2,width:1.2,thickness:.3},-.3],
 ['POND-MENERUS-001',{length:3,width:.6,thickness:.25},-.3],
 ['POND-BEK-001',{width:1.2,depth:1.2,height:.35},-.35],
 ['POND-PED-001',{width:.45,depth:.45,height:.6},0],
 ['POND-CAKAR-001',{width:1.2,depth:1.2,height:.35},-.35],
 ['TUL-TELAPAK-001',{width:1.2,depth:1.2,height:.55,barDiameter:.012,spacingX:.15,spacingY:.15},-.35],
 ['TUL-KOLOM-001',{width:.25,depth:.25,height:2.8,mainBarDiameter:.012,tieDiameter:.008,tieSpacing:.15,cover:.03},-.35],
 ['TUL-MENERUS-001',{length:3,width:.6,depth:.25,mainBarDiameter:.012,crossBarDiameter:.01,spacing:.15,cover:.04},-.3],
 ['TUL-SLOOF-001',{length:3,width:.2,depth:.25,mainBarDiameter:.012,tieDiameter:.008,tieSpacing:.15,cover:.03},0]
];
const structuralPlan={rooms:[{name:'Ruang uji',x:0,y:0,w:6,h:5}],objects:structuralInputs.map((v,i)=>({id:'struct-'+i,kind:'structuralAsset',assetCode:v[0],assetDimensions:v[1],assetElevation:v[2],x:.1+i*.1,y:.2+i*.1,w:v[1].length||v[1].width,h:v[1].length?v[1].width:(v[1].depth||v[1].width)}))};
const structuralScene=api.build(structuralPlan,{wallHeight:3});
assert.equal(structuralScene.ok,true,'structural catalog assets must pass through the plan-to-3D bridge');
structuralInputs.forEach((v,i)=>{const item=structuralScene.instances.find(x=>x.sourceObjectId==='struct-'+i);assert.ok(item,'3D asset link must preserve plan source id '+v[0]);assert.equal(item.code,v[0]);assert.equal(item.position.z,v[2]);assert.deepEqual(JSON.parse(JSON.stringify(item.dimensions)),v[1]);});


// An asset-only project is valid before rooms/walls have been drawn.
const objectOnly=api.build({rooms:[],objects:[{id:'early-footing',kind:'structuralAsset',assetCode:'POND-SET-001',assetDimensions:{length:1.2,width:1.2,thickness:.3},assetElevation:-.3,x:1,y:1,w:1.2,h:1.2}]});
assert.equal(objectOnly.ok,true,'structural assets can be placed before room layout');
assert.ok(objectOnly.instances.some(x=>x.sourceObjectId==='early-footing'&&x.code==='POND-SET-001'));

console.log('PASS: plan-to-wall and plan-object 3D bridge, opening geometry, furniture assets, and parametric wall panels.');