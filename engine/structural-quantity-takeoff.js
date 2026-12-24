(function(root){
'use strict';
function number(v){return v===''||v==null?NaN:Number(v)}
function calculate(schedule){
 schedule=schedule&&typeof schedule==='object'?schedule:{};
 const errors=[],warnings=[],rows=[];
 const waste=number(schedule.wastePercent==null?0:schedule.wastePercent);
 if(!Number.isFinite(waste)||waste<0||waste>30)errors.push('Persentase cadangan harus 0–30%.');
 function positive(v,label){const x=number(v);if(!Number.isFinite(x)||x<=0){errors.push(label+' harus berupa angka lebih dari nol.');return null;}return x;}
 function count(v,label){const x=number(v);if(!Number.isInteger(x)||x<=0){errors.push(label+' harus berupa jumlah unit bilangan bulat lebih dari nol.');return null;}return x;}
 function add(type,label,qty,concrete,formwork,formula){
  if(qty===null||concrete===null||formwork===null)return;
  rows.push({type,name:label,count:qty,concreteM3:concrete,formworkM2:formwork,formula});
 }
 (Array.isArray(schedule.columns)?schedule.columns:[]).forEach((e,i)=>{
  const label='Kolom '+(e.name||('#'+(i+1))),q=count(e.count,label+' · jumlah'),b=positive(e.widthM,label+' · lebar'),d=positive(e.depthM,label+' · tebal'),h=positive(e.heightM,label+' · tinggi');
  if(q&&b&&d&&h)add('column',label,q,q*b*d*h,q*2*(b+d)*h,'n × lebar × tebal × tinggi; bekisting 4 sisi (tanpa dasar/atas).');
 });
 (Array.isArray(schedule.beams)?schedule.beams:[]).forEach((e,i)=>{
  const label='Balok '+(e.name||('#'+(i+1))),q=count(e.count,label+' · jumlah'),b=positive(e.widthM,label+' · lebar'),d=positive(e.depthM,label+' · tinggi'),l=positive(e.lengthM,label+' · panjang tiap unit');
  if(q&&b&&d&&l)add('beam',label,q,q*b*d*l,q*l*(b+2*d),'n × lebar × tinggi × panjang; bekisting 2 sisi + bawah.');
 });
 (Array.isArray(schedule.footings)?schedule.footings:[]).forEach((e,i)=>{
  const label='Pondasi telapak '+(e.name||('#'+(i+1))),q=count(e.count,label+' · jumlah'),l=positive(e.lengthM,label+' · panjang'),w=positive(e.widthM,label+' · lebar'),t=positive(e.thicknessM,label+' · tebal');
  if(q&&l&&w&&t)add('footing',label,q,q*l*w*t,q*2*(l+w)*t,'n × panjang × lebar × tebal; bekisting 4 sisi, tanpa dasar.');
 });
 const hasRows=rows.length>0;
 if(!hasRows&&!errors.length)warnings.push('Belum ada jadwal dimensi struktur yang dimasukkan; volume tidak dihitung.');
 const concrete=rows.reduce((s,r)=>s+r.concreteM3,0),formwork=rows.reduce((s,r)=>s+r.formworkM2,0),factor=1+(Number.isFinite(waste)&&waste>=0&&waste<=30?waste:0)/100;
 if(hasRows){warnings.push('Hitungan geometri awal. Periksa metode pengecoran, bidang kontak bekisting, sambungan, bukaan, overlap, dan detail gambar kerja sebelum pembelian.');warnings.push('Volume tiap elemen dijumlahkan tanpa mengurangi pertemuan kolom-balok-pondasi; gunakan dimensi bersih yang tidak tumpang tindih atau lakukan rekonsiliasi detail agar beton tidak terhitung ganda.');}
 return {version:'0.1.0',status:errors.length?'invalid':hasRows?'calculated':'awaiting-input',wastePercent:Number.isFinite(waste)?waste:null,rows,totals:{concreteM3:concrete,concreteWithWasteM3:concrete*factor,formworkM2:formwork,formworkWithWasteM2:formwork*factor},errors,warnings,limitations:['Hanya menghitung beton dan luas bidang bekisting dari dimensi yang dimasukkan; tidak merancang atau memverifikasi struktur.','Tidak menghitung tulangan, volume galian, lantai kerja, pelat, tangga, dinding beton, kehilangan material aktual, atau kebutuhan penyangga/perancah.','Dimensi dan jumlah wajib berasal dari gambar struktur yang disetujui tenaga ahli. Pertemuan antar elemen harus direkonsiliasi agar volume tidak dihitung ganda.']};
}
if(root)root.TukangKitStructuralQuantityTakeoff={calculate,version:'0.1.0'};
if(typeof module!=='undefined'&&module.exports)module.exports={calculate};
})(typeof window!=='undefined'?window:null);
