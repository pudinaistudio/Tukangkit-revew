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
console.log('PASS: structural inspection, compatible connectors, connector distance and suggestions.');
