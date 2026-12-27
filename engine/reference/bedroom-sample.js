(function(){
'use strict';
function create(){
 return {
  schema:'tukangkit-sketch-v1',units:'meter',
  projectId:'contoh-kamar-6x7',projectName:'Contoh Kamar Tidur 6 × 7 m',
  plot:{width:6,depth:7},
  rooms:[{id:'bedroom-6x7',name:'Kamar Tidur',x:0,y:0,w:6,h:7}],
  objects:[
   {id:'bedroom-door-main',kind:'door',name:'Pintu masuk 90 cm',room:'Kamar Tidur',from:'Luar',to:'Kamar Tidur',x:2.55,y:0,w:.9,h:.08,height:2.1,hingeSide:'left',swingDirection:'inside',swingAngle:90,handleSide:'right',hingeCount:3,frameThickness:.05,leafThickness:.04,frameMaterial:'kayu'},
   {id:'bedroom-window-north',kind:'window',name:'Jendela utama 160 cm',room:'Kamar Tidur',x:2.2,y:6.92,w:1.6,h:.08,sill:.9,head:2.1,frameThickness:.05,frameMaterial:'aluminium',glazing:'kaca-bening',glazingThickness:.006},
   {id:'bedroom-window-east',kind:'window',name:'Jendela samping 120 cm',room:'Kamar Tidur',x:5.92,y:2.8,w:.08,h:1.2,sill:.9,head:2.1,frameThickness:.05,frameMaterial:'aluminium',glazing:'kaca-bening',glazingThickness:.006},
   {id:'bed-queen',kind:'bed',name:'Tempat tidur queen 180 × 210 cm',x:2.1,y:3.55,w:1.8,h:2.1,height:.38},
   {id:'nightstand-left',kind:'nightstand',name:'Nakas kiri',x:1.55,y:4.25,w:.4,h:.45},
   {id:'nightstand-right',kind:'nightstand',name:'Nakas kanan',x:4.05,y:4.25,w:.4,h:.45},
   {id:'wardrobe',kind:'closet',name:'Lemari pakaian 120 cm',x:4.65,y:.75,w:1.1,h:.62},
   {id:'desk',kind:'table',name:'Meja rias / kerja',x:.45,y:.85,w:1.25,h:.55},
   {id:'desk-chair',kind:'chair',name:'Kursi meja',x:.82,y:.35,w:.48,h:.45},
   {id:'wall-mirror',kind:'mirror',name:'Cermin',x:.35,y:2.25,w:.55,h:.035},
   {id:'window-curtain',kind:'curtain',name:'Tirai jendela utama',x:2.25,y:6.9,w:1.5,h:.1},
   {id:'ceiling-fan',kind:'ceilingfan',name:'Kipas plafon',x:2.4,y:2.65,w:1.2,h:1.2},
   {id:'bedside-lamp',kind:'lamp',name:'Lampu nakas',x:1.62,y:4.3,w:.18,h:.18},
   {id:'switch-main',kind:'switch',name:'Saklar dekat pintu',x:3.65,y:.01,w:.08,h:.025},
   {id:'socket-desk',kind:'socket',name:'Stop kontak meja',x:.52,y:1.45,w:.08,h:.025},
   {id:'socket-bed',kind:'socket',name:'Stop kontak sisi ranjang',x:4.52,y:4.35,w:.08,h:.025},
   {id:'ventilation',kind:'vent',name:'Ventilasi atas',x:.15,y:5.45,w:.35,h:.08}
  ],
  utilities:[],constructionWorkflow:null
 };
}
function install(){
 var engine=window.TukangKitSketchEngine,root=document.getElementById('tk-sketch-engine');
 if(!engine||!root||document.getElementById('tk-load-bedroom-sample'))return;
 var panel=root.querySelector('.tk-panel');
 if(!panel)return;
 var wrap=document.createElement('div');
 wrap.className='tk-auto-plan';
 wrap.style.margin='10px 0';
 var button=document.createElement('button');
 button.type='button';button.id='tk-load-bedroom-sample';button.className='main';
 button.style.width='100%';button.textContent='Buka contoh kamar tidur 6 × 7 m';
 var status=document.createElement('p');
 status.className='note';status.id='tk-bedroom-sample-status';
 status.textContent='Contoh lokal gratis untuk memeriksa denah 2D dan model 3D mesin TukangKit.';
 button.addEventListener('click',function(){
  button.disabled=true;status.textContent='Memuat contoh proyek...';
  try{
   var result=engine.loadProject(create());
   if(!result||!result.ok)throw new Error(result&&result.error||'Proyek contoh tidak dapat dimuat.');
   status.textContent='Berhasil dimuat: 1 ruang · 17 objek · 1 pintu · 2 jendela. Pilih tab 3D Model untuk memeriksa bentuk ruang dan aset.';
   var view3d=document.getElementById('tk-view-3d');
   if(view3d)status.textContent+=' Denah tetap dapat diedit pada tab 2D Denah.';
  }catch(error){status.textContent='Gagal memuat contoh: '+error.message;}
  finally{button.disabled=false;}
 });
 wrap.appendChild(button);wrap.appendChild(status);
 panel.insertBefore(wrap,panel.children[2]||null);
}
window.TukangKitBedroomSample={version:'1.0.0',create:create};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);
else install();
})();