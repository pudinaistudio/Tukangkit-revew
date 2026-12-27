/*
 * Adapted from Aedifex: packages/core/src/lib/plan-footprint.ts
 * Copyright (c) 2026 Pascal Group Inc.
 * Copyright (c) 2026 Aedifex Inc.
 *
 * MIT License. See docs/THIRD-PARTY-NOTICES.md.
 *
 * TukangKit adapter: Aedifex uses X/Z coordinates and radians; TukangKit's
 * 3D asset records use X/Y plan coordinates and degree rotations.
 */
(function(root){
'use strict';
function planFootprintCorners(position,dimensions,rotationY,inset){
 var x=Number(position[0])||0,z=Number(position[2])||0;
 var width=Number(dimensions[0])||0,depth=Number(dimensions[2])||0;
 var pad=Number(inset)||0,halfW=Math.max(0,width/2-pad),halfD=Math.max(0,depth/2-pad);
 var cos=Math.cos(rotationY),sin=Math.sin(rotationY);
 return [
  [x+(-halfW*cos+halfD*sin),z+(-halfW*sin-halfD*cos)],
  [x+(halfW*cos+halfD*sin),z+(halfW*sin-halfD*cos)],
  [x+(halfW*cos-halfD*sin),z+(halfW*sin+halfD*cos)],
  [x+(-halfW*cos-halfD*sin),z+(-halfW*sin+halfD*cos)]
 ];
}
function planFootprintAABB(position,dimensions,rotationY){
 var width=Number(dimensions[0])||0,depth=Number(dimensions[2])||0;
 var cos=Math.abs(Math.cos(rotationY)),sin=Math.abs(Math.sin(rotationY));
 var rotatedW=width*cos+depth*sin,rotatedD=width*sin+depth*cos;
 return {minX:position[0]-rotatedW/2,maxX:position[0]+rotatedW/2,minZ:position[2]-rotatedD/2,maxZ:position[2]+rotatedD/2};
}
function tukangKitAABB(x,y,z,width,depth,height,rotationDegrees){
 var radians=(Number(rotationDegrees)||0)*Math.PI/180;
 var box=planFootprintAABB([Number(x)||0,0,Number(y)||0],[Number(width)||0,0,Number(depth)||0],radians);
 return {minX:box.minX,maxX:box.maxX,minY:box.minZ,maxY:box.maxZ,minZ:Number(z)||0,maxZ:(Number(z)||0)+(Number(height)||0)};
}
root.TukangKitAedifexPlanFootprint={
 source:'@aedifex/core plan-footprint.ts',
 planFootprintCorners:planFootprintCorners,
 planFootprintAABB:planFootprintAABB,
 tukangKitAABB:tukangKitAABB
};
})(typeof window!=='undefined'?window:globalThis);
