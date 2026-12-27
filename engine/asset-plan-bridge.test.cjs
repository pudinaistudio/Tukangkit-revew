const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');const window={};vm.runInNewContext(fs.readFileSync('engine/asset-plan-bridge.js','utf8'),{window,Math,Number,String,Object,Array});const api=window.TukangKitAssetPlanBridge;assert.ok(api);assert.equal(api.version,'0.8.0');
vm.runInNewContext(fs.readFileSync('engine/asset-library.js','utf8'),{window,Math,Number,String,Object,Array});
const library=window.TukangKitAssetLibrary;
for(const code of ['BD-BED-001','BD-DSK-001','BD-CHR-001','BD-WRD-001','BD-MAT-001','BD-PIL-001','BD-NSD-001','BD-MIR-001','BD-CRT-001']){
 assert.ok(library.get(code),code+' must exist as an original reusable asset');
 assert.ok(library.defaults(code),code+' must expose valid editable default dimensions');
}
const plan={rooms:[{name:'Ruang keluarga',x:0,y:0,w:4,h:3},{name:'Kamar tidur',x:4,y:0,w:3,h:3}],mainEntryCandidate:{room:'Ruang keluarga',side:'front',nominalWidthM:.9}};let r=api.build(plan);assert.equal(r.ok,true);assert.equal(r.summary.uniqueWallCount,5,'continuous collinear wall runs should merge and shared partition must be represented once');assert.equal(r.walls.length,5,'semantic wall records must match the deduplicated wall graph');assert.ok(r.walls.some(w=>w.rooms.length===2),'shared walls must retain both adjacent room references');assert.ok(r.walls.every(w=>w.length>0&&w.thickness>0&&w.height>0),'wall records must expose measurable geometry');assert.ok(r.instances.length>0);assert.ok(r.openings.some(x=>x.kind==='door'),'adjacent rooms should receive a visual internal door candidate');assert.ok(r.openings.some(x=>x.room==='Ruang keluarga'),'exterior entry candidate should be included when generator supplies one');r=api.build(plan,{doors:[{from:'Luar',to:'Ruang keluarga',x:2,y:0,width:.9,height:2.1},{from:'Ruang keluarga',to:'Kamar tidur',x:4,y:1.5,width:.8,height:2.1}],wallHeight:3});assert.equal(r.openings.length,2,'internal door is one opening even though it serves both rooms');assert.ok(r.instances.filter(x=>x.code==='DIND-BATA-001').length>0);assert.ok(r.instances.filter(x=>x.code==='DIND-BATA-001').every(x=>x.dimensions.length>=.2&&x.dimensions.height>=.2));assert.ok(r.instances.filter(x=>x.code==='DIND-BATA-001').every(x=>x.dimensions.length>=.2&&x.dimensions.height>=.2));assert.ok(r.instances.some(x=>x.position.z>0),'door head panel must remain above a measured opening');r=api.build({rooms:[{name:'Ruang keluarga',x:0,y:0,w:4,h:3},{name:'Ruang makan',x:3,y:1,w:3,h:3}]});assert.equal(r.summary.uniqueWallCount,8,'crossing room footprints without a coincident boundary must retain their distinct wall runs');r=api.build({rooms:[{name:'Ruang keluarga',x:0,y:0,w:4,h:3}]},{windows:[{room:'Ruang keluarga',x:2,y:0,width:1.2,sill:.9,head:2.1}],wallHeight:3});assert.equal(r.openings.length,1);assert.ok(r.instances.length>4,'window must split wall into sill, head and side panels');r=api.build({rooms:[]});assert.equal(r.ok,false);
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
{id:'tree',kind:'tree',x:5,y:5,w:2.5,h:2.5},{id:'pool',kind:'pool',x:8,y:3,w:4,h:8},{id:'fish',kind:'fishpond',x:2,y:8,w:2,h:3},{id:'carport',kind:'carport',x:4,y:8,w:3,h:5},{id:'gate',kind:'gate',x:0,y:0,w:3,h:.25},{id:'garden',kind:'garden',x:9,y:9,w:3,h:4},{id:'stairs',kind:'stairs',x:1,y:1,w:2.5,h:4},{id:'washer',kind:'washingmachine',x:2,y:2,w:.6,h:.6},{id:'shower',kind:'shower',x:2,y:2,w:.9,h:.9},{id:'tv',kind:'tv',x:2,y:2,w:1.2,h:.15}
]};
const linked=api.build(objectPlan,{wallHeight:3});
assert.equal(linked.ok,true);
assert.ok(linked.instances.every(item=>library.get(item.code)), 'every 3D bridge output must resolve to a real reusable asset definition');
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
assert.equal(byCode('BD-MAT-001')[0].dimensions.height,.12,'Mattress height should use its actual accessory profile.');
assert.equal(byCode('BD-NSD-001')[0].dimensions.height,.5,'Nightstand height should use its actual accessory profile.');
assert.equal(byCode('LMP-LED-001').length,1,'Lights should project into 3D.');
assert.equal(byCode('KIP-PLF-001').length,1,'Ceiling fans should project into 3D.');
assert.equal(byCode('SKR-LST-001').length,1,'Switches should project into 3D.');
assert.equal(byCode('STP-LST-001').length,1,'Sockets should project into 3D.');
assert.equal(byCode('GRL-VNT-001').length,1,'Vent grilles should project into 3D.');
assert.equal(byCode('KLOSET-001').length,1,'Toilet asset should be passed into the 3D scene.');
assert.equal(byCode('WASTAFEL-001').length,1,'Sink asset should be passed into the 3D scene.');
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
assert.equal(linked.summary.objectAssetCount,22,'All supported furniture, bathroom, and site objects should be counted in the scene summary.');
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
const freeRotation=api.build({rooms:[{name:'Ruang Uji',x:0,y:0,w:5,h:5}],objects:[{id:'desk-45',kind:'table',x:1,y:1,w:1.2,h:.7,rotation:45},{id:'chair-315',kind:'chair',x:2,y:2,w:.45,h:.45,rotation:-45}]},{wallHeight:3});
const rotatedAsset=id=>freeRotation.instances.find(x=>x.sourceObjectId===id);
assert.equal(rotatedAsset('desk-45').rotation,45,'2D-to-3D bridge must preserve free-angle rotation');
assert.equal(rotatedAsset('chair-315').rotation,315,'negative rotation must normalize to an equivalent positive angle');
assert.deepEqual(JSON.parse(JSON.stringify(dimensionAsset('toilet-wide').dimensions)),{width:.95,depth:1.1,height:.42},'3D toilet dimensions must preserve the exact 2D footprint');
assert.deepEqual(JSON.parse(JSON.stringify(dimensionAsset('sink-custom').dimensions)),{width:.72,depth:.46,height:.18},'3D fixture dimensions must preserve the exact 2D footprint');
assert.ok(dimensionParity.warnings.some(x=>x.includes('Ukuran tempat tidur di luar rentang katalog umum')),'out-of-range furniture must be disclosed without changing its footprint');


vm.runInNewContext(fs.readFileSync('engine/asset-rab-bridge.js','utf8'),{window,Math,Number,Object,String,Array});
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


// Explicit semantic wall attachment: offsets are measured from the wall start,
// so openings remain on their host segment even when their legacy x/y are stale.
const attachmentPlan={rooms:[{name:'Ruang Ikat',x:0,y:0,w:5,h:4}],objects:[
{id:'attached-door',kind:'door',name:'Pintu terikat',room:'Ruang Ikat',wallId:'h:0.000:0.000:5.000',wallOffset:1.25,x:3.8,y:3.8,w:.9,h:.12,height:2.1},
{id:'attached-window',kind:'window',name:'Jendela terikat',room:'Ruang Ikat',wallId:'h:4.000:0.000:5.000',wallOffset:3.1,x:.1,y:.1,w:1.2,h:.12,sill:.9,head:2.1}
]};
const attached=api.build(attachmentPlan,{wallHeight:3});
assert.equal(attached.openings.length,2,'wall-attached openings should resolve by stable wall key');
const attachedDoor=attached.openings.find(x=>x.kind==='door');
const attachedWindow=attached.openings.find(x=>x.kind==='window');
assert.equal(attachedDoor.x,1.25,'door offset must determine its actual host-wall position');
assert.equal(attachedDoor.y,0);
assert.equal(attachedDoor.wallId,'wall:Ruang-Ikat:top');
assert.equal(attachedWindow.x,3.1);
assert.equal(attachedWindow.y,4);
assert.equal(attachedWindow.offset,3.1);
assert.equal(attached.instances.find(x=>x.code==='PNT-STD-001').position.x,1.25,'3D door leaf must use resolved attachment coordinates');
assert.equal(attached.instances.find(x=>x.code==='JND-STD-001').position.x,3.1,'3D window unit must use resolved attachment coordinates');
const badAttachment=api.build({rooms:attachmentPlan.rooms,objects:[{id:'bad-window',kind:'window',wallId:'wall-does-not-exist',wallOffset:2,w:1,h:.1,sill:.9,head:2.1}]},{wallHeight:3});
assert.equal(badAttachment.openings.length,0,'unknown wall references must not cut arbitrary walls');


const stableWallId='wall:room-stable:top';
const wallBeforeResize=api.build({rooms:[{id:'room-stable',name:'Ruang Stabil',x:0,y:0,w:5,h:4}]});
assert.ok(wallBeforeResize.walls.some(w=>w.id===stableWallId),'wall segment must expose a stable semantic identity');
const wallAfterResize=api.build({rooms:[{id:'room-stable',name:'Ruang Stabil',x:0,y:1,w:6,h:4}],objects:[
{id:'stable-window',kind:'window',name:'Jendela tetap',room:'Ruang Stabil',wallId:stableWallId,wallOffset:2.5,x:.2,y:.2,w:1.2,h:.12,sill:.9,head:2.1}
]},{wallHeight:3});
const stableOpening=wallAfterResize.openings.find(x=>x.kind==='window');
assert.ok(stableOpening,'opening should resolve against the same semantic wall after its geometry changes');
assert.equal(stableOpening.wallId,stableWallId);
assert.equal(stableOpening.x,2.5);
assert.equal(stableOpening.y,1);
assert.ok(wallAfterResize.walls.some(w=>w.id===stableWallId),'resized wall must retain its semantic identity');

console.log('PASS: plan-to-wall and plan-object 3D bridge, opening geometry, furniture assets, and parametric wall panels.');
// Per-segment wall properties: dimensions and finishes remain attached to their semantic wall.
const customWalls=api.build({rooms:[{id:'room-custom',name:'Ruang Kustom',x:0,y:0,w:4,h:3,wallHeight:3.4,wallThickness:.18,wallMaterial:'DIND-BATA-001',wallSides:{top:{height:3.8,thickness:.2,finish:'aci-putih'},right:{height:2.6,thickness:.1,finish:'keramik'}}}]});
assert.equal(customWalls.ok,true);
const topWall=customWalls.walls.find(w=>w.id==='wall:room-custom:top');
const rightWall=customWalls.walls.find(w=>w.id==='wall:room-custom:right');
assert.equal(topWall.height,3.8);assert.equal(topWall.thickness,.2);assert.equal(topWall.finish,'aci-putih');
assert.equal(rightWall.height,2.6);assert.equal(rightWall.thickness,.1);assert.equal(rightWall.finish,'keramik');
assert.ok(customWalls.instances.filter(x=>x.wallId===topWall.id).every(x=>x.dimensions.thickness===.2&&x.dimensions.height<=3.8));
assert.ok(customWalls.instances.filter(x=>x.wallId===rightWall.id).every(x=>x.dimensions.thickness===.1&&x.dimensions.height<=2.6));
const mixedRuns=api.build({rooms:[{id:'room-a',name:'A',x:0,y:0,w:2,h:2,wallSides:{top:{height:3}}},{id:'room-b',name:'B',x:2,y:0,w:2,h:2,wallSides:{top:{height:3.5}}}]});
assert.equal(mixedRuns.walls.filter(w=>w.axis==='h'&&w.coordinate===0).length,2,'collinear wall runs with different heights must not merge');
const tooTallOpening=api.build({rooms:[{id:'room-low',name:'Rendah',x:0,y:0,w:4,h:3,wallSides:{top:{height:2.4}}}],objects:[{id:'window-too-tall',kind:'window',room:'Rendah',x:1.5,y:-.06,w:1,h:.12,sill:1.2,head:2.8}]});
assert.equal(tooTallOpening.openings.length,0,'opening above the host wall height must be rejected');
const overlappingOpenings=api.build({rooms:[{id:'room-overlap',name:'Ruang Tumpang',x:0,y:0,w:4,h:3}],objects:[
{id:'door-overlap',kind:'door',room:'Ruang Tumpang',from:'Luar',to:'Ruang Tumpang',x:1.55,y:-.06,w:.9,h:.12,height:2.1},
{id:'window-overlap',kind:'window',room:'Ruang Tumpang',x:1.8,y:-.06,w:1.2,h:.12,sill:.9,head:2.1}
]},{wallHeight:3});
assert.equal(overlappingOpenings.openings.length,1,'a door and window overlapping on the same wall must not both cut the same panel');
assert.ok(overlappingOpenings.warnings.some(x=>x.includes('bukaan bertumpuk')),'overlapping openings must produce a clear warning instead of silently double-counting');
const verticallySeparatedOpenings=api.build({rooms:[{id:'room-separated',name:'Ruang Terpisah',x:0,y:0,w:4,h:3}],objects:[
{id:'door-low',kind:'door',room:'Ruang Terpisah',from:'Luar',to:'Ruang Terpisah',x:1.55,y:-.06,w:.9,h:.12,height:2.1},
{id:'clerestory',kind:'window',room:'Ruang Terpisah',x:1.55,y:-.06,w:.9,h:.12,sill:2.2,head:2.8}
]},{wallHeight:3});
assert.equal(verticallySeparatedOpenings.openings.length,2,'openings may share a horizontal span when their vertical ranges do not overlap');
console.log('PASS: per-segment wall height, thickness, finish metadata, and opening-height validation.');

// Door and window fabrication/operation fields remain attached to the opening and 3D leaf/unit.
const detailedOpening=api.build({rooms:[{id:'room-detail',name:'Ruang Detail',x:0,y:0,w:4,h:3}],objects:[
{id:'door-detail',kind:'door',room:'Ruang Detail',from:'Luar',to:'Ruang Detail',x:1.55,y:-.06,w:.9,h:.12,height:2.1,hingeSide:'left',swingDirection:'inside',swingAngle:90,handleSide:'right',hingeCount:3,frameThickness:.05,leafThickness:.04,frameMaterial:'kayu'},
{id:'window-detail',kind:'window',room:'Ruang Detail',x:1.4,y:2.94,w:1.2,h:.12,sill:.9,head:2.1,frameThickness:.06,frameMaterial:'aluminium',glazing:'kaca-tempered-5mm'}
]},{wallHeight:3});
const detailedDoor=detailedOpening.openings.find(x=>x.kind==='door');
const detailedWindow=detailedOpening.openings.find(x=>x.kind==='window');
assert.equal(detailedDoor.hingeSide,'left');assert.equal(detailedDoor.swingDirection,'inside');assert.equal(detailedDoor.swingAngle,90);assert.equal(detailedDoor.handleSide,'right');assert.equal(detailedDoor.hingeCount,3);assert.equal(detailedDoor.frameThickness,.05);assert.equal(detailedDoor.leafThickness,.04);assert.equal(detailedDoor.frameMaterial,'kayu');
assert.equal(detailedWindow.frameMaterial,'aluminium');assert.equal(detailedWindow.glazing,'kaca-tempered-5mm');
assert.equal(detailedOpening.instances.find(x=>x.code==='PNT-STD-001').openingMetadata.hingeSide,'left');
assert.equal(detailedOpening.instances.find(x=>x.code==='JND-STD-001').openingMetadata.glazing,'kaca-tempered-5mm');
console.log('PASS: detailed door operation and window fabrication metadata survive 2D-to-3D bridging.');

// Perpendicular wall intersections are exposed as stable semantic corner/T/cross joints.
const cornerGraph=api.build({rooms:[{id:'room-corners',name:'Ruang Sudut',x:0,y:0,w:4,h:3}]});
assert.equal(cornerGraph.connections.length,4,'a rectangular room must expose four corner joints');
assert.ok(cornerGraph.connections.every(j=>j.type==='corner'&&j.angle===90&&j.wallIds.length===2));
assert.equal(cornerGraph.summary.wallJointCount,4);
const teeGraph=api.build({rooms:[{id:'room-main',name:'Utama',x:0,y:0,w:4,h:3},{id:'room-side',name:'Samping',x:4,y:1,w:2,h:2}]});
assert.ok(teeGraph.connections.some(j=>j.type==='tee'),'perpendicular wall endpoint meeting a wall run must be identified as a T-junction');
console.log('PASS: semantic wall corner, T-junction and cross-junction graph.');

// Opening assemblies create separate selectable frame, leaf, hardware and glazing assets.
const assemblyPlan=api.build({rooms:[{id:'room-assembly',name:'Ruang Rakitan',x:0,y:0,w:4,h:3}],objects:[
{id:'door-assembly',kind:'door',room:'Ruang Rakitan',from:'Luar',to:'Ruang Rakitan',x:1.55,y:-.06,w:.9,h:.12,height:2.1,hingeSide:'right',swingDirection:'inside',hingeCount:4,frameThickness:.06,leafThickness:.045,frameMaterial:'kayu'},
{id:'window-assembly',kind:'window',room:'Ruang Rakitan',x:1.4,y:2.94,w:1.2,h:.12,sill:.9,head:2.1,frameThickness:.05,glazingThickness:.008,frameMaterial:'aluminium',glazing:'laminated'}
]},{wallHeight:3});
const asset=(id)=>assemblyPlan.instances.find(x=>x.id===id);
assert.ok(asset('door-frame-0'));assert.equal(asset('door-frame-0').code,'KUS-PNT-001');
assert.equal(asset('door-leaf-0').dimensions.thickness,.045);
assert.ok(Math.abs(asset('door-hinge-0-0').position.x-2.41)<1e-9);assert.ok(Math.abs(asset('door-hinge-0-3').position.z-1.68)<1e-9);
assert.equal(asset('door-handle-0').position.x,2.45);
assert.ok(asset('window-frame-0'));assert.ok(asset('window-glass-0'));
assert.equal(asset('window-glass-0').dimensions.thickness,.008);
assert.ok(Math.abs(asset('window-glass-0').dimensions.width-1.1)<1e-9);
assert.ok(Math.abs(asset('window-glass-0').position.z-.95)<1e-9);
console.log('PASS: generated selectable door/window subassemblies, hinge placement, handle and glazing dimensions.');
// The exact opening assemblies produced for 3D must also become measurable RAB rows.
const rabWindow={};
vm.runInNewContext(fs.readFileSync('engine/asset-rab-bridge.js','utf8'),{window:rabWindow,Math,Number,String,Object,Array});
const rab= rabWindow.TukangKitAssetRabBridge.build(assemblyPlan.instances);
assert.equal(rab.unmapped.length,0,'all door/window assembly assets must map to construction work items');
assert.equal(rab.warnings.length,0,'generated assembly dimensions must be valid for RAB');
const rabLine=code=>rab.rows.find(row=>row.itemCode===code);
assert.equal(rabLine('ARS-KUSEN-PINTU').quantity,5.1);
assert.equal(rabLine('ARS-ENGSEL-PINTU').quantity,4);
assert.equal(rabLine('ARS-HANDLE-PINTU').quantity,1);
assert.equal(rabLine('ARS-KUSEN-JENDELA').quantity,4.8);
assert.ok(Math.abs(rabLine('ARS-KACA-JENDELA').quantity-1.21)<1e-9);
assert.equal(rabLine('ARS-UNIT-PINTU').quantity,1);
assert.equal(rabLine('ARS-UNIT-JENDELA').quantity,1);
console.log('PASS: shared 2D-to-3D opening assemblies feed measurable, grouped construction RAB rows.');

