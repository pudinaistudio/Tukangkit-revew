const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const window={};const viewerSource=fs.readFileSync('engine/asset-3d-viewer.js','utf8');vm.runInNewContext(viewerSource,{window,Number,Math,Object,Array});
assert.ok(viewerSource.includes('mobileViewport?1.25:1.6'),'3D renderer must use a lower pixel ratio on mobile to reduce GPU fill cost without disabling antialiasing.');
const glbLoaderSource=fs.readFileSync('engine/glb-asset-loader.js','utf8');
assert.ok(glbLoaderSource.includes('new THREE.GLTFLoader()'),'GLB loader must use the same Three.js runtime as the 3D viewer.');
assert.ok(glbLoaderSource.includes("url.indexOf('..')===-1"),'GLB loader must reject path traversal.');
assert.ok(glbLoaderSource.includes("url.indexOf('./assets/glb/')===0")||glbLoaderSource.includes("/^\\.\\/assets\\/glb"),'GLB loader must only accept local project GLB assets.');
assert.ok(glbLoaderSource.includes('pending.has(url)'),'concurrent requests for one GLB must share a pending load.');
assert.ok(glbLoaderSource.includes('modelCache.has(url)'),'loaded GLB models must be cached.');
assert.ok(glbLoaderSource.includes('entry.scene.clone(true)'),'each placed GLB instance must receive its own scene clone.');
assert.ok(glbLoaderSource.includes('disposeClone'),'cloned GLB resources must have an explicit disposal path.');

assert.ok(viewerSource.includes('var geometries=new Set(),materials=new Set(),textures=new Set()'),'viewer disposal must release unique scene geometries, materials, and textures to limit GPU memory retention on mobile.');
assert.ok(viewerSource.includes('this.renderer.renderLists.dispose'),'viewer disposal must clear Three.js render-list caches before releasing the renderer.');
const parts=window.TukangKit3DViewer.metadataParts;
const stoneParts=parts({code:'POND-BATU-001',dimensions:{width:.6,depth:.6,height:.6},position:{x:0,y:0,z:0}});assert.ok(stoneParts.length>=12,'stone foundation must use individually recognizable stones');assert.ok(stoneParts.every(x=>x.shape==='rock'||x.role==='stone-footing-top-seat'),'stone foundation must not be represented as stacked slabs');
for(const [code,dims,roles] of [['SET-POND-001',{width:1.2,depth:1.2,height:.65},['structural-concrete-body','footing-mat-bar-x','footing-mat-bar-y']],['SET-KOL-001',{width:.25,depth:.25,height:3},['structural-concrete-body','structural-column-main-bar','structural-column-tie']],['SET-SLF-001',{length:3,width:.2,depth:.25},['structural-concrete-body','structural-longitudinal-bar','structural-stirrup-side']],['SET-RNG-001',{length:3,width:.2,depth:.2},['structural-concrete-body','structural-longitudinal-bar','structural-stirrup-side']]]){const model=parts({code,dimensions:dims,position:{x:0,y:0,z:0}});for(const role of roles)assert.ok(model.some(x=>x.role===role),code+' must include '+role);}
const canPlace=window.TukangKit3DViewer.canPlaceAsset;
for(const code of ['POND-SET-001','POND-MENERUS-001','POND-PED-001','POND-CAKAR-001','POND-BATU-001','POND-BEK-001','POND-GALIAN-001','BET-KURUS-001','URUG-TANAH-001','TUL-TELAPAK-001','TUL-KOLOM-001','TUL-SLOOF-001','TUL-MENERUS-001'])assert.equal(canPlace({id:'structural-'+code,code,dimensions:{width:1,depth:1,height:1},position:{x:0,y:0,z:0}},[],{x:0,y:0,z:0}),false,code+' must remain a fixed structural/site component rather than enter the movable furniture drag workflow');
const sizeFor=window.TukangKit3DViewer.sizeFor;
const isInternal=window.TukangKit3DViewer.isStructuralInternalRole;
assert.equal(isInternal('structural-column-cage-main-bar'),true,'column cage longitudinal bars must be hidden until cutaway inspection');
assert.equal(isInternal('structural-column-cage-tie-front'),true,'column cage ties must be hidden until cutaway inspection');
assert.equal(isInternal('structural-sloof-longitudinal-bar'),true,'sloof longitudinal bars must be hidden until cutaway inspection');
assert.equal(isInternal('structural-sloof-stirrup-side'),true,'sloof stirrups must be hidden until cutaway inspection');
assert.equal(isInternal('structural-column-main-bar'),true,'cast-in column reinforcement must remain a cutaway component');
assert.equal(isInternal('structural-concrete-body'),false,'concrete body must remain visible in normal mode');
assert.equal(isInternal('footing-mat-bar-x'),true,'footing mat reinforcement must be treated as internal');
assert.equal(isInternal('footing-mat-bar-y'),true,'cross-direction footing reinforcement must be treated as internal');
assert.equal(isInternal('column-starter-vertical'),true,'footing starter bars must be treated as internal');
assert.equal(isInternal('column-starter-anchor'),true,'starter anchorage must be treated as internal');
assert.equal(isInternal('footing-bottom-rebar-x'),true,'combined footing reinforcement must be treated as internal');
assert.equal(isInternal('footing-column-starter-bar'),true,'combined footing starter bars must be treated as internal');
assert.equal(isInternal('continuous-footing-longitudinal-bar'),true,'continuous footing longitudinal reinforcement must be treated as internal');
assert.equal(isInternal('continuous-footing-cross-bar'),true,'continuous footing cross bars must be treated as internal');
assert.equal(isInternal('footing-concrete-pad'),false,'footing concrete must remain visible');
assert.equal(isInternal('footing-pedestal'),false,'pedestal concrete must remain visible');
assert.equal(isInternal('bedroom-wardrobe'),false,'ordinary furniture must not be treated as internal structure');
assert.deepEqual(JSON.parse(JSON.stringify(sizeFor({code:'TUL-TELAPAK-001',dimensions:{width:1.2,depth:1.2,height:.55}}))),[1.2,1.2,.55]);
let footingBars=parts({code:'TUL-TELAPAK-001',dimensions:{width:1.2,depth:1.2,height:.55,barDiameter:.012,spacingX:.15,spacingY:.15},position:{x:0,y:0,z:0}});assert.ok(footingBars.length>=20,'footing rebar asset must render a visible reinforcement cage');assert.ok(footingBars.some(x=>x.role==='footing-mat-bar-x'));assert.ok(footingBars.some(x=>x.role==='footing-mat-bar-y'));assert.equal(footingBars.filter(x=>x.role==='column-starter-vertical').length,4);assert.ok(footingBars.every(x=>x.size.every(n=>n>0)));
assert.deepEqual(JSON.parse(JSON.stringify(sizeFor({code:'TUL-KOLOM-001',dimensions:{width:.25,depth:.25,height:3}}))),[.25,.25,3]);
let columnCage=parts({code:'TUL-KOLOM-001',dimensions:{width:.25,depth:.25,height:3,mainBarDiameter:.012,tieDiameter:.008,tieSpacing:.15,cover:.03},position:{x:0,y:0,z:0}});assert.ok(columnCage.length>=20,'column cage must render longitudinal bars and repeated ties');assert.equal(columnCage.filter(x=>x.role==='structural-column-cage-main-bar').length,4);assert.ok(columnCage.some(x=>x.role==='structural-column-cage-tie-front'));assert.ok(columnCage.every(x=>x.size.every(n=>n>0)));
assert.deepEqual(JSON.parse(JSON.stringify(sizeFor({code:'TUL-SLOOF-001',dimensions:{length:3,width:.2,depth:.25}}))),[3,.2,.25]);
let sloofCage=parts({code:'TUL-SLOOF-001',dimensions:{length:3,width:.2,depth:.25,mainBarDiameter:.012,tieDiameter:.008,tieSpacing:.15,cover:.03},position:{x:0,y:0,z:0}});assert.ok(sloofCage.length>=30,'sloof cage must render longitudinal bars and repeated stirrups');assert.equal(sloofCage.filter(x=>x.role==='structural-sloof-longitudinal-bar').length,4);assert.equal(new Set(sloofCage.filter(x=>x.role==='structural-sloof-longitudinal-bar').map(x=>x.position[1])).size,2,'sloof longitudinal bars must occupy top and bottom levels');assert.ok(sloofCage.some(x=>x.role==='structural-sloof-stirrup-side'));assert.ok(sloofCage.filter(x=>x.role==='structural-sloof-stirrup-side').every(x=>x.size[1]>x.size[0]&&x.size[1]>x.size[2]),'sloof stirrup side legs must be vertical');assert.ok(sloofCage.every(x=>x.size.every(n=>n>0)));
assert.deepEqual(JSON.parse(JSON.stringify(sizeFor({code:'TUL-BESI-001',dimensions:{length:3,diameter:.012}}))),[3,.012,.012]);
assert.deepEqual(JSON.parse(JSON.stringify(sizeFor({code:'KLOSET-001',dimensions:{width:.38,depth:.68,height:.42}}))),[.38,.68,.42]);
assert.deepEqual(JSON.parse(JSON.stringify(sizeFor({code:'WASTAFEL-001',dimensions:{width:.6,depth:.45,height:.18}}))),[.6,.45,.18]);
let p=parts({code:'KUS-PNT-001',dimensions:{width:.9,height:2.1,thickness:.05},position:{x:2,y:0,z:0}});
assert.equal(p.length,3);assert.deepEqual(JSON.parse(JSON.stringify(p.map(x=>x.role))),['door-frame-left','door-frame-right','door-frame-head']);
assert.ok(p.every(x=>x.size.every(n=>n>0)));
assert.equal(p.find(x=>x.role==='door-frame-left').size[1],2.1,'door jamb must be vertical on Z');
p=parts({code:'ENG-PNT-001',dimensions:{width:.08,height:.1,thickness:.003},position:{x:1.64,y:0,z:.525}});
assert.equal(p.length,3);assert.equal(p[0].position[1],.525);assert.equal(p[0].role,'door-hinge-leaf');assert.equal(p[0].size[1],.082,'hinge leaf must be vertical on Z');assert.equal(p[2].role,'door-hinge-pin');assert.equal(p[2].shape,'cylinder');assert.equal(p[2].size[1],.1,'hinge pin length must use vertical cylinder axis');
p=parts({code:'HND-PNT-001',dimensions:{width:.12,height:.12,thickness:.03},position:{x:2.37,y:0,z:1.05}});
assert.equal(p.length,2);assert.equal(p[0].position[1],1.05);assert.equal(p[0].role,'door-handle-rosette');assert.equal(p[0].shape,'cylinder');assert.equal(p[1].role,'door-handle-lever');assert.equal(p[1].shape,'cylinder');
p=parts({code:'KUS-JND-001',dimensions:{width:1.2,height:1.2,thickness:.05},position:{x:2,y:3,z:.9}});
assert.equal(p.length,4);assert.ok(p.every(x=>x.role.indexOf('window-frame-')===0));assert.equal(p.find(x=>x.role==='window-frame-left').size[1],1.2,'window jamb must be vertical on Z');
p=parts({code:'KCA-JND-001',dimensions:{width:1.1,height:1.1,thickness:.005},position:{x:2,y:3,z:.95}});
assert.equal(p.length,1);assert.equal(p[0].role,'window-glass');assert.ok(p[0].size[2]>=.006);assert.equal(p[0].size[1],1.1,'window glass must be a vertical panel');
p=parts({code:'KIP-PLF-001',dimensions:{width:1,height:.15,depth:1},position:{x:2,y:1.5,z:2.58}});assert.equal(p.length,5);assert.equal(p.filter(x=>x.role==='fan-blade').length,3);assert.ok(p.filter(x=>x.role==='fan-blade').every(x=>x.shape==='fan-blade'),'fan blades must use curved solid blade geometry');assert.ok(p.filter(x=>x.role==='fan-blade').every(x=>Math.abs(x.position[0]-p[0].position[0])<1e-9&&Math.abs(x.position[2]-p[0].position[2])<1e-9),'fan blades must share the hub centre instead of being offset around it');assert.ok(p.some(x=>x.role==='fan-hub'),'fan must have a visible central hub');assert.ok(p.every(x=>x.size.every(n=>n>0)));
assert.equal(p.find(x=>x.role==='fan-motor').size[1],.15,'fan motor height must use vertical cylinder axis');
assert.ok(p.filter(x=>x.role==='fan-blade').some(x=>x.rotation[1]!==0),'fan blades must rotate in the horizontal plane');
p=parts({code:'GRL-VNT-001',dimensions:{width:.25,height:.25,depth:.06},position:{x:3.55,y:2.96,z:2.2}});assert.equal(p.length,8);assert.equal(p.filter(x=>x.role.indexOf('vent-grille-')===0).length,8);

p=parts({code:'BD-BED-001',dimensions:{width:1.5,depth:1.9,height:.38},position:{x:1.25,y:1.5,z:0}});
assert.ok(p.some(x=>x.role==='bed-support-platform'));
assert.ok(p.some(x=>x.role==='bed-headboard'));

const bedUnturned=parts({code:'BD-BED-001',dimensions:{width:1.5,depth:1.9,height:.38},position:{x:1.25,y:1.5,z:0},rotation:0});
const bedTurned=parts({code:'BD-BED-001',dimensions:{width:1.5,depth:1.9,height:.38},position:{x:1.25,y:1.5,z:0},rotation:90});
const headboardUnturned=bedUnturned.find(x=>x.role==='bed-headboard');
const headboardTurned=bedTurned.find(x=>x.role==='bed-headboard');
assert.ok(Math.abs(headboardUnturned.position[2]-headboardTurned.position[2])>.5,'rotating a bedroom asset must rotate its generated headboard around the asset centre');
assert.ok(Math.abs(headboardUnturned.position[0]-headboardTurned.position[0])>.5,'rotating a bedroom asset must move multipart furniture along the perpendicular plan axis');

const support=p.find(x=>x.role==='bed-support-platform');assert.equal(support.position[1]+support.size[1]/2,.38,'bed support platform must meet frame top');
const rails=p.filter(x=>x.role==='bed-side-rail'||x.role==='bed-end-rail'||x.role==='bed-head-rail');assert.ok(rails.every(x=>Math.abs(x.position[1]+x.size[1]/2-.38)<1e-9),'bed rails must reach mattress support height');
p=parts({code:'DIND-BATA-001',dimensions:{length:3,height:2.8,thickness:.12},position:{x:1.5,y:1,z:0}});assert.equal(p.length,3,'wall should expose masonry core and two finish faces');assert.ok(p.some(x=>x.role==='structural-wall-masonry-core'));assert.equal(p.find(x=>x.role==='structural-wall-masonry-core').size[1],2.8,'wall core must be vertical on Z');assert.ok(p.some(x=>x.role==='structural-wall-finish-inside'));assert.ok(p.some(x=>x.role==='structural-wall-finish-outside'));
p=parts({code:'SLF-BET-001',dimensions:{length:3,width:.2,depth:.25},position:{x:1.5,y:1,z:0}});
assert.ok(p.length>10,'sloof should expose longitudinal bars and repeated stirrups');
assert.ok(p.every(x=>x.role.indexOf('structural-')===0),'reinforcement pieces must be identifiable for cutaway');
assert.ok(p.some(x=>x.role==='structural-longitudinal-bar'));
assert.ok(p.some(x=>x.role==='structural-stirrup-side'));
const beamSide=p.find(x=>x.role==='structural-stirrup-side'),beamTop=p.find(x=>x.role==='structural-stirrup-top'),beamBottom=p.find(x=>x.role==='structural-stirrup-bottom'),beamLong=p.find(x=>x.role==='structural-longitudinal-bar');
const longAxis=v=>v.size.indexOf(Math.max(...v.size));
assert.equal(longAxis(beamLong),0,'beam longitudinal bars must follow X');
assert.equal(longAxis(beamSide),1,'beam stirrup sides must be vertical on Z');
assert.equal(longAxis(beamTop),2,'beam stirrup top must follow Y');
assert.equal(longAxis(beamBottom),2,'beam stirrup bottom must follow Y');
assert.ok(p.some(x=>x.role==='structural-concrete-body'),'beam must include visible concrete host geometry');
const turnedBeam=parts({code:'SLF-BET-001',dimensions:{length:2.7,width:.2,depth:.2},position:{x:.15,y:1.5,z:0},rotation:90});
assert.equal(longAxis(turnedBeam.find(x=>x.role==='structural-concrete-body')),2,'rotated sloof concrete must follow Y');
assert.equal(longAxis(turnedBeam.find(x=>x.role==='structural-longitudinal-bar')),2,'rotated sloof steel must follow Y');
assert.equal(turnedBeam.find(x=>x.role==='structural-longitudinal-bar').rotation[1],0,'rotated steel rod axis must not be rotated a second time');
assert.equal(longAxis(turnedBeam.find(x=>x.role==='structural-stirrup-top')),0,'rotated stirrup top must follow X');
assert.ok(beamSide.position[1]-beamSide.size[1]/2>=.025-1e-6,'stirrup vertical leg stays inside bottom cover');
assert.ok(beamSide.position[1]+beamSide.size[1]/2<=.25-.025+1e-6,'stirrup vertical leg stays inside top cover');
assert.ok(Math.abs(beamSide.position[2]+1)+beamSide.size[2]/2<=.1-.025+1e-6,'stirrup side stays inside side cover');
p=parts({code:'KOL-BET-001',dimensions:{width:.2,depth:.2,height:2.8},position:{x:1,y:1,z:0}});
assert.ok(p.some(x=>x.role==='structural-column-main-bar'));
assert.ok(p.some(x=>x.role==='structural-column-tie'));
assert.ok(p.some(x=>x.role==='structural-concrete-body'),'column must include visible concrete host geometry');
assert.equal(longAxis(p.find(x=>x.role==='structural-column-main-bar')),1,'column main bars must be vertical on Z');
assert.ok(p.filter(x=>x.role==='structural-column-tie').some(x=>longAxis(x)===0),'column ties need X direction');
assert.ok(p.filter(x=>x.role==='structural-column-tie').some(x=>longAxis(x)===2),'column ties need Z direction');
p=parts({code:'ATAP-PEL-001',dimensions:{length:4,width:3,thickness:.12},position:{x:2,y:1.5,z:2.8}});
assert.ok(p.length>10,'roof slab should expose two-way reinforcement grid');
assert.ok(p.some(x=>x.role==='structural-slab-rebar-x'));
assert.ok(p.some(x=>x.role==='structural-slab-rebar-y'));
assert.ok(p.some(x=>x.role==='structural-concrete-body'),'slab must include visible concrete host geometry');
assert.ok(p.filter(x=>x.role==='structural-slab-rebar-x').every(x=>longAxis(x)===0),'slab X bars must follow X');
assert.ok(p.filter(x=>x.role==='structural-slab-rebar-y').every(x=>longAxis(x)===2),'slab Y bars must follow Z');
assert.ok(p.every(x=>x.position[1]-x.size[1]/2>=2.8-.001&&x.position[1]+x.size[1]/2<=2.92+.001),'slab bars remain within concrete thickness');
assert.equal(parts({code:'UNSUPPORTED',dimensions:{},position:{}}).length,0);
for(const [code,dimensions,expected] of [
 ['FURN-SOFA-001',{width:1.8,depth:.8,height:.85},'sofa-back'],
 ['FURN-FRIDGE-001',{width:.7,depth:.7,height:1.7},'fridge-door'],
 ['FURN-STOVE-001',{width:.6,depth:.6,height:.15},'stove-burner'],
 ['VEH-CAR-001',{width:1.8,depth:4.5,height:1.5},'car-wheel'],
 ['VEH-MOTO-001',{width:.8,depth:2,height:1.2},'motor-wheel'],
 ['PAGAR-PANEL-001',{width:3,depth:.12,height:1.5},'fence-picket']
]){
 const modelParts=parts({code,dimensions,position:{x:1,y:1,z:0}});
 assert.ok(modelParts.some(x=>x.role===expected),code+' must have identifiable multipart geometry');
 assert.ok(modelParts.every(x=>x.size.every(n=>n>0)),code+' parts must have positive dimensions');
}


for(const [code,dimensions,roles] of [
 ['KITCHEN-COUNTER-001',{width:1.8,depth:.6,height:.9},['kitchen-counter-cabinet','kitchen-counter-top','kitchen-counter-door']],
 ['KITCHEN-ISLAND-001',{width:1.2,depth:.8,height:.9},['kitchen-island-cabinet','kitchen-island-top']],
 ['KITCHEN-DISHWASHER-001',{width:.6,depth:.6,height:.85},['dishwasher-body','dishwasher-front','dishwasher-control']],
 ['KITCHEN-MICROWAVE-001',{width:.5,depth:.4,height:.3},['microwave-body','microwave-glass','microwave-control-panel']],
 ['BATH-TUB-001',{width:1.5,depth:.7,height:.55},['bathtub-base','bathtub-side-left','bathtub-interior']],
 ['PLUMB-FLOORDRAIN-001',{width:.1,depth:.1,height:.015},['floor-drain-body','floor-drain-cover','floor-drain-slot']],
 ['PLUMB-SEPTIC-001',{width:1.5,depth:2,height:1.5},['septic-tank-base','septic-tank-wall','septic-tank-cover']],
 ['PLUMB-PUMP-001',{width:.3,depth:.3,height:.4},['pump-base','pump-motor','pump-head']]
]){
 const modelParts=parts({code,dimensions,position:{x:1,y:1,z:0}});
 for(const role of roles)assert.ok(modelParts.some(x=>x.role===role),code+' must include '+role);
 assert.ok(modelParts.length>=3,code+' must have multipart procedural geometry');
 assert.ok(modelParts.every(x=>x.size.every(n=>n>0)),code+' parts must have positive dimensions');
}


for(const [code,dimensions,roles] of [
 ['POND-MENERUS-001',{length:3,width:.6,thickness:.25},['continuous-footing-concrete-body','continuous-footing-top-seat']],
 ['POND-PED-001',{width:.45,depth:.45,height:.6},['foundation-pedestal-base','foundation-pedestal-neck','foundation-pedestal-column-seat']],
 ['TUL-MENERUS-001',{length:3,width:.6,depth:.25,mainBarDiameter:.012,crossBarDiameter:.01,spacing:.15,cover:.04},['continuous-footing-longitudinal-bar','continuous-footing-cross-bar']],
 ['POND-GALIAN-001',{width:1.2,depth:1.2,height:1},['excavation-bottom','excavation-soil-left','excavation-cut-base']],
 ['BET-KURUS-001',{width:1.4,depth:1.4,height:.05},['lean-concrete-layer','lean-concrete-top-face']],
 ['POND-CAKAR-001',{width:1.2,depth:1.2,height:.35},['footing-concrete-pad','footing-pedestal','footing-bottom-rebar-x','footing-bottom-rebar-y','footing-column-starter-bar']],
 ['URUG-TANAH-001',{width:2,depth:.2,height:2},['backfill-compacted-layer-1','backfill-compacted-layer-2']],
 ['POND-BATU-001',{width:.6,depth:.6,height:.6},['stone-footing-course-1','stone-footing-course-4']]
]){
 const modelParts=parts({code,dimensions,position:{x:1,y:1,z:-1}});
 for(const role of roles)assert.ok(modelParts.some(x=>x.role===role),code+' must include '+role);
 assert.ok(modelParts.every(x=>x.size.every(n=>n>0)),code+' parts must have positive dimensions');
}
// Ceiling and roof panels can be moved independently, without floor bounds or wall collision checks.
const movableCeiling={id:'room-ceiling-001',dimensions:{length:4,width:3,thickness:.05},position:{x:2,y:1.5,z:2.8}};
assert.equal(window.TukangKit3DViewer.canPlaceAsset(movableCeiling,[],{x:2,y:1.5}),true,'room ceiling must be movable');
movableCeiling.position.x=8;
assert.equal(window.TukangKit3DViewer.canPlaceAsset(movableCeiling,[],{x:2,y:1.5}),true,'ceiling movement must not be blocked by room-floor bounds');
const movableRoof={id:'roof-panel-test',code:'ATAP-PEL-001',dimensions:{length:4,width:3,thickness:.12},position:{x:2,y:1.5,z:2.8}};
assert.equal(window.TukangKit3DViewer.canPlaceAsset(movableRoof,[],{x:2,y:1.5}),true,'roof slab asset must be movable');
const floor={id:'room-floor-001',code:'PEL-BET-001',dimensions:{length:4,width:3,thickness:.1},position:{x:2,y:1.5,z:-.1}};
const wall={id:'wall-1',code:'DIND-BATA-001',dimensions:{length:4,height:2.8,thickness:.12},position:{x:2,y:0,z:0}};
const moving={id:'wardrobe-test',code:'BD-WRD-001',dimensions:{width:.8,depth:.6,height:2},position:{x:1,y:1,z:0}};
const obstacle={id:'desk-test',code:'BD-DSK-001',dimensions:{width:.8,depth:.6,height:.75},position:{x:2,y:1,z:0}};
const roomAssets=[floor,wall,moving,obstacle];
assert.equal(window.TukangKit3DViewer.canPlaceAsset(moving,roomAssets,{x:1,y:1}),true,'an asset may remain in its original clear position');
moving.position.x=1.5;
assert.equal(window.TukangKit3DViewer.canPlaceAsset(moving,roomAssets,{x:1,y:1}),true,'furniture may overlap another furniture item');
moving.position.x=1.7;
assert.equal(window.TukangKit3DViewer.canPlaceAsset(moving,roomAssets,{x:1,y:1}),true,'furniture may be stacked or overlapped freely with other furniture');
moving.position.x=.2;
assert.equal(window.TukangKit3DViewer.canPlaceAsset(moving,roomAssets,{x:1,y:1}),false,'furniture must not cross the inside wall boundary');
assert.equal(window.TukangKit3DViewer.canPlaceAsset(wall,roomAssets,{x:2,y:0}),false,'structural walls must never be movable');
for(const code of ['BATA-MRH-001','HEBEL-001','KERAMIK-LANTAI-001','URUG-PASIR-001','POND-GALIAN-001','BET-KURUS-001']){const fixed={id:'fixed-'+code,code,dimensions:{width:1,depth:.12,height:1},position:{x:2,y:1,z:0}};assert.equal(window.TukangKit3DViewer.canPlaceAsset(fixed,roomAssets,{x:2,y:1}),false,code+' must remain fixed as a construction component');}
const car={id:'site-car',code:'VEH-CAR-001',dimensions:{width:1.8,depth:4.5,height:1.5},position:{x:6,y:1.5,z:0}};
assert.equal(window.TukangKit3DViewer.canPlaceAsset(car,[floor,wall,car],{x:5,y:1.5}),true,'site vehicles must be movable outside the room footprint');
car.position.x=8;
assert.equal(window.TukangKit3DViewer.canPlaceAsset(car,[floor,wall,car],{x:6,y:1.5}),true,'site vehicles must remain movable around the yard beyond room bounds');
const fence={id:'site-fence',code:'PAGAR-PANEL-001',dimensions:{width:3,depth:.12,height:1.5},position:{x:2,y:-1,z:0}};
assert.equal(window.TukangKit3DViewer.canPlaceAsset(fence,[floor,wall,fence],{x:2,y:-1}),true,'fence panels must be movable around the plot outside the room floor bounds');
const bounds=window.TukangKit3DViewer.roomBounds(roomAssets);assert.ok(Math.abs(bounds.minX-.12)<1e-9&&Math.abs(bounds.maxX-3.88)<1e-9&&Math.abs(bounds.minY-.12)<1e-9&&Math.abs(bounds.maxY-2.88)<1e-9,'usable room bounds must follow the full 12 cm wall thickness on every edge and corner');
// A real wall segment is an additional solid barrier, including its inner face.
// This catches corner/segment penetrations that a rectangular room inset alone misses.
const wallTestFloor={id:'room-floor-001',dimensions:{length:4,width:3,thickness:.1},position:{x:2,y:1.5,z:-.1}};
const innerWall={id:'inner-wall-test',code:'DIND-BATA-001',dimensions:{length:1.2,height:2.8,thickness:.12},position:{x:2.2,y:1.5,z:0}};
const wallTestFurniture={id:'wall-test-furniture',code:'BD-DSK-001',dimensions:{width:.8,depth:.6,height:.75},position:{x:1,y:1.5,z:0}};
const wallTestAssets=[wallTestFloor,innerWall,wallTestFurniture];
assert.equal(window.TukangKit3DViewer.canPlaceAsset(wallTestFurniture,wallTestAssets,{x:1,y:1.5}),true,'furniture may rest clear of the inner wall face');
wallTestFurniture.position.x=1.25;
assert.equal(window.TukangKit3DViewer.canPlaceAsset(wallTestFurniture,wallTestAssets,{x:.8,y:1.5}),false,'furniture must stop at the inner wall face and cannot enter wall thickness');
wallTestFurniture.position.x=.8;
assert.equal(window.TukangKit3DViewer.canPlaceAsset(wallTestFurniture,wallTestAssets,{x:1.25,y:1.5}),true,'furniture can be moved back out of an existing wall overlap');
wallTestFurniture.position.x=1.15;
assert.equal(window.TukangKit3DViewer.canPlaceAsset(wallTestFurniture,wallTestAssets,{x:1.25,y:1.5}),true,'furniture already trapped in a wall may move incrementally away even before fully clearing the wall');
wallTestFurniture.position.x=1.25;
assert.equal(window.TukangKit3DViewer.canPlaceAsset(wallTestFurniture,wallTestAssets,{x:1.25,y:1.5}),false,'an existing furniture overlap with the wall must not be accepted as a valid final position');
// Corner regression: the wall remains a hard barrier when furniture approaches diagonally.
const cornerWall={id:'corner-wall',code:'DIND-BATA-001',dimensions:{length:1.2,height:2.8,thickness:.12},position:{x:2.2,y:1.5,z:0}};
const cornerFurniture={id:'corner-desk',code:'BD-DSK-001',dimensions:{width:.8,depth:.6,height:.75},position:{x:1.5,y:1.2,z:0}};
const cornerAssets=[wallTestFloor,cornerWall,cornerFurniture];
assert.equal(window.TukangKit3DViewer.canPlaceAsset(cornerFurniture,cornerAssets,{x:1.4,y:1.4}),false,'diagonal movement must not let furniture penetrate a wall corner');
// Furniture stacking and overlap must remain unrestricted.
const bed={id:'stack-bed',code:'BD-BED-001',dimensions:{width:1.5,depth:1.9,height:.38},position:{x:2,y:1.5,z:0}};
const mattress={id:'stack-mattress',code:'BD-MAT-001',dimensions:{width:1.4,depth:1.8,height:.15},position:{x:2,y:1.5,z:.2}};
const stackAssets=[wallTestFloor,bed,mattress];
assert.equal(window.TukangKit3DViewer.canPlaceAsset(mattress,stackAssets,{x:2,y:1.5,z:.2}),true,'mattress may overlap the bed frame for free stacking');
// Fixed columns and explicit steel rods are outside this wall-only furniture collision rule.
const column={id:'column-corner',code:'KOL-BET-001',dimensions:{width:.2,depth:.2,height:2.8},position:{x:1.5,y:1.5,z:0}};
const columnFurniture={id:'column-test-furniture',code:'BD-DSK-001',dimensions:{width:.8,depth:.6,height:.75},position:{x:.9,y:1.5,z:0}};
const columnAssets=[wallTestFloor,column,columnFurniture];
assert.equal(window.TukangKit3DViewer.canPlaceAsset(columnFurniture,columnAssets,{x:.9,y:1.5}),true,'furniture may remain outside a fixed column');
columnFurniture.position.x=1.11;
assert.equal(window.TukangKit3DViewer.canPlaceAsset(columnFurniture,columnAssets,{x:.9,y:1.5}),true,'furniture-to-column collision is outside the wall-only rule');
columnFurniture.position.x=.9;
assert.equal(window.TukangKit3DViewer.canPlaceAsset(columnFurniture,columnAssets,{x:1.11,y:1.5}),true,'an existing column overlap may be reduced by moving furniture away');
const steel={id:'steel-bar-obstacle',code:'TUL-BESI-001',dimensions:{length:.8,diameter:.016},position:{x:2,y:1.5,z:0}};
const steelFurniture={id:'steel-test-furniture',code:'BD-DSK-001',dimensions:{width:.8,depth:.6,height:.75},position:{x:1,y:1.5,z:0}};
const steelAssets=[wallTestFloor,steel,steelFurniture];
assert.equal(window.TukangKit3DViewer.canPlaceAsset(steelFurniture,steelAssets,{x:1,y:1.5}),true,'furniture may remain clear of a steel rod');
steelFurniture.position.x=1.21;
assert.equal(window.TukangKit3DViewer.canPlaceAsset(steelFurniture,steelAssets,{x:1,y:1.5}),true,'furniture-to-steel collision is outside the wall-only rule');
steelFurniture.position.x=1;
assert.equal(window.TukangKit3DViewer.canPlaceAsset(steelFurniture,steelAssets,{x:1.21,y:1.5}),true,'an existing steel overlap may be reduced by moving furniture away');

for(const code of ['SITE-POOL-001','SITE-FISHPOND-001']){
 const pond=parts({code,dimensions:{width:3,depth:5,height:1.2},position:{x:4,y:6,z:0}});
 const base=pond.find(x=>x.role==='pond-base');
 const front=pond.find(x=>x.role==='pond-wall-front');
 const back=pond.find(x=>x.role==='pond-wall-back');
 assert.equal(base.size[1],.15,code+' base thickness must be independent of pool length');
 assert.ok(Math.abs(front.position[2]-(-8.44))<1e-9,code+' front wall must align with depth edge');
 assert.ok(Math.abs(back.position[2]-(-3.56))<1e-9,code+' back wall must align with opposite depth edge');
 assert.ok(Math.abs(front.size[1]-.696)<1e-9,code+' wall height must follow the configured waterline');
 assert.equal(front.size[2],.12,code+' wall thickness must stay compact');
}
const garden=parts({code:'SITE-GARDEN-001',dimensions:{width:3,depth:4,height:.15},position:{x:2,y:5,z:0}});
const gardenCrossRows=garden.filter(x=>x.role==='garden-row'&&x.size[0]>2);
assert.equal(gardenCrossRows.length,3);
assert.ok(gardenCrossRows.every(x=>Math.abs(x.position[2])>0.4),'garden cross rows must distribute across footprint depth, not vertical thickness');


// Foundation cutaway pieces must exist as actual selectable 3D components.
const excavationParts=parts({code:'POND-GALIAN-001',dimensions:{width:1.2,depth:1.2,height:1},position:{x:0,y:0,z:-1}});
assert.ok(excavationParts.some(x=>x.role==='excavation-soil-left'));
assert.ok(excavationParts.some(x=>x.role==='excavation-bottom'));
const leanParts=parts({code:'BET-KURUS-001',dimensions:{width:1.4,depth:1.4,height:.05},position:{x:0,y:0,z:-.05}});
assert.ok(leanParts.some(x=>x.role==='lean-concrete-layer'));
const combinedFooting=parts({code:'POND-CAKAR-001',dimensions:{width:1.2,depth:1.2,height:.35},position:{x:0,y:0,z:-.35}});
assert.ok(combinedFooting.some(x=>x.role==='footing-concrete-pad'));
assert.ok(combinedFooting.some(x=>x.role==='footing-pedestal'));
assert.ok(combinedFooting.every(x=>x.size.every(n=>n>0)));

// A structural object linked to the shared plan may be moved in 3D; unlinked
// room structure remains fixed and cannot be dragged as loose furniture.
assert.equal(canPlace({id:'plan-linked-strip',code:'POND-MENERUS-001',sourceObjectId:'plan-strip',dimensions:{length:3,width:.6,thickness:.25},position:{x:1.5,y:1,z:-.3}},[],{x:1.5,y:1,z:-.3}),true);
console.log('PASS: 3D metadata geometry for openings, furniture and inspectable structural reinforcement.');
// Regression: the bedroom floor is rendered through metadataParts, so load() must add its ceramic finish before returning.
// Reuse viewerSource loaded at the top of this test file.

assert.match(viewerSource,/this\.canvas\.style\.touchAction='none'/,'3D canvas must disable browser touch gestures so Android can deliver drag pointers');
assert.match(viewerSource,/this\._pointerDown=function\(e\)[\s\S]*?var id=self\.pick\(e\.clientX,e\.clientY\)[\s\S]*?self\._drag=\{id:id,lastX:e\.clientX,lastY:e\.clientY,scale:scale,right:right,up:up,pointerId:e\.pointerId,moved:false,origin:/,'drag must begin from the same hit-test used by tap selection');
assert.match(viewerSource,/setFromMatrixColumn\(self\.camera\.matrixWorld,0\)[\s\S]*?setFromMatrixColumn\(self\.camera\.matrixWorld,1\)/,'drag movement must use camera screen axes projected onto the room floor');
assert.match(fs.readFileSync('index.html','utf8'),/class="asset-3d-toolbar"[\s\S]*?id="assetCatalogAdd"/,'add asset action must be grouped with the 3D model controls');
assert.match(viewerSource,/this\._pointerMove=function\(e\)[\s\S]*?canPlaceAsset\(asset,self\.instances,previous\)/,'wall collision must be checked continuously during dragging');
assert.doesNotMatch(viewerSource,/canPlaceAsset\(dragged,self\.instances,dragState\.origin\)/,'pointer release must not roll back furniture safely pulled away from a wall');
assert.match(viewerSource,/self\.canvas\.setPointerCapture/,'asset dragging must retain touch input when the finger leaves the canvas');
assert.match(viewerSource,/self\._drag\.right\.x\*sx[\s\S]*?self\._drag\.up\.z\*sy/,'asset dragging must translate from finger screen movement');
assert.match(viewerSource,/Aset siap dipindahkan:[\s\S]*?Geser aktif:[\s\S]*?Posisi /,'drag feedback must show when an asset is selected, moved and released');
assert.match(viewerSource,/self\.group\.traverse\(function\(o\).*o\.userData\.assetId===self\._drag\.id/,'dragging a nested component must move every part of its parent asset');
assert.match(viewerSource,/var sameAsset=mesh\.userData\.assetId===this\.selectedId,active=sameAsset/,'selecting any furniture sub-part must highlight the complete parent asset');
assert.match(viewerSource,/var isRoomFloor=a\.id==='room-floor-001'[\s\S]*?new THREE\.PlaneGeometry\(Number\(s\[0\]\),Number\(s\[1\]\)\)[\s\S]*?userData\.componentRole='ceramic-tile-finish'/,'bedroom slab must receive a separate visible ceramic finish');

assert.match(viewerSource,/POND-BEK-001[\s\S]*?foundation-formwork-panel-left[\s\S]*?foundation-formwork-panel-right[\s\S]*?foundation-formwork-panel-front[\s\S]*?foundation-formwork-panel-back[\s\S]*?foundation-formwork-corner-stake/,'foundation formwork must render four sides and corner stakes in 3D');


assert.match(viewerSource,/function attachGlbReplacement\(viewer,asset,fallbackMesh\)/,'viewer must integrate optional GLB models into placed asset instances');
assert.match(viewerSource,/window\.PUDIMAXGLB\.cloneModel\(url\)/,'placed assets must use the shared lazy GLB loader');
assert.match(viewerSource,/root\.scale\.set\(targetW\/raw\.x,targetH\/raw\.y,targetD\/raw\.z\)/,'GLB models must fit the placed asset dimensions');
assert.match(viewerSource,/fallbackMesh\.parent!==viewer\.group/,'late GLB loads must not attach after the fallback instance has been removed');
assert.match(viewerSource,/viewer\.group\.remove\(fallbackMesh\)/,'successful GLB load must replace the parametric fallback');
assert.match(viewerSource,/optional GLB is unavailable/,'failed optional GLB loads must preserve parametric fallback');

// Optional GLB instance resources must be disposed on viewer reload, and approved model paths must survive assembly normalization.
assert.match(viewerSource,/stale\.userData&&stale\.userData\.glbInstance[\s\S]*?window\.PUDIMAXGLB\.disposeClone\(stale\)/,'viewer reload must dispose cloned GLB resources instead of leaking GPU memory');
assert.match(fs.readFileSync('engine/asset-assembly.js','utf8'),/glbUrl:asset\.glbUrl\|\|null/,'asset assembly must preserve an explicitly assigned local GLB model path');

assert.match(viewerSource,/glbEligibleCodes=\['BD-BED-001'[\s\S]*?'FURN-TV-001'\]/,'only selected high-detail furniture, appliances and vehicle assets may load optional GLB models');
assert.match(viewerSource,/glbEligibleCodes\.indexOf\(asset\.code\)<0/,'structural and ordinary procedural assets must remain lightweight and never load GLB models');
