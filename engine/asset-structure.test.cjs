const fs=require('fs');const vm=require('vm');const assert=require('assert');
const context={window:{TukangKitAssetLibrary:{get:()=>null,list:()=>[]}}};
vm.runInNewContext(fs.readFileSync('engine/asset-structure.js','utf8'),context);
const api=context.window.TukangKitAssetStructure;
const assets=[
{id:'frame',code:'BD-BED-001',dimensions:{width:1.5,depth:1.89,height:.38},position:{x:1.25,y:1.5,z:0},rotation:0},
{id:'mattress',code:'BD-MAT-001',dimensions:{width:1.44,depth:1.83,height:.22},position:{x:1.25,y:1.5,z:.39},rotation:0},
{id:'wardrobe',code:'BD-WRD-001',dimensions:{width:1.25,depth:.6,height:2.1},position:{x:3.3,y:1,z:0},rotation:0}
];
const detail=api.inspect(assets[0]);
assert.strictEqual(detail.layers.length,3);
assert.strictEqual(detail.parts.reduce((n,p)=>n+p.quantity,0),9);
assert.strictEqual(detail.connectors[0].kind,'support');
const connection={from:'frame',fromPort:'top-support',to:'mattress',toPort:'underside-support'};
assert.strictEqual(api.validateConnection(connection,assets).ok,true,'bed frame and mattress should connect at their support faces');
const wrong={from:'frame',fromPort:'top-support',to:'wardrobe',toPort:'wall-anchor'};
assert.strictEqual(api.validateConnection(wrong,assets).ok,false,'incompatible connectors must be rejected');
const moved=assets.map(a=>JSON.parse(JSON.stringify(a)));moved[1].position.z=.55;
assert.strictEqual(api.validateConnection(connection,moved).ok,false,'connector gap must be detected');
assert.strictEqual(api.suggestConnections(assets).length>=1,true,'nearby compatible connector pairs should be suggested');

const alignInput=assets.map(a=>JSON.parse(JSON.stringify(a)));
alignInput[1].position.z=.42;
const beforeAlign=JSON.stringify(alignInput);
const aligned=api.alignConnection(connection,alignInput);
assert.strictEqual(aligned.ok,true,'compatible nearby ports should auto-align');
assert.strictEqual(aligned.alignedId,'mattress');
assert.ok(aligned.beforeDistance>.02&&aligned.afterDistance<=.025,'aligned connector gap should fall within tolerance');
assert.ok(Math.abs(aligned.instances[1].position.z-.38)<.001,'target component should move to the source support face');
assert.strictEqual(JSON.stringify(alignInput),beforeAlign,'source asset list must remain unchanged');
const tooFar=api.alignConnection(connection,alignInput,{maxDistance:.01});
assert.strictEqual(tooFar.ok,false,'large unintended moves must be rejected');
assert.ok(tooFar.reason.includes('terlalu jauh'));
const incompatible=api.alignConnection(wrong,assets);
assert.strictEqual(incompatible.ok,false,'incompatible connector types must not be aligned');
const missing=api.alignConnection({from:'missing',fromPort:'top',to:'mattress',toPort:'underside-support'},assets);
assert.strictEqual(missing.ok,false,'missing assets must be rejected');

const formwork={id:'formwork',code:'POND-BEK-001',dimensions:{width:1.2,depth:1.2,height:.35},position:{x:0,y:0,z:0},rotation:0};
assert.strictEqual(api.inspect(formwork).family,'construction.foundation.formwork');
assert.strictEqual(api.inspect(formwork).connectors.length,0,'formwork is not a structural load-transfer connector');
assert.ok(api.inspect(formwork).notes.some(n=>n.includes('bukan desain bekisting')),'formwork must carry temporary-works caution');

const footing={id:'footing',code:'POND-CAKAR-001',dimensions:{width:1.2,depth:1.2,height:.35},position:{x:0,y:0,z:0},rotation:0};
const column={id:'column',code:'KOL-BET-001',dimensions:{width:.25,depth:.25,height:3},position:{x:0,y:0,z:.35},rotation:0};
const footingColumn={from:'footing',fromPort:'top',to:'column',toPort:'bottom'};
assert.strictEqual(api.inspect(footing).family,'structure.foundation.pad-footing-pedestal');
assert.strictEqual(api.validateConnection(footingColumn,[footing,column]).ok,true,'footing pedestal top should align with column base');
assert.strictEqual(api.suggestConnections([footing,column]).length,1,'footing and column alignment should be suggested');
const footingRebar={id:'footing-rebar',code:'TUL-TELAPAK-001',dimensions:{width:1.2,depth:1.2,height:.55,barDiameter:.012,spacingX:.15,spacingY:.15},position:{x:0,y:0,z:0},rotation:0};
const columnRebar={id:'column-rebar',code:'TUL-KOLOM-001',dimensions:{width:.25,depth:.25,height:3,mainBarDiameter:.012,tieDiameter:.008,tieSpacing:.15,cover:.03},position:{x:0,y:0,z:.35},rotation:0};
assert.strictEqual(api.inspect(footingRebar).family,'structure.reinforcement.footing-cage');
assert.strictEqual(api.inspect(columnRebar).family,'structure.reinforcement.column-cage');
assert.ok(api.inspect(footingRebar).notes.some(n=>n.includes('insinyur')),'footing reinforcement must carry engineering caution');
assert.ok(api.inspect(columnRebar).notes.some(n=>n.includes('insinyur')),'column reinforcement must carry engineering caution');


const footingCage={id:'footing-cage',code:'TUL-TELAPAK-001',dimensions:{width:1.2,depth:1.2,height:.55},position:{x:0,y:0,z:0},rotation:0};
const columnCage={id:'column-cage',code:'TUL-KOLOM-001',dimensions:{width:.25,depth:.25,height:3},position:{x:0,y:0,z:.55},rotation:0};
const columnToFooting={from:'footing-cage',fromPort:'starter',to:'column-cage',toPort:'base'};
assert.strictEqual(api.validateConnection(columnToFooting,[footingCage,columnCage]).ok,true,JSON.stringify({footing:api.inspect(footingCage).connectors,column:api.inspect(columnCage).connectors,result:api.validateConnection(columnToFooting,[footingCage,columnCage])}));
assert.strictEqual(api.suggestConnections([footingCage,columnCage]).length,1,'reinforcement connection should be suggested');
const sloofCage={id:'sloof-cage',code:'TUL-SLOOF-001',dimensions:{length:3,width:.2,depth:.25},position:{x:1.5,y:0,z:3.425},rotation:0};
const columnToSloof={from:'column-cage',fromPort:'top',to:'sloof-cage',toPort:'start'};
assert.strictEqual(api.validateConnection(columnToSloof,[columnCage,sloofCage]).ok,true,'column top and sloof reinforcement start should align');
const shifted=api.alignConnection(columnToSloof,[columnCage,Object.assign({},sloofCage,{position:{x:1.5,y:0,z:3.625}})]);
assert.strictEqual(shifted.ok,true,'alignment helper should align compatible reinforcement ports');
assert.ok(Math.abs(shifted.translation.z+.2)<1e-9,'alignment should translate the target port to the source port');
assert.ok(api.inspect(footingCage).notes.some(n=>n.includes('insinyur')),'footing cage must retain engineering caution');
assert.ok(api.inspect(columnCage).notes.some(n=>n.includes('insinyur')),'column cage must retain engineering caution');
assert.ok(api.inspect(sloofCage).notes.some(n=>n.includes('insinyur')),'sloof cage must retain engineering caution');


const lowerColumnCage={id:'lower-column-cage',code:'TUL-KOLOM-001',dimensions:{width:.25,depth:.25,height:2.8},position:{x:0,y:0,z:0},rotation:0};
const upperColumnCage={id:'upper-column-cage',code:'TUL-KOLOM-001',dimensions:{width:.25,depth:.25,height:2.2},position:{x:0,y:0,z:2.8},rotation:0};
const columnLap={from:'lower-column-cage',fromPort:'top-column',to:'upper-column-cage',toPort:'base'};
assert.strictEqual(api.validateConnection(columnLap,[lowerColumnCage,upperColumnCage]).ok,true,'vertical column reinforcement cages should expose a dedicated continuation port');
assert.strictEqual(api.validateConnection({from:'lower-column-cage',fromPort:'top-beam',to:'upper-column-cage',toPort:'base'},[lowerColumnCage,upperColumnCage]).ok,false,'beam junction port must not be used as a vertical column continuation');
console.log('PASS: structural inspection, compatible connectors, connector distance and suggestions.');
