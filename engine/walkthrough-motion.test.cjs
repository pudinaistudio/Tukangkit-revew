const assert = require('node:assert/strict');
const motion = require('./walkthrough-motion.js');
const room = motion.create({bounds:{minX:-1.88,maxX:1.88,minZ:-1.38,maxZ:1.38},speed:2,radius:.18});
let p={x:0,z:0,yaw:0};
p=room.move(p,{forward:1},.05);
assert.ok(p.z<0,'forward moves toward the camera-facing direction');
assert.ok(Math.abs(p.x)<1e-9,'forward movement does not drift sideways');
let reverse={x:0,z:0,yaw:0};reverse=room.move(reverse,{forward:-1},.05);assert.ok(reverse.z>0,'backward input moves in reverse');
let turned={x:0,z:0,yaw:0};turned=room.move(turned,{turn:1},.05);assert.ok(turned.yaw>0,'turn input rotates the camera');
const wall=motion.create({bounds:{minX:-1,maxX:1,minZ:-1,maxZ:1},radius:.2,speed:4});
let edge={x:0,z:0,yaw:0};
for(let i=0;i<20;i++)edge=wall.move(edge,{forward:1},.05);
assert.ok(edge.z>=-.800001,'camera radius prevents crossing the room boundary');
const obstacle=motion.create({obstacles:[{minX:-.4,maxX:.4,minZ:-.6,maxZ:-.4}],radius:.15,speed:4});
let blocked={x:0,z:0,yaw:0};
for(let i=0;i<10;i++)blocked=obstacle.move(blocked,{forward:1},.05);
assert.ok(blocked.z>-.4,'solid obstacles stop the camera before penetration');
const slide=motion.create({bounds:{minX:-1,maxX:1,minZ:-1,maxZ:1},radius:.1,speed:4});
let sliding={x:.75,z:0,yaw:0};
for(let i=0;i<10;i++)sliding=slide.move(sliding,{forward:1,strafe:1},.05);
assert.ok(sliding.z<0,'diagonal input moves forward');
assert.ok(sliding.x<=.900001,'diagonal input respects side boundaries');

const connected=motion.create({regions:[{minX:0,maxX:2,minZ:0,maxZ:2},{minX:2,maxX:4,minZ:0,maxZ:2}],radius:.12,speed:2});
let crossing={x:1.8,z:1,yaw:Math.PI/2};
for(let i=0;i<10;i++)crossing=connected.move(crossing,{forward:1},.05);
assert.ok(crossing.x>2,'connected floor regions allow movement through a doorway gap');
assert.ok(crossing.x<2.81,'walkable regions prevent moving beyond the connected floor');
const disconnected=motion.create({regions:[{minX:0,maxX:2,minZ:0,maxZ:2},{minX:2.5,maxX:4.5,minZ:0,maxZ:2}],radius:.12,speed:2});
let gap={x:1.8,z:1,yaw:Math.PI/2};
for(let i=0;i<10;i++)gap=disconnected.move(gap,{forward:1},.05);
assert.ok(gap.x<=2.000001,'a gap between floor regions remains non-walkable');
const doorwayWall=motion.create({regions:[{minX:0,maxX:2,minZ:0,maxZ:2},{minX:2,maxX:4,minZ:0,maxZ:2}],obstacles:[{minX:1.96,maxX:2.04,minZ:0,maxZ:.55}],radius:.12,speed:2});
let wallStop={x:1.8,z:.25,yaw:Math.PI/2};
for(let i=0;i<10;i++)wallStop=doorwayWall.move(wallStop,{forward:1},.05);
assert.ok(wallStop.x<2,'solid partition segments block movement while unbuilt door gaps remain passable');

const narrowDoor=motion.create({regions:[{minX:0,maxX:2,minZ:0,maxZ:2},{minX:2,maxX:4,minZ:0,maxZ:2}],radius:.18});
assert.ok(narrowDoor.isBlocked(1.9,1.9),'camera radius cannot hang over the outer floor edge');
assert.ok(!narrowDoor.isBlocked(2,1),'camera can occupy a shared boundary between touching floor regions');
const narrowGap=motion.create({regions:[{minX:0,maxX:2,minZ:0,maxZ:2},{minX:2,maxX:4,minZ:0,maxZ:2}],radius:.18,obstacles:[{minX:1.96,maxX:2.04,minZ:0,maxZ:.7}]});
assert.ok(narrowGap.isBlocked(2,.78),'camera body radius respects the edge of a narrow doorway opening');

const corner=motion.create({regions:[{minX:0,maxX:2,minZ:0,maxZ:2}],radius:.2,speed:3});
assert.ok(corner.isBlocked(.1,.1),'camera radius protects outer floor corners');
const edgeSlide=motion.create({regions:[{minX:0,maxX:2,minZ:0,maxZ:2}],radius:.15,speed:3});
let edgeWalk={x:.5,z:.5,yaw:Math.PI/2};
for(let i=0;i<20;i++)edgeWalk=edgeSlide.move(edgeWalk,{forward:1,strafe:-1},.05);
assert.ok(edgeWalk.x>=.150001,'camera cannot slide through the side edge');
assert.ok(edgeWalk.z>=.150001,'camera cannot slide through the front edge');


const levelAware=motion.create({
 regions:[
  {minX:0,maxX:2,minZ:0,maxZ:2,floorY:0},
  {minX:0,maxX:2,minZ:-3,maxZ:-1,floorY:2.4}
 ],
 stairs:[{ok:true,minX:.5,maxX:1.5,minZ:-1,maxZ:0,baseY:0,topY:2.4,depth:1,steps:8}],
 radius:.12,speed:1.35,defaultY:0,
 elevationAt:function(x,z,y){if(x>=.5&&x<=1.5){if(z>=-1&&z<=0)return Math.floor(Math.min(1,Math.max(0,-z))*8+1e-9)*.3;if(z< -1&&y>2)return 2.4;if(z>0&&y<.4)return 0;}return y;}
});
let climb={x:1,z:.5,y:0,yaw:0};
for(let i=0;i<55;i++)climb=levelAware.move(climb,{forward:1},.05);
assert.ok(climb.z< -1,'walkthrough can leave the stair onto the upper landing');
assert.ok(climb.y>=2.39&&climb.y<=2.41,'camera elevation follows the stair to the upper floor');
let upperWalk=levelAware.move(climb,{forward:1},.05);
assert.ok(Math.abs(upperWalk.y-climb.y)<1e-9,'camera remains at upper-floor elevation after leaving the stair');
const wrongLevel=motion.create({regions:[{minX:0,maxX:2,minZ:-2,maxZ:0,floorY:2.4}],radius:.12});
assert.ok(wrongLevel.isBlocked(1,-1,0),'upper floor cannot be entered from a lower elevation without a stair');
const sideApproach=motion.create({
 regions:[{minX:0,maxX:2,minZ:0,maxZ:2,floorY:0}],
 stairs:[{ok:true,minX:.5,maxX:1.5,minZ:-1,maxZ:0,baseY:0,topY:2.4,depth:1,steps:8}],
 radius:.12
});
assert.ok(sideApproach.isBlocked(.2,-.1,0),'camera cannot enter a stair from outside its safe width');
const levelObstacle=motion.create({obstacles:[{minX:0,maxX:2,minZ:0,maxZ:2,minY:2.2,maxY:3}],radius:.12,bodyBottom:.08,bodyTop:1.78});
assert.equal(levelObstacle.isBlocked(1,1,0),false,'upper-floor obstacle does not block a camera below it');
assert.equal(levelObstacle.isBlocked(1,1,2.4),true,'upper-floor obstacle blocks the camera at its own level');

console.log('walkthrough-motion: 20 checks passed');
