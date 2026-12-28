(function(root){
'use strict';
function number(value,fallback){var n=Number(value);return Number.isFinite(n)?n:fallback;}
function clamp(value,min,max){return Math.max(min,Math.min(max,value));}
function intersects(x,z,r,box){
 return x+r>box.minX&&x-r<box.maxX&&z+r>box.minZ&&z-r<box.maxZ;
}
function create(options){
 options=options||{};
 var bounds=options.bounds||null;
 var regions=Array.isArray(options.regions)?options.regions.filter(function(r){return r&&number(r.maxX,-Infinity)>number(r.minX,Infinity)&&number(r.maxZ,-Infinity)>number(r.minZ,Infinity);}):[];
 var obstacles=Array.isArray(options.obstacles)?options.obstacles:[];
 var radius=clamp(number(options.radius,.18),.05,.5);
 var speed=clamp(number(options.speed,1.6),.2,4);
 function blocked(x,z){
  if(regions.length){var samples=[[0,0],[radius,0],[-radius,0],[0,radius],[0,-radius],[radius*.7071,radius*.7071],[radius*.7071,-radius*.7071],[-radius*.7071,radius*.7071],[-radius*.7071,-radius*.7071]];var inside=samples.every(function(offset){var sx=x+offset[0],sz=z+offset[1];return regions.some(function(r){return sx>=r.minX&&sx<=r.maxX&&sz>=r.minZ&&sz<=r.maxZ;});});if(!inside)return true;}
  else if(bounds&&(x-radius<bounds.minX||x+radius>bounds.maxX||z-radius<bounds.minZ||z+radius>bounds.maxZ))return true;
  return obstacles.some(function(box){return intersects(x,z,radius,box);});
 }
 function move(position,input,deltaSeconds){
  var p={x:number(position&&position.x,0),z:number(position&&position.z,0),yaw:number(position&&position.yaw,0)};
  var dt=clamp(number(deltaSeconds,0),0,.05),forward=clamp(number(input&&input.forward,0),-1,1),strafe=clamp(number(input&&input.strafe,0),-1,1);
  var turn=clamp(number(input&&input.turn,0),-1,1);
  p.yaw+=turn*number(options.turnSpeed,2.2)*dt;
  var length=Math.hypot(forward,strafe);
  if(length>1){forward/=length;strafe/=length;}
  var distance=speed*dt,fx=Math.sin(p.yaw),fz=-Math.cos(p.yaw),rx=Math.cos(p.yaw),rz=Math.sin(p.yaw);
  var dx=(fx*forward+rx*strafe)*distance,dz=(fz*forward+rz*strafe)*distance;
  // Resolve each axis independently so the camera can slide along a wall.
  if(!blocked(p.x+dx,p.z))p.x+=dx;
  if(!blocked(p.x,p.z+dz))p.z+=dz;
  return p;
 }
 return {move:move,isBlocked:blocked,get radius(){return radius;}};
}
var api={create:create};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(root)root.TukangKitWalkthroughMotion=api;
})(typeof window!=='undefined'?window:globalThis);
