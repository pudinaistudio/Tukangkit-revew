(function(root){
'use strict';
function n(v,f){var x=Number(v);return Number.isFinite(x)?x:f;}
function fromAsset(asset,offset){
 if(!asset||asset.code!=='SITE-STAIR-001')return {ok:false,reason:'not-a-stair'};
 var d=asset.dimensions||{},p=asset.position||{},w=n(d.width,0),depth=n(d.depth,0),height=n(d.height,0),rotation=((n(asset.rotation,0)%360)+360)%360;
 if(!(w>=.3&&depth>.02&&height>0))return {ok:false,reason:'invalid-dimensions'};
 if([0,90,180,270].indexOf(rotation)<0)return {ok:false,reason:'unsupported-rotation'};
 var steps=8,stepHeight=Math.max(.12,height/steps),rise=stepHeight*steps,off=offset||{};
 var cx=n(p.x,0)+n(off.x,0),centerZ=-n(p.y,0)+n(off.z,0),baseY=n(p.z,0)+n(off.y,0);
 var axis=rotation===90||rotation===270?'x':'z',highAt=rotation===0||rotation===90?'min':'max';
 var halfX=axis==='x'?depth/2:w/2,halfZ=axis==='z'?depth/2:w/2;
 return {ok:true,steps:steps,width:w,depth:depth,stepHeight:stepHeight,rise:rise,
  minX:cx-halfX,maxX:cx+halfX,minZ:centerZ-halfZ,maxZ:centerZ+halfZ,
  baseY:baseY,topY:baseY+rise,centerX:cx,centerZ:centerZ,rotation:rotation,axis:axis,highAt:highAt};
}
function contains(stair,x,z,margin){
 if(!stair||!stair.ok)return false;
 var m=Math.max(0,n(margin,0));
 return x>=stair.minX+m&&x<=stair.maxX-m&&z>=stair.minZ+m&&z<=stair.maxZ-m;
}
function heightAt(stair,x,z){
 if(!stair||!stair.ok)return null;
 var axis=stair.axis||'z',coordinate=axis==='x'?Number(x):Number(z===undefined?x:z);
 if(!Number.isFinite(coordinate))return null;
 var min=axis==='x'?stair.minX:stair.minZ,max=axis==='x'?stair.maxX:stair.maxZ;
 if(coordinate<min||coordinate>max)return null;
 var t=stair.highAt==='max'?(coordinate-min)/(max-min):(max-coordinate)/(max-min);
 var index=Math.min(stair.steps,Math.floor(Math.max(0,Math.min(1,t))*stair.steps+1e-9));
 return stair.baseY+index*stair.stepHeight;
}
return (function(){var api={fromAsset:fromAsset,contains:contains,heightAt:heightAt};if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TukangKitWalkthroughStairs=api;return api;})();
})(typeof window!=='undefined'?window:globalThis);
