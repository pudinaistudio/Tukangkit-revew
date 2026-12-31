const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');const window={};['engine/asset-library.js','engine/asset-structure.js','engine/asset-assembly.js'].forEach(p=>vm.runInNewContext(fs.readFileSync(p,'utf8'),{window,Math,Number,String,Object,Array,JSON,Error}));const lib=window.TukangKitAssetLibrary,api=window.TukangKitAssetAssembly;assert.ok(lib&&api);assert.equal(lib.list().length,71,'original furniture and vehicle assets must be registered in the asset library');assert.ok(lib.get('POND-BEK-001'));for(const code of ['SET-POND-001','SET-KOL-001','SET-SLF-001','SET-RNG-001'])assert.ok(lib.get(code),code+' combined structural set must be registered');
assert.ok(lib.get('FURN-SOFA-001'));assert.ok(lib.get('FURN-FRIDGE-001'));assert.ok(lib.get('FURN-STOVE-001'));assert.ok(lib.get('KITCHEN-COUNTER-001'));assert.ok(lib.get('KITCHEN-ISLAND-001'));assert.ok(lib.get('KITCHEN-DISHWASHER-001'));assert.ok(lib.get('KITCHEN-MICROWAVE-001'));assert.ok(lib.get('BATH-TUB-001'));assert.ok(lib.get('PLUMB-FLOORDRAIN-001'));assert.ok(lib.get('PLUMB-SEPTIC-001'));assert.ok(lib.get('PLUMB-PUMP-001'));assert.ok(lib.get('VEH-CAR-001'));assert.ok(lib.get('VEH-MOTO-001'));for(const code of ['SITE-TREE-001','SITE-POOL-001','SITE-FISHPOND-001','SITE-CARPORT-001','SITE-GATE-001','SITE-GARDEN-001','SITE-STAIR-001','BATH-WASHER-001','BATH-SHOWER-001','FURN-TV-001'])assert.ok(lib.get(code));assert.ok(lib.get('HEBEL-001'));assert.ok(lib.get('PIPA-PVC-001'));assert.equal(lib.get('TUL-BESI-001').material,'baja');assert.equal(lib.get('TUL-TELAPAK-001').review,'engineer-required');assert.equal(lib.get('TUL-KOLOM-001').review,'engineer-required');assert.equal(lib.get('TUL-SLOOF-001').review,'engineer-required');assert.equal(lib.get('TUL-MENERUS-001').review,'engineer-required');assert.equal(lib.get('BAL-BET-001').name,'Balok beton');assert.equal(lib.get('NO-ASSET'),null);assert.equal(lib.defaults('KOL-BET-001').height,3);let r=api.assemble({instances:[{id:'beam-1',code:'BAL-BET-001',position:{x:0,y:0,z:2}}]});assert.equal(r.ok,true,JSON.stringify(r.errors));assert.equal(r.summary.assetCount,1);assert.ok(r.warnings.some(x=>x.includes('insinyur struktur')));r=api.assemble({instances:[{id:'bad',code:'BAL-BET-001',dimensions:{length:30}}]});assert.equal(r.ok,false,'out-of-range dimensions rejected');assert.ok(r.errors.some(x=>x.includes('length')));r=api.assemble({instances:[{id:'unknown',code:'XXX-000'}]});assert.equal(r.ok,false,'unknown code rejected');r=api.assemble({instances:[{id:'a',code:'BAL-BET-001'},{id:'a',code:'BAL-BET-001'}]});assert.ok(r.errors.some(x=>x.includes('duplikat')));r=api.assemble({instances:[{id:'beam',code:'BAL-BET-001',position:{x:0,y:0,z:2},dimensions:{length:3,width:.2,depth:.3}},{id:'rebar',code:'TUL-BESI-001',parentId:'beam',embedded:true,position:{x:0,y:0,z:2.14},dimensions:{length:2.8,diameter:.012}}]});assert.equal(r.ok,true,JSON.stringify(r.errors));assert.equal(r.summary.embeddedCount,1,'reinforcement is tracked as an embedded component');r=api.assemble({instances:[{id:'beam',code:'BAL-BET-001',position:{x:0,y:0,z:2},dimensions:{length:3,width:.2,depth:.3}},{id:'rebar',code:'TUL-BESI-001',parentId:'beam',embedded:true,position:{x:0,y:0,z:2.14},dimensions:{length:3.5,diameter:.012}}]});assert.ok(r.errors.some(x=>x.includes('di luar batas')),'embedded component outside host bounds rejected');r=api.assemble({instances:[{id:'col',code:'KOL-BET-001',position:{x:0,y:0,z:0},dimensions:{width:.25,depth:.25,height:3}},{id:'beam',code:'BAL-BET-001',position:{x:2,y:0,z:2.85},dimensions:{length:4,width:.2,depth:.3}}],connections:[{from:'col',fromPort:'top',to:'beam',toPort:'start'}]});assert.equal(r.ok,true,JSON.stringify(r.errors));r=api.assemble({instances:[{id:'door',code:'PNT-STD-001'},{id:'col',code:'KOL-BET-001'}],connections:[{from:'door',fromPort:'hinge',to:'col',toPort:'top'}]});assert.equal(r.ok,false,'unsupported door-to-column connector must be rejected');assert.ok(r.errors.length>0,'invalid connector must report a reason');r=api.assemble({instances:[{id:'wall',code:'HEBEL-001',position:{x:0,y:0,z:0}},{id:'pipe',code:'PIPA-PVC-001',position:{x:1,y:0,z:0}}]});assert.equal(r.ok,true,JSON.stringify(r.errors));assert.equal(r.summary.assetCount,2);const group=[{id:'bed',code:'BD-BED-001',position:{x:2,y:1,z:0},rotation:0},{id:'table',code:'BD-NSD-001',position:{x:3,y:1,z:0},rotation:90}];const turned=api.transformAssembly(group,{pivot:{x:2,y:1,z:0},rotation:90,translation:{x:1,y:2,z:.5}});assert.equal(turned.ok,true);assert.deepEqual(JSON.parse(JSON.stringify(turned.instances[0].position)),{x:3,y:3,z:.5});assert.deepEqual(JSON.parse(JSON.stringify(turned.instances[1].position)),{x:3,y:4,z:.5});assert.equal(turned.instances[0].rotation,90);assert.equal(turned.instances[1].rotation,180);assert.deepEqual(JSON.parse(JSON.stringify(group[0].position)),{x:2,y:1,z:0},'source assembly must remain unchanged');assert.equal(api.transformAssembly(group,{rotation:45}).ok,false,'unsupported rotation is rejected');assert.equal(api.transformAssembly(group,{translation:{x:'invalid'}}).ok,false,'invalid group translation is rejected without throwing');
let chainInstances=[
  {id:'footing-cage',code:'TUL-TELAPAK-001',position:{x:0,y:0,z:0},dimensions:{width:1.2,depth:1.2,height:.55}},
  {id:'column-cage',code:'TUL-KOLOM-001',position:{x:0,y:0,z:.55},dimensions:{width:.25,depth:.25,height:3}},
  {id:'sloof-cage',code:'TUL-SLOOF-001',position:{x:1.5,y:0,z:3.425},dimensions:{length:3,width:.2,depth:.25}}
];
const footingColumn={from:'footing-cage',fromPort:'starter',to:'column-cage',toPort:'base'};
const columnSloof={from:'column-cage',fromPort:'top',to:'sloof-cage',toPort:'start'};
const firstAlignment=window.TukangKitAssetStructure.alignConnection(footingColumn,chainInstances);
assert.equal(firstAlignment.ok,true,firstAlignment.reason);
chainInstances=firstAlignment.instances;
const secondAlignment=window.TukangKitAssetStructure.alignConnection(columnSloof,chainInstances);
assert.equal(secondAlignment.ok,true,secondAlignment.reason);
chainInstances=secondAlignment.instances;
const structuralChain=api.assemble({instances:chainInstances,connections:[footingColumn,columnSloof]});
assert.equal(structuralChain.ok,true,JSON.stringify(structuralChain.errors));
assert.equal(structuralChain.summary.assetCount,3);
assert.equal(structuralChain.summary.connectionCount,2);
assert.equal(structuralChain.warnings.length,3,'all structural reinforcement assets must carry review warnings');
const foundationPedestalColumn=[
 {id:'pad',code:'POND-SET-001',position:{x:0,y:0,z:0},dimensions:{length:1,width:1,thickness:.3}},
 {id:'pedestal',code:'POND-PED-001',position:{x:0,y:0,z:.5},dimensions:{width:.45,depth:.45,height:.6}},
 {id:'column',code:'KOL-BET-001',position:{x:0,y:0,z:1.1},dimensions:{width:.25,depth:.25,height:3}}
];
const padPedestal={from:'pad',fromPort:'top',to:'pedestal',toPort:'base'};
const pedestalColumn={from:'pedestal',fromPort:'top',to:'column',toPort:'bottom'};
let alignedFoundation=window.TukangKitAssetStructure.alignConnection(padPedestal,foundationPedestalColumn);
assert.equal(alignedFoundation.ok,true,alignedFoundation.reason);
alignedFoundation=window.TukangKitAssetStructure.alignConnection(pedestalColumn,alignedFoundation.instances);
assert.equal(alignedFoundation.ok,true,alignedFoundation.reason);
const assembledFoundation=api.assemble({instances:alignedFoundation.instances,connections:[padPedestal,pedestalColumn]});
assert.equal(assembledFoundation.ok,true,JSON.stringify(assembledFoundation.errors));
assert.equal(assembledFoundation.summary.assetCount,3);
assert.equal(assembledFoundation.summary.connectionCount,2);
assert.ok(lib.get('POND-BEK-001'),'foundation formwork asset must be registered');
assert.ok(lib.get('POND-PED-001').structural,'pedestal descriptor is exposed through the asset library');
const footingPour=[
 {id:'pad',code:'POND-SET-001',position:{x:0,y:0,z:0},dimensions:{length:1.2,width:1.2,thickness:.3}},
 {id:'cage',code:'TUL-TELAPAK-001',parentId:'pad',embedded:true,position:{x:0,y:0,z:.05},dimensions:{width:.8,depth:.8,height:.2,barDiameter:.012,spacingX:.15,spacingY:.15}},
 {id:'form',code:'POND-BEK-001',position:{x:0,y:0,z:0},dimensions:{width:1.2,depth:1.2,height:.35}}
];
const formworkRelation={type:'temporary-formwork-for',from:'form',to:'pad'};
const footingPourResult=api.assemble({instances:footingPour,relations:[formworkRelation]});
assert.equal(footingPourResult.ok,true,JSON.stringify(footingPourResult.errors));
assert.equal(footingPourResult.summary.embeddedCount,1,'footing reinforcement is represented as embedded in the concrete host');
assert.equal(footingPourResult.summary.relationCount,1,'temporary formwork is tracked as a non-structural relation');
assert.equal(footingPourResult.relations[0].type,'temporary-formwork-for');
const undersizedFormwork=api.assemble({instances:[footingPour[0],footingPour[1],Object.assign({},footingPour[2],{dimensions:{width:.8,depth:.8,height:.2}})],relations:[formworkRelation]});
assert.equal(undersizedFormwork.ok,false,'undersized formwork must not be accepted around a larger footing');
const offsetFormwork=api.assemble({instances:[footingPour[0],footingPour[1],Object.assign({},footingPour[2],{position:{x:.2,y:0,z:0}})],relations:[formworkRelation]});
assert.equal(offsetFormwork.ok,false,'misaligned formwork must be rejected');
const stripFormworkUnsupported=api.assemble({instances:[{id:'strip',code:'POND-MENERUS-001',position:{x:0,y:0,z:0},dimensions:{length:3,width:.6,thickness:.25}},{id:'form',code:'POND-BEK-001',position:{x:0,y:0,z:0}}],relations:[{type:'temporary-formwork-for',from:'form',to:'strip'}]});
assert.equal(stripFormworkUnsupported.ok,false,'unsupported strip formwork geometry must not be accepted');
const invalidFormworkRelation=api.assemble({instances:footingPour,relations:[{type:'temporary-formwork-for',from:'pad',to:'form'}]});
assert.equal(invalidFormworkRelation.ok,false,'concrete must not be misidentified as temporary formwork');
const invalidRelationType=api.assemble({instances:footingPour,relations:[{type:'permanent-structural-joint',from:'form',to:'pad'}]});
assert.equal(invalidRelationType.ok,false,'unknown relation types must be rejected rather than treated as structural joints');
const stripToWall=api.assemble({instances:[{id:'strip',code:'POND-MENERUS-001',position:{x:0,y:0,z:0},dimensions:{length:3,width:.6,thickness:.25}},{id:'wall',code:'DIND-BATA-001',position:{x:0,y:0,z:.25},dimensions:{length:3,thickness:.12,height:2.8}}],connections:[{from:'strip',fromPort:'top',to:'wall',toPort:'base'}]});assert.equal(stripToWall.ok,true,JSON.stringify(stripToWall.errors));

const validFootingCage=api.assemble({instances:[{id:'pad',code:'POND-SET-001',position:{x:0,y:0,z:0},dimensions:{length:1.2,width:1.2,thickness:.3}},{id:'cage',code:'TUL-TELAPAK-001',parentId:'pad',embedded:true,position:{x:0,y:0,z:.02},dimensions:{width:.8,depth:.8,height:.2}}]});
assert.equal(validFootingCage.ok,true,JSON.stringify(validFootingCage.errors),'footing cage must be accepted inside a compatible pad footing');
const wrongFootingCageHost=api.assemble({instances:[{id:'beam',code:'BAL-BET-001',position:{x:0,y:0,z:0},dimensions:{length:3,width:.2,depth:.3}},{id:'cage',code:'TUL-TELAPAK-001',parentId:'beam',embedded:true,position:{x:0,y:0,z:0},dimensions:{width:.1,depth:.1,height:.1}}]});
assert.equal(wrongFootingCageHost.ok,false,'footing reinforcement must not be embedded in a beam');
const wrongStripCageHost=api.assemble({instances:[{id:'pad',code:'POND-SET-001',position:{x:0,y:0,z:0},dimensions:{length:1.2,width:1.2,thickness:.3}},{id:'cage',code:'TUL-MENERUS-001',parentId:'pad',embedded:true,position:{x:0,y:0,z:0},dimensions:{length:.8,width:.8,depth:.2}}]});
assert.equal(wrongStripCageHost.ok,false,'continuous footing cage must only be embedded in continuous footing concrete');
const validSloofCage=api.assemble({instances:[{id:'sloof',code:'SLF-BET-001',position:{x:0,y:0,z:0},dimensions:{length:3,width:.2,depth:.25}},{id:'cage',code:'TUL-SLOOF-001',parentId:'sloof',embedded:true,position:{x:0,y:0,z:.03},dimensions:{length:2.8,width:.14,depth:.19}}]});
assert.equal(validSloofCage.ok,true,JSON.stringify(validSloofCage.errors),'sloof cage must be accepted inside a compatible concrete sloof');
const validColumnCage=api.assemble({instances:[{id:'column',code:'KOL-BET-001',position:{x:0,y:0,z:0},dimensions:{width:.3,depth:.3,height:3}},{id:'cage',code:'TUL-KOLOM-001',parentId:'column',embedded:true,position:{x:0,y:0,z:0},dimensions:{width:.24,depth:.24,height:2.8}}]});
assert.equal(validColumnCage.ok,true,JSON.stringify(validColumnCage.errors),'column cage must be accepted inside a compatible concrete column');
const validPedestalCage=api.assemble({instances:[{id:'pedestal',code:'POND-PED-001',position:{x:0,y:0,z:0},dimensions:{width:.45,depth:.45,height:.6}},{id:'cage',code:'TUL-KOLOM-001',parentId:'pedestal',embedded:true,position:{x:0,y:0,z:.02},dimensions:{width:.3,depth:.3,height:.55}}]});
assert.equal(validPedestalCage.ok,true,JSON.stringify(validPedestalCage.errors),'short column starter cage must fit inside a compatible pedestal host');
const oversizedPedestalCage=api.assemble({instances:[{id:'pedestal',code:'POND-PED-001',position:{x:0,y:0,z:0},dimensions:{width:.45,depth:.45,height:.6}},{id:'cage',code:'TUL-KOLOM-001',parentId:'pedestal',embedded:true,position:{x:0,y:0,z:.02},dimensions:{width:.3,depth:.3,height:.65}}]});
assert.equal(oversizedPedestalCage.ok,false,'column starter cage extending beyond pedestal bounds must be rejected');
const wrongColumnCageHost=api.assemble({instances:[{id:'pad',code:'POND-SET-001',position:{x:0,y:0,z:0},dimensions:{length:1.2,width:1.2,thickness:.3}},{id:'cage',code:'TUL-KOLOM-001',parentId:'pad',embedded:true,position:{x:0,y:0,z:0},dimensions:{width:.2,depth:.2,height:.2}}]});
assert.equal(wrongColumnCageHost.ok,false,'column cage must not be embedded directly in pad footing concrete');
const validContinuousCage=api.assemble({instances:[{id:'strip',code:'POND-MENERUS-001',position:{x:0,y:0,z:0},dimensions:{length:3,width:.6,thickness:.25}},{id:'cage',code:'TUL-MENERUS-001',parentId:'strip',embedded:true,position:{x:0,y:0,z:.03},dimensions:{length:2.8,width:.45,depth:.16}}]});
assert.equal(validContinuousCage.ok,true,JSON.stringify(validContinuousCage.errors),'continuous footing reinforcement must fit inside its concrete host');
const oversizedContinuousCage=api.assemble({instances:[{id:'strip',code:'POND-MENERUS-001',position:{x:0,y:0,z:0},dimensions:{length:3,width:.6,thickness:.25}},{id:'cage',code:'TUL-MENERUS-001',parentId:'strip',embedded:true,position:{x:0,y:0,z:.03},dimensions:{length:3.2,width:.45,depth:.16}}]});
assert.equal(oversizedContinuousCage.ok,false,'continuous footing reinforcement outside host length must be rejected');
const oversizedSloofCage=api.assemble({instances:[{id:'sloof',code:'SLF-BET-001',position:{x:0,y:0,z:0},dimensions:{length:3,width:.2,depth:.25}},{id:'cage',code:'TUL-SLOOF-001',parentId:'sloof',embedded:true,position:{x:0,y:0,z:.03},dimensions:{length:3.2,width:.14,depth:.19}}]});
assert.equal(oversizedSloofCage.ok,false,'sloof reinforcement outside host length must be rejected');



const combinedCakar=[
 {id:'cakar',code:'POND-CAKAR-001',position:{x:0,y:0,z:0},dimensions:{width:1.2,depth:1.2,height:.35}},
 {id:'cakar-cage',code:'TUL-TELAPAK-001',parentId:'cakar',embedded:true,position:{x:0,y:0,z:.04},dimensions:{width:.8,depth:.8,height:.25}},
 {id:'cakar-form',code:'POND-BEK-001',position:{x:0,y:0,z:0},dimensions:{width:1.2,depth:1.2,height:.35}}
];
const cakarAssembly=api.assemble({instances:combinedCakar,relations:[{type:'temporary-formwork-for',from:'cakar-form',to:'cakar'}]});
assert.equal(cakarAssembly.ok,true,JSON.stringify(cakarAssembly.errors),'combined footing-and-pedestal asset must accept its matching reinforcement and temporary formwork');
assert.equal(cakarAssembly.summary.embeddedCount,1);
assert.equal(cakarAssembly.summary.relationCount,1);
const undersizedCakarForm=api.assemble({instances:[combinedCakar[0],combinedCakar[1],Object.assign({},combinedCakar[2],{dimensions:{width:1,depth:1,height:.3}})],relations:[{type:'temporary-formwork-for',from:'cakar-form',to:'cakar'}]});
assert.equal(undersizedCakarForm.ok,false,'combined cakar formwork must cover the full concrete footprint and height');
const offsetCakarCage=api.assemble({instances:[combinedCakar[0],Object.assign({},combinedCakar[1],{position:{x:.3,y:0,z:.04}}),combinedCakar[2]],relations:[{type:'temporary-formwork-for',from:'cakar-form',to:'cakar'}]});
assert.equal(offsetCakarCage.ok,false,'combined cakar reinforcement must remain inside the concrete host');


// Plan-origin identity must survive validation so selection, deletion and 3D edits
// continue to target the same persisted 2D object.
const linked=api.assemble({instances:[{id:'linked-footing',code:'POND-CAKAR-001',sourceObjectId:'catalog-footing-1',assetGroup:'structure',roomId:'room-main',position:{x:1,y:1,z:-.35}}]});
assert.equal(linked.ok,true,JSON.stringify(linked.errors));
assert.equal(linked.instances[0].sourceObjectId,'catalog-footing-1');
assert.equal(linked.instances[0].assetGroup,'structure');
assert.equal(linked.instances[0].roomId,'room-main');
console.log('PASS: asset registry and rigid group transforms, parametric limits, unique IDs, embedded component containment, port compatibility, and structural review warnings.');

// Integrated pad footing -> pedestal -> column assembly, including separate
// starter/main reinforcement cages embedded in their respective concrete hosts.
const integratedColumn=[
 {id:'pad',code:'POND-SET-001',position:{x:0,y:0,z:0},dimensions:{length:1.2,width:1.2,thickness:.3}},
 {id:'pedestal',code:'POND-PED-001',position:{x:0,y:0,z:.3},dimensions:{width:.45,depth:.45,height:.6}},
 {id:'column',code:'KOL-BET-001',position:{x:0,y:0,z:.9},dimensions:{width:.3,depth:.3,height:3}},
 {id:'starter-cage',code:'TUL-KOLOM-001',parentId:'pedestal',embedded:true,position:{x:0,y:0,z:.3},dimensions:{width:.3,depth:.3,height:.6}},
 {id:'main-column-cage',code:'TUL-KOLOM-001',parentId:'column',embedded:true,position:{x:0,y:0,z:.9},dimensions:{width:.24,depth:.24,height:2.8}}
];
const integratedConnections=[
 {from:'pad',fromPort:'top',to:'pedestal',toPort:'base'},
 {from:'pedestal',fromPort:'top',to:'column',toPort:'bottom'},
 {from:'starter-cage',fromPort:'top-column',to:'main-column-cage',toPort:'base'}
];
const integratedColumnResult=api.assemble({instances:integratedColumn,connections:integratedConnections});
assert.equal(integratedColumnResult.ok,true,JSON.stringify(integratedColumnResult.errors));
assert.equal(integratedColumnResult.summary.assetCount,5);
assert.equal(integratedColumnResult.summary.embeddedCount,2,'starter and main column cages must remain embedded in their own concrete hosts');
assert.equal(integratedColumnResult.summary.connectionCount,3,'concrete support chain and vertical reinforcement continuation must all validate');
assert.equal(integratedColumnResult.warnings.length,5,'every conceptual structural component must retain an engineer review warning');
const brokenIntegratedColumn=api.assemble({instances:integratedColumn,connections:integratedConnections.map((c,i)=>i===2?Object.assign({},c,{fromPort:'top'}):c)});
assert.equal(brokenIntegratedColumn.ok,false,'beam junction port must not substitute for vertical column reinforcement continuation');

const fsTemplate=require('node:fs');
const learningTemplate=JSON.parse(fsTemplate.readFileSync('templates/denah-15x8-balok-dasar.json','utf8'));
assert.equal(learningTemplate.site.width,15);
assert.equal(learningTemplate.site.depth,8);
assert.equal(learningTemplate.structuralAssembly.instances.filter(x=>x.code==='KOL-BET-001').length,12);
assert.equal(learningTemplate.structuralAssembly.instances.filter(x=>x.code==='BAL-BET-001').length,17);
const learningFrame=api.assemble({
 instances:learningTemplate.structuralAssembly.instances,
 connections:learningTemplate.structuralAssembly.connections
});
assert.equal(learningFrame.ok,true,JSON.stringify(learningFrame.errors),'15 x 8 m learning frame must validate every column-to-beam endpoint');
assert.equal(learningFrame.summary.assetCount,29);
assert.equal(learningFrame.summary.connectionCount,34);
assert.equal(learningFrame.warnings.length,29,'all conceptual columns and beams must retain engineer review warnings');
