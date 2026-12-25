(function(){
'use strict';
function finite(v){return typeof v==='number'&&Number.isFinite(v);}
function dimsFor(asset,overrides,errors,id){
 var out={};Object.keys(asset.dimensions).forEach(function(key){var rule=asset.dimensions[key],value=overrides&&overrides[key]!==undefined?Number(overrides[key]):rule.default;if(!Number.isFinite(value)||value<rule.min-1e-9||value>rule.max+1e-9)errors.push(id+': ukuran '+key+' harus '+rule.min+'–'+rule.max+' m.');else out[key]=value;});return out;
}
function bounds(asset,d,pos,rotation){
 var x=0,y=0,z=0,code=asset.code;
 if(code==='KOL-BET-001'){x=d.width;y=d.depth;z=d.height;}
 else if(code==='BAL-BET-001'||code==='SLF-BET-001'||code==='RNG-BET-001'){x=d.length;y=d.width;z=d.depth;}
 else if(code==='DIND-BATA-001'){x=d.length;y=d.thickness;z=d.height;}
 else if(code==='PEL-BET-001'||code==='POND-SET-001'||code==='ATAP-PEL-001'){x=d.length;y=d.width;z=d.thickness;}
 else if(code==='PNT-STD-001'||code==='JND-STD-001'){x=d.width;y=d.thickness;z=d.height;}
 else if(code==='TUL-BESI-001'){x=d.length;y=d.diameter;z=d.diameter;}
 if(rotation===90||rotation===270){var t=x;x=y;y=t;}
 return {min:{x:pos.x-x/2,y:pos.y-y/2,z:pos.z},max:{x:pos.x+x/2,y:pos.y+y/2,z:pos.z+z}};
}
function inside(child,parent){var e=.001;return child.min.x>=parent.min.x-e&&child.min.y>=parent.min.y-e&&child.min.z>=parent.min.z-e&&child.max.x<=parent.max.x+e&&child.max.y<=parent.max.y+e&&child.max.z<=parent.max.z+e;}
function assemble(input){
 input=input||{};var library=window.TukangKitAssetLibrary,errors=[],warnings=[],instances=Array.isArray(input.instances)?input.instances:[],connections=Array.isArray(input.connections)?input.connections:[],seen=Object.create(null),normalized=[];
 if(!library)return {ok:false,errors:['Pustaka aset belum dimuat.'],warnings:[],instances:[],connections:[]};
 instances.forEach(function(raw,index){
  raw=raw||{};var id=String(raw.id||('asset-'+(index+1))),asset=library.get(raw.code);
  if(seen[id])errors.push('ID aset duplikat: '+id);seen[id]=true;
  if(!asset){errors.push(id+': kode aset tidak dikenal ('+String(raw.code||'kosong')+').');return;}
  var pos=raw.position||{},position={x:Number(pos.x||0),y:Number(pos.y||0),z:Number(pos.z||0)};
  if(!finite(position.x)||!finite(position.y)||!finite(position.z))errors.push(id+': posisi harus berupa angka yang valid.');
  var rotation=Number(raw.rotation||0);if([0,90,180,270].indexOf(rotation)<0)errors.push(id+': rotasi hanya boleh 0, 90, 180, atau 270 derajat.');
  var dimensions=dimsFor(asset,raw.dimensions,errors,id);
  normalized.push({id:id,code:asset.code,name:asset.name,category:asset.category,material:asset.material,geometry:asset.geometry,review:asset.review,dimensions:dimensions,position:position,rotation:rotation,parentId:raw.parentId?String(raw.parentId):null,embedded:raw.embedded===true,description:asset.description,_asset:asset});
 });
 var byId=Object.create(null);normalized.forEach(function(v){byId[v.id]=v;});
 normalized.forEach(function(v){
  if(v.parentId){var parent=byId[v.parentId];if(!parent){errors.push(v.id+': aset induk '+v.parentId+' tidak ditemukan.');return;}if(!v.embedded)errors.push(v.id+': komponen di dalam aset induk harus ditandai embedded=true.');if(parent&&v._asset&&parent._asset){var childBox=bounds(v._asset,v.dimensions,v.position,v.rotation),parentBox=bounds(parent._asset,parent.dimensions,parent.position,parent.rotation);if(!inside(childBox,parentBox))errors.push(v.id+': komponen internal berada di luar batas '+parent.id+'.');}}
  else if(v.embedded)errors.push(v.id+': komponen embedded wajib memiliki parentId.');
 });
 connections.forEach(function(c,i){var a=byId[String(c.from||'')],b=byId[String(c.to||'')];if(!a||!b){errors.push('Sambungan '+(i+1)+': aset asal/tujuan tidak ditemukan.');return;}if(window.TukangKitAssetStructure&&typeof window.TukangKitAssetStructure.validateConnection==='function'){var check=window.TukangKitAssetStructure.validateConnection(c,normalized);if(!check.ok)errors.push('Sambungan '+(i+1)+': '+check.reason);return;}var ap=a._asset.ports.find(function(p){return p.id===c.fromPort;}),bp=b._asset.ports.find(function(p){return p.id===c.toPort;});if(!ap||!bp)errors.push('Sambungan '+(i+1)+': port tidak dikenal.');else if(ap.kind!==bp.kind)errors.push('Sambungan '+(i+1)+': tipe port tidak kompatibel ('+ap.kind+' / '+bp.kind+').');});
 normalized.forEach(function(v){if(v.review==='engineer-required')warnings.push(v.id+': aset struktur konseptual; bukan bukti aman dan wajib diverifikasi insinyur struktur.');});
 var output=normalized.map(function(v){var out=Object.assign({},v);delete out._asset;return out;});
 return {ok:errors.length===0,errors:errors,warnings:warnings,instances:output,connections:connections.map(function(c){return Object.assign({},c);}),summary:{assetCount:output.length,embeddedCount:output.filter(function(v){return v.embedded;}).length,connectionCount:connections.length}};
}
window.TukangKitAssetAssembly={version:'0.1.0',assemble:assemble};
})();
