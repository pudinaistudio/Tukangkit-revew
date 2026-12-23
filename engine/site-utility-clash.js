(function(root){
'use strict';
function num(v){return v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v));}
function point(node){return node&&num(node.x)&&num(node.y)?{x:Number(node.x),y:Number(node.y)}:null;}
function cross(a,b,c){return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);}
function onSegment(p,a,b,eps){return Math.abs(cross(a,b,p))<=eps&&p.x>=Math.min(a.x,b.x)-eps&&p.x<=Math.max(a.x,b.x)+eps&&p.y>=Math.min(a.y,b.y)-eps&&p.y<=Math.max(a.y,b.y)+eps;}
function intersection(a,b,c,d){
 var eps=1e-8,o1=cross(a,b,c),o2=cross(a,b,d),o3=cross(c,d,a),o4=cross(c,d,b);
 if(((o1>eps&&o2< -eps)||(o1< -eps&&o2>eps))&&((o3>eps&&o4< -eps)||(o3< -eps&&o4>eps))){
  var den=(a.x-b.x)*(c.y-d.y)-(a.y-b.y)*(c.x-d.x);
  var px=((a.x*b.y-a.y*b.x)*(c.x-d.x)-(a.x-b.x)*(c.x*d.y-c.y*d.x))/den;
  var py=((a.x*b.y-a.y*b.x)*(c.y-d.y)-(a.y-b.y)*(c.x*d.y-c.y*d.x))/den;
  return {kind:'crossing',point:{x:Number(px.toFixed(4)),y:Number(py.toFixed(4))}};
 }
 var touches=[];
 [[c,a,b],[d,a,b],[a,c,d],[b,c,d]].forEach(function(v){if(onSegment(v[0],v[1],v[2],eps))touches.push(v[0]);});
 if(!touches.length)return null;
 var unique=[];touches.forEach(function(p){if(!unique.some(function(q){return Math.hypot(p.x-q.x,p.y-q.y)<=eps;}))unique.push(p);});
 var collinear=Math.abs(o1)<=eps&&Math.abs(o2)<=eps&&Math.abs(o3)<=eps&&Math.abs(o4)<=eps;
 if(collinear&&unique.length>=2){
  var p=unique[0],q=unique[1];
  if(Math.hypot(p.x-q.x,p.y-q.y)>eps)return {kind:'overlap',point:{x:Number(((p.x+q.x)/2).toFixed(4)),y:Number(((p.y+q.y)/2).toFixed(4))}};
 }
 var p0=unique[0];return {kind:'endpoint-touch',point:{x:Number(p0.x.toFixed(4)),y:Number(p0.y.toFixed(4))}};
}
function assess(input){
 input=input||{};var nets=Array.isArray(input.networks)?input.networks:[],segments=[],issues=[],warnings=[];
 nets.forEach(function(net){
  var nodes=Array.isArray(net.nodes)?net.nodes:[],edges=Array.isArray(net.edges)?net.edges:[],byId=new Map();
  nodes.forEach(function(n){if(n&&n.id)byId.set(String(n.id),n);});
  edges.forEach(function(e,i){
   var a=point(byId.get(String(e.from))),b=point(byId.get(String(e.to)));
   if(!a||!b){warnings.push((net.name||net.id||'Jaringan')+': jalur '+(e.id||i+1)+' tidak dapat diperiksa karena koordinat simpul tidak lengkap.');return;}
   if(Math.hypot(a.x-b.x,a.y-b.y)<=1e-8){warnings.push((net.name||net.id||'Jaringan')+': jalur '+(e.id||i+1)+' memiliki panjang geometri nol.');return;}
   segments.push({networkId:String(net.id||'unknown'),networkName:String(net.name||net.id||'Jaringan'),edgeId:String(e.id||'jalur-'+(i+1)),a:a,b:b});
  });
 });
 var findings=[];
 for(var i=0;i<segments.length;i++)for(var j=i+1;j<segments.length;j++){
  var a=segments[i],b=segments[j];if(a.networkId===b.networkId)continue;
  var hit=intersection(a.a,a.b,b.a,b.b);if(!hit)continue;
  findings.push({kind:hit.kind,status:'potential-plan-clash',physicalClash:'unresolved-without-elevation-and-depth',point:hit.point,first:{networkId:a.networkId,networkName:a.networkName,edgeId:a.edgeId},second:{networkId:b.networkId,networkName:b.networkName,edgeId:b.edgeId},message:hit.kind==='crossing'?'Dua jalur berbeda berpotongan pada denah; kedalaman/elevasi harus diperiksa.':hit.kind==='overlap'?'Dua jalur berbeda bertumpuk pada sebagian garis denah; pisahkan atau verifikasi elevasi/rute.':'Dua jalur berbeda bertemu pada titik yang sama; pastikan simpul gabungan memang direncanakan.'});
 }
 findings.forEach(function(f){issues.push(f.message+' ('+f.first.networkName+' / '+f.second.networkName+').');});
 return {version:'0.1.0',status:findings.length?'needs-coordination-review':warnings.length?'incomplete':'no-2d-crossings-detected',statusLabel:findings.length?'Ditemukan persilangan/overlap jalur pada denah; koordinasi diperlukan':warnings.length?'Pemeriksaan benturan belum lengkap':'Tidak ditemukan persilangan 2D antarjaringan yang memiliki koordinat lengkap',segmentsChecked:segments.length,findings:findings,issues:issues,warnings:warnings,limitations:['Pemeriksaan ini hanya memeriksa garis lurus antar dua simpul pada denah 2D.','Persilangan 2D bukan bukti benturan fisik; kedalaman, elevasi, diameter, lebar galian, dan jarak bebas belum diverifikasi.','Belum memeriksa benturan terhadap pondasi, sloof, kolom, balok, pelat, dinding, atau objek bangunan karena geometri struktur 3D belum tersedia.','Tidak menetapkan jarak aman atau elevasi desain. Pemeriksaan akhir wajib mengikuti standar dan ditinjau tenaga ahli.']};
}
var api={version:'0.1.0',assess:assess,intersection:intersection};
if(root)root.TukangKitUtilityClash=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:null);
