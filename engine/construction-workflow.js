(function(root){
'use strict';
const definitions=[
{id:'survey',name:'01 · Survei dan batas lahan',purpose:'Pastikan batas, ukuran, elevasi, akses, dan kondisi eksisting sebelum menggambar atau mematok.',requires:[],checks:['Batas dan ukuran lahan telah diukur','Kontur/elevasi dan titik acuan dicatat','Akses kerja dan kondisi sekitar diperiksa'],evidence:'Catatan ukur dan foto lokasi'},
{id:'site',name:'02 · Persiapan dan pematokan',purpose:'Bersihkan area kerja, pasang bouwplank, dan pindahkan sumbu bangunan berdasarkan gambar yang disetujui.',requires:['survey'],checks:['Gambar situasi dan patok sesuai hasil ukur','Bouwplank dan elevasi acuan diperiksa','Area kerja dan keselamatan dasar disiapkan'],evidence:'Foto pematokan dan berita acara pemeriksaan'},
{id:'soil',name:'03 · Investigasi tanah',purpose:'Catat profil tanah, muka air tanah, daya dukung hasil interpretasi, dan potensi penurunan.',requires:['survey'],checks:['Data sondir/bor atau dasar investigasi tersedia','Profil lapisan dan muka air tanah ditinjau','Rekomendasi geoteknik tersedia atau keterbatasannya dicatat'],evidence:'Laporan investigasi atau catatan pemeriksaan ahli'},
{id:'foundation',name:'04 · Pondasi',purpose:'Pekerjaan pondasi hanya mengikuti desain struktur/geoteknik yang ditinjau; jangan mengambil ukuran dari asumsi denah.',requires:['site','soil'],checks:['Jenis dan detail pondasi telah disahkan perencana','Dimensi, elevasi, dan detail tulangan tersedia','Dasar galian dan kondisi tanah diperiksa sebelum pengecoran'],evidence:'Gambar struktur disetujui dan checklist inspeksi pondasi'},
{id:'underground',name:'05 · Utilitas bawah tanah',purpose:'Koordinasikan pipa air, limbah, drainase, dan conduit listrik sebelum tertutup lantai atau urugan.',requires:['foundation'],checks:['Rute dan elevasi utilitas telah dikoordinasikan','Persilangan dengan struktur diperiksa','Uji/inspeksi jaringan dilakukan sebelum ditutup'],evidence:'Gambar as-built awal dan foto sebelum penutupan'},
{id:'tiebeam',name:'06 · Sloof dan pengikat',purpose:'Bekisting, tulangan, sambungan, dan pengecoran mengikuti gambar struktur yang disahkan.',requires:['foundation','underground'],checks:['Detail sloof dan sambungan tersedia','Bekisting dan tulangan diperiksa sebelum cor','Mutu dan pelaksanaan pengecoran dicatat'],evidence:'Checklist pra-cor dan catatan pengecoran'},
{id:'frame',name:'07 · Kolom, balok, dan struktur atas',purpose:'Bangun elemen struktur berdasarkan detail, bentang, beban, mutu, dan urutan kerja yang disahkan.',requires:['tiebeam'],checks:['Gambar struktur dan detail sambungan tersedia','Tulangan/bekisting diperiksa sebelum cor','Elevasi, dimensi, dan mutu pekerjaan dicatat'],evidence:'Checklist inspeksi struktur dan catatan mutu'},
{id:'masonry',name:'08 · Dinding dan bukaan',purpose:'Pasang dinding/partisi sesuai denah, bukaan, ikatan, dan detail yang telah diperiksa.',requires:['frame'],checks:['Posisi dan ketebalan dinding sesuai gambar','Bukaan pintu/jendela dan lintel diperiksa','Plumb, level, dan ikatan pasangan diperiksa'],evidence:'Checklist pasangan dan foto pekerjaan'},
{id:'roof',name:'09 · Rangka dan penutup atap',purpose:'Pasang rangka, pengaku, penutup, talang, dan sambungan sesuai desain atap.',requires:['frame','masonry'],checks:['Gambar dan detail rangka atap tersedia','Sambungan, pengaku, dan tumpuan diperiksa','Talang dan aliran air hujan diperiksa'],evidence:'Checklist rangka dan uji aliran air'},
{id:'mep',name:'10 · Instalasi di atas lantai',purpose:'Selesaikan instalasi listrik, air, sanitasi, dan ventilasi; lakukan pengujian sebelum ditutup.',requires:['masonry','roof','underground'],checks:['Rute dan titik instalasi sesuai gambar koordinasi','Proteksi dan pemisahan jaringan diperiksa','Pengujian instalasi dilakukan dan dicatat'],evidence:'Hasil uji dan foto instalasi sebelum ditutup'},
{id:'finishes',name:'11 · Lantai, plafon, dan finishing',purpose:'Kerjakan waterproofing, lantai, plafon, pengecatan, kusen, dan perlengkapan setelah pekerjaan tersembunyi diperiksa.',requires:['mep'],checks:['Pekerjaan tersembunyi telah diperiksa sebelum ditutup','Area basah dan waterproofing diuji','Finishing, kemiringan, dan sambungan diperiksa'],evidence:'Checklist finishing dan hasil uji area basah'},
{id:'handover',name:'12 · Pemeriksaan akhir dan serah terima',purpose:'Periksa fungsi, keselamatan, kelengkapan, kekurangan, dan dokumen as-built sebelum serah terima.',requires:['finishes'],checks:['Seluruh tahap sebelumnya disetujui','Fungsi pintu, jendela, listrik, air, dan drainase diuji','Daftar kekurangan dan dokumen as-built diselesaikan'],evidence:'Berita acara pemeriksaan akhir dan serah terima'}
];
function create(){return {version:'0.1.1',stages:definitions.map(function(d){return Object.assign({},d,{checks:d.checks.map(function(label){return {label,done:false};}),status:'not-started',evidence:'',supervisorApproval:false,approvalNote:''});})};}
function evaluate(state){
 state=state&&Array.isArray(state.stages)?state:create();
 const byId=new Map(state.stages.map(s=>[s.id,s]));
 const stages=definitions.map(function(def){
  const current=byId.get(def.id)||Object.assign({},def,{checks:[],status:'not-started',evidence:'',supervisorApproval:false});
  const dependencies=def.requires.map(id=>{const dep=byId.get(id),depDef=definitions.find(d=>d.id===id),depChecks=!!(dep&&depDef&&depDef.checks.every(label=>(dep.checks||[]).some(c=>c.label===label&&c.done===true))),depEvidence=!!(dep&&String(dep.evidence||'').trim()),approved=!!(dep&&dep.status==='approved'&&dep.supervisorApproval===true&&depChecks&&depEvidence);return {id,name:(depDef||{}).name||id,approved};});
  const allChecks=def.checks.every(label=>(current.checks||[]).some(c=>c.label===label&&c.done===true));
  const evidenceReady=String(current.evidence||'').trim().length>0;
  const approved= current.status==='approved' && current.supervisorApproval===true && allChecks && evidenceReady && dependencies.every(d=>d.approved);
  let gate='ready';
  if(dependencies.some(d=>!d.approved))gate='blocked-by-prerequisite';
  else if(current.status==='review'&&(!allChecks||!evidenceReady))gate='review-incomplete';
  else if(current.status==='approved'&&!approved)gate='approval-invalid';
  return {id:def.id,name:def.name,status:approved?'approved':current.status==='approved'?'approval-invalid':current.status||'not-started',gate,dependencies,completedChecks:(current.checks||[]).filter(c=>c.done===true).length,totalChecks:def.checks.length,allChecks,evidenceReady,supervisorApproval:current.supervisorApproval===true,checks:def.checks.slice(),evidenceLabel:def.evidence,purpose:def.purpose};
 });
 return {version:'0.1.0',status:stages.every(s=>s.status==='approved')?'all-stages-approved':'in-progress-or-not-started',stages,rule:'Tahap berikutnya terkunci sampai semua prasyarat disetujui. Tahap hanya berstatus disetujui jika checklist lengkap, bukti dicatat, dan penanggung jawab menyetujui.'};
}
function update(state,id,patch){
 const next=JSON.parse(JSON.stringify(state&&state.stages?state:create()));
 const current=next.stages.find(s=>s.id===id);if(!current)return {ok:false,error:'Tahap tidak ditemukan.'};
 const def=definitions.find(d=>d.id===id);
 if(patch&&Array.isArray(patch.checks))current.checks=def.checks.map(label=>({label,done:patch.checks.some(c=>c.label===label&&c.done===true)}));
 if(patch&&Object.prototype.hasOwnProperty.call(patch,'evidence'))current.evidence=String(patch.evidence||'');
 if(patch&&Object.prototype.hasOwnProperty.call(patch,'supervisorApproval'))current.supervisorApproval=patch.supervisorApproval===true;
 if(patch&&Object.prototype.hasOwnProperty.call(patch,'approvalNote'))current.approvalNote=String(patch.approvalNote||'');
 if(current.status==='approved'&&(patch&&(['checks','evidence','supervisorApproval'].some(k=>Object.prototype.hasOwnProperty.call(patch,k))))) {current.status='review';current.supervisorApproval=false;}
 if(patch&&patch.status){
  const reviewed=evaluate(next).stages.find(s=>s.id===id);
  if(patch.status==='in-progress'&&reviewed.gate==='blocked-by-prerequisite')return {ok:false,error:'Tahap terkunci: selesaikan dan setujui prasyarat lebih dahulu.',state:next};
  if(patch.status==='review'&&(!reviewed.allChecks||!reviewed.evidenceReady||reviewed.gate==='blocked-by-prerequisite'))return {ok:false,error:'Belum dapat diajukan: checklist harus lengkap, bukti harus dicatat, dan prasyarat harus disetujui.',state:next};
  if(patch.status==='approved'&&(!reviewed.allChecks||!reviewed.evidenceReady||current.supervisorApproval!==true||reviewed.gate==='blocked-by-prerequisite'))return {ok:false,error:'Persetujuan ditolak: checklist, bukti, prasyarat, dan persetujuan penanggung jawab wajib lengkap.',state:next};
  if(['not-started','in-progress','review','approved'].indexOf(patch.status)<0)return {ok:false,error:'Status tahap tidak dikenal.',state:next};
  current.status=patch.status;
 }
 return {ok:true,state:next,review:evaluate(next)};
}
const api={version:'0.1.1',definitions:definitions,create:create,evaluate:evaluate,update:update};
if(root)root.TukangKitConstructionWorkflow=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:null);
