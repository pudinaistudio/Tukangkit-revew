(function(){
'use strict';
var DEFINITIONS={
 'DIND-BATA-001':{itemCode:'ARS-DINDING-PASANG',label:'Pasangan dinding (luas panel)',category:'Pekerjaan dinding',unit:'m2',quantity:function(d){return d.length*d.height;},formula:'panjang × tinggi panel; panel sudah dipisah di sekitar bukaan',brandRequired:true,specificationLabel:"Jenis dinding",specificationOptions:["Bata merah","Bata ringan / hebel","Batako","Panel pracetak"]},
 'PEL-BET-001':{itemCode:'STR-BETON-PELAT',label:'Beton pelat',category:'Pekerjaan beton',unit:'m3',quantity:function(d){return d.length*d.width*d.thickness;},formula:'panjang × lebar × tebal',brandRequired:true,specificationLabel:"Jenis beton pelat",specificationOptions:["Beton site mix","Beton ready mix","Sistem pelat pracetak"]},
 'KOL-BET-001':{itemCode:'STR-BETON-KOLOM',label:'Beton kolom',category:'Pekerjaan beton',unit:'m3',quantity:function(d){return d.width*d.depth*d.height;},formula:'lebar × kedalaman × tinggi',brandRequired:true,review:'Dimensi harus berasal dari desain struktur yang disetujui.',specificationLabel:"Jenis beton kolom",specificationOptions:["Beton site mix","Beton ready mix"]},
 'BAL-BET-001':{itemCode:'STR-BETON-BALOK',label:'Beton balok',category:'Pekerjaan beton',unit:'m3',quantity:function(d){return d.length*d.width*d.depth;},formula:'panjang × lebar × tinggi penampang',brandRequired:true,review:'Dimensi harus berasal dari desain struktur yang disetujui.',specificationLabel:"Jenis beton balok",specificationOptions:["Beton site mix","Beton ready mix"]},
 'POND-SET-001':{itemCode:'STR-BETON-PONDASI',label:'Beton pondasi (geometri konseptual)',category:'Pekerjaan beton',unit:'m3',quantity:function(d){return d.length*d.width*d.thickness;},formula:'panjang × lebar × tebal',brandRequired:true,review:'Bukan rekomendasi tipe/ukuran pondasi; perlu data tanah dan desain insinyur.',specificationLabel:"Jenis beton pondasi",specificationOptions:["Beton site mix","Beton ready mix"]},
 'PNT-STD-001':{itemCode:'ARS-UNIT-PINTU',label:'Unit daun pintu',category:'Bukaan',unit:'unit',quantity:function(){return 1;},formula:'1 unit per aset pintu',brandRequired:true,specificationLabel:"Material daun pintu",specificationOptions:["Kayu","Aluminium","PVC","Baja"]},
 'JND-STD-001':{itemCode:'ARS-UNIT-JENDELA',label:'Unit jendela',category:'Bukaan',unit:'unit',quantity:function(){return 1;},formula:'1 unit per aset jendela',brandRequired:true,specificationLabel:"Material jendela",specificationOptions:["Aluminium","Kayu","UPVC","Baja"]},
 'KUS-PNT-001':{itemCode:'ARS-KUSEN-PINTU',label:'Kusen pintu',category:'Bukaan',unit:'m',quantity:function(d){return 2*d.height+d.width;},formula:'2 × tinggi + lebar kusen',brandRequired:true,specificationLabel:"Material kusen pintu",specificationOptions:["Kayu","Aluminium","UPVC","Baja"]},
 'ENG-PNT-001':{itemCode:'ARS-ENGSEL-PINTU',label:'Engsel pintu',category:'Bukaan',unit:'unit',quantity:function(){return 1;},formula:'1 unit per aset engsel',brandRequired:true,specificationLabel:"Jenis engsel",specificationOptions:["Baja","Stainless steel","Kuningan"]},
 'HND-PNT-001':{itemCode:'ARS-HANDLE-PINTU',label:'Pegangan pintu',category:'Bukaan',unit:'unit',quantity:function(){return 1;},formula:'1 unit per aset pegangan',brandRequired:true,specificationLabel:"Jenis handle",specificationOptions:["Baja","Stainless steel","Aluminium","Kuningan"]},
 'KUS-JND-001':{itemCode:'ARS-KUSEN-JENDELA',label:'Kusen jendela',category:'Bukaan',unit:'m',quantity:function(d){return 2*d.height+2*d.width;},formula:'2 × (tinggi + lebar kusen)',brandRequired:true,specificationLabel:"Material kusen jendela",specificationOptions:["Aluminium","Kayu","UPVC","Baja"]},
 'KCA-JND-001':{itemCode:'ARS-KACA-JENDELA',label:'Kaca jendela',category:'Bukaan',unit:'m2',quantity:function(d){return d.width*d.height;},formula:'lebar × tinggi kaca',brandRequired:true,review:'Pastikan jenis dan ketebalan kaca sesuai ukuran panel dan keselamatan.',specificationLabel:"Jenis kaca",specificationOptions:["Kaca bening","Kaca tempered","Kaca laminated","Kaca buram"]},
 'TUL-BESI-001':{itemCode:'STR-BESI-TULANGAN',label:'Besi tulangan (berat teoritis)',category:'Pembesian',unit:'kg',quantity:function(d){return Math.PI*d.diameter*d.diameter/4*7850*d.length;},formula:'π × diameter² ÷ 4 × 7.850 kg/m³ × panjang',brandRequired:true,review:'Jumlah, diameter, panjang kait dan penyaluran harus mengikuti daftar pembesian insinyur.',specificationLabel:"Jenis tulangan",specificationOptions:["Baja tulangan polos","Baja tulangan ulir"]}
};
function round(n){return Math.round(n*1000)/1000;}
function build(instances){
 var rows=[],unmapped=[],warnings=[];
 (Array.isArray(instances)?instances:[]).forEach(function(a){
  var def=DEFINITIONS[a.code];if(!def){unmapped.push({assetId:a.id,code:a.code,name:a.name||a.code});return;}
  var qty=Number(def.quantity(a.dimensions||{}));
  if(!Number.isFinite(qty)||qty<0){warnings.push(a.id+': kuantitas tidak dapat dihitung dari ukuran aset.');return;}
  rows.push({itemCode:def.itemCode,label:def.label,category:def.category,unit:def.unit,quantity:round(qty),formula:def.formula,brand:null,productName:null,unitPrice:null,subtotal:null,brandRequired:def.brandRequired===true,specificationLabel:def.specificationLabel||'Spesifikasi',specificationOptions:(def.specificationOptions||[]).slice(),priceStatus:'belum-diisi',sourceAssetIds:[a.id],sourceAssetCodes:[a.code],sourceAssetCount:1,review:def.review||null});
 });
 var grouped=Object.create(null);
 rows.forEach(function(r){var key=r.itemCode+'|'+r.unit;if(!grouped[key])grouped[key]=Object.assign({},r,{quantity:0,sourceAssetIds:[],sourceAssetCodes:[],sourceAssetCount:0});var g=grouped[key];g.quantity=round(g.quantity+r.quantity);g.sourceAssetIds=g.sourceAssetIds.concat(r.sourceAssetIds);g.sourceAssetCodes=g.sourceAssetCodes.concat(r.sourceAssetCodes);g.sourceAssetCount+=r.sourceAssetCount;});
 var result=Object.keys(grouped).map(function(k){return grouped[k];});
 return {ok:true,version:'0.3.0',rows:result,assetRows:rows,unmapped:unmapped,warnings:warnings,summary:{assetCount:(instances||[]).length,rabLineCount:result.length,unmappedAssetCount:unmapped.length,pricedLineCount:0,total:null,status:'needs-price-and-brand'}};
}
window.TukangKitAssetRabBridge={version:'0.3.0',build:build};
})();