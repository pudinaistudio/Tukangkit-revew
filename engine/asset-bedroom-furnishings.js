(function(){
'use strict';
var DEFINITIONS=[
 {code:'BD-BED-001',name:'Rangka tempat tidur queen',category:'furnitur',material:'kayu/metal',geometry:'assembly',dimensions:{width:{min:1,max:2.2,default:1.6},depth:{min:1.8,max:2.4,default:2},height:{min:.25,max:.7,default:.38}},review:'architectural-review',description:'Rangka tempat tidur; ukuran kasur dan ruang sirkulasi harus diperiksa.'},
 {code:'BD-MAT-001',name:'Kasur',category:'furnitur',material:'busa/kain',geometry:'box',dimensions:{width:{min:.8,max:2.2,default:1.6},depth:{min:1.8,max:2.4,default:2},height:{min:.12,max:.4,default:.22}},review:'architectural-review',description:'Kasur terpisah dari rangka agar dapat dipilih dan dihitung.'},
 {code:'BD-PIL-001',name:'Bantal tidur (set)',category:'furnitur',material:'tekstil',geometry:'assembly',dimensions:{width:{min:.3,max:.8,default:.5},depth:{min:.3,max:.8,default:.7},height:{min:.08,max:.25,default:.14}},review:'architectural-review',description:'Dua bantal pada sisi kepala tempat tidur.'},
 {code:'BD-WRD-001',name:'Lemari pakaian',category:'furnitur',material:'kayu/engineered wood',geometry:'assembly',dimensions:{width:{min:.6,max:2.4,default:1.4},depth:{min:.35,max:.8,default:.6},height:{min:1.5,max:2.8,default:2.1}},review:'architectural-review',description:'Badan lemari, panel pintu dan rak internal konseptual.'},
 {code:'BD-NSD-001',name:'Nakas samping tempat tidur',category:'furnitur',material:'kayu',geometry:'assembly',dimensions:{width:{min:.3,max:.8,default:.45},depth:{min:.3,max:.7,default:.4},height:{min:.3,max:.8,default:.5}},review:'architectural-review',description:'Meja kecil samping tempat tidur.'},
 {code:'BD-DSK-001',name:'Meja rias / kerja',category:'furnitur',material:'kayu',geometry:'assembly',dimensions:{width:{min:.7,max:1.6,default:1.1},depth:{min:.35,max:.8,default:.5},height:{min:.65,max:.85,default:.75}},review:'architectural-review',description:'Meja multifungsi dengan permukaan dan kaki.'},
 {code:'BD-CHR-001',name:'Kursi meja',category:'furnitur',material:'kayu/metal/tekstil',geometry:'assembly',dimensions:{width:{min:.35,max:.7,default:.48},depth:{min:.35,max:.7,default:.48},height:{min:.7,max:1.1,default:.9}},review:'architectural-review',description:'Kursi dengan dudukan, sandaran dan kaki.'},
 {code:'BD-MIR-001',name:'Cermin dinding',category:'furnitur',material:'kaca',geometry:'assembly',dimensions:{width:{min:.25,max:1.2,default:.55},depth:{min:.01,max:.08,default:.03},height:{min:.4,max:1.8,default:1.2}},review:'architectural-review',description:'Panel cermin pada dinding.'},
 {code:'BD-CRT-001',name:'Set tirai jendela',category:'interior',material:'tekstil',geometry:'assembly',dimensions:{width:{min:.6,max:3.5,default:1.5},depth:{min:.01,max:.15,default:.04},height:{min:.5,max:2.8,default:1.5}},review:'architectural-review',description:'Dua panel tirai di sisi jendela.'}
];
var lib=window.TukangKitAssetLibrary;
if(lib&&!lib._bedroomWrapped){
 var oldList=lib.list,oldGet=lib.get;
 lib.list=function(filters){return oldList(filters).concat(DEFINITIONS.filter(function(a){return (!filters||!filters.category||a.category===filters.category)&&(!filters||!filters.review||a.review===filters.review);}).map(function(a){return JSON.parse(JSON.stringify(a));}));};
 lib.get=function(code){var a=DEFINITIONS.find(function(x){return x.code===code;});return a?JSON.parse(JSON.stringify(a)):oldGet(code);};
 lib._bedroomWrapped=true;
}
function add(id,code,dimensions,position){return {id:id,code:code,dimensions:dimensions,position:position,rotation:0};}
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
  out.unmapped=out.unmapped.filter(function(item){return !defs[item.code];});\n  out.summary.rabLineCount=out.rows.length;out.summary.unmappedAssetCount=out.unmapped.length;
  return out;
 };
 rab._bedroomWrapped=true;
}
window.TukangKitBedroomFurnishings={version:'0.1.0',assets:DEFINITIONS.map(function(a){return a.code;}),complete:furnish};
})();