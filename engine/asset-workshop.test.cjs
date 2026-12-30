const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');const window={};vm.runInNewContext(fs.readFileSync('engine/asset-workshop.js','utf8'),{window,Math,Number,parseInt});const api=window.TukangKitAssetWorkshop;assert.equal(api.version,'0.2.0');assert.deepEqual(Array.from(api.views),['iso','top','front','side','inside']);const s=api.starter();assert.equal(s.instances.length,4);assert.equal(s.instances[0].code,'POND-SET-001');assert.equal(s.instances[2].dimensions.length,3);const ctx={clearRect(){},fillRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},closePath(){},fill(){},strokeRect(){},set globalAlpha(v){},set fillStyle(v){},set strokeStyle(v){},set lineWidth(v){},set font(v){},set textAlign(v){}};const canvas={width:900,height:520,getContext(){return ctx;}};for(const view of api.views){const result=api.draw(canvas,s.instances,view);assert.equal(result.ok,true);assert.equal(result.view,view);assert.ok(result.count>0);}assert.equal(api.draw(canvas,[]).count,0);assert.equal(api.draw(null,[]).ok,false);
// Foundation and reinforcement assets must render in the technical top/front/side views.
const structural=[
 {id:'backfill',code:'URUG-TANAH-001',dimensions:{width:2,depth:.2,height:2},position:{x:0,y:0,z:-.3}},
 {id:'excavation',code:'POND-GALIAN-001',dimensions:{width:1.2,depth:1.2,height:1},position:{x:0,y:0,z:-1}},
 {id:'lean',code:'BET-KURUS-001',dimensions:{width:1.4,depth:1.4,height:.05},position:{x:0,y:0,z:-.05}},
 {id:'strip',code:'POND-MENERUS-001',dimensions:{length:3,width:.6,thickness:.25},position:{x:1.5,y:0,z:-.3}},
 {id:'pedestal',code:'POND-PED-001',dimensions:{width:.45,depth:.45,height:.6},position:{x:0,y:0,z:0}},
 {id:'footing',code:'POND-CAKAR-001',dimensions:{width:1.2,depth:1.2,height:.35},position:{x:0,y:0,z:-.35}},
 {id:'footing-steel',code:'TUL-TELAPAK-001',dimensions:{width:1.2,depth:1.2,height:.55,barDiameter:.012,spacingX:.15,spacingY:.15},position:{x:0,y:0,z:-.35}},
 {id:'column-steel',code:'TUL-KOLOM-001',dimensions:{width:.25,depth:.25,height:2.8,mainBarDiameter:.012,tieDiameter:.008,tieSpacing:.15,cover:.03},position:{x:0,y:0,z:-.35}},
 {id:'strip-steel',code:'TUL-MENERUS-001',dimensions:{length:3,width:.6,depth:.25,mainBarDiameter:.012,crossBarDiameter:.01,spacing:.15,cover:.04},position:{x:1.5,y:0,z:-.3}},
 {id:'sloof-steel',code:'TUL-SLOOF-001',dimensions:{length:3,width:.2,depth:.25,mainBarDiameter:.012,tieDiameter:.008,tieSpacing:.15,cover:.03},position:{x:1.5,y:0,z:0}}
];
for(const view of ['top','front','side','inside']){const result=api.draw(canvas,structural,view);assert.equal(result.ok,true);assert.equal(result.count,structural.length,'all structural assets should have 2D technical projections');}
console.log('PASS: asset workshop isometric, top, front, side, and interior cutaway views.');