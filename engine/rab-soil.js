(function(){
'use strict';
var KEY='tukangkit_rab_soil_latest';
var soil={
 dense:{label:'Tanah keras / padat',risk:'Sedang — kondisi tampak padat belum membuktikan daya dukung izin.',review:false,note:'Periksa lapisan tanah pada beberapa titik dan pastikan tidak ada urugan lepas.'},
 medium:{label:'Tanah sedang',risk:'Perlu verifikasi lapangan.',review:true,note:'Periksa kepadatan, konsistensi, muka air tanah, dan variasi lapisan.'},
 soft:{label:'Tanah lunak',risk:'Tinggi — perlu investigasi geoteknik.',review:true,note:'Perlu data tanah dan evaluasi penurunan sebelum menentukan jenis serta dimensi pondasi.'},
 fill:{label:'Tanah bekas urugan',risk:'Tinggi — ketebalan dan pemadatan urugan harus diketahui.',review:true,note:'Periksa umur, ketebalan, material urugan, dan hasil pemadatan; jangan menganggap urugan seragam.'},
 sand:{label:'Tanah berpasir',risk:'Perlu verifikasi kepadatan dan air tanah.',review:true,note:'Periksa kepadatan relatif, potensi erosi/piping, dan muka air tanah.'},
 clay:{label:'Tanah lempung',risk:'Tinggi — periksa kembang-susut dan penurunan.',review:true,note:'Periksa konsistensi, perubahan kadar air, dan potensi kembang-susut.'},
 unknown:{label:'Belum diketahui',risk:'Belum dapat dinilai — investigasi diperlukan sebelum menetapkan pondasi.',review:true,note:'Jangan menetapkan dimensi pondasi atau biaya struktur hanya dari perkiraan visual.'}
};
function assess(v){
 v=v||{};var s=soil[v.soil]||soil.unknown,terrain=v.terrain==='sloped'?'sloped':'flat',water=['never','sometimes','often'].indexOf(v.water)>=0?v.water:'unknown';
 var depth=v.hardDepth===''||v.hardDepth==null?null:Number(v.hardDepth),qc=v.sondir===''||v.sondir==null?null:Number(v.sondir);
 if(!Number.isFinite(depth)||depth<0)depth=null;
 if(!Number.isFinite(qc)||qc<=0)qc=null;
 var review=s.review||terrain==='sloped'||water==='often';
 var actions=[];
 if(terrain==='sloped')actions.push('Ukur beda elevasi, stabilitas lereng, arah aliran air, dan kebutuhan penahan tanah oleh tenaga ahli.');
 if(water==='often')actions.push('Periksa muka air tanah, drainase, genangan/banjir, serta kebutuhan dewatering saat galian.');
 if(water==='sometimes')actions.push('Tanyakan sumber genangan musiman dan cek saluran pembuangan di sekitar lahan.');
 if(['soft','fill','clay','medium','sand'].indexOf(v.soil)>=0)actions.push('Pertimbangkan pemeriksaan tanah (sondir/bor sesuai kebutuhan) dan evaluasi geoteknik.');
 if(depth!==null)actions.push('Kedalaman lapisan keras '+depth+' m dicatat sebagai data pengguna; verifikasi pada beberapa titik.');
 if(qc!==null)actions.push('Nilai qc '+qc+' kg/cm² dicatat dari input pengguna; interpretasi profil dan daya dukung izin harus mengacu laporan uji dan ahli geoteknik.');
 if(!actions.length)actions.push('Lakukan pemeriksaan visual dan konfirmasi kondisi tanah setempat sebelum pekerjaan pondasi.');
 var rows=['Kupas dan pembersihan tanah','Galian tanah pondasi','Pembuangan / pemindahan tanah galian','Urugan kembali dan pemadatan berlapis','Lapis pasir / sirtu dan pemadatan','Drainase sementara / dewatering bila diperlukan','Penahan tanah / retaining wall bila hasil desain memerlukan'];
 return {soil:v.soil||'unknown',soilLabel:s.label,terrain:terrain,water:water,hardDepth:depth,sondir:qc,risk:review?'Perlu pemeriksaan lanjutan':'Risiko awal relatif lebih rendah; tetap perlu verifikasi',riskNote:s.risk+'. '+s.note,foundationStatus:'Dimensi pondasi, tulangan, dan volume struktur tidak dihitung dari pilihan tanah ini.',actions:actions,earthworkItems:rows};
}
function mount(){
 var rab=document.getElementById('rab'),anchor=document.getElementById('rabWorkspace');if(!rab||!anchor||document.getElementById('rabSoilPanel'))return;
 var panel=document.createElement('div');panel.className='card';panel.id='rabSoilPanel';
 panel.innerHTML='<h3>Kondisi tanah & lahan</h3><p class="hint">Isi berdasarkan pengamatan atau laporan uji. Informasi ini menandai risiko dan item pekerjaan yang perlu diperiksa; bukan penentu otomatis ukuran pondasi.</p><div class="grid"><div><label for="rabSoilType">Jenis tanah</label><select id="rabSoilType"><option value="unknown">Belum diketahui</option><option value="dense">Tanah keras / padat</option><option value="medium">Tanah sedang</option><option value="soft">Tanah lunak</option><option value="fill">Tanah bekas urugan</option><option value="sand">Tanah berpasir</option><option value="clay">Tanah lempung</option></select></div><div><label for="rabTerrain">Kondisi lahan</label><select id="rabTerrain"><option value="flat">Datar</option><option value="sloped">Miring / berkontur</option></select></div><div><label for="rabWater">Riwayat genangan</label><select id="rabWater"><option value="unknown">Belum diketahui</option><option value="never">Tidak pernah</option><option value="sometimes">Kadang-kadang</option><option value="often">Sering / banjir</option></select></div><div><label for="rabHardDepth">Kedalaman tanah keras (m), jika diketahui</label><input id="rabHardDepth" type="number" min="0" max="100" step=".1" placeholder="Opsional"></div><div><label for="rabSondir">Nilai sondir qc (kg/cm²), jika ada</label><input id="rabSondir" type="number" min=".01" max="1000" step=".1" placeholder="Opsional"></div></div><div id="rabSoilAssessment" class="brick-result" aria-live="polite"></div><details><summary>Daftar item pekerjaan tanah yang perlu dicek</summary><ul id="rabEarthworkList"></ul></details><p class="note">Jangan memasukkan biaya pondasi, beton struktural, atau penahan tanah berdasarkan angka asumsi. Ukur volume aktual dan gunakan gambar/perhitungan tenaga ahli. Bila tanah lunak, urugan, lempung bermasalah, lahan miring, atau sering banjir, minta pemeriksaan geoteknik/struktur.</p>';
 anchor.insertAdjacentElement('afterend',panel);
 var ids=['rabSoilType','rabTerrain','rabWater','rabHardDepth','rabSondir'];
 function values(){return {soil:document.getElementById(ids[0]).value,terrain:document.getElementById(ids[1]).value,water:document.getElementById(ids[2]).value,hardDepth:document.getElementById(ids[3]).value,sondir:document.getElementById(ids[4]).value};}
 function render(){
  var v=values(),a=assess(v),box=document.getElementById('rabSoilAssessment');
  var screening=window.TukangKitFoundationScreening?window.TukangKitFoundationScreening.assess({soil:{type:v.soil,terrain:v.terrain,groundwaterHistory:v.water,hardLayerDepthM:v.hardDepth,sondirQcKgCm2:v.sondir},building:{}}):null;
  var screeningHtml=screening?'<section class="tk-foundation-screening"><h4>Analisis awal pilihan sistem pondasi</h4><b>'+screening.statusLabel+'</b><p>Empat kelompok sistem di bawah ini hanya daftar untuk dievaluasi, bukan rekomendasi atau peringkat kecocokan.</p><details><summary>Data awal yang sudah tercatat</summary><ul><li>Jenis tanah: '+screening.recorded.soilType+'</li><li>Kondisi lahan: '+screening.recorded.terrain+'</li><li>Riwayat genangan: '+screening.recorded.groundwaterHistory+'</li><li>Data sondir qc: '+(screening.recorded.sondirQcKgCm2===null?'belum diisi':screening.recorded.sondirQcKgCm2+' kg/cm²')+'</li><li>Kedalaman tanah keras: '+(screening.recorded.hardLayerDepthM===null?'belum diisi':screening.recorded.hardLayerDepthM+' m')+'</li><li>Profil lapisan terverifikasi: '+screening.recorded.verifiedLayerCount+' lapisan</li><li>Jumlah lantai struktur: '+(screening.recorded.floors===null?'belum tersedia':screening.recorded.floors)+'</li></ul></details><ul>'+screening.candidates.map(function(c){return '<li><b>'+c.name+'</b> — '+c.when+'</li>';}).join('')+'</ul><details><summary>Data yang masih diperlukan ('+screening.missing.length+')</summary><ul>'+screening.missing.map(function(x){return '<li>'+x+'</li>';}).join('')+'</ul></details>'+(screening.invalid.length?'<details open><summary>Data tidak valid / perlu diperbaiki ('+screening.invalid.length+')</summary><ul>'+screening.invalid.map(function(x){return '<li>'+x+'</li>';}).join('')+'</ul></details>':'')+(screening.warnings.length?'<details><summary>Peringatan dan hal yang perlu dicocokkan ('+screening.warnings.length+')</summary><ul>'+screening.warnings.map(function(x){return '<li>'+x+'</li>';}).join('')+'</ul></details>':'')+'<p class="note">'+screening.limitations.join(' ')+'</p></section>':'';
  box.innerHTML='<b>'+a.risk+'</b><p><b>'+a.soilLabel+'</b> · Lahan '+(a.terrain==='sloped'?'miring/berkontur':'datar')+' · Genangan: '+({unknown:'belum diketahui',never:'tidak pernah',sometimes:'kadang-kadang',often:'sering/banjir'}[a.water])+'</p><p>'+a.riskNote+'</p><p><b>'+a.foundationStatus+'</b></p><ul>'+a.actions.map(function(t){return '<li>'+t+'</li>';}).join('')+'</ul>'+screeningHtml;
  document.getElementById('rabEarthworkList').innerHTML=a.earthworkItems.map(function(t){return '<li>'+t+'</li>';}).join('');
  try{localStorage.setItem(KEY,JSON.stringify(values()));}catch(e){}
  return a;
 }
 try{var saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved){if(saved.soil)document.getElementById(ids[0]).value=saved.soil;if(saved.terrain)document.getElementById(ids[1]).value=saved.terrain;if(saved.water)document.getElementById(ids[2]).value=saved.water;if(saved.hardDepth!=null)document.getElementById(ids[3]).value=saved.hardDepth;if(saved.sondir!=null)document.getElementById(ids[4]).value=saved.sondir;}}catch(e){}
 ids.forEach(function(id){document.getElementById(id).addEventListener('input',render);document.getElementById(id).addEventListener('change',render);});
 render();
 var save=document.getElementById('rabSave');if(save)save.addEventListener('click',function(){render();var status=document.getElementById('rabStatus');if(status)status.textContent+=' Data kondisi tanah juga tersimpan.';});
}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();}
if(typeof window!=='undefined')window.TukangKitRABSoil={assess:assess,mount:mount,version:'1.3.0'};
if(typeof module!=='undefined'&&module.exports)module.exports={assess:assess};
})();