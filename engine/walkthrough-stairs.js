(function(root){
'use strict';
function n(v,f){var x=Number(v);return Number.isFinite(x)?x:f;}
function fromAsset(asset,offset){
 if(!asset||asset.code!=='SITE-STAIR-001')return {ok:false,reason:'not-a-stair'};
 var d=asset.dimensions||{},p=asset.position||{},w=n(d.width,0),depth=n(d.depth,0),height=n(d.height,0),rotation=((n(asset.rotation,0)%360)+360)%360;
 if(!(w>=.3&&depth>.02&&height>0))return {ok:false,reason:'invalid-dimensions'};
 // The current original stair mesh is authored along the positive world-Z ascent.
 // Other rotations are rejected until the mesh and collision transform share one convention.
 if(rotation!==0)return {ok:false,reason:'unsupported-rotation'};
 var steps=8,stepHeight=Math.max(.12,height/steps),rise=stepHeight*steps,off=offset||{};
 var cx=n(p.x,0)+n(off.x,0),centerZ=-n(p.y,0)+n(off.z,0),baseY=n(p.z,0)+n(off.y,0);
 var minZ=centerZ-depth/2,maxZ=centerZ+depth/2;
 return {ok:true,steps:steps,width:w,depth:depth,stepHeight:stepHeight,rise:rise,
  minX:cx-w/2,maxX:cx+w/2,minZ:minZ,maxZ:maxZ,baseY:baseY,topY:baseY+rise,
  centerX:cx,centerZ:centerZ,rotation:rotation};
}
function contains(stair,x,z,margin){
 if(!stair||!stair.ok)return false;
 var m=Math.max(0,n(margin,0));
 return x>=stair.minX+m&&x<=stair.maxX-m&&z>=stair.minZ+m&&z<=stair.maxZ-m;
}
function heightAt(stair,z){
 if(!stair||!stair.ok||!Number.isFinite(Number(z))||z<stair.minZ||z>stair.maxZ)return null;
 var t=Math.max(0,Math.min(1,(stair.maxZ-z)/stair.depth));
 var index=Math.min(stair.steps,Math.floor(t*stair.steps+1e-9));
 return stair.baseY+index*stair.stepHeight;
}
return (function(){var api={fromAsset:fromAsset,contains:contains,heightAt:heightAt};if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TukangKitWalkthroughStairs=api;return api;})();
})(typeof window!=='undefined'?window:globalThis);
