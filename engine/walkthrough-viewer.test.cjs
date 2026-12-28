const assert=require('node:assert/strict');
const Motion=require('./walkthrough-motion.js');
const Stairs=require('./walkthrough-stairs.js');
function Viewer(){}
Viewer.prototype={};
Viewer.footprint=function(){return null;};
const window={TukangKit3DViewer:Viewer,TukangKitWalkthroughMotion:Motion,TukangKitWalkthroughStairs:Stairs,THREE:{}};
global.window=window;
require('./walkthrough-viewer.js');
const viewer={
 ready:true,
 group:{position:{x:0,y:0,z:0}},
 instances:[
  {id:'room-floor-001',code:'PEL-BET-001',position:{x:0,y:-2,z:0},dimensions:{length:4,width:4,thickness:.1}},
  {id:'upper-floor',code:'PEL-BET-001',position:{x:0,y:5.2,z:2.3},dimensions:{length:4,width:4,thickness:.1}},
  {id:'main-stair',code:'SITE-STAIR-001',position:{x:0,y:1.6,z:.1},rotation:0,dimensions:{width:1.2,depth:3.2,height:2.3}}
 ]
};
const space=Viewer.createWalkSpace(viewer);
assert.equal(space.ok,true,space.message);
assert.equal(space.regionCount,2,'both lower and upper floor regions are registered');
assert.equal(space.stairCount,1,'the connecting stair is registered');
assert.ok(Math.abs(space.floorY-.1)<1e-9,'starting elevation is the lower floor surface');
let camera={x:space.start.x,z:space.start.z,y:space.floorY,yaw:0};
for(let i=0;i<80;i++)camera=space.motion.move(camera,{forward:1},.05);
assert.ok(camera.z< -3.2,'camera reaches the upper landing through the stair');
assert.ok(Math.abs(camera.y-2.4)<1e-9,'viewer elevation reaches the upper floor surface');
let upper=space.motion.move(camera,{forward:1},.05);
assert.ok(Math.abs(upper.y-2.4)<1e-9,'camera stays level while walking on the upper floor');
const noStairViewer={...viewer,instances:viewer.instances.filter(a=>a.code!=='SITE-STAIR-001')};
const disconnected=Viewer.createWalkSpace(noStairViewer);
assert.equal(disconnected.stairCount,0,'no stair connector is inferred when no stair asset exists');
console.log('walkthrough-viewer: 8 checks passed');
