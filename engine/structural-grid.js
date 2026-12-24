(function(root){
'use strict';
function n(v){var x=Number(v);return Number.isFinite(x)?x:null;}
function uniqueSorted(values,tolerance){var out=[];values.filter(Number.isFinite).sort(function(a,b){return a-b;}).forEach(function(v){if(!out.length||Math.abs(v-out[out.length-1])>tolerance)out.push(Number(v.toFixed(3)));});return out;}
function build(input){
 input=input||{};var b=input.building||{},rooms=Array.isArray(input.rooms)?input.rooms:[],x=n(b.x),y=n(b.y),w=n(b.w),h=n(b.h),tol=n(input.toleranceM);
 if(tol===null||tol<=0)tol=.08;
 var errors=[],warnings=[];
 if([x,y,w,h].some(function(v){return v===null;})||w<=0||h<=0)return {version:'0.2.0',status:'invalid-footprint',errors:['Batas tapak bangunan harus memiliki x, y, lebar, dan panjang positif.'],warnings:[],axes:{x:[],y:[]},nodes:[],beams:[],limitations:['Grid ini bukan desain struktur dan tidak menentukan ukuran atau tulangan.']};
 var validRooms=[];
 rooms.forEach(function(r,i){
  var rx=n(r.x),ry=n(r.y),rw=n(r.w),rh=n(r.h);
  if([rx,ry,rw,rh].some(function(v){return v===null;})||rw<=0||rh<=0){errors.push('Geometri ruang '+(r.name||i+1)+' tidak valid; garisnya dilewati.');return;}
  if(rx<x-tol||ry<y-tol||rx+rw>x+w+tol||ry+rh>y+h+tol){errors.push('Ruang '+(r.name||i+1)+' berada di luar footprint; garisnya tidak dipakai.');return;}
  validRooms.push({x:rx,y:ry,w:rw,h:rh});
 });
 var xs=uniqueSorted([x,x+w].concat(validRooms.flatMap(function(r){return [r.x,r.x+r.w];})),tol);
 var ys=uniqueSorted([y,y+h].concat(validRooms.flatMap(function(r){return [r.y,r.y+r.h];})),tol);
 var edges=[
  {axis:'x',fixed:y,start:x,end:x+w,boundary:true},
  {axis:'x',fixed:y+h,start:x,end:x+w,boundary:true},
  {axis:'y',fixed:x,start:y,end:y+h,boundary:true},
  {axis:'y',fixed:x+w,start:y,end:y+h,boundary:true}
 ];
 validRooms.forEach(function(r){
  edges.push({axis:'x',fixed:r.y,start:r.x,end:r.x+r.w},{axis:'x',fixed:r.y+r.h,start:r.x,end:r.x+r.w},
   {axis:'y',fixed:r.x,start:r.y,end:r.y+r.h},{axis:'y',fixed:r.x+r.w,start:r.y,end:r.y+r.h});
 });
 function near(a,b){return Math.abs(a-b)<=tol;}
 function onEdge(px,py,e){return e.axis==='x'?near(py,e.fixed)&&px>=e.start-tol&&px<=e.end+tol:near(px,e.fixed)&&py>=e.start-tol&&py<=e.end+tol;}
 var points=[];
 edges.forEach(function(e){[e.start,e.end].forEach(function(v){points.push(e.axis==='x'?{x:v,y:e.fixed}:{x:e.fixed,y:v});});});
 edges.filter(function(e){return e.axis==='x';}).forEach(function(hEdge){edges.filter(function(e){return e.axis==='y';}).forEach(function(vEdge){
  if(vEdge.fixed>=hEdge.start-tol&&vEdge.fixed<=hEdge.end+tol&&hEdge.fixed>=vEdge.start-tol&&hEdge.fixed<=vEdge.end+tol)points.push({x:vEdge.fixed,y:hEdge.fixed});
 });});
 var nodes=[];
 points.forEach(function(p){if(!edges.some(function(e){return onEdge(p.x,p.y,e);}))return;
  if(nodes.some(function(q){return near(q.x,p.x)&&near(q.y,p.y);}))return;
  nodes.push({x:Number(p.x.toFixed(3)),y:Number(p.y.toFixed(3))});
 });
 nodes.sort(function(a,b){return a.y-b.y||a.x-b.x;});
 nodes=nodes.map(function(p,i){return {id:'N-'+(i+1),x:p.x,y:p.y,type:'candidate-wall-junction-or-edge-point',onFootprintBoundary:near(p.x,x)||near(p.x,x+w)||near(p.y,y)||near(p.y,y+h),verified:false};});
 var beams=[],seen={};
 edges.forEach(function(e){
  var pts=nodes.filter(function(p){return onEdge(p.x,p.y,e);}).sort(function(a,b){return (e.axis==='x'?a.x-b.x:a.y-b.y);});
  for(var i=0;i<pts.length-1;i++){
   var a=pts[i],z=pts[i+1],span=e.axis==='x'?z.x-a.x:z.y-a.y;
   if(span<=tol)continue;
   var key=e.axis+':'+(e.axis==='x'?a.y+':'+a.x+':'+z.x:a.x+':'+a.y+':'+z.y);
   if(seen[key])continue;seen[key]=true;
   beams.push({id:'B-'+(beams.length+1),from:a.id,to:z.id,axis:e.axis,spanM:Number(span.toFixed(3)),status:'candidate-wall-aligned-beam-line'});
  }
 });
 var maxSpan=Math.max.apply(null,beams.map(function(v){return v.spanM;}).concat([0]));
 if(maxSpan>6)warnings.push('Ada segmen garis kandidat lebih dari 6 m; perlu ditinjau insinyur.');
 if(xs.length>12||ys.length>12)warnings.push('Jumlah garis sangat rapat; sederhanakan berdasarkan sistem struktur yang direncanakan.');
 warnings.push('Titik dan segmen hanya mengikuti perpotongan serta batas dinding/footprint yang terpetakan; belum tentu merupakan kolom atau balok yang dibutuhkan.');
 warnings.push('Tidak dibuat titik atau garis pada perpotongan sumbu yang berada di ruang kosong tanpa hubungan dengan tepi geometri.');
 return {version:'0.2.0',status:errors.length?'needs-geometry-review':'concept-grid-only',axes:{x:xs,y:ys},nodes:nodes,beams:beams,errors:errors,warnings:warnings,summary:{xAxisCount:xs.length,yAxisCount:ys.length,candidateJunctionCount:nodes.length,candidateBeamLineCount:beams.length,maxCandidateSpanM:Number(maxSpan.toFixed(3))},limitations:['Grid adalah koordinasi geometri, bukan penentuan jalur beban atau sistem rangka.','Titik pada tepi dinding bukan otomatis kolom; garis dinding bukan otomatis balok.','Tidak menghitung beban, momen, geser, lendutan, stabilitas, dimensi, atau tulangan.','Semua elemen harus ditinjau dan dihitung insinyur struktur berdasarkan data tanah, material, beban, dan aturan setempat.']};
}
var api={build:build,version:'0.2.0'};
if(root)root.TukangKitStructuralGrid=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:null);
