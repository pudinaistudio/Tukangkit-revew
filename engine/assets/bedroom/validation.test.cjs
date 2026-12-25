const fs=require('fs');const vm=require('vm');const assert=require('assert');
const context={window:{}};vm.runInNewContext(fs.readFileSync('engine/assets/bedroom/validation.js','utf8'),context);
const validate=context.window.TukangKitBedroomValidation.validate;
const room={width:4,depth:3,height:2.8,wallThickness:.12,doorSwing:'outward'};
const asset=(id,code,width,depth,height,x,y,z=0)=>({id,code,dimensions:{width,depth,height},position:{x,y,z}});
const scene={room,instances:[
 asset('bed','BD-BED-001',1.5,1.89,.38,1.25,1.5),
 asset('mattress','BD-MAT-001',1.44,1.83,.22,1.25,1.5,.39),
 asset('pillows','BD-PIL-001',.5,.7,.14,1.25,2.029,.60),
 asset('wardrobe','BD-WRD-001',1.25,.6,2.1,3.3,1),
 asset('desk','BD-DSK-001',1,.5,.75,3.25,2.65),
 asset('chair','BD-CHR-001',.45,.45,.9,3.25,2.12),
 asset('nightstand-left','BD-NSD-001',.38,.36,.5,.27,2.029),
 asset('nightstand-right','BD-NSD-001',.38,.36,.5,2.23,2.029),
 Object.assign(asset('mirror','BD-MIR-001',.55,.03,1.2,.075,1.5,1.15),{rotation:90}),
 asset('curtain','BD-CRT-001',1.45,.04,1.5,2,2.92,.75)
]};
let report=validate(scene);
assert.strictEqual(report.ok,true,'initial bedroom primary furniture should fit without collisions: '+report.errors.join('; '));
assert.strictEqual(report.checkedAssetCount,10);
const collision=JSON.parse(JSON.stringify(scene));collision.instances[1].position={x:1.4,y:1.4,z:0};
report=validate(collision);assert.strictEqual(report.ok,false,'overlapping wardrobe and bed must fail');
const outside=JSON.parse(JSON.stringify(scene));outside.instances[2].position={x:4.2,y:2.6,z:0};
report=validate(outside);assert.strictEqual(report.ok,false,'furniture outside floor must fail');
const unsupported=JSON.parse(JSON.stringify(scene));unsupported.instances[0].position.z=-.2;
report=validate(unsupported);assert.strictEqual(report.ok,false,'furniture below floor must fail');
console.log('PASS: bedroom bounds, furniture collisions, floor elevation and clearance validation.');
