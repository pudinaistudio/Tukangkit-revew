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
 var oldList=lib.list,oldGet=lib.get,oldDefaults=lib.defaults;
 lib.list=function(filters){var definitionCodes=Object.create(null);DEFINITIONS.forEach(function(a){definitionCodes[a.code]=true;});var base=oldList(filters).filter(function(a){return !definitionCodes[a.code];}).map(function(a){var group=GROUP_BY_CODE[a.code];if(group){a.assetGroup=group;a.roomId='bedroom';}return a;});var additions=DEFINITIONS.filter(function(a){return (!filters||!filters.category||a.category===filters.category)&&(!filters||!filters.review||a.review===filters.review);}).map(function(a){return JSON.parse(JSON.stringify(a));});return base.concat(additions);};
 lib.get=function(code){var a=DEFINITIONS.find(function(x){return x.code===code;});if(a)return JSON.parse(JSON.stringify(a));var core=oldGet(code);if(core&&GROUP_BY_CODE[code]){core.assetGroup=GROUP_BY_CODE[code];core.roomId='bedroom';}return core;};
 lib.defaults=function(code){var asset=DEFINITIONS.find(function(x){return x.code===code;});if(asset){var out={};Object.keys(asset.dimensions).forEach(function(k){out[k]=asset.dimensions[k].default;});return out;}return oldDefaults(code);};
 lib._bedroomWrapped=true;
}
function add(id,code,dimensions,position,rotation){return {id:id,code:code,dimensions:dimensions,position:position,rotation:rotation||0,assetGroup:'furniture',roomId:'bedroom'};}
function furnish(scene){
 if(!scene||!scene.ok||!scene.room)return scene;
 var r=scene.room,w=r.width,d=r.depth,h=r.height,items=scene.instances;
 // Bedroom furniture kept within the 4 x 3 m example footprint.
 var bedW=Math.min(1.5,w*.4),bedD=Math.min(1.9,d*.63),bx=w*.3125,by=d*.50;
 items.push(add('bed-frame-001','BD-BED-001',{width:bedW,depth:bedD,height:.38},{x:bx,y:by,z:0}));
 items.push(add('bed-mattress-001','BD-MAT-001',{width:bedW-.06,depth:bedD-.06,height:.22},{x:bx,y:by,z:.39}));
 items.push(add('bed-pillows-001','BD-PIL-001',{width:.5,depth:.7,height:.14},{x:bx,y:by+bedD*.28,z:.60}));
 var wardrobeW=Math.min(1.25,w*.32);
 items.push(add('wardrobe-001','BD-WRD-001',{width:wardrobeW,depth:.6,height:2.1},{x:w-(r.wallThickness||.12)/2-wardrobeW/2-.10,y:1.0,z:0}));
 items.push(add('bedside-left-001','BD-NSD-001',{width:.38,depth:.36,height:.5},{x:.27,y:by+bedD*.34,z:0}));
 items.push(add('bedside-right-001','BD-NSD-001',{width:.38,depth:.36,height:.5},{x:2.23,y:by+bedD*.34,z:0}));
 items.push(add('desk-001','BD-DSK-001',{width:1.0,depth:.5,height:.75},{x:w-.75,y:d-(r.wallThickness||.12)/2-.25-.10,z:0}));
 items.push(add('desk-chair-001','BD-CHR-001',{width:.45,depth:.45,height:.9},{x:w-.75,y:2.12,z:0}));
 // Mount on the inside face of the rear wall. Mirror geometry is built from metadata parts, so keep local rotation at zero; its thin depth already follows the wall normal.
  items.push(add('wall-mirror-001','BD-MIR-001',{width:.55,depth:.03,height:1.2},{x:.65,y:d-(r.wallThickness||.12)/2-.015,z:1.15}));
 items.push(add('window-curtain-001','BD-CRT-001',{width:r.windowWidth+.25,depth:.04,height:1.5},{x:w/2,y:d-r.wallThickness/2-.02,z:r.windowSill-.15}));
 scene.instances.forEach(function(a){if(GROUP_BY_CODE[a.code]){a.assetGroup=GROUP_BY_CODE[a.code];a.roomId='bedroom';}});
 scene.summary.bedroomFurnitureCount=10;
 scene.summary.assetCount=items.length;
 scene.warnings=scene.warnings||[];
 scene.warnings.push('Layout furnitur merupakan susunan awal yang diperiksa terhadap batas lantai dan tabrakan geometri; akses ergonomis tetap perlu ditinjau.');
 var validator=window.TukangKitBedroomValidation;if(validator){var report=validator.validate(scene);scene.validation=report;scene.warnings=scene.warnings.concat(report.warnings||[]);scene.errors=(scene.errors||[]).concat(report.errors||[]);scene.ok=scene.ok&&report.ok;}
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
 rab.build=function(instances,options){
  var out=oldRabBuild(instances),seen=Object.create(null);
  out.rows.forEach(function(row){(row.sourceAssetCodes||[]).forEach(function(code){seen[code]=true;});});
  var bedroomGroups=Object.create(null);(instances||[]).forEach(function(a){var def=defs[a.code];if(!def||seen[a.code])return;if(!bedroomGroups[a.code])bedroomGroups[a.code]={def:def,ids:[],count:0};bedroomGroups[a.code].ids.push(a.id);bedroomGroups[a.code].count++;});Object.keys(bedroomGroups).forEach(function(code){var g=bedroomGroups[code],def=g.def;out.rows.push({itemCode:'INT-'+code,label:def[1],category:def[0],unit:def[2],quantity:g.count,formula:g.count+' '+def[2]+' sesuai jumlah aset terpasang; spesifikasi dan harga diisi pengguna',brand:null,productName:null,unitPrice:null,subtotal:null,brandRequired:true,specificationLabel:'Material / spesifikasi',specificationOptions:['Pilih sesuai produk aktual'],priceStatus:'belum-diisi',sourceAssetIds:g.ids,sourceAssetCodes:[code],sourceAssetCount:g.count,review:'Ukuran dan harga perlu diverifikasi dari produk aktual.'});});
  out.unmapped=out.unmapped.filter(function(item){return !defs[item.code];});
  out.summary.rabLineCount=out.rows.length;out.summary.unmappedAssetCount=out.unmapped.length;
  out.buildingRows=out.rows.filter(function(row){return !(row.sourceAssetCodes||[]).some(function(code){return code.indexOf('BD-')===0;});});
  out.furnitureRows=out.rows.filter(function(row){return (row.sourceAssetCodes||[]).some(function(code){return code.indexOf('BD-')===0;});});
  out.divisions={building:{label:'RAB Bangunan',rows:out.buildingRows},furniture:{label:'RAB Furnitur & Interior',rows:out.furnitureRows}};
  out.combinedRows=options&&options.ownerApproved===true?out.buildingRows.concat(out.furnitureRows):null;
  return out;
 };
 rab._bedroomWrapped=true;
}
window.TukangKitBedroomAssetGroups={id:'room.bedroom',name:'Kumpulan Aset Kamar Tidur',groups:GROUPS.map(function(g){return {id:g.id,label:g.label,codes:(g.assets||[]).map(function(a){return a.code;}).concat(g.codes||[])};}),groupFor:function(code){return GROUP_BY_CODE[code]||null;},list:function(groupId){return lib.list({}).filter(function(a){return a.roomId==='bedroom'&&(!groupId||a.assetGroup===groupId);});}};
window.TukangKitBedroomFurnishings={version:'1.0.0',assets:DEFINITIONS.map(function(a){return a.code;}),complete:furnish};
})();