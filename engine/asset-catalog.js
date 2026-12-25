(function(){
'use strict';
var META={
 'KOL-BET-001':{family:'STR-KOL',stage:'Struktur',purpose:'Meneruskan beban vertikal ke pondasi',parts:['Badan kolom','Sambungan bawah','Sambungan atas'],requiredData:['Lebar','Kedalaman','Tinggi','Mutu beton','Tulangan hasil desain'],inspection:'Dimensi, posisi sumbu, sambungan balok, dan detail tulangan harus ditinjau insinyur.'},
 'BAL-BET-001':{family:'STR-BAL',stage:'Struktur',purpose:'Menghubungkan tumpuan dan menyalurkan beban',parts:['Badan balok','Tumpuan awal','Tumpuan akhir'],requiredData:['Panjang','Lebar','Tinggi','Mutu beton','Tulangan hasil desain'],inspection:'Bentang, beban, lendutan, geser, lentur, dan sambungan harus dihitung insinyur.'},
 'DIND-BATA-001':{family:'ARS-DND',stage:'Arsitektur',purpose:'Membentuk pembatas ruang dan fasad',parts:['Panel bawah bukaan','Panel atas bukaan','Panel sisi bukaan'],requiredData:['Panjang','Tinggi','Tebal','Jenis pasangan','Finishing'],inspection:'Periksa posisi, ketebalan, bukaan, dan kebutuhan pengaku.'},
 'PEL-BET-001':{family:'STR-PEL',stage:'Struktur',purpose:'Membentuk bidang lantai atau atap',parts:['Bidang pelat','Tepi pelat'],requiredData:['Panjang','Lebar','Tebal','Beban','Tulangan hasil desain'],inspection:'Bentang, tumpuan, beban, lendutan, dan tulangan harus dihitung insinyur.'},
 'POND-SET-001':{family:'STR-PND',stage:'Struktur',purpose:'Representasi geometri dasar pondasi telapak',parts:['Badan pondasi','Bidang tumpuan kolom'],requiredData:['Panjang','Lebar','Tebal','Data tanah','Beban kolom'],inspection:'Jenis dan dimensi pondasi tidak boleh dipilih dari aset ini saja; perlu data tanah dan desain insinyur.'},
 'PNT-STD-001':{family:'ARS-PNT',stage:'Arsitektur',purpose:'Mengisi bukaan akses pintu',parts:['Daun pintu','Engsel (metadata)','Pegangan (metadata)'],requiredData:['Lebar','Tinggi','Tebal','Arah ayun','Material'],inspection:'Periksa lebar bersih, arah ayun, kusen, dan aksesibilitas.'},
 'JND-STD-001':{family:'ARS-JND',stage:'Arsitektur',purpose:'Mengisi bukaan cahaya dan ventilasi',parts:['Daun/kaca','Rangka kusen','Ambang'],requiredData:['Lebar','Tinggi','Tinggi ambang','Jenis kaca','Jenis kusen'],inspection:'Periksa ventilasi, keselamatan kaca, privasi, dan detail pemasangan.'},
 'KUS-PNT-001':{family:'ARS-KUS-PNT',stage:'Arsitektur',purpose:'Membingkai daun pintu dan menutup sisi bukaan',parts:['Kaki kusen kiri','Kaki kusen kanan','Kepala kusen'],requiredData:['Lebar','Tinggi','Profil','Material','Finishing'],inspection:'Ukuran mengikuti bukaan bersih dan detail pemasangan.'},
 'ENG-PNT-001':{family:'ARS-ENG-PNT',stage:'Arsitektur',purpose:'Menghubungkan daun pintu ke kusen',parts:['Daun engsel','Kaki engsel','Pin'],requiredData:['Jumlah','Bahan','Kapasitas beban','Finishing'],inspection:'Jumlah dan kapasitas engsel mengikuti berat serta spesifikasi daun pintu.'},
 'HND-PNT-001':{family:'ARS-HND-PNT',stage:'Arsitektur',purpose:'Perangkat untuk membuka dan menutup pintu',parts:['Handle','Mekanisme pengunci (opsional)'],requiredData:['Jenis handle','Bahan','Finishing','Fungsi kunci'],inspection:'Tentukan tipe dan kebutuhan kunci sesuai fungsi ruang.'},
 'KUS-JND-001':{family:'ARS-KUS-JND',stage:'Arsitektur',purpose:'Membingkai kaca/daun jendela',parts:['Rangka sisi','Rangka atas','Rangka bawah'],requiredData:['Lebar','Tinggi','Profil','Material','Finishing'],inspection:'Periksa sistem bukaan, drainase profil, dan detail angkur.'},
 'KCA-JND-001':{family:'ARS-KCA-JND',stage:'Arsitektur',purpose:'Mengisi bidang transparan jendela',parts:['Panel kaca'],requiredData:['Lebar','Tinggi','Ketebalan','Jenis kaca'],inspection:'Jenis dan ketebalan kaca harus sesuai ukuran panel, lokasi, dan persyaratan keselamatan.'},
 'TUL-BESI-001':{family:'STR-TUL',stage:'Komponen internal',purpose:'Representasi batang tulangan di dalam elemen induk',parts:['Batang tulangan'],requiredData:['Panjang','Diameter','Jumlah','Jarak','Selimut','Kait/penyaluran'],inspection:'Seluruh detail tulangan wajib mengikuti gambar pembesian yang disetujui insinyur.'},
 'LMP-LED-001':{family:'EL-LMP',stage:'Elektrikal',purpose:'Penerangan ruang dari plafon',parts:['Rumah lampu','Modul LED'],requiredData:['Daya','Lumen','Warna cahaya','IP rating','Rangkaian'],inspection:'Periksa beban listrik, proteksi, dan kemudahan perawatan.'},
 'KIP-PLF-001':{family:'EL-KIP',stage:'Elektrikal',purpose:'Menggerakkan udara di dalam ruang',parts:['Motor','Bilah kipas','Dudukan'],requiredData:['Diameter','Daya','Kecepatan','Jarak aman'],inspection:'Periksa dudukan, jarak bebas bilah, dan keselamatan listrik.'},
 'SKR-LST-001':{family:'EL-SKR',stage:'Elektrikal',purpose:'Mengendalikan lampu/perangkat',parts:['Pelat saklar','Mekanisme kontak'],requiredData:['Tipe','Rating arus','Jumlah kutub','Jalur kabel'],inspection:'Instalasi dan proteksi harus dikerjakan tenaga kompeten.'},
 'STP-LST-001':{family:'EL-STP',stage:'Elektrikal',purpose:'Titik suplai daya perangkat',parts:['Pelat stop kontak','Terminal','Grounding'],requiredData:['Tipe','Rating','Grounding','Proteksi'],inspection:'Periksa grounding, proteksi arus bocor, dan lokasi aman.'},
 'GRL-VNT-001':{family:'ARS-GRL',stage:'Ventilasi',purpose:'Melewatkan udara melalui dinding',parts:['Bingkai kisi','Bilah kisi'],requiredData:['Lebar','Tinggi','Luas bebas','Material','Jaring serangga'],inspection:'Luas bebas dan posisi perlu dievaluasi bersama bukaan udara lain.'}
};
var LABEL={width:'Lebar',depth:'Kedalaman',height:'Tinggi',length:'Panjang',thickness:'Tebal',diameter:'Diameter'};
function list(){
 var lib=window.TukangKitAssetLibrary;if(!lib)return [];
 return lib.list().map(function(a){
  var m=META[a.code]||{};
  return {code:a.code,name:a.name,category:a.category,assetGroup:a.assetGroup||null,roomId:a.roomId||null,material:a.material,geometry:a.geometry,review:a.review,description:a.description,family:m.family||'LAIN',stage:m.stage||a.category,purpose:m.purpose||a.description,parts:(m.parts||[]).slice(),requiredData:(m.requiredData||[]).slice(),inspection:m.inspection||'Perlu pemeriksaan teknis.',dimensions:Object.keys(a.dimensions).map(function(k){var d=a.dimensions[k];return {key:k,label:LABEL[k]||k,unit:'m',min:d.min,max:d.max,default:d.default};})};
 });
}
function get(code){return list().find(function(x){return x.code===String(code||'').trim();})||null;}
function search(query){var q=String(query||'').trim().toLowerCase();return list().filter(function(a){return !q||[a.code,a.name,a.category,a.material,a.family,a.purpose].join(' ').toLowerCase().indexOf(q)>=0;});}
window.TukangKitAssetCatalog={version:'1.0.0',list:list,get:get,search:search};
})();