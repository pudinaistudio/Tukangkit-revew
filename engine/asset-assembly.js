(function(){
'use strict';
function finite(v){return typeof v==='number'&&Number.isFinite(v);}
function dimsFor(asset,overrides,errors,id){
 var out={};Object.keys(asset.dimensions).forEach(function(key){var rule=asset.dimensions[key],value=overrides&&overrides[key]!==undefined?Number(overrides[key]):rule.default;if(!Number.isFinite(value)||value<rule.min-1e-9||value>rule.max+1e-9)errors.push(id+': ukuran '+key+' harus '+rule.min+'–'+rule.max+' m.');else out[key]=value;});return out;
}
function bounds(asset,d,pos,rotation){
 var x=0,y=0,z=0,code=asset.code;
 if(code==='KOL-BET-001'){x=d.width;y=d.depth;z=d.height;}
 else if(code==='POND-BATU-001'){x=d.length;y=d.width;z=d.height;}
 else if(code==='BAL-BET-001'||code==='SLF-BET-001'||code==='RNG-BET-001'){x=d.length;y=d.width;z=d.depth;}
 else if(code==='DIND-BATA-001'){x=d.length;y=d.thickness;z=d.height;}
 else if(code==='PEL-BET-001'||code==='POND-SET-001'||code==='ATAP-PEL-001'||code==='POND-MENERUS-001'){x=d.length;y=d.width;z=d.thickness;}
 else if(code==='TUL-MENERUS-001'||code==='TUL-SLOOF-001'){x=d.length;y=d.width;z=d.depth;}
 else if(code==='PNT-STD-001'||code==='JND-STD-001'){x=d.width;y=d.thickness;z=d.height;}
 else if(code==='TUL-BESI-001'){x=d.length;y=d.diameter;z=d.diameter;}
 else if(d.width!==undefined&&d.depth!==undefined&&d.height!==undefined){x=d.width;y=d.depth;z=d.height;}
 if(rotation===90||rotation===270){var t=x;x=y;y=t;}
 return {min:{x:pos.x-x/2,y:pos.y-y/2,z:pos.z},max:{x:pos.x+x/2,y:pos.y+y/2,z:pos.z+z}};
}
function inside(child,parent){var e=.001;return child.min.x>=parent.min.x-e&&child.min.y>=parent.min.y-e&&child.min.z>=parent.min.z-e&&child.max.x<=parent.max.x+e&&child.max.y<=parent.max.y+e&&child.max.z<=parent.max.z+e;}
function assemble(input){
 input=input||{};var library=window.TukangKitAssetLibrary,errors=[],warnings=[],instances=Array.isArray(input.instances)?input.instances:[],connections=Array.isArray(input.connections)?input.connections:[],relations=Array.isArray(input.relations)?input.relations:[],seen=Object.create(null),normalized=[];
 if(!library)return {ok:false,errors:['Pustaka aset belum dimuat.'],warnings:[],instances:[],connections:[]};
 instances.forEach(function(raw,index){
  raw=raw||{};var id=String(raw.id||('asset-'+(index+1))),asset=library.get(raw.code);
  if(seen[id])errors.push('ID aset duplikat: '+id);seen[id]=true;
  if(!asset){errors.push(id+': kode aset tidak dikenal ('+String(raw.code||'kosong')+').');return;}
  var pos=raw.position||{},position={x:Number(pos.x||0),y:Number(pos.y||0),z:Number(pos.z||0)};
  if(!finite(position.x)||!finite(position.y)||!finite(position.z))errors.push(id+': posisi harus berupa angka yang valid.');
  var rotation=Number(raw.rotation||0);if([0,90,180,270].indexOf(rotation)<0)errors.push(id+': rotasi hanya boleh 0, 90, 180, atau 270 derajat.');
  var dimensions=dimsFor(asset,raw.dimensions,errors,id);
  normalized.push({id:id,code:asset.code,name:asset.name,category:asset.category,material:asset.material,geometry:asset.geometry,review:asset.review,dimensions:dimensions,position:position,rotation:rotation,parentId:raw.parentId?String(raw.parentId):null,embedded:raw.embedded===true,sourceObjectId:raw.sourceObjectId?String(raw.sourceObjectId):null,assetGroup:raw.assetGroup||null,roomId:raw.roomId||null,levelId:raw.levelId||null,description:asset.description,glbUrl:asset.glbUrl||null,_asset:asset});
 });
 var byId=Object.create(null);normalized.forEach(function(v){byId[v.id]=v;});
 normalized.forEach(function(v){
  if(v.parentId){var parent=byId[v.parentId];if(!parent){errors.push(v.id+': aset induk '+v.parentId+' tidak ditemukan.');return;}if(!v.embedded)errors.push(v.id+': komponen di dalam aset induk harus ditandai embedded=true.');var allowedHosts={'TUL-TELAPAK-001':['POND-SET-001','POND-CAKAR-001'],'TUL-MENERUS-001':['POND-MENERUS-001'],'TUL-SLOOF-001':['SLF-BET-001'],'TUL-KOLOM-001':['KOL-BET-001','POND-PED-001']};if(parent&&allowedHosts[v.code]&&allowedHosts[v.code].indexOf(parent.code)<0)errors.push(v.id+': jenis tulangan '+v.code+' tidak sesuai untuk induk '+parent.code+'.');if(parent&&v._asset&&parent._asset){var childBox=bounds(v._asset,v.dimensions,v.position,v.rotation),parentBox=bounds(parent._asset,parent.dimensions,parent.position,parent.rotation);if(!inside(childBox,parentBox))errors.push(v.id+': komponen internal berada di luar batas '+parent.id+'.');}}
  else if(v.embedded)errors.push(v.id+': komponen embedded wajib memiliki parentId.');
 });
 relations.forEach(function(r,i){
  var source=byId[String(r.from||'')],target=byId[String(r.to||'')],type=String(r.type||'');
  if(!source||!target){errors.push('Relasi komponen '+(i+1)+': aset asal/tujuan tidak ditemukan.');return;}
  if(type==='temporary-formwork-for'){
   if(source.code!=='POND-BEK-001'||['POND-SET-001','POND-CAKAR-001'].indexOf(target.code)<0)errors.push('Relasi komponen '+(i+1)+': bekisting sementara saat ini hanya didukung untuk pondasi telapak.');
   if(source.parentId||source.embedded)errors.push('Relasi komponen '+(i+1)+': bekisting sementara tidak boleh ditandai sebagai komponen tertanam.');
   if(source.code==='POND-BEK-001'&&['POND-SET-001','POND-CAKAR-001'].indexOf(target.code)>=0){
    var sd=source.dimensions,td=target.dimensions,sp=source.position,tp=target.position,swapS=source.rotation===90||source.rotation===270,swapT=target.rotation===90||target.rotation===270;
    var sw=swapS?sd.depth:sd.width,sh=swapS?sd.width:sd.depth,tw=target.code==='POND-SET-001'?td.length:td.width,th=target.code==='POND-SET-001'?td.width:td.depth;
    if(swapT){var tmp=tw;tw=th;th=tmp;}
    var concreteHeight=target.code==='POND-SET-001'?td.thickness:td.height,eps=.05;
    if(Math.abs(sp.x-tp.x)>eps||Math.abs(sp.y-tp.y)>eps||Math.abs(sp.z-tp.z)>eps)errors.push('Relasi komponen '+(i+1)+': posisi bekisting harus berpusat dan sejajar dengan dasar pondasi (toleransi 5 cm).');
    if(sw+eps<tw||sh+eps<th||sd.height+eps<concreteHeight)errors.push('Relasi komponen '+(i+1)+': ukuran bekisting tidak mencakup dimensi badan pondasi.');
   }
  }else errors.push('Relasi komponen '+(i+1)+': jenis relasi tidak dikenal ('+type+').');
 });
 connections.forEach(function(c,i){var a=byId[String(c.from||'')],b=byId[String(c.to||'')];if(!a||!b){errors.push('Sambungan '+(i+1)+': aset asal/tujuan tidak ditemukan.');return;}if(window.TukangKitAssetStructure&&typeof window.TukangKitAssetStructure.validateConnection==='function'){var check=window.TukangKitAssetStructure.validateConnection(c,normalized);if(!check.ok)errors.push('Sambungan '+(i+1)+': '+check.reason);return;}var ap=a._asset.ports.find(function(p){return p.id===c.fromPort;}),bp=b._asset.ports.find(function(p){return p.id===c.toPort;});if(!ap||!bp)errors.push('Sambungan '+(i+1)+': port tidak dikenal.');else if(ap.kind!==bp.kind)errors.push('Sambungan '+(i+1)+': tipe port tidak kompatibel ('+ap.kind+' / '+bp.kind+').');});
 normalized.forEach(function(v){if(v.review==='engineer-required')warnings.push(v.id+': aset struktur konseptual; bukan bukti aman dan wajib diverifikasi insinyur struktur.');});
 var output=normalized.map(function(v){var out=Object.assign({},v);delete out._asset;return out;});
 return {ok:errors.length===0,errors:errors,warnings:warnings,instances:output,connections:connections.map(function(c){return Object.assign({},c);}),relations:relations.map(function(r){return Object.assign({},r);}),summary:{assetCount:output.length,embeddedCount:output.filter(function(v){return v.embedded;}).length,connectionCount:connections.length,relationCount:relations.length}};
}
function transformAssembly(instances,options){
 options=options||{};if(!Array.isArray(instances))return {ok:false,error:'Daftar aset harus berupa array.',instances:[]};
 var pivot=options.pivot||{x:0,y:0,z:0},move=options.translation||{x:0,y:0,z:0},turn=Number(options.rotation||0);
 if([0,90,180,270].indexOf(turn)<0)return {ok:false,error:'Rotasi rakitan harus 0, 90, 180, atau 270 derajat.',instances:[]};
 var coordinatesValid=['x','y','z'].every(function(k){return Number.isFinite(Number(pivot[k]||0))&&Number.isFinite(Number(move[k]||0));});if(!coordinatesValid)return {ok:false,error:'Titik putar dan perpindahan harus berupa angka.',instances:[]};
 var angle=turn*Math.PI/180,cos=Math.round(Math.cos(angle)),sin=Math.round(Math.sin(angle));
 var result=instances.map(function(raw){
  var item=Object.assign({},raw),p=raw.position||{},dx=Number(p.x||0)-Number(pivot.x||0),dy=Number(p.y||0)-Number(pivot.y||0);
  item.position={x:Number(pivot.x||0)+dx*cos-dy*sin+Number(move.x||0),y:Number(pivot.y||0)+dx*sin+dy*cos+Number(move.y||0),z:Number(p.z||0)+Number(move.z||0)};
  item.rotation=((Number(raw.rotation||0)+turn)%360+360)%360;
  return item;
 });
 return {ok:true,instances:result,rotation:turn,pivot:{x:Number(pivot.x||0),y:Number(pivot.y||0),z:Number(pivot.z||0)},translation:{x:Number(move.x||0),y:Number(move.y||0),z:Number(move.z||0)}};
}
window.TukangKitAssetAssembly={version:'0.3.1',assemble:assemble,transformAssembly:transformAssembly};
})();
