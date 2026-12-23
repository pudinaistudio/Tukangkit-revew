(function(root){
'use strict';
var NETWORKS=[
 {id:'clean-water',name:'Air bersih',mode:'pressure',sources:['source','tank'],sinks:['fixture','pump','tank','distribution'],required:['source','distribution']},
 {id:'wastewater-black',name:'Air limbah kakus',mode:'gravity',sources:['fixture'],sinks:['septic','treatment','outfall'],required:['fixture','septic','outfall']},
 {id:'wastewater-grey',name:'Air limbah mandi/dapur',mode:'gravity',sources:['fixture'],sinks:['inspection','treatment','outfall'],required:['fixture','outfall']},
 {id:'stormwater',name:'Air hujan dan drainase',mode:'gravity',sources:['roof','yard','inlet'],sinks:['inspection','infiltration','outfall','storage'],required:['inlet','outfall']},
 {id:'electrical',name:'Listrik',mode:'electrical',sources:['meter','generator','solar'],sinks:['panel','load','grounding'],required:['meter','panel','grounding']}
];
function text(v){return v==null?'':String(v).trim();}
function validNumber(v){return v!==''&&v!==null&&v!==undefined&&Number.isFinite(Number(v));}
function insidePlot(point,plot){if(!plot||!validNumber(plot.width)||!validNumber(plot.depth))return true;if(!validNumber(point.x)||!validNumber(point.y))return false;var x=Number(point.x),y=Number(point.y);if(x<0||y<0||x>Number(plot.width)||y>Number(plot.depth))return false;var poly=Array.isArray(plot.polygon)?plot.polygon:null;if(!poly||poly.length<3)return true;var inside=false;for(var i=0,j=poly.length-1;i<poly.length;j=i++){var a=poly[i],b=poly[j];if(((Number(a.y)>y)!==(Number(b.y)>y))&&(x<(Number(b.x)-Number(a.x))*(y-Number(a.y))/(Number(b.y)-Number(a.y))+Number(a.x)))inside=!inside;}return inside;}
function assess(input){
 input=input||{};var supplied=Array.isArray(input.networks)?input.networks:[],issues=[],warnings=[],results=[];
 NETWORKS.forEach(function(def){
  var net=supplied.find(function(x){return x&&x.id===def.id;})||{},nodes=Array.isArray(net.nodes)?net.nodes:[],edges=Array.isArray(net.edges)?net.edges:[];
  var ids=new Set(),nodeById=new Map(),local=[];
  nodes.forEach(function(node,i){
   var id=text(node&&node.id);
   if(!id){local.push('Simpul ke-'+(i+1)+' tidak memiliki ID.');return;}
   if(ids.has(id))local.push('ID simpul ganda: '+id+'.');
   ids.add(id);nodeById.set(id,node);
   if(input.plot&&!insidePlot(node,input.plot))local.push('Titik '+id+' berada di luar batas lahan atau belum memiliki koordinat yang valid.');
   if(!def.sources.concat(def.sinks,['junction','pump','tank','inspection','distribution','fixture','meter','panel','grounding','infiltration','storage','outfall','septic','treatment','roof','yard','inlet','load','solar','generator']).includes(text(node.type)))local.push('Jenis simpul '+id+' tidak dikenal: '+text(node.type)+'.');
  });
  var degree=new Map();ids.forEach(function(id){degree.set(id,0);});
  edges.forEach(function(edge,i){
   var id=text(edge&&edge.id)||('jalur-'+(i+1)),from=text(edge&&edge.from),to=text(edge&&edge.to);
   if(!from||!to){local.push('Jalur '+id+' belum memiliki titik awal dan akhir.');return;}
   if(!nodeById.has(from)||!nodeById.has(to)){local.push('Jalur '+id+' terputus: simpul awal/akhir tidak ditemukan.');return;}
   if(from===to)local.push('Jalur '+id+' kembali ke simpul yang sama.');
   degree.set(from,(degree.get(from)||0)+1);degree.set(to,(degree.get(to)||0)+1);
   if(validNumber(edge.lengthM)&&Number(edge.lengthM)<=0)local.push('Panjang jalur '+id+' harus lebih dari nol.');
   if(!validNumber(edge.lengthM)||Number(edge.lengthM)<=0)warnings.push(def.name+': panjang '+id+' belum diukur; kuantitas belum boleh dihitung.');
   if(!text(edge.material))warnings.push(def.name+': material jalur '+id+' belum ditentukan.');
   if(def.mode==='gravity'){
    if(!validNumber(edge.slopePercent))warnings.push(def.name+': kemiringan jalur '+id+' belum diukur/didesain.');
    else if(Number(edge.slopePercent)<=0)local.push('Jalur gravitasi '+id+' harus memiliki arah kemiringan turun yang terdefinisi; nilai nol/negatif perlu diperiksa.');
    if(validNumber(edge.invertStartM)&&validNumber(edge.invertEndM)&&Number(edge.invertEndM)>=Number(edge.invertStartM))local.push('Elevasi invert akhir jalur '+id+' tidak lebih rendah dari awal; aliran gravitasi perlu diperiksa.');
   }
   if(def.id==='electrical'&&edge.protectionVerified!==true)warnings.push('Listrik: proteksi jalur '+id+' belum diverifikasi (MCB/RCD, pembumian, dan ukuran kabel).');
   if(!validNumber(edge.sizeMm)&&!validNumber(edge.cableMm2))warnings.push(def.name+': ukuran pipa/kabel jalur '+id+' belum ditentukan; jangan buat kuantitas spesifikasi.');
  });
  var types=nodes.map(function(n){return text(n.type);});
  def.required.forEach(function(type){if(!types.includes(type))local.push('Belum ada simpul wajib bertipe '+type+'.');});
  nodes.forEach(function(node){if((degree.get(text(node.id))||0)===0)local.push('Simpul '+text(node.id)+' belum terhubung ke jalur.');});
  if(!nodes.length&&!edges.length)local.push('Jaringan belum dibuat; belum ada rute yang dapat diperiksa.');
  if(net.separationVerified!==true&&['clean-water','wastewater-black','wastewater-grey'].includes(def.id))warnings.push(def.name+': jarak aman terhadap sumber pencemar dan jaringan lain belum diverifikasi di lapangan.');
  if(net.foundationCoordinationVerified!==true)warnings.push(def.name+': koordinasi dengan pondasi, sloof, pelat, dan utilitas lain belum diverifikasi.');
  var ready=local.length===0&&edges.length>0;
  results.push({id:def.id,name:def.name,mode:def.mode,status:ready?'needs-professional-review':'incomplete',nodeCount:nodes.length,routeCount:edges.length,issues:local,warnings:warnings.filter(function(w){return w.indexOf(def.name+':')===0||w.indexOf('Listrik:')===0;})});
  issues=issues.concat(local.map(function(x){return def.name+': '+x;}));
 });
 var allMeasured=NETWORKS.every(function(def){var net=supplied.find(function(n){return n&&n.id===def.id;});return !!net&&Array.isArray(net.edges)&&net.edges.length>0&&net.edges.every(function(e){return validNumber(e.lengthM)&&Number(e.lengthM)>0&&(validNumber(e.sizeMm)||validNumber(e.cableMm2));});});
 return {version:'0.1.0',status:issues.length===0&&results.every(function(r){return r.status==='needs-professional-review';})?'needs-professional-review':'incomplete',statusLabel:issues.length===0?'Topologi jaringan tercatat; tetap perlu pemeriksaan teknis profesional':'Jaringan utilitas belum lengkap atau memiliki masalah yang harus diperiksa',networks:results,issues:issues,warnings:warnings,quantityReadiness:allMeasured?'measured-inputs-present':'not-ready',limitations:['Modul ini memeriksa struktur data jaringan dan kelengkapan awal; belum merancang rute otomatis atau menghitung kapasitas.','Ukuran pipa, kemiringan, kedalaman tanam, ukuran kabel, proteksi, kapasitas pompa/tangki, septic tank/IPAL, dan jarak aman tidak boleh ditebak.','Belum melakukan deteksi tabrakan geometris terhadap pondasi atau antarutilitas; perlu koordinat/elevasi dan pemeriksaan gambar gabungan.','Desain dan pemasangan wajib mengikuti standar serta pemeriksaan tenaga ahli yang berwenang.']};
}
var api={version:'0.1.0',networkTypes:NETWORKS,assess:assess};
if(root)root.TukangKitSiteUtilities=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:null);
