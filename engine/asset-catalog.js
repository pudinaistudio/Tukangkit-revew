(function(){
'use strict';
var META={
 'KOL-BET-001':{family:'STR-KOL',stage:'Struktur',purpose:'Meneruskan beban vertikal ke pondasi',parts:['Badan kolom','Sambungan bawah','Sambungan atas'],requiredData:['Lebar','Kedalaman','Tinggi','Mutu beton','Tulangan hasil desain'],inspection:'Dimensi, posisi sumbu, sambungan balok, dan detail tulangan harus ditinjau insinyur.'},
 'SLF-BET-001':{family:'STR-SLF',stage:'Struktur dasar',purpose:'Mengikat titik pondasi dan menjadi tumpuan dinding sesuai rancangan',parts:['Badan sloof','Tulangan memanjang','Sengkang'],requiredData:['Panjang','Lebar','Tinggi','Mutu beton','Tulangan hasil desain'],inspection:'Ukuran dan sambungan sloof wajib ditentukan dari desain insinyur.'},
 'RNG-BET-001':{family:'STR-RNG',stage:'Struktur atas',purpose:'Mengikat puncak dinding dan menerima tumpuan atap sesuai rancangan',parts:['Badan ring balok','Tulangan memanjang','Sengkang'],requiredData:['Panjang','Lebar','Tinggi','Mutu beton','Tulangan hasil desain'],inspection:'Ring balok, sambungan kolom dan tumpuan atap wajib ditinjau insinyur.'},
 'ATAP-PEL-001':{family:'STR-ATAP',stage:'Struktur atap',purpose:'Membentuk bidang pelat atap',parts:['Pelat beton','Tulangan','Waterproofing (lapisan terpisah)'],requiredData:['Panjang','Lebar','Tebal','Kemiringan','Drainase','Tulangan hasil desain'],inspection:'Bentang, beban, kemiringan, drainase dan tulangan wajib dirancang.'},
 'BAL-BET-001':{family:'STR-BAL',stage:'Struktur',purpose:'Menghubungkan tumpuan dan menyalurkan beban',parts:['Badan balok','Tumpuan awal','Tumpuan akhir'],requiredData:['Panjang','Lebar','Tinggi','Mutu beton','Tulangan hasil desain'],inspection:'Bentang, beban, lendutan, geser, lentur, dan sambungan harus dihitung insinyur.'},
 'DIND-BATA-001':{family:'ARS-DND',stage:'Arsitektur',purpose:'Membentuk pembatas ruang dan fasad',parts:['Panel bawah bukaan','Panel atas bukaan','Panel sisi bukaan'],requiredData:['Panjang','Tinggi','Tebal','Jenis pasangan','Finishing'],inspection:'Periksa posisi, ketebalan, bukaan, dan kebutuhan pengaku.'},
 'PEL-BET-001':{family:'STR-PEL',stage:'Struktur',purpose:'Membentuk bidang lantai atau atap',parts:['Bidang pelat','Tepi pelat'],requiredData:['Panjang','Lebar','Tebal','Beban','Tulangan hasil desain'],inspection:'Bentang, tumpuan, beban, lendutan, dan tulangan harus dihitung insinyur.'},

 'POND-GALIAN-001':{family:'STR-GAL',stage:'Pekerjaan tanah',purpose:'Membuka ruang kerja pondasi di dalam tanah',parts:['Bidang potongan tanah','Dasar galian','Sisi galian'],requiredData:['Lebar','Panjang','Kedalaman','Jenis tanah','Muka air tanah'],inspection:'Kedalaman, stabilitas dinding galian, air tanah, dan keselamatan kerja wajib diperiksa di lokasi.'},
 'BET-KURUS-001':{family:'STR-LKR',stage:'Lapisan dasar pondasi',purpose:'Menyediakan alas kerja rata di bawah pondasi',parts:['Lapisan beton kurus','Permukaan atas'],requiredData:['Lebar','Panjang','Tebal','Mutu beton'],inspection:'Tebal dan mutu mengikuti gambar kerja serta kondisi dasar galian.'},
 'POND-MENERUS-001':{family:'STR-PMN',stage:'Batu Pondasi',purpose:'Menampilkan tumpukan batu kali bermortar sebagai pondasi menerus di bawah jalur dinding',parts:['Susunan batu kali lapisan bawah','Susunan batu kali lapisan tengah','Susunan batu kali lapisan atas'],requiredData:['Panjang','Lebar','Tinggi','Kondisi tanah','Beban dinding'],inspection:'Model visual batu kali; ukuran, kedalaman, kemiringan sisi, mutu material, dan kesesuaian tanah wajib ditentukan dari desain serta kondisi lapangan.'},
 'POND-BEK-001':{family:'STR-BEK-PND',stage:'Bekisting pondasi',purpose:'Memperlihatkan empat panel sisi dan patok penahan sebelum pengecoran pondasi',parts:['Panel sisi kiri','Panel sisi kanan','Panel sisi depan','Panel sisi belakang','Patok sudut ilustratif'],requiredData:['Lebar','Kedalaman','Tinggi panel','Jenis panel','Sistem pengaku'],inspection:'Visual edukasi, bukan desain bekisting siap pakai. Ketebalan panel, jarak pengaku, tekanan beton segar, kestabilan, dan keselamatan kerja wajib ditentukan oleh metode kerja yang kompeten.'},
 'POND-PED-001':{family:'STR-PED',stage:'Pedestal pondasi',purpose:'Memperlihatkan badan pedestal sebagai transisi visual antara telapak pondasi dan kolom',parts:['Badan pedestal bawah','Leher pedestal atas','Bidang dudukan kolom'],requiredData:['Lebar','Kedalaman','Tinggi','Dimensi telapak','Beban kolom','Tulangan dan penyaluran hasil desain'],inspection:'Model visual saja; dimensi, tulangan, geser, punching, penyaluran, mutu beton, dan sambungan wajib dihitung serta diverifikasi insinyur.'},
  'SET-POND-001':{family:'STR-SET-PND',stage:'Set struktur pondasi',purpose:'Satu objek gabungan telapak, pedestal dan tulangan',parts:['Beton telapak','Pedestal beton','Anyaman tulangan'],requiredData:['Lebar','Kedalaman','Tinggi','Data tanah','Beban kolom'],inspection:'Visual gabungan; ukuran dan detail tulangan wajib mengikuti perhitungan insinyur.'},
  'SET-KOL-001':{family:'STR-SET-KOL',stage:'Set struktur kolom',purpose:'Satu objek gabungan beton dan sangkar tulangan',parts:['Beton kolom','Batang pokok','Sengkang'],requiredData:['Lebar','Kedalaman','Tinggi'],inspection:'Visual gabungan; detail wajib dari insinyur.'},
  'SET-SLF-001':{family:'STR-SET-SLF',stage:'Set struktur sloof',purpose:'Satu objek gabungan beton sloof dan tulangan',parts:['Beton sloof','Tulangan memanjang','Sengkang'],requiredData:['Panjang','Lebar','Tinggi'],inspection:'Visual gabungan; detail wajib dari insinyur.'},
  'SET-RNG-001':{family:'STR-SET-RNG',stage:'Set struktur ring balok',purpose:'Satu objek gabungan beton ring balok dan tulangan',parts:['Beton ring balok','Tulangan memanjang','Sengkang'],requiredData:['Panjang','Lebar','Tinggi'],inspection:'Visual gabungan; detail wajib dari insinyur.'},
  'POND-CAKAR-001':{family:'STR-TLK',stage:'Struktur pondasi',purpose:'Memperlihatkan telapak beton bertulang dan pedestal sebagai model belajar',parts:['Badan telapak','Pedestal','Tulangan bawah dua arah','Tulangan starter kolom'],requiredData:['Lebar','Panjang','Tebal','Dimensi pedestal','Data tanah','Beban kolom','Jadwal tulangan'],inspection:'Model ini bukan sistem Cakar Ayam asli. Daya dukung, lentur, geser satu arah, punching shear, penyaluran, dan detail tulangan wajib dihitung insinyur.'},
 'TUL-MENERUS-001':{family:'STR-TUL-PMN',stage:'Pembesian pondasi menerus',purpose:'Memperlihatkan batang memanjang dan batang melintang pada sangkar tulangan pondasi menerus',parts:['Batang tulangan memanjang','Batang tulangan melintang'],requiredData:['Panjang','Lebar','Tinggi sangkar','Diameter batang memanjang','Diameter batang melintang','Jarak batang','Selimut beton','Kait dan penyaluran'],inspection:'Parameter visual bukan jadwal pembesian. Jumlah, diameter, jarak, kait, selimut, penyaluran, dan sambungan wajib mengikuti desain insinyur.'},
 'TUL-SLOOF-001':{family:'STR-TUL-SLF',stage:'Pembesian sloof',purpose:'Memperlihatkan batang tulangan memanjang dan sengkang tertutup pada balok sloof',parts:['Tulangan memanjang','Sengkang tertutup berulang'],requiredData:['Panjang','Lebar','Tinggi penampang','Diameter batang memanjang','Diameter sengkang','Jarak sengkang','Selimut beton','Kait dan panjang penyaluran'],inspection:'Jumlah batang, diameter, jarak sengkang, kait, selimut, penyaluran dan sambungan wajib mengikuti gambar pembesian insinyur; model ini hanya visual.'},
 'TUL-KOLOM-001':{family:'STR-TUL-KOL',stage:'Pembesian kolom',purpose:'Memperlihatkan batang pokok vertikal dan sengkang tertutup sebagai sangkar tulangan kolom',parts:['Batang pokok vertikal','Sengkang tertutup berulang'],requiredData:['Lebar kolom','Kedalaman kolom','Tinggi sangkar','Diameter batang pokok','Diameter sengkang','Jarak sengkang','Selimut beton','Kait dan panjang penyaluran'],inspection:'Jumlah batang, diameter, jarak sengkang, kait, selimut, penyaluran, sambungan dan pengekangan harus mengikuti gambar pembesian hasil desain insinyur; model ini hanya visual.'},
 'TUL-TELAPAK-001':{family:'STR-TUL-TLK',stage:'Pembesian pondasi',purpose:'Memperlihatkan susunan tulangan bawah dua arah dan batang starter kolom',parts:['Tulangan bawah arah X','Tulangan bawah arah Y','Batang starter kolom','Kaki angkur ilustratif'],requiredData:['Lebar','Kedalaman','Tinggi starter','Diameter tulangan','Jarak arah X','Jarak arah Y','Selimut beton','Panjang penyaluran'],inspection:'Seluruh diameter, jarak, jumlah batang, kait, selimut, penyaluran, dan sambungan adalah parameter visual; wajib mengikuti gambar dan daftar pembesian yang dihitung insinyur.'},
 'URUG-TANAH-001':{family:'STR-URT',stage:'Pekerjaan tanah',purpose:'Menutup kembali ruang galian di sekitar pondasi',parts:['Lapisan urugan bertahap'],requiredData:['Lebar','Panjang','Tebal','Jenis material','Tingkat pemadatan'],inspection:'Urugan harus sesuai spesifikasi material dan dipadatkan bertahap; jangan menutup elemen sebelum pemeriksaan.'},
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
  var m=META[a.code]||{family:'AST-'+String(a.category||'LAIN').toUpperCase(),stage:a.category||'Lainnya',purpose:a.description||'Aset parametrik TukangKit',parts:['Badan utama'],requiredData:Object.keys(a.dimensions||{}),inspection:a.review==='engineer-required'?'Wajib ditinjau insinyur sebelum pelaksanaan.':'Periksa ukuran, posisi, material, dan detail pemasangan.'};
  return {code:a.code,name:a.name,category:a.category,assetGroup:a.assetGroup||null,roomId:a.roomId||null,material:a.material,geometry:a.geometry,review:a.review,description:a.description,family:m.family||'LAIN',stage:m.stage||a.category,purpose:m.purpose||a.description,parts:(m.parts||[]).slice(),requiredData:(m.requiredData||[]).slice(),inspection:m.inspection||'Perlu pemeriksaan teknis.',dimensions:Object.keys(a.dimensions).map(function(k){var d=a.dimensions[k];return {key:k,label:LABEL[k]||k,unit:'m',min:d.min,max:d.max,default:d.default};})};
 });
}
function get(code){return list().find(function(x){return x.code===String(code||'').trim();})||null;}
function search(query){var q=String(query||'').trim().toLowerCase();return list().filter(function(a){return !q||[a.code,a.name,a.category,a.material,a.family,a.purpose].join(' ').toLowerCase().indexOf(q)>=0;});}
function groupKey(a){
 var code=String(a.code||'');
 // Keep the requested foundation drawer focused on the three core assets plus their combined set.
 if(['POND-MENERUS-001','POND-CAKAR-001','TUL-TELAPAK-001','SET-POND-001'].indexOf(code)>=0)return 'pondasi';
 if(['POND-GALIAN-001','BET-KURUS-001','URUG-PASIR-001','URUG-TANAH-001'].indexOf(code)>=0)return 'pekerjaan-tanah';
 if(['POND-PED-001','POND-SET-001'].indexOf(code)>=0)return 'struktur-beton';
 if(/^TUL-/.test(code))return 'pembesian';
 if(/^(?:KOL-|BAL-|SLF-|RNG-|PEL-|ATAP-PEL-|SET-KOL-|SET-SLF-|SET-RNG-)/.test(code))return 'struktur-beton';
 if(/^(?:BATA-|HEBEL-|DIND-|PNT-|JND-|KUS-|ENG-|HND-|KCA-|GRL-)/.test(code))return 'dinding-bukaan';
 if(/^(?:GENTENG-|ATAP-)/.test(code))return 'atap';
 if(/^(?:KERAMIK-)/.test(code))return 'finishing';
 if(/^(?:PIPA-|ELBOW-|KLOSET-|WASTAFEL-|TOREN-|PLUMB-|BATH-)/.test(code))return 'plumbing';
 if(/^(?:LMP-|KIP-|SKR-|STP-)/.test(code))return 'elektrikal';
 if(/^(?:BD-|FURN-|KITCHEN-)/.test(code)||a.category==='furnitur'||a.category==='peralatan-dapur')return 'furnitur';
 if(/^(?:SITE-|VEH-|PAGAR-)/.test(code)||a.category==='tapak'||a.category==='kendaraan-tapak')return 'tapak';
 if(a.category==='ventilasi')return 'dinding-bukaan';
 if(a.category==='sanitasi')return 'plumbing';
 return 'lainnya';
}
var GROUPS=[
 {key:'pondasi',label:'Pondasi',icon:'▰'},
 {key:'pekerjaan-tanah',label:'Pekerjaan tanah',icon:'⛏'},
 {key:'pembesian',label:'Pembesian & tulangan',icon:'〰️'},
 {key:'struktur-beton',label:'Struktur beton',icon:'▥'},
 {key:'dinding-bukaan',label:'Dinding, pintu & jendela',icon:'🧱'},
 {key:'atap',label:'Atap',icon:'⛺'},
 {key:'finishing',label:'Finishing',icon:'◩'},
 {key:'plumbing',label:'Plumbing & sanitasi',icon:'🚰'},
 {key:'elektrikal',label:'Elektrikal',icon:'💡'},
 {key:'furnitur',label:'Furnitur & interior',icon:'🛋️'},
 {key:'tapak',label:'Tapak & kendaraan',icon:'🚗'},
 {key:'lainnya',label:'Lainnya',icon:'◻️'}
];
function grouped(){
 var all=list();
 return GROUPS.map(function(g){return {key:g.key,label:g.label,icon:g.icon,assets:all.filter(function(a){return groupKey(a)===g.key;})};}).filter(function(g){return g.assets.length>0;});
}
window.TukangKitAssetCatalog={version:'1.8.0',list:list,get:get,search:search,grouped:grouped};
})();