const assert=require('node:assert/strict');
const Motion=require('./walkthrough-motion.js');
const Stairs=require('./walkthrough-stairs.js');
function Viewer(){}
Viewer.prototype={};
Viewer.footprint=function(){return null;};
const window={TukangKit3DViewer:Viewer,TukangKitWalkthroughMotion:Motion,TukangKitWalkthroughStairs:Stairs,THREE:{}};
global.window=window;
require('./walkthrough-viewer.js');
assert.equal(Viewer.smoothElevation(1,2,.05,12),1.6,'camera eases toward the next stair height');
assert.equal(Viewer.smoothElevation(1,2,1,12),2,'camera reaches the target when the interpolation interval is long enough');
assert.equal(Viewer.smoothElevation(2,1,-.1,12),2,'negative frame time cannot reverse camera easing');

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

const rotatedViewer={
 ready:true,group:{position:{x:0,y:0,z:0}},
 instances:[
  {id:'room-floor-001',code:'PEL-BET-001',position:{x:3.6,y:0,z:0},dimensions:{length:4,width:4,thickness:.1}},
  {id:'upper-floor',code:'PEL-BET-001',position:{x:-3.6,y:0,z:2.3},dimensions:{length:4,width:4,thickness:.1}},
  {id:'sideways-stair',code:'SITE-STAIR-001',position:{x:0,y:0,z:.1},rotation:90,dimensions:{width:1.2,depth:3.2,height:2.3}}
 ]
};
const rotatedSpace=Viewer.createWalkSpace(rotatedViewer);
assert.equal(rotatedSpace.ok,true,rotatedSpace.message);
let rotatedCamera={x:rotatedSpace.start.x,z:rotatedSpace.start.z,y:rotatedSpace.floorY,yaw:-Math.PI/2};
for(let i=0;i<80;i++)rotatedCamera=rotatedSpace.motion.move(rotatedCamera,{forward:1},.05);
assert.ok(rotatedCamera.x< -1.6,'rotated stair leads toward the upper landing along the X axis');
assert.ok(Math.abs(rotatedCamera.y-2.4)<1e-9,'rotated stair also raises camera to the upper floor');

console.log('walkthrough-viewer: 14 checks passed');

global.cancelAnimationFrame=()=>{};
const copyable=(value)=>({value:value,copy:function(next){this.value=next.value;}});
const restoreViewer={
 _walkActive:true,_walkRaf:7,_walkInput:{forward:1,strafe:0,turn:0},
 _walkSaved:{
  position:copyable(10),quaternion:copyable(20),target:copyable(30),
  cutaway:false,wireframe:true,near:.2,far:900,
  controls:{enabled:false,enableRotate:false,enablePan:true,enableZoom:false}
 },
 controls:{enabled:true,enableRotate:true,enablePan:false,enableZoom:true,target:copyable(0),update:function(){this.updated=true;}},
 camera:{position:copyable(0),quaternion:copyable(0),near:1,far:100,updateProjectionMatrix:function(){this.projectionUpdated=true;}},
 renderer:{render:function(){this.rendered=true;}},scene:{},
 cutaway:true,wireframe:false,
 setCutaway:function(value){this.cutaway=value;},
 setWireframe:function(value){this.wireframe=value;}
};
const restored=Viewer.prototype.stopWalkthrough.call(restoreViewer);
assert.equal(restored.active,false);
assert.deepEqual(restoreViewer.controls,{enabled:false,enableRotate:false,enablePan:true,enableZoom:false,target:restoreViewer.controls.target,update:restoreViewer.controls.update,updated:true},'original OrbitControls flags are restored exactly');
assert.equal(restoreViewer.camera.position.value,10,'original camera position is restored');
assert.equal(restoreViewer.camera.quaternion.value,20,'original camera orientation is restored');
assert.equal(restoreViewer.controls.target.value,30,'original camera target is restored');
assert.equal(restoreViewer.camera.near,.2);
assert.equal(restoreViewer.camera.far,900);
assert.equal(restoreViewer.cutaway,false,'original cutaway mode is restored');
assert.equal(restoreViewer.wireframe,true,'original wireframe mode is restored');
assert.equal(restoreViewer.renderer.rendered,true,'restored camera is rendered');
