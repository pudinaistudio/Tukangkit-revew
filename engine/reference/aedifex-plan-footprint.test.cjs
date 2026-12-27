const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const window={};
const context={window,globalThis:window,Number,Math,Object,Array,String};
vm.runInNewContext(fs.readFileSync('engine/reference/aedifex-plan-footprint.js','utf8'),context);
vm.runInNewContext(fs.readFileSync('engine/asset-3d-viewer.js','utf8'),context);
const math=window.TukangKitAedifexPlanFootprint,viewer=window.TukangKit3DViewer;
assert.ok(math&&viewer,'Aedifex geometry adapter and TukangKit viewer must load');
for(const degrees of [0,15,30,45,90,135,180,270,359]){
 const radians=degrees*Math.PI/180;
 const corners=math.planFootprintCorners([2,0,3],[4,0,2],radians);
 const xs=corners.map(p=>p[0]),zs=corners.map(p=>p[1]);
 const expected={minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)};
 const actual=math.planFootprintAABB([2,0,3],[4,0,2],radians);
 for(const key of Object.keys(expected))assert.ok(Math.abs(expected[key]-actual[key])<1e-9,key+' must match the four rotated corners at '+degrees+' degrees');
 const item=viewer.footprint({dimensions:{width:4,depth:2,height:2.7},position:{x:2,y:3,z:.4},rotation:degrees});
 assert.ok(item,'valid dimensions must produce a footprint');
 assert.ok(Math.abs(item.minX-expected.minX)<1e-9&&Math.abs(item.maxX-expected.maxX)<1e-9,'viewer X bounds must use Aedifex geometry at '+degrees+' degrees');
 assert.ok(Math.abs(item.minY-expected.minZ)<1e-9&&Math.abs(item.maxY-expected.maxZ)<1e-9,'viewer Y bounds must map from Aedifex Z bounds at '+degrees+' degrees');
 assert.equal(item.minZ,.4);assert.equal(item.maxZ,3.1);
}
assert.equal(viewer.footprint({dimensions:{width:0,depth:2,height:1},position:{x:0,y:0,z:0},rotation:0}),null,'invalid footprints remain rejected');
console.log('PASS: Aedifex rotation-aware footprint corners/AABB are integrated with TukangKit 3D placement.');
