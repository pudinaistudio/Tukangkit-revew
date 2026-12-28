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
 var stairs=Array.isArray(options.stairs)?options.stairs.filter(function(s){return s&&s.ok;}):[];
 var obstacles=Array.isArray(options.obstacles)?options.obstacles:[];
 var radius=clamp(number(options.radius,.18),.05,.5),speed=clamp(number(options.speed,1.6),.2,4);
 var bodyBottom=Math.max(0,number(options.bodyBottom,.08)),bodyTop=Math.max(bodyBottom+.2,number(options.bodyTop,1.78));
 function elevation(x,z,currentY){
  if(typeof options.elevationAt!=='function')return currentY;
  var value=options.elevationAt(x,z,currentY);
  return Number.isFinite(Number(value))?Number(value):currentY;
 }
 function onFloor(x,z,y){
  return regions.some(function(r){
   var level=Number(r.floorY);
   return x>=r.minX&&x<=r.maxX&&z>=r.minZ&&z<=r.maxZ&&(!Number.isFinite(level)||!Number.isFinite(y)||Math.abs(level-y)<=.22);
  });
 }
 function onStair(x,z){return stairs.some(function(s){return s.axis==='x'?x>=s.minX-radius&&x<=s.maxX+radius&&z>=s.minZ&&z<=s.maxZ:x>=s.minX&&x<=s.maxX&&z>=s.minZ-radius&&z<=s.maxZ+radius;});}
 function blocked(x,z,y){
  if(regions.length){
   var samples=[[0,0],[radius,0],[-radius,0],[0,radius],[0,-radius],[radius*.7071,radius*.7071],[radius*.7071,-radius*.7071],[-radius*.7071,radius*.7071],[-radius*.7071,-radius*.7071]];
   var inside=samples.every(function(offset){var sx=x+offset[0],sz=z+offset[1];return onFloor(sx,sz,y)||onStair(sx,sz);});
   if(!inside)return true;
  }else if(bounds&&(x-radius<bounds.minX||x+radius>bounds.maxX||z-radius<bounds.minZ||z+radius>bounds.maxZ))return true;
  return obstacles.some(function(box){
   if(Number.isFinite(y)&&Number.isFinite(Number(box.minY))&&Number.isFinite(Number(box.maxY))){
    if(Number(box.maxY)<=y+bodyBottom||Number(box.minY)>=y+bodyTop)return false;
   }
   return intersects(x,z,radius,box);
  });
 }
 function move(position,input,deltaSeconds){
  var p={x:number(position&&position.x,0),z:number(position&&position.z,0),y:number(position&&position.y,number(options.defaultY,0)),yaw:number(position&&position.yaw,0)};
  var dt=clamp(number(deltaSeconds,0),0,.05),forward=clamp(number(input&&input.forward,0),-1,1),strafe=clamp(number(input&&input.strafe,0),-1,1),turn=clamp(number(input&&input.turn,0),-1,1);
  p.yaw+=turn*number(options.turnSpeed,2.2)*dt;
  var length=Math.hypot(forward,strafe);if(length>1){forward/=length;strafe/=length;}
  var distance=speed*dt,fx=Math.sin(p.yaw),fz=-Math.cos(p.yaw),rx=Math.cos(p.yaw),rz=Math.sin(p.yaw);
  var dx=(fx*forward+rx*strafe)*distance,dz=(fz*forward+rz*strafe)*distance;
  var nextY;
  if(dx){nextY=elevation(p.x+dx,p.z,p.y);if(!blocked(p.x+dx,p.z,nextY)){p.x+=dx;p.y=nextY;}}
  if(dz){nextY=elevation(p.x,p.z+dz,p.y);if(!blocked(p.x,p.z+dz,nextY)){p.z+=dz;p.y=nextY;}}
  return p;
 }
 return {move:move,isBlocked:blocked,get radius(){return radius;}};
}
var api={create:create};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(root)root.TukangKitWalkthroughMotion=api;
})(typeof window!=='undefined'?window:globalThis);
