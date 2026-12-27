'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const context={window:{},document:{readyState:'loading',addEventListener:function(){}},console};
vm.runInNewContext(fs.readFileSync('engine/reference/bedroom-sample.js','utf8'),context);
const plan=context.window.TukangKitBedroomSample.create();
assert.equal(plan.schema,'tukangkit-sketch-v1');
assert.equal(plan.plot.width,6);
assert.equal(plan.plot.depth,7);
assert.equal(plan.rooms.length,1);
assert.equal(plan.rooms[0].w*plan.rooms[0].h,42);
assert.equal(plan.objects.length,17);
const kinds=new Set(plan.objects.map(x=>x.kind));
for(const kind of ['door','window','bed','nightstand','closet','table','chair','mirror','curtain','ceilingfan','lamp','switch','socket','vent'])assert.ok(kinds.has(kind),kind);
for(const o of plan.objects){
 assert.ok(o.x>=0&&o.y>=0&&o.x+o.w<=6.001&&o.y+o.h<=7.001,'outside plot: '+o.id);
}
vm.runInNewContext(fs.readFileSync('engine/asset-plan-bridge.js','utf8'),context);
const scene=context.window.TukangKitAssetPlanBridge.build(plan);
assert.equal(scene.ok,true,JSON.stringify(scene.errors));
assert.equal(scene.openings.filter(x=>x.kind==='door').length,1);
assert.equal(scene.openings.filter(x=>x.kind==='window').length,2);
assert.ok(scene.instances.some(x=>x.code==='PNT-STD-001'));
assert.ok(scene.instances.some(x=>x.code==='JND-STD-001'));
for(const code of ['BD-BED-001','BD-NSD-001','BD-WRD-001','BD-DSK-001','BD-CHR-001','BD-MIR-001','BD-CRT-001','KIP-PLF-001','LMP-LED-001','SKR-LST-001','STP-LST-001','GRL-VNT-001'])assert.ok(scene.instances.some(x=>x.code===code),'missing 3D asset '+code);
console.log('6x7 bedroom sample: OK');
