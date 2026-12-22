(function(root){
'use strict';
function num(v,f){v=Number(v);return Number.isFinite(v)?v:f;}
function snap(v,step){step=Math.max(.001,num(step,.1));return Math.round(num(v,0)/step)*step;}
function normalize(o){var x=num(o.x,0),y=num(o.y,0),w=Math.max(.01,num(o.w,1)),h=Math.max(.01,num(o.h,1));return Object.assign({},o,{x:x,y:y,w:w,h:h,rotation:num(o.rotation,0)});}
function move(o,dx,dy,limits){o=normalize(o);var x=o.x+num(dx,0),y=o.y+num(dy,0);if(limits){x=Math.max(0,Math.min(x,Math.max(0,num(limits.width,o.w)-o.w)));y=Math.max(0,Math.min(y,Math.max(0,num(limits.depth,o.h)-o.h)));}return Object.assign({},o,{x:x,y:y});}
function resize(o,handle,dx,dy,minSize){o=normalize(o);minSize=Math.max(.01,num(minSize,.1));var x=o.x,y=o.y,w=o.w,h=o.h;dx=num(dx,0);dy=num(dy,0);if(handle.indexOf('e')>=0)w=Math.max(minSize,w+dx);if(handle.indexOf('s')>=0)h=Math.max(minSize,h+dy);if(handle.indexOf('w')>=0){var nw=Math.max(minSize,w-dx);x+=w-nw;w=nw;}if(handle.indexOf('n')>=0){var nh=Math.max(minSize,h-dy);y+=h-nh;h=nh;}return Object.assign({},o,{x:x,y:y,w:w,h:h});}
function rotate(o,degrees){o=normalize(o);return Object.assign({},o,{rotation:((num(degrees,0)%360)+360)%360});}
function duplicate(o,id){o=normalize(o);return Object.assign({},o,{id:id||('copy-'+Date.now()),x:o.x+.2,y:o.y+.2});}
function bounds(o){o=normalize(o);var a=o.rotation*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));var w=o.w*c+o.h*s,h=o.w*s+o.h*c,cx=o.x+o.w/2,cy=o.y+o.h/2;return {x:cx-w/2,y:cy-h/2,w:w,h:h};}
root.TukangKitVectorEditor={version:'0.1.0',snap:snap,normalize:normalize,move:move,resize:resize,rotate:rotate,duplicate:duplicate,bounds:bounds};
})(window);
