(function(root){
'use strict';
function n(v){var x=Number(v);return Number.isFinite(x)?x:null;}
function uniqueSorted(values,tolerance){var out=[];values.filter(Number.isFinite).sort(function(a,b){return a-b;}).forEach(function(v){if(!out.length||Math.abs(v-out[out.length-1])>tolerance)out.push(Number(v.toFixed(3)));});return out;}
function build(input){
 input=input||{};var b=input.building||{},rooms=Array.isArray(input.rooms)?input.rooms:[];
 var x=n(b.x),y=n(b.y),w=n(b.w),h=n(b.h),tol=n(input.toleranceM);
 if(tol===null||tol<=0)tol=.08;
 var errors=[],warnings=[];
 if([x,y,w,h].some(function(v){return v===null;})||w<=0||h<=0)return {version:'0.1.0',status:'invalid-footprint',errors:['Batas tapak bangunan harus memiliki x, y, lebar, dan panjang positif.'],warnings:[],axes:{x:[],y:[]},nodes:[],beams:[],limitations:['Grid ini bukan desain struktur dan tidak menentukan ukuran atau tulangan.']};
 var xLines=[x,x+w],yLines=[y,y+h];
 rooms.forEach(function(r,i){
  var rx=n(r.x),ry=n(r.y),rw=n(r.w),rh=n(r.h);
  if([rx,ry,rw,rh].some(function(v){return v===null;})||rw<=0||rh<=0){errors.push('Geometri ruang '+(r.name||i+1)+' tidak valid; garis struktur ruang dilewati.');return;}
  if(rx<x-tol||ry<y-tol||rx+rw>x+w+tol||ry+rh>y+h+tol){errors.push('Ruang '+(r.name||i+1)+' berada di luar footprint; garisnya tidak dipakai.');return;}
  xLines.push(rx,rx+rw);yLines.push(ry,ry+rh);
 });
 var xs=uniqueSorted(xLines,tol),ys=uniqueSorted(yLines,tol);
 var nodes=[];
 xs.forEach(function(gx,ix){ys.forEach(function(gy,iy){
  var onBoundary=Math.abs(gx-x)<tol||Math.abs(gx-(x+w))<tol||Math.abs(gy-y)<tol||Math.abs(gy-(y+h))<tol;
  nodes.push({id:'N-'+(ix+1)+'-'+(iy+1),x:gx,y:gy,type:'candidate-column-or-wall-junction',onFootprintBoundary:onBoundary,verified:false});
 });});
 var beams=[];
 xs.forEach(function(gx,ix){ys.forEach(function(gy,iy){
  if(ix<xs.length-1)beams.push({id:'BX-'+(ix+1)+'-'+(iy+1),from:'N-'+(ix+1)+'-'+(iy+1),to:'N-'+(ix+2)+'-'+(iy+1),axis:'x',spanM:Number((xs[ix+1]-gx).toFixed(3)),status:'candidate-beam-line'});
  if(iy<ys.length-1)beams.push({id:'BY-'+(ix+1)+'-'+(iy+1),from:'N-'+(ix+1)+'-'+(iy+1),to:'N-'+(ix+1)+'-'+(iy+2),axis:'y',spanM:Number((ys[iy+1]-gy).toFixed(3)),status:'candidate-beam-line'});
 });});
 var maxSpan=Math.max.apply(null,beams.map(function(v){return v.spanM;}).concat([0]));
 if(maxSpan>6)warnings.push('Ada bentang garis kandidat lebih dari 6 m; perlu ditinjau insinyur, dan garis ruang belum tentu merupakan tumpuan struktur.');
 if(xs.length>12||ys.length>12)warnings.push('Jumlah garis sangat rapat; sederhanakan grid berdasarkan sistem struktur yang direncanakan.');
 warnings.push('Garis berasal dari batas footprint dan tepi ruang arsitektur; belum tentu sesuai jalur beban, posisi kolom, atau kebutuhan bentang struktur.');
 return {version:'0.1.0',status:errors.length?'needs-geometry-review':'concept-grid-only',axes:{x:xs,y:ys},nodes:nodes,beams:beams,errors:errors,warnings:warnings,summary:{xAxisCount:xs.length,yAxisCount:ys.length,candidateJunctionCount:nodes.length,candidateBeamLineCount:beams.length,maxCandidateSpanM:Number(maxSpan.toFixed(3))},limitations:['Tidak menetapkan kolom yang wajib dipasang atau menyatakan titik kandidat sebagai kolom final.','Tidak menghitung beban, momen, geser, lendutan, stabilitas, dimensi, atau tulangan.','Semua grid, sambungan, dan bentang harus ditinjau serta dihitung oleh insinyur struktur berdasarkan denah dan data material.']};
}
var api={build:build,version:'0.1.0'};
if(root)root.TukangKitStructuralGrid=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:null);
