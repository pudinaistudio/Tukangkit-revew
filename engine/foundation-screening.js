(function(root){
'use strict';
function number(v){if(v===null||v===undefined||v==='')return null;var n=Number(v);return Number.isFinite(n)?n:null;}
function assess(input){
 input=input||{};var soil=input.soil||{},building=input.building||{},type=String(soil.type||soil.soil||'unknown');
 var missing=[],warnings=[],candidates=[],invalid=[];
 var qc=number(soil.sondirQcKgCm2!==undefined?soil.sondirQcKgCm2:soil.sondir);
 var hardDepth=number(soil.hardLayerDepthM!==undefined?soil.hardLayerDepthM:soil.hardDepth);
 var waterDepth=number(soil.groundwaterDepthM),qa=number(soil.allowableBearingKPa);
 var profile=Array.isArray(soil.layers)?soil.layers:[];
 var validProfile=profile.length>0&&profile.every(function(x){return x&&number(x.thicknessM)>0&&String(x.material||'').trim();});
 if(!soil.investigationMethod)missing.push('Metode dan identitas investigasi tanah (sondir/CPT atau bor/SPT) beserta laporan sumber.');
 if(!soil.profileVerified||!validProfile)missing.push('Profil lapisan tanah terverifikasi: jenis lapisan, ketebalan/kedalaman, dan variasinya.');
 if(qa===null||qa<=0)missing.push('Daya dukung tanah izin (kPa) dari interpretasi laporan geoteknik; bukan hasil tebakan dari qc tunggal.');
 if(waterDepth===null||waterDepth<0)missing.push('Kedalaman muka air tanah dan variasi musiman.');
 if(!soil.settlementAssessment)missing.push('Evaluasi potensi penurunan total dan diferensial.');
 if(!building.structuralSystem)missing.push('Sistem struktur bangunan dan jalur penyaluran beban.');
 var loadsOk=Array.isArray(building.columnLoadsKN)&&building.columnLoadsKN.length>0&&building.columnLoadsKN.every(function(x){var n=number(x);return n!==null&&n>0;});
 var spansOk=Array.isArray(building.spansM)&&building.spansM.length>0&&building.spansM.every(function(x){var n=number(x);return n!==null&&n>0;});
 if(!loadsOk)missing.push('Reaksi/beban tiap kolom atau garis dinding dari analisis struktur.');
 if(!spansOk)missing.push('Bentang/grid struktur dan posisi titik beban.');
 var floors=number(building.floors);
 if(floors===null||floors<1||!Number.isInteger(floors))missing.push('Jumlah lantai bulat dan konfigurasi bangunan yang sudah ditetapkan.');
 if(type==='unknown')warnings.push('Jenis tanah masih belum diketahui; kategori visual bukan pengganti investigasi geoteknik.');
 if(type==='soft'||type==='fill'||type==='clay')warnings.push('Tanah lunak/urugan/lempung dapat memiliki risiko penurunan atau perubahan volume; perlu profil dan parameter tanah, bukan label tanah saja.');
 if(type==='sand'&&soil.groundwaterHistory==='often')warnings.push('Periksa kondisi air tanah, potensi erosi/piping, dan stabilitas galian.');
 if(soil.terrain==='sloped')warnings.push('Lahan miring memerlukan pemeriksaan stabilitas lereng, beda elevasi, drainase, dan kemungkinan struktur penahan tanah.');
 if(soil.groundwaterHistory==='often')warnings.push('Riwayat banjir/genangan bukan pengganti pengukuran muka air tanah.');
 if(qc!==null&&qc>0)warnings.push('Nilai qc '+qc+' kg/cm² dicatat sebagai data masukan; qc tunggal tidak langsung menjadi daya dukung izin atau kapasitas pondasi.');
 if(hardDepth!==null&&hardDepth>=0)warnings.push('Kedalaman lapisan keras '+hardDepth+' m perlu dibuktikan pada beberapa titik dan dikaitkan dengan profil lapisan.');
 if(profile.length&&validProfile&&hardDepth!==null&&hardDepth>=0){
  var cumulative=0,firstHard=null;
  profile.some(function(layer){var material=String(layer.material||'').toLowerCase();if(/batu|rock|keras|sangat padat/.test(material)){firstHard=cumulative;return true;}cumulative+=number(layer.thicknessM);return false;});
  if(firstHard!==null&&Math.abs(firstHard-hardDepth)>0.5)warnings.push('Data kedalaman lapisan keras ('+hardDepth+' m) berbeda lebih dari 0,5 m dari awal lapisan berlabel keras pada profil ('+firstHard+' m). Periksa satuan, titik uji, dan interpretasi laporannya.');
 }
 if(soil.groundwaterHistory==='often'&&waterDepth!==null&&waterDepth>0)warnings.push('Riwayat banjir sering dan kedalaman muka air terukur perlu dicocokkan berdasarkan musim, tanggal, elevasi pengukuran, dan kondisi drainase.');
 if(floors!==null&&floors>=1&&!Number.isInteger(floors))invalid.push('Jumlah lantai harus bilangan bulat; nilai pecahan tidak dapat dipakai.');
 if(Array.isArray(building.columnLoadsKN)&&building.columnLoadsKN.some(function(x){var n=number(x);return n===null||n<=0;}))invalid.push('Daftar beban kolom berisi nilai kosong, tidak valid, atau tidak positif.');
 if(Array.isArray(building.spansM)&&building.spansM.some(function(x){var n=number(x);return n===null||n<=0;}))invalid.push('Daftar bentang struktur berisi nilai kosong, tidak valid, atau tidak positif.');
 if(profile.length&&!validProfile)invalid.push('Profil lapisan berisi material kosong atau ketebalan yang tidak positif/tidak valid.');
 if(qa!==null&&qa<=0)invalid.push('Daya dukung izin harus positif dan bersumber dari interpretasi geoteknik.');
 if(waterDepth!==null&&waterDepth<0)invalid.push('Kedalaman muka air tanah tidak boleh negatif.');
 var baseNote='Alternatif untuk dibandingkan oleh insinyur setelah data tanah dan beban lengkap; bukan rekomendasi terpilih.';
 candidates.push({id:'isolated',name:'Pondasi telapak / setempat',status:'not-assessed',when:'Dapat dievaluasi untuk beban kolom dan lapisan pendukung yang memadai, dengan pemeriksaan daya dukung, penurunan, eksentrisitas, dan interaksi antarpondasi.',note:baseNote});
 candidates.push({id:'strip',name:'Pondasi jalur / menerus',status:'not-assessed',when:'Dapat dievaluasi untuk beban dinding/garis dan kondisi tanah yang mendukung; periksa penurunan diferensial serta kedekatan pondasi.',note:baseNote});
 candidates.push({id:'raft',name:'Pondasi rakit',status:'not-assessed',when:'Dapat dievaluasi bila distribusi beban dan kondisi tanah membuat sistem rakit layak; perlu analisis tekanan kontak, kekakuan, penurunan, dan interaksi tanah-struktur.',note:baseNote});
 candidates.push({id:'deep',name:'Pondasi dalam (tiang/bor)',status:'not-assessed',when:'Dapat dievaluasi bila lapisan pendukung dalam, beban, metode pelaksanaan, efek kelompok, penurunan, dan kondisi sekitar mendukung.',note:baseNote});
 if(type==='soft'||type==='fill')candidates[3].when+=' Tanah lunak/urugan saja tidak otomatis berarti harus memakai tiang.';
 if(type==='dense')candidates[0].when+=' Label tanah keras/padat tetap harus dibuktikan oleh parameter geoteknik dan evaluasi penurunan.';
 if(type==='clay')candidates[2].when+=' Periksa konsolidasi, kembang-susut, dan perubahan kadar air.';
 var architecture=building.architecture||{};
 var roomCount=number(architecture.roomCount),floorArea=number(architecture.floorAreaM2),footprint=number(architecture.footprintM2);
 if(architecture.geometryValidated===true){if(roomCount===null||roomCount<1)warnings.push('Status geometri dinyatakan tervalidasi, tetapi jumlah ruang tidak tersedia; periksa sumber data paket gambar.');if(floorArea===null||floorArea<=0)warnings.push('Luas ruang dari paket arsitektur tidak tersedia atau tidak valid.');}
 if(architecture.geometryValidated===true)warnings.push('Data geometri arsitektur hanya memberi konteks luas dan ruang; data ini bukan pengganti posisi kolom, jalur beban, reaksi kolom/dinding, atau analisis struktur.');
 var complete=missing.length===0&&invalid.length===0;
 return {version:'0.3.0',status:complete?'ready-for-engineer-comparison':'insufficient-data',statusLabel:complete?'Data awal cukup untuk dibawa ke tahap perbandingan insinyur':'Data belum cukup untuk membandingkan pondasi secara bertanggung jawab',missing:missing,invalid:invalid,warnings:warnings,candidates:candidates,recorded:{soilType:type,terrain:soil.terrain||'unknown',groundwaterHistory:soil.groundwaterHistory||'unknown',sondirQcKgCm2:qc,hardLayerDepthM:hardDepth,groundwaterDepthM:waterDepth,allowableBearingKPa:qa,verifiedLayerCount:validProfile?profile.length:0,floors:floors,structuralSystem:building.structuralSystem||null,columnLoadCount:loadsOk?building.columnLoadsKN.length:0,spanCount:spansOk?building.spansM.length:0,architecture:{geometryValidated:architecture.geometryValidated===true,roomCount:roomCount,floorAreaM2:floorArea,footprintM2:footprint}},limitations:['Modul ini hanya memeriksa kelengkapan dan konsistensi awal data serta menyusun daftar sistem yang perlu dievaluasi.','Tidak menghitung kapasitas dukung, penurunan, dimensi, kedalaman, tulangan, atau volume pondasi.','Tidak memilih atau memberi peringkat sistem pondasi.','Desain akhir memerlukan laporan geoteknik, analisis struktur, standar yang berlaku, dan persetujuan tenaga ahli.']};
}
var api={assess:assess,version:'0.3.0'};
if(root)root.TukangKitFoundationScreening=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:null);
