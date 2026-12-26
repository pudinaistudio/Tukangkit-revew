(function(){
'use strict';
function cloneInstances(instances){
 return instances.map(function(item){
  var copy=Object.assign({},item);
  copy.position=Object.assign({x:0,y:0,z:0},item.position||{});
  if(item.dimensions)copy.dimensions=Object.assign({},item.dimensions);
  return copy;
 });
}
function sameConnection(a,b){
 return String(a.from)===String(b.from)&&String(a.fromPort)===String(b.fromPort)&&String(a.to)===String(b.to)&&String(a.toPort)===String(b.toPort);
}
function align(connection,instances,existingConnections){
 var structure=window.TukangKitAssetStructure,assembly=window.TukangKitAssetAssembly;
 if(!structure||!assembly)return {ok:false,reason:'Mesin struktur atau rakitan belum dimuat.'};
 if(!Array.isArray(instances)||!connection)return {ok:false,reason:'Sambungan dan daftar aset wajib tersedia.'};
 var source=instances.find(function(x){return String(x.id)===String(connection.from);});
 var target=instances.find(function(x){return String(x.id)===String(connection.to);});
 if(!source||!target)return {ok:false,reason:'Aset asal atau tujuan tidak ditemukan.'};
 if(source===target)return {ok:false,reason:'Satu aset tidak dapat disambungkan ke dirinya sendiri.'};
 if(target.parentId||instances.some(function(x){return String(x.parentId||'')===String(target.id);}))
  return {ok:false,reason:'Aset tujuan merupakan bagian dari rakitan internal. Pindahkan rakitan induknya agar komponen tidak terlepas.'};
 var sourceData=structure.descriptor(source.code),targetData=structure.descriptor(target.code);
 var sourcePort=sourceData&&sourceData.ports.find(function(p){return p.id===connection.fromPort;});
 var targetPort=targetData&&targetData.ports.find(function(p){return p.id===connection.toPort;});
 if(!sourcePort||!targetPort)return {ok:false,reason:'Port sambungan tidak dikenal.'};
 if(sourcePort.accepts.indexOf(targetPort.kind)<0||targetPort.accepts.indexOf(sourcePort.kind)<0)
  return {ok:false,reason:'Jenis port tidak kompatibel.'};
 var a=structure.portPosition(source,sourcePort),b=structure.portPosition(target,targetPort);
 var delta={x:a[0]-b[0],y:a[1]-b[1],z:a[2]-b[2]};
 if(![delta.x,delta.y,delta.z].every(Number.isFinite))return {ok:false,reason:'Koordinat sambungan tidak valid.'};
 var moved=cloneInstances(instances),updated=moved.find(function(x){return String(x.id)===String(target.id);});
 updated.position.x+=delta.x;updated.position.y+=delta.y;updated.position.z+=delta.z;
 var checks=Array.isArray(existingConnections)?existingConnections.map(function(c){return Object.assign({},c);}):[];
 if(!checks.some(function(c){return sameConnection(c,connection);}))checks.push(Object.assign({},connection));
 var tolerance=structure.connectionTolerance||.025;
 var broken=[];
 checks.forEach(function(c){
  var result=structure.validateConnection(c,moved,tolerance);
  if(!result.ok)broken.push({connection:c,reason:result.reason,distance:result.distance});
 });
 if(broken.length)return {ok:false,reason:'Penyelarasan akan merusak sambungan lain. Tidak ada aset yang diubah.',conflicts:broken};
 var validated=assembly.assemble({instances:moved,connections:checks});
 if(!validated.ok)return {ok:false,reason:'Hasil penyelarasan tidak lolos pemeriksaan rakitan.',errors:validated.errors};
 return {ok:true,instances:moved,movedAssetId:updated.id,translation:delta,connections:checks,connectionCheck:structure.validateConnection(connection,moved,tolerance),warnings:['Penyelarasan hanya menyamakan titik konektor secara geometris; bukan pemeriksaan kekuatan, stabilitas, atau kelayakan struktur.']};
}
window.TukangKitJointAlignment={version:'1.0.0',align:align};
})();
