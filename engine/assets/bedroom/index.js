(function(){
'use strict';
var GROUPS=[
{id:'furniture',label:'Furnitur',assets:window.TukangKitBedroomFurnitureAssets||[]},
{id:'interior',label:'Interior & dekorasi',assets:window.TukangKitBedroomInteriorAssets||[]},
{id:'electrical',label:'Pencahayaan & listrik',codes:window.TukangKitBedroomElectricalAssetCodes||[]},
{id:'ventilation',label:'Ventilasi & sirkulasi udara',codes:window.TukangKitBedroomVentilationAssetCodes||[]},
{id:'structure',label:'Struktur kamar',codes:['KOL-BET-001','BAL-BET-001','POND-SET-001','TUL-BESI-001']},
{id:'shell',label:'Dinding, lantai & bukaan',codes:['PEL-BET-001','DIND-BATA-001','PNT-STD-001','JND-STD-001','KUS-PNT-001','ENG-PNT-001','HND-PNT-001','KUS-JND-001','KCA-JND-001']}
];
var GROUP_LABELS=Object.create(null),GROUP_BY_CODE=Object.create(null);
GROUPS.forEach(function(g){(g.assets||[]).forEach(function(a){a.assetGroup=g.id;a.roomId='bedroom';GROUP_LABELS[g.id]=g.label;GROUP_BY_CODE[a.code]=g.id;});(g.codes||[]).forEach(function(code){GROUP_BY_CODE[code]=g.id;});});
var DEFINITIONS=GROUPS.reduce(function(all,g){return all.concat(g.assets||[]);},[]);
var lib=window.TukangKitAssetLibrary;
if(lib&&!lib._bedroomWrapped){
 var oldList=lib.list,oldGet=lib.get;
 lib.list=function(filters){var base=oldList(filters).map(function(a){var group=GROUP_BY_CODE[a.code];if(group){a.assetGroup=group;a.roomId='bedroom';}return a;});return base.concat(DEFINITIONS.filter(function(a){return (!filters||!filters.category||a.category===filters.category)&&(!filters||!filters.review||a.review===filters.review);}).map(function(a){return JSON.parse(JSON.stringify(a));}));};
 lib.get=function(code){var a=DEFINITIONS.find(function(x){return x.code===code;});if(a)return JSON.parse(JSON.stringify(a));var core=oldGet(code);if(core&&GROUP_BY_CODE[code]){core.assetGroup=GROUP_BY_CODE[code];core.roomId='bedroom';}return core;};
 lib._bedroomWrapped=true;
}
function add(id,code,dimensions,position){return {id:id,code:code,dimensions:dimensions,position:position,rotation:0,assetGroup:'furniture',roomId:'bedroom'};}
function furnish(scene){
 if(!scene||!scene.ok||!scene.room)return scene;
 var r=scene.room,w=r.width,d=r.depth,h=r.height,items=scene.instances;
 // Bedroom furniture kept within the 4 x 3 m example footprint.
 var bedW=Math.min(1.6,w*.43),bedD=Math.min(2,d*.68),bx=w*.40,by=d*.53;
 items.push(add('bed-frame-001','BD-BED-001',{width:bedW,depth:bedD,height:.38},{x:bx,y:by,z:0}));
 items.push(add('bed-mattress-001','BD-MAT-001',{width:bedW-.06,depth:bedD-.06,height:.22},{x:bx,y:by,z:.39}));
 items.push(add('bed-pillows-001','BD-PIL-001',{width:.5,depth:.7,height:.14},{x:bx,y:by-bedD*.34,z:.62}));
 var wardrobeW=Math.min(1.4,w*.36);
 items.push(add('wardrobe-001','BD-WRD-001',{width:wardrobeW,depth:.6,height:2.1},{x:w-wardrobeW/2-.08,y:d-.36,z:0}));
 items.push(add('bedside-left-001','BD-NSD-001',{width:.45,depth:.4,height:.5},{x:bx-bedW/2-.27,y:by-bedD*.28,z:0}));
 items.push(add('bedside-right-001','BD-NSD-001',{width:.45,depth:.4,height:.5},{x:bx+bedW/2+.27,y:by-bedD*.28,z:0}));
 items.push(add('desk-001','BD-DSK-001',{width:1.1,depth:.5,height:.75},{x:.58,y:d-.38,z:0}));
 items.push(add('desk-chair-001','BD-CHR-001',{width:.48,depth:.48,height:.9},{x:.58,y:d-.95,z:0}));
 items.push(add('wall-mirror-001','BD-MIR-001',{width:.55,depth:.03,height:1.2},{x:.4,y:d-.045,z:1.15}));
 items.push(add('window-curtain-001','BD-CRT-001',{width:r.windowWidth+.25,depth:.04,height:1.5},{x:w/2,y:d-.035,z:r.windowSill-.15}));
 scene.instances.forEach(function(a){if(GROUP_BY_CODE[a.code]){a.assetGroup=GROUP_BY_CODE[a.code];a.roomId='bedroom';}});
 scene.summary.bedroomFurnitureCount=10;
 scene.summary.assetCount=items.length;
 scene.warnings=scene.warnings||[];
 scene.warnings.push('Penempatan furnitur adalah layout awal untuk ditinjau; cek jalur pintu, akses lemari, jarak bebas dan kenyamanan sebelum dianggap final.');
 return scene;
}
var completion=window.TukangKitRoomCompletion;
if(completion&&!completion._bedroomWrapped){
 var oldBuild=completion.build,oldComplete=completion.complete;
 completion.build=function(input){return furnish(oldBuild(input));};
 completion.complete=function(scene){return furnish(oldComplete(scene));};
 completion._bedroomWrapped=true;
}
var rab=window.TukangKitAssetRabBridge;
if(rab&&!rab._bedroomWrapped){
 var oldRabBuild=rab.build;
 var defs={
 'BD-BED-001':['Furnitur','Rangka tempat tidur','unit'],
 'BD-MAT-001':['Furnitur','Kasur','unit'],
 'BD-PIL-001':['Furnitur','Set bantal','set'],
 'BD-WRD-001':['Furnitur','Lemari pakaian','unit'],
 'BD-NSD-001':['Furnitur','Nakas','unit'],
 'BD-DSK-001':['Furnitur','Meja rias / kerja','unit'],
 'BD-CHR-001':['Furnitur','Kursi','unit'],
 'BD-MIR-001':['Interior','Cermin dinding','unit'],
 'BD-CRT-001':['Interior','Set tirai','set']
 };
 rab.build=function(instances){
  var out=oldRabBuild(instances),seen=Object.create(null);
  out.rows.forEach(function(row){(row.sourceAssetCodes||[]).forEach(function(code){seen[code]=true;});});
  (instances||[]).forEach(function(a){var def=defs[a.code];if(!def||seen[a.code])return;out.rows.push({itemCode:'INT-'+a.code,label:def[1],category:def[0],unit:def[2],quantity:1,formula:'1 '+def[2]+' per aset; spesifikasi dan harga diisi pengguna',brand:null,productName:null,unitPrice:null,subtotal:null,brandRequired:true,specificationLabel:'Material / spesifikasi',specificationOptions:['Pilih sesuai produk aktual'],priceStatus:'belum-diisi',sourceAssetIds:[a.id],sourceAssetCodes:[a.code],sourceAssetCount:1,review:'Ukuran dan harga perlu diverifikasi dari produk aktual.'});});
  out.unmapped=out.unmapped.filter(function(item){return !defs[item.code];});
  out.summary.rabLineCount=out.rows.length;out.summary.unmappedAssetCount=out.unmapped.length;
  return out;
 };
 rab._bedroomWrapped=true;
}
window.TukangKitBedroomAssetGroups={id:'room.bedroom',name:'Kumpulan Aset Kamar Tidur',groups:GROUPS.map(function(g){return {id:g.id,label:g.label,codes:(g.assets||[]).map(function(a){return a.code;}).concat(g.codes||[])};}),groupFor:function(code){return GROUP_BY_CODE[code]||null;},list:function(groupId){return lib.list({}).filter(function(a){return a.roomId==='bedroom'&&(!groupId||a.assetGroup===groupId);});}};
window.TukangKitBedroomFurnishings={version:'1.0.0',assets:DEFINITIONS.map(function(a){return a.code;}),complete:furnish};
})();