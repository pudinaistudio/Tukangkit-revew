(function(root){
'use strict';
const EPS=1e-8;
function point(p){return {x:Number(p&&p.x),y:Number(p&&p.y)}}
function cross(a,b,c){return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)}
function onSegment(p,a,b){return Math.abs(cross(a,b,p))<EPS&&p.x>=Math.min(a.x,b.x)-EPS&&p.x<=Math.max(a.x,b.x)+EPS&&p.y>=Math.min(a.y,b.y)-EPS&&p.y<=Math.max(a.y,b.y)+EPS}
function intersects(a,b,c,d){const x1=cross(a,b,c),x2=cross(a,b,d),x3=cross(c,d,a),x4=cross(c,d,b);if(((x1>EPS&&x2< -EPS)||(x1< -EPS&&x2>EPS))&&((x3>EPS&&x4< -EPS)||(x3< -EPS&&x4>EPS)))return true;return onSegment(c,a,b)||onSegment(d,a,b)||onSegment(a,c,d)||onSegment(b,c,d)}
function area(poly){let s=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];s+=a.x*b.y-b.x*a.y}return Math.abs(s)/2}
function bounds(poly){const xs=poly.map(p=>p.x),ys=poly.map(p=>p.y);return {x:Math.min(...xs),y:Math.min(...ys),width:Math.max(...xs)-Math.min(...xs),depth:Math.max(...ys)-Math.min(...ys)}}
function sideLengths(poly){return poly.map((p,i)=>{const q=poly[(i+1)%poly.length];return Math.hypot(q.x-p.x,q.y-p.y)})}
function validate(input){
 const errors=[];if(!Array.isArray(input)||input.length<3)return {ok:false,errors:['Batas lahan harus memiliki minimal tiga titik sudut.']};
 const poly=input.map(point);if(poly.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))errors.push('Koordinat setiap titik harus berupa angka yang valid.');
 if(errors.length)return {ok:false,errors};
 for(let i=0;i<poly.length;i++){if(Math.hypot(poly[i].x-poly[(i+1)%poly.length].x,poly[i].y-poly[(i+1)%poly.length].y)<.001)errors.push('Ada sisi lahan yang panjangnya nol atau terlalu kecil.')}
 for(let i=0;i<poly.length;i++)for(let j=i+1;j<poly.length;j++){const i2=(i+1)%poly.length,j2=(j+1)%poly.length;if(i===j||i2===j||j2===i)continue;if(intersects(poly[i],poly[i2],poly[j],poly[j2]))errors.push('Batas lahan berpotongan sendiri; periksa urutan titik sudut.')}
 if(area(poly)<.01)errors.push('Luas poligon lahan terlalu kecil atau tidak valid.');
 return {ok:errors.length===0,errors,polygon:poly,area:area(poly),bounds:bounds(poly),sideLengths:sideLengths(poly)};
}
function containsPoint(poly,p){
 let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[j],b=poly[i];if(onSegment(p,a,b))return true;const hit=((a.y>p.y)!==(b.y>p.y))&&(p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x);if(hit)inside=!inside}return inside;
}
function segmentOnBoundary(poly,a,b,tolerance){
 tolerance=Number.isFinite(Number(tolerance))?Math.max(0,Number(tolerance)):.001;
 if(!Array.isArray(poly)||poly.length<3||!a||!b)return false;
 const near=(p,u,v)=>{const dx=v.x-u.x,dy=v.y-u.y,len2=dx*dx+dy*dy;if(len2<EPS)return Math.hypot(p.x-u.x,p.y-u.y)<=tolerance;const t=((p.x-u.x)*dx+(p.y-u.y)*dy)/len2;if(t<-.000001||t>1.000001)return false;const q={x:u.x+t*dx,y:u.y+t*dy};return Math.hypot(p.x-q.x,p.y-q.y)<=tolerance;};
 return poly.some((u,i)=>{const v=poly[(i+1)%poly.length];return near(a,u,v)&&near(b,u,v);});
}
function rectInside(poly,r){
 if(!r||![r.x,r.y,r.w,r.h].every(Number.isFinite)||r.w<=0||r.h<=0)return false;
 const corners=[{x:r.x,y:r.y},{x:r.x+r.w,y:r.y},{x:r.x+r.w,y:r.y+r.h},{x:r.x,y:r.y+r.h}];
 if(!corners.every(p=>containsPoint(poly,p)))return false;
 if(poly.some(p=>p.x>r.x+EPS&&p.x<r.x+r.w-EPS&&p.y>r.y+EPS&&p.y<r.y+r.h-EPS))return false;
 const edges=corners.map((p,i)=>[p,corners[(i+1)%4]]);
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];for(const edge of edges){const c=edge[0],d=edge[1];if(intersects(a,b,c,d)&&!onSegment(a,c,d)&&!onSegment(b,c,d)&&!onSegment(c,a,b)&&!onSegment(d,a,b))return false}}
 return true;
}
function preset(name,w,h){
 w=Number(w);h=Number(h);if(!(w>0&&h>0))throw new Error('Dimensi lahan harus lebih besar dari nol.');
 const shapes={
  rectangle:[[0,0],[w,0],[w,h],[0,h]],
  trapezoid:[[w*.2,0],[w,0],[w*.82,h],[0,h]],
  lshape:[[0,0],[w,0],[w,h*.55],[w*.55,h*.55],[w*.55,h],[0,h]]
 };
 const points=shapes[name];if(!points)throw new Error('Preset bentuk lahan tidak dikenal.');
 return points.map(p=>({x:Number(p[0].toFixed(4)),y:Number(p[1].toFixed(4))}));
}
root.TukangKitPlotGeometry={version:'1.0.1',validate,area,bounds,sideLengths,containsPoint,segmentOnBoundary,rectInside,preset};
})(typeof window!=='undefined'?window:globalThis);
