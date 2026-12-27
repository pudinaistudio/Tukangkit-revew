(function(root){
'use strict';
function finite(v,fallback){v=Number(v);return Number.isFinite(v)?v:fallback;}
function localPoint(o,p){var a=finite(o.rotation,0)*Math.PI/180,cx=finite(o.x,0)+finite(o.w,0)/2,cy=finite(o.y,0)+finite(o.h,0)/2,dx=p.x-cx,dy=p.y-cy;return {x:dx*Math.cos(a)+dy*Math.sin(a),y:-dx*Math.sin(a)+dy*Math.cos(a)};}
function handleAt(o,p,tolerance){
 if(!o||!p)return null;var q=localPoint(o,p),x=finite(o.w,0)/2,y=finite(o.h,0)/2,t=Math.max(.01,finite(tolerance,.15));
 var hs=[['nw',-x,-y],['n',0,-y],['ne',x,-y],['e',x,0],['se',x,y],['s',0,y],['sw',-x,y],['w',-x,0]];
 for(var i=0;i<hs.length;i++)if(Math.hypot(q.x-hs[i][1],q.y-hs[i][2])<=t)return hs[i][0];
 return null;
}
function resizeFromHandle(source,handle,start,current,minSize){
 if(!source||!/^(n|ne|e|se|s|sw|w|nw)$/.test(handle||''))return {ok:false,error:'Pegangan ukuran tidak valid.'};
 var original=JSON.parse(JSON.stringify(source)),w=finite(original.w,0),h=finite(original.h,0);if(w<=0||h<=0)return {ok:false,error:'Ukuran objek awal tidak valid.'};
 var a=finite(original.rotation,0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),cx=finite(original.x,0)+w/2,cy=finite(original.y,0)+h/2;
 function lp(p){var dx=p.x-cx,dy=p.y-cy;return {x:dx*c+dy*s,y:-dx*s+dy*c};}
 var p0=lp(start),p1=lp(current),dx=p1.x-p0.x,dy=p1.y-p0.y,min=Math.max(.05,finite(minSize,.1));
 var left=-w/2,right=w/2,top=-h/2,bottom=h/2;
 if(handle.indexOf('w')>=0)left=Math.min(right-min,left+dx);if(handle.indexOf('e')>=0)right=Math.max(left+min,right+dx);
 if(handle.indexOf('n')>=0)top=Math.min(bottom-min,top+dy);if(handle.indexOf('s')>=0)bottom=Math.max(top+min,bottom+dy);
 var nw=right-left,nh=bottom-top,ncx=(left+right)/2,ncy=(top+bottom)/2;
 var worldCx=cx+ncx*c-ncy*s,worldCy=cy+ncx*s+ncy*c;
 original.w=nw;original.h=nh;original.x=worldCx-nw/2;original.y=worldCy-nh/2;
 return {ok:true,object:original};
}
function duplicate(source,id,offset){
 if(!source||typeof source!=='object'||!id)return {ok:false,error:'Objek sumber atau ID salinan tidak valid.'};
 var step=Number(offset);if(!Number.isFinite(step)||step<=0)step=.25;
 var copy=JSON.parse(JSON.stringify(source));copy.id=String(id);copy.x=Number(copy.x||0)+step;copy.y=Number(copy.y||0)+step;
 return {ok:true,object:copy};
}
function uniqueIds(ids){var seen=Object.create(null),out=[];(Array.isArray(ids)?ids:[]).forEach(function(id){id=String(id||'');if(id&&!seen[id]){seen[id]=true;out.push(id);}});return out;}
function translateGroup(objects,dx,dy,validator){
 if(!Array.isArray(objects)||!objects.length||!Number.isFinite(Number(dx))||!Number.isFinite(Number(dy)))return {ok:false,error:'Pilihan objek atau perpindahan tidak valid.'};
 var moved=objects.map(function(o){var copy=JSON.parse(JSON.stringify(o));copy.x=finite(copy.x,0)+Number(dx);copy.y=finite(copy.y,0)+Number(dy);return copy;});
 if(typeof validator==='function'&&!moved.every(function(o){return validator(o);}))return {ok:false,error:'Perpindahan dibatalkan karena satu atau lebih objek keluar dari batas lahan.'};
 return {ok:true,objects:moved};
}
root.TukangKitEditorSelection={duplicate:duplicate,handleAt:handleAt,resizeFromHandle:resizeFromHandle,uniqueIds:uniqueIds,translateGroup:translateGroup};
})(typeof window!=='undefined'?window:globalThis);
