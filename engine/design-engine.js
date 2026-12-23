(function () {
'use strict';
var VERSION = '0.7.1';
var $ = function (id) { return document.getElementById(id); };
var fmt = function (n, d) { return Number(n).toLocaleString('id-ID', {maximumFractionDigits:d == null ? 2 : d}); };
var money = function (n) { return 'Rp' + Math.round(n).toLocaleString('id-ID'); };
var clamp = function (n, a, b) { return Math.max(a, Math.min(b, n)); };
var escapeHtml = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); };
var defaults = {
  plotW:10, plotH:15, north:0, bedrooms:3, bathrooms:2, floors:1,
  occupants:4, wallH:3, wallType:'hebel', tileSize:60, reserve:7,
  carport:true, motorcycles:2, garden:true, koi:true, laundry:true
};
var state = { designs:[], selected:null, lastInput:null };
function parseInput() {
  return {
    plotW:Number($('tkde-w').value), plotH:Number($('tkde-h').value),
    north:Number($('tkde-north').value), bedrooms:Number($('tkde-bed').value),
    bathrooms:Number($('tkde-bath').value), floors:Number($('tkde-floor').value),
    occupants:Number($('tkde-people').value), wallH:Number($('tkde-wallh').value),
    wallType:$('tkde-wall').value, tileSize:Number($('tkde-tile').value),
    reserve:Number($('tkde-reserve').value), carport:$('tkde-car').checked,
    motorcycles:Number($('tkde-moto').value), garden:$('tkde-garden').checked,
    koi:$('tkde-koi').checked, laundry:$('tkde-laundry').checked
  };
}
function validateInput(p) {
  var errors=[];
  if (!(p.plotW>=5 && p.plotW<=40)) errors.push('Lebar lahan harus 5–40 m.');
  if (!(p.plotH>=6 && p.plotH<=60)) errors.push('Panjang lahan harus 6–60 m.');
  if (!(p.bedrooms>=1 && p.bedrooms<=8)) errors.push('Jumlah kamar tidur harus 1–8.');
  if (!(p.bathrooms>=1 && p.bathrooms<=6)) errors.push('Jumlah kamar mandi harus 1–6.');
  if (p.floors!==1) errors.push('Tahap mesin saat ini hanya menghasilkan denah satu lantai. Dukungan dua lantai belum boleh dipakai sebelum tangga dan hubungan antarlantai dimodelkan.');
  if (!(p.wallH>=2.4 && p.wallH<=5)) errors.push('Tinggi dinding harus 2,4–5 m.');
  if (!(p.tileSize>=20 && p.tileSize<=120)) errors.push('Ukuran keramik harus 20–120 cm.');
  if (!(p.reserve>=0 && p.reserve<=20)) errors.push('Cadangan harus 0–20%.');
  return errors;
}
function roomList(p, variant) {
  var rooms=[], i, plotArea=p.plotW*p.plotH;
  var scale=clamp(Math.sqrt(plotArea/150),0.90,1.12);
  var compact=plotArea<90, family=p.occupants||2;
  function add(name,w,h,zone,kind,priority) {
    var minW=kind==='bed'?(name==='Kamar utama'?2.55:2.25):(kind==='bath'?1.2:1.25);
    var minH=kind==='bed'?(name==='Kamar utama'?2.6:2.4):(kind==='bath'?1.65:1.25);
    rooms.push({id:name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-'+rooms.length,name:name,w:Math.round(Math.max(minW,w*scale)*100)/100,h:Math.round(Math.max(minH,h*scale)*100)/100,zone:zone,kind:kind,priority:priority||1});
  }
  for(i=0;i<p.bedrooms;i++) {
    var master=i===0, baseW=master?2.85:(compact?2.35:2.55), baseH=master?2.85:(compact?2.55:2.7);
    if(family<=2&&!master){baseW=2.25;baseH=2.45;}
    if(family>=5&&!master){baseW=2.55;baseH=2.75;}
    add(master?'Kamar utama':'Kamar tidur '+(i+1),baseW,baseH,'privat','bed',master?11:10);
  }
  add('Ruang keluarga',compact?2.65:3.0,compact?2.55:2.8,'publik','living',10);
  if(!compact || p.bedrooms>=3) add('Ruang tamu',compact?2.5:2.8,compact?2.4:2.7,'publik','living',7);
  add('Dapur + makan',compact?2.25:2.65,compact?2.2:2.5,'servis','kitchen',9);
  for(i=0;i<p.bathrooms;i++) add('Kamar mandi '+(i+1),1.25,1.75,'servis','bath',7);
  if(p.laundry) add('Cuci / jemur',compact?1.35:1.65,compact?1.5:1.7,'servis','laundry',6);
  if(variant===1) rooms.forEach(function(r){if(r.kind==='bed'){var t=r.w;r.w=r.h;r.h=t;}});
  if(variant===2) rooms.sort(function(a,b){return (a.zone==='privat'?1:0)-(b.zone==='privat'?1:0)||b.priority-a.priority;});
  return rooms;
}
function intersects(a,b,eps) { eps=eps||0.001; return a.x < b.x+b.w-eps && a.x+a.w > b.x+eps && a.y < b.y+b.h-eps && a.y+a.h > b.y+eps; }
function packRooms(rooms, maxW, maxH, variant) {
  var placed=[], free=[{x:0,y:0,w:maxW,h:maxH}];
  function contains(a,b){return b.x>=a.x-0.001&&b.y>=a.y-0.001&&b.x+b.w<=a.x+a.w+0.001&&b.y+b.h<=a.y+a.h+0.001;}
  function splitFree(f,u){
    if(!(u.x<f.x+f.w-0.001&&u.x+u.w>f.x+0.001&&u.y<f.y+f.h-0.001&&u.y+u.h>f.y+0.001))return [f];
    var out=[];
    if(u.x>f.x+0.001)out.push({x:f.x,y:f.y,w:u.x-f.x,h:f.h});
    if(u.x+u.w<f.x+f.w-0.001)out.push({x:u.x+u.w,y:f.y,w:f.x+f.w-(u.x+u.w),h:f.h});
    if(u.y>f.y+0.001)out.push({x:f.x,y:f.y,w:f.w,h:u.y-f.y});
    if(u.y+u.h<f.y+f.h-0.001)out.push({x:f.x,y:u.y+u.h,w:f.w,h:f.y+f.h-(u.y+u.h)});
    return out.filter(function(r){return r.w>0.05&&r.h>0.05;});
  }
  rooms.slice().sort(function(a,b){return b.w*b.h-a.w*a.h||b.priority-a.priority;}).forEach(function(r){
    var best=-1,bestScore=Infinity,bestRect=null;
    for(var i=0;i<free.length;i++){
      var f=free[i];
      var orientations=[{w:r.w,h:r.h,rotated:false},{w:r.h,h:r.w,rotated:true}];
      orientations.forEach(function(o){
        if(o.w>f.w+0.001||o.h>f.h+0.001)return;
        var candidate={x:f.x,y:f.y,w:o.w,h:o.h};
        if(placed.some(function(existing){return intersects(candidate,existing);}))return;
        var dw=f.w-o.w,dh=f.h-o.h;
        var shortFit=Math.min(dw,dh),longFit=Math.max(dw,dh);
        var nx=(f.x+o.w/2)/Math.max(1,maxW), ny=(f.y+o.h/2)/Math.max(1,maxH);
        var tx=0.5, ty=0.5;
        if(r.zone==='publik'){ty=variant===1?0.38:0.18;tx=variant===2?0.28:0.5;}
        if(r.zone==='privat'){ty=variant===1?0.68:0.78;tx=variant===1?0.22:(variant===2?0.72:0.5);}
        if(r.zone==='servis'){ty=variant===2?0.78:0.88;tx=variant===1?0.78:0.82;}
        var placementPenalty=(Math.abs(nx-tx)+Math.abs(ny-ty))*7;
        var zoneBias=r.zone==='privat'?-0.02:(r.zone==='servis'?0.02:0);
        var score=shortFit*100+longFit+placementPenalty+zoneBias+(o.rotated?0.001:0);
        if(score<bestScore){bestScore=score;best=i;bestRect={x:f.x,y:f.y,w:o.w,h:o.h,rotated:o.rotated};}
      });
    }
    if(best<0)return;
    var used=bestRect;used.id=r.id;used.name=r.name;used.zone=r.zone;used.kind=r.kind;used.rotated=used.rotated||false;placed.push(used);
    var next=[];free.forEach(function(f){next=next.concat(splitFree(f,used));});
    free=next.filter(function(f,i,arr){return !arr.some(function(other,j){return i!==j&&contains(other,f);});});
    free.sort(function(a,b){return a.y-b.y||a.x-b.x||b.w*b.h-a.w*a.h;});
  });
  return placed;
}
function furnishRoom(r) {
  var x=r.x,y=r.y,w=r.w,h=r.h,items=[];
  function add(type,rx,ry,rw,rh,label){if(rw>0&&rh>0&&rx>=0&&ry>=0&&rx+rw<=w+0.01&&ry+rh<=h+0.01)items.push({type:type,x:x+rx,y:y+ry,w:rw,h:rh,label:label});}
  if(r.kind==='bed'){
    add('bed',0.18,0.18,Math.min(1.45,w-0.36),Math.min(1.95,h-0.36),'Kasur');
    add('wardrobe',Math.max(0.18,w-0.72),0.18,0.54,Math.min(1.2,h-0.36),'Lemari');
  } else if(r.kind==='living'){
    add('sofa',0.18,0.18,Math.min(1.9,w-0.36),0.72,'Sofa');
    add('table',Math.max(0.25,(w-0.75)/2),Math.min(h-0.75,1.05),0.75,0.48,'Meja');
  } else if(r.kind==='kitchen'){
    add('counter',0.12,0.12,Math.min(w-0.24,1.9),0.58,'Meja dapur');
    add('dining',Math.max(0.18,w-1.15),Math.max(0.75,h-0.85),0.95,0.65,'Makan');
  } else if(r.kind==='bath'){
    add('shower',0.12,0.12,Math.min(0.8,w-0.24),Math.min(0.8,h-0.24),'Shower');
    add('toilet',Math.max(0.12,w-0.58),Math.max(0.12,h-0.62),0.46,0.5,'WC');
  } else if(r.kind==='laundry'){
    add('washer',0.12,0.12,Math.min(0.65,w-0.24),Math.min(0.65,h-0.24),'Mesin cuci');
    add('counter',0.12,Math.max(0.78,h-0.62),Math.min(w-0.24,1.25),0.5,'Bak cuci');
  }
  return items;
}
function makeSiteFeatures(p,d) {
  var features=[], front=d.building.y, center=d.building.x+d.building.w/2;
  var path={type:'walkway',x:Math.max(0.1,center-0.42),y:0.25,w:0.84,h:Math.max(0.8,front-0.45),label:'Akses masuk'};
  if(!intersects(path,d.building)&&(!d.carport||!intersects(path,d.carport)))features.push(path);
  if(p.garden){
    var garden={type:'garden',x:0.25,y:0.45,w:Math.min(2.1,p.plotW*0.25),h:Math.max(1.2,Math.min(3.4,front-0.8)),label:'Taman depan'};
    if(garden.x+garden.w<p.plotW-0.2&& !intersects(garden,d.building)&&(!d.carport||!intersects(garden,d.carport))) {
      features.push(garden);
      features.push({type:'tree',x:garden.x+0.35,y:garden.y+0.45,w:0.7,h:0.7,label:'Pohon peneduh'});
      features.push({type:'tree',x:garden.x+garden.w-0.95,y:garden.y+garden.h-1.0,w:0.7,h:0.7,label:'Pohon'});
      if(p.koi&&garden.w>=1.6&&garden.h>=2.0)features.push({type:'pond',x:garden.x+0.55,y:garden.y+0.95,w:Math.min(1.15,garden.w-0.7),h:Math.min(1.25,garden.h-1.1),label:'Kolam ikan'});
    }
  }
  if(p.motorcycles>0){
    var moto={type:'motorcycle',x:Math.max(0.15,d.building.x-0.9),y:0.55,w:0.72,h:1.65,label:'Parkir motor'};
    if(moto.x+moto.w<=p.plotW-0.1&&!intersects(moto,d.building)&&(!d.carport||!intersects(moto,d.carport)))features.push(moto);
  }
  return features;
}
function generateOne(p, variant, label, goal) {
  var side=variant===1?0.8:1.0;
  var usableW=p.plotW-2*side;
  var front=p.carport?5.5:(variant===2?4.5:3.5), rear=1.2;
  var usableD=p.plotH-front-rear;
  var targetArea=Math.min(usableW*usableD,Math.max(60, p.bedrooms*7.5+p.bathrooms*2.7+24+(p.laundry?3.5:0))*1.2);
  if(p.floors===2) targetArea=Math.min(usableW*usableD,Math.max(48,targetArea*0.68));
  var shapeFactor=[1.05,0.82,0.62][variant]||0.82;
  var bW=Math.min(usableW,Math.max(6.4,Math.sqrt(targetArea*shapeFactor)));
  var bD=Math.min(usableD,Math.max(7.2,targetArea/bW));
  if(bD+0.001<targetArea/bW){bD=usableD;bW=Math.min(usableW,targetArea/bD);}
  if(bW*bD>usableW*usableD){bD=usableD;bW=Math.min(usableW,targetArea/bD);}
  var x0=side+(usableW-bW)/2, y0=front;
  var rooms=roomList(p,variant);
  var packed=packRooms(rooms,bW,bD,variant);
  var missing=rooms.filter(function(r){return !packed.some(function(q){return q.id===r.id;});});
  var buildingArea=bW*bD;
  var openArea=p.plotW*p.plotH-buildingArea;
  var carport=p.carport?{x:Math.max(0.2,p.plotW-3.2),y:0.5,w:2.8,h:5.0}:null;
  var conceptInfo=[
    {focus:'Konsep kompak: ruang publik didekatkan ke akses depan, kamar ditempatkan lebih ke belakang, dan servis diarahkan ke sisi belakang.',advantages:'Cocok untuk lahan terbatas; ruang tamu dapat menyatu dengan keluarga agar luas tidak habis oleh lorong.',tradeoffs:'Privasi perlu dijaga dengan posisi pintu kamar dan pembatas visual; ruang tamu terpisah tidak selalu tersedia.'},
    {focus:'Konsep keluarga: kamar dikelompokkan pada satu sisi yang lebih tenang, sementara ruang keluarga menjadi pusat aktivitas dan dapur berada dekat area makan.',advantages:'Zonasi keluarga lebih jelas dan memberi peluang bukaan pada sisi yang berbeda.',tradeoffs:'Butuh lebar lahan memadai agar kamar, ruang bersama, dan jalur gerak tidak saling menekan.'},
    {focus:'Konsep taman dan servis: ruang privat diarahkan ke sisi/belakang, area servis dikumpulkan di sudut, dan ruang publik menghadap halaman.',advantages:'Lebih berkarakter, berpotensi menghadirkan taman samping atau halaman dalam sebagai sumber cahaya dan udara.',tradeoffs:'Membutuhkan pengaturan tapak dan sisa lahan yang cermat; bentuk halaman harus benar-benar tersedia dan tidak sekadar label.'}
  ][variant];
  var design={id:'alt-'+variant,title:label,goal:goal,concept:conceptInfo,plot:{w:p.plotW,h:p.plotH,north:p.north},building:{x:x0,y:y0,w:bW,h:bD,area:buildingArea,floors:p.floors},rooms:packed.map(function(r){return Object.assign({},r,{x:r.x+x0,y:r.y+y0});}),missing:missing.map(function(r){return r.name;}),openArea:openArea,carport:carport,flags:[],score:0,metrics:{}};
  design.rooms.forEach(function(r){r.furniture=furnishRoom(r);});
  design.siteFeatures=makeSiteFeatures(p,design);
  design.rooms.forEach(function(r){
    r.exteriorSides=[];
    if(Math.abs(r.x-x0)<0.15)r.exteriorSides.push('kiri');
    if(Math.abs(r.x+r.w-(x0+bW))<0.15)r.exteriorSides.push('kanan');
    if(Math.abs(r.y-y0)<0.15)r.exteriorSides.push('depan');
    if(Math.abs(r.y+r.h-(y0+bD))<0.15)r.exteriorSides.push('belakang');
    r.windowSide=r.exteriorSides.length>0;
    r.windowSideName=r.exteriorSides[0]||null;
    r.floorArea=r.w*r.h;
    r.daylightOpeningTarget=r.floorArea*0.10;
    r.ventilationOpeningTarget=Math.max(r.kind==='bath'?0.15:0.5,r.floorArea*0.05);
    r.crossVentilationVerified=false;
    var best=null,bestOverlap=0;
    design.rooms.forEach(function(q){
      if(q===r)return;
      var side=null,overlap=0;
      if(Math.abs(r.x+r.w-q.x)<0.02){side='kanan';overlap=Math.max(0,Math.min(r.y+r.h,q.y+q.h)-Math.max(r.y,q.y));}
      else if(Math.abs(q.x+q.w-r.x)<0.02){side='kiri';overlap=Math.max(0,Math.min(r.y+r.h,q.y+q.h)-Math.max(r.y,q.y));}
      else if(Math.abs(r.y+r.h-q.y)<0.02){side='belakang';overlap=Math.max(0,Math.min(r.x+r.w,q.x+q.w)-Math.max(r.x,q.x));}
      else if(Math.abs(q.y+q.h-r.y)<0.02){side='depan';overlap=Math.max(0,Math.min(r.x+r.w,q.x+q.w)-Math.max(r.x,q.x));}
      if(overlap>bestOverlap){bestOverlap=overlap;best={side:side,other:q};}
    });
    r.doorSide=best?best.side:null;
    r.doorConnectedRoom=best?best.other.name:null;
    r.doorPosition=best?(best.side==='kiri'||best.side==='kanan'?Math.max(r.y,best.other.y)+bestOverlap/2:Math.max(r.x,best.other.x)+bestOverlap/2):null;
  });
  return design;
}
function analyzeCirculation(d) {
  var edges=[], adjacency={};
  d.rooms.forEach(function(r){adjacency[r.id]=[];});
  for(var i=0;i<d.rooms.length;i++) for(var j=i+1;j<d.rooms.length;j++) {
    var a=d.rooms[i],b=d.rooms[j],length=0,sideA=null;
    if(Math.abs(a.x+a.w-b.x)<0.03){length=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));sideA='kanan';}
    else if(Math.abs(b.x+b.w-a.x)<0.03){length=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));sideA='kiri';}
    else if(Math.abs(a.y+a.h-b.y)<0.03){length=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x));sideA='belakang';}
    else if(Math.abs(b.y+b.h-a.y)<0.03){length=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x));sideA='depan';}
    if(length>=0.85) {
      var start=(sideA==='kiri'||sideA==='kanan')?Math.max(a.y,b.y):Math.max(a.x,b.x);
      var center=start+length/2;
      edges.push({from:a.name,to:b.name,side:sideA,sharedWall:Math.round(length*100)/100,doorCandidate:true,opening:{center:center,width:0.85},swingClearanceVerified:false});
      adjacency[a.id].push(b.id);adjacency[b.id].push(a.id);
    }
  }
  var anchors=d.rooms.filter(function(r){return r.kind==='living';}).map(function(r){return r.id;});
  var seen={},queue=anchors.slice();
  queue.forEach(function(id){seen[id]=true;});
  while(queue.length){var id=queue.shift();(adjacency[id]||[]).forEach(function(next){if(!seen[next]){seen[next]=true;queue.push(next);}});}
  var unreachable=d.rooms.filter(function(r){return !seen[r.id];}).map(function(r){return r.name;});
  var privacyConflicts=[];
  d.rooms.filter(function(r){return r.kind==='bed';}).forEach(function(r){
    (adjacency[r.id]||[]).forEach(function(id){
      var other=d.rooms.find(function(q){return q.id===id;});
      if(other&&(other.kind==='kitchen'||other.kind==='bath')) privacyConflicts.push(r.name+' berbatasan langsung dengan '+other.name);
    });
  });
  return {edges:edges,connectedFromLiving:unreachable.length===0,unreachable:unreachable,privacyConflicts:privacyConflicts,edgeCount:edges.length,doorClearWidth:0.85,doorSwingClearanceVerified:false,notes:['Bukaan pintu 0,85 m adalah kandidat pada dinding bersama; arah ayun, kusen, dan ruang bebas belum diverifikasi.']};
}
function validateDesign(d,p) {
  var issues=[], warnings=[], overlap=0;
  var requestedFeatures=[];
  if(p.garden)requestedFeatures.push('Taman depan');
  if(p.koi)requestedFeatures.push('Kolam ikan');
  if(p.motorcycles>0)requestedFeatures.push('Parkir motor');
  var featureLabels=(d.siteFeatures||[]).map(function(f){return f.label;});
  requestedFeatures.forEach(function(label){
    var found=label==='Kolam ikan'?featureLabels.indexOf('Kolam ikan')>=0:featureLabels.indexOf(label)>=0;
    if(!found)warnings.push(label+' diminta tetapi belum berhasil ditempatkan pada tapak. Mesin tidak menganggapnya tersedia.');
  });
  (d.siteFeatures||[]).forEach(function(f){
    if(f.x<-.001||f.y<-.001||f.x+f.w>p.plotW+.001||f.y+f.h>p.plotH+.001)issues.push(f.label+' berada di luar batas lahan.');
    if(intersects(f,d.building))issues.push(f.label+' bertumpang tindih dengan bangunan.');
    if(d.carport&&intersects(f,d.carport))issues.push(f.label+' bertumpang tindih dengan carport.');
  });
  if(d.missing.length) issues.push('Ruang belum tertampung: '+d.missing.join(', ')+'.');
  if(d.building.x<0||d.building.y<0||d.building.x+d.building.w>p.plotW+0.01||d.building.y+d.building.h>p.plotH+0.01) issues.push('Bangunan melewati batas lahan.');
  if(d.carport&&(d.carport.x<0||d.carport.y<0||d.carport.x+d.carport.w>p.plotW||d.carport.y+d.carport.h>p.plotH)) issues.push('Carport melewati batas lahan.');
  if(d.carport&&intersects(d.carport,d.building)) issues.push('Carport bertabrakan dengan tapak bangunan.');
  d.rooms.forEach(function(r){if(r.x<d.building.x-0.01||r.y<d.building.y-0.01||r.x+r.w>d.building.x+d.building.w+0.01||r.y+r.h>d.building.y+d.building.h+0.01)issues.push(r.name+' berada di luar tapak bangunan.');});
  for(var i=0;i<d.rooms.length;i++) for(var j=i+1;j<d.rooms.length;j++) if(intersects(d.rooms[i],d.rooms[j])) overlap++;
  if(overlap) issues.push('Terdapat '+overlap+' benturan antar-ruang.');
  if(d.building.area>d.plot.w*d.plot.h*0.75) warnings.push('Tapak bangunan memakai lebih dari 75% lahan; periksa KDB/ketentuan setempat.');
  if(d.openArea<d.plot.w*d.plot.h*0.25) warnings.push('Ruang terbuka tersisa terbatas.');
  var habitable=d.rooms.filter(function(r){return r.kind==='bed'||r.kind==='living'||r.kind==='kitchen';});
  habitable.forEach(function(r){if(!r.windowSide)warnings.push(r.name+' tidak menyentuh sisi luar; perlu void/halaman dalam atau ventilasi mekanis yang dirancang.');});
  d.rooms.filter(function(r){return r.kind==='bath'||r.kind==='laundry';}).forEach(function(r){if(!r.windowSide)warnings.push(r.name+' tidak memiliki sisi luar; perlu shaft/void atau exhaust yang dirancang.');});
  d.circulation=analyzeCirculation(d);
  if(!d.circulation.connectedFromLiving) warnings.push('Akses dari zona keluarga belum tersambung ke: '+d.circulation.unreachable.join(', ')+'. Perlu koridor/pintu yang dirancang ulang.');
  if(d.circulation.privacyConflicts.length) warnings.push('Periksa privasi: '+d.circulation.privacyConflicts.join('; ')+'.');
  d.metrics={roomCount:d.rooms.length,roomArea:d.rooms.reduce(function(s,r){return s+r.w*r.h;},0),buildingArea:d.building.area,openArea:d.openArea,overlaps:overlap,missing:d.missing.length,connectedFromLiving:d.circulation.connectedFromLiving,unreachable:d.circulation.unreachable.length,adjacencies:d.circulation.edgeCount};
  d.issues=issues;d.warnings=warnings;
  d.score=Math.max(0,100-issues.length*35-warnings.length*5-Math.max(0,d.building.area/(p.plotW*p.plotH)-0.55)*25);
  d.status=issues.length?'Perlu perbaikan':(warnings.length?'Perlu pemeriksaan':'Lolos pemeriksaan geometri awal');
  return d;
}
function sunAdvice(p,d) {
  var n=['Utara','Timur','Selatan','Barat'][Math.round(p.north/90)%4];
  var eastWest=d.rooms.filter(function(r){return r.exteriorSides.some(function(side){var angle=({depan:p.north,kanan:(p.north+90)%360,belakang:(p.north+180)%360,kiri:(p.north+270)%360})[side];return angle===90||angle===270;});});
  var advice='Arah utara denah menghadap '+n+'. Sisi timur/barat yang menerima panas perlu dipertimbangkan untuk bukaan lebih terkendali, kisi/secondary skin, dan peneduh luar.';
  if(eastWest.length)advice+=' Ruang yang bersinggungan dengan sisi timur/barat: '+eastWest.map(function(r){return r.name;}).join(', ')+'.';
  return advice+' Mesin belum mengetahui lokasi persis, lintasan matahari, arah angin aktual, bangunan tetangga, atau bayangan pohon; ini bukan simulasi iklim lokasi.';
}
function materialTakeoff(d,p) {
  var a=d.building.area, perimeter=2*(d.building.w+d.building.h), grossOuter=perimeter*p.wallH;
  var outerOpenings=Math.min(grossOuter,d.rooms.length*0.8*2.0 + p.bedrooms*1.5*1.2);
  var netOuter=Math.max(0,grossOuter-outerOpenings);
  var sharedLength=0;
  for(var i=0;i<d.rooms.length;i++)for(var j=i+1;j<d.rooms.length;j++){
    var xTouch=Math.abs(d.rooms[i].x+d.rooms[i].w-d.rooms[j].x)<0.02||Math.abs(d.rooms[j].x+d.rooms[j].w-d.rooms[i].x)<0.02;
    var yOverlap=Math.max(0,Math.min(d.rooms[i].y+d.rooms[i].h,d.rooms[j].y+d.rooms[j].h)-Math.max(d.rooms[i].y,d.rooms[j].y));
    var yTouch=Math.abs(d.rooms[i].y+d.rooms[i].h-d.rooms[j].y)<0.02||Math.abs(d.rooms[j].y+d.rooms[j].h-d.rooms[i].y)<0.02;
    var xOverlap=Math.max(0,Math.min(d.rooms[i].x+d.rooms[i].w,d.rooms[j].x+d.rooms[j].w)-Math.max(d.rooms[i].x,d.rooms[j].x));
    if(xTouch)sharedLength+=yOverlap;
    if(yTouch)sharedLength+=xOverlap;
  }
  var partitionGross=sharedLength*p.wallH;
  var floor=a*p.floors, roof=a*1.12;
  var wallUnits=p.wallType==='hebel'?{name:'Bata ringan AAC',unit:'m³',factor:0.1}:{name:'Bata merah',unit:'buah',factor:70};
  var rows=[
    {name:'Penutup lantai keramik',unit:'m²',base:floor,rate:null,formula:'Luas tapak bangunan × jumlah lantai; belum dikurangi area tertutup/perabot'},
    {name:wallUnits.name+' — dinding luar',unit:wallUnits.unit,base:netOuter*wallUnits.factor,rate:null,formula:'Keliling bangunan × tinggi dinding, dikurangi asumsi bukaan awal'},
    {name:wallUnits.name+' — partisi dalam',unit:wallUnits.unit,base:partitionGross*wallUnits.factor,rate:null,formula:'Panjang sisi ruang yang saling berbatasan × tinggi dinding; bukaan pintu partisi belum dikurangi'},
    {name:'Plester + acian dinding luar (dua sisi)',unit:'m²',base:netOuter*2,rate:null,formula:'Luas dinding luar bersih × 2 sisi; asumsi bukaan awal'},
    {name:'Plester + acian partisi (dua sisi)',unit:'m²',base:partitionGross*2,rate:null,formula:'Luas partisi dalam × 2 sisi; belum dikurangi pintu'},
    {name:'Pengecatan dinding luar (dua sisi)',unit:'m²',base:netOuter*2,rate:null,formula:'Luas dinding luar bersih × 2 sisi'},
    {name:'Pengecatan partisi (dua sisi)',unit:'m²',base:partitionGross*2,rate:null,formula:'Luas partisi dalam × 2 sisi'},
    {name:'Penutup atap',unit:'m²',base:roof,rate:null,formula:'Luas tapak × faktor awal 1,12; perlu bentuk, overstek, dan kemiringan atap'},
    {name:'Plafon',unit:'m²',base:floor,rate:null,formula:'Luas tapak sebagai pendekatan awal'}
  ];
  rows.forEach(function(r){r.reserve=p.reserve;r.purchase=r.base*(1+p.reserve/100);r.subtotal=null;});
  return {rows:rows,assumptions:['Perhitungan ini adalah estimasi konseptual dari geometri denah, bukan quantity takeoff gambar kerja final.','Panjang partisi dihitung dari sisi ruang yang berbatasan; bukaan pintu partisi belum dikurangi.','Bukaan pintu/jendela dinding luar memakai asumsi awal; perlu ukuran aktual.','Pondasi, besi tulangan, begel, sloof, kolom, balok, beton struktural, dan bekisting belum dihitung karena memerlukan data tanah dan desain struktur yang disahkan.','Instalasi listrik, plumbing, septic tank, drainase, upah, dan harga pasar belum dimasukkan.']};
}
function svgFor(d) {
  var W=d.plot.w,H=d.plot.h,scale=420/Math.max(W,H),pad=26,sw=W*scale,sh=H*scale;
  var out=['<svg viewBox="0 0 '+(sw+pad*2)+' '+(sh+pad*2)+'" role="img" aria-label="Denah konsep '+escapeHtml(d.title)+'">'];
  out.push('<rect x="'+pad+'" y="'+pad+'" width="'+sw+'" height="'+sh+'" fill="#f5f4ee" stroke="#293b30" stroke-width="2"/>');
  out.push('<text x="'+(pad+5)+'" y="17" font-size="10" fill="#263b2b">UTARA ↑ (orientasi perlu dikonfirmasi)</text>');
  (d.siteFeatures||[]).forEach(function(f){
    var fx=pad+f.x*scale,fy=pad+f.y*scale,fw=f.w*scale,fh=f.h*scale;
    if(f.type==='garden')out.push('<rect x="'+fx+'" y="'+fy+'" width="'+fw+'" height="'+fh+'" rx="4" fill="#d9e8d0" stroke="#66845b" stroke-dasharray="3 2"/>');
    else if(f.type==='walkway')out.push('<rect x="'+fx+'" y="'+fy+'" width="'+fw+'" height="'+fh+'" fill="#d7d3c9" stroke="#9c978a"/>');
    else if(f.type==='pond')out.push('<rect x="'+fx+'" y="'+fy+'" width="'+fw+'" height="'+fh+'" rx="5" fill="#8ec8dc" stroke="#277da1" stroke-width="1.5"/><text x="'+(fx+fw/2)+'" y="'+(fy+fh/2)+'" font-size="7" text-anchor="middle" fill="#164d63">KOLAM</text>');
    else if(f.type==='tree')out.push('<circle cx="'+(fx+fw/2)+'" cy="'+(fy+fh/2)+'" r="'+(Math.min(fw,fh)/2)+'" fill="#6d9b63" stroke="#365d3c"/><circle cx="'+(fx+fw/2)+'" cy="'+(fy+fh/2)+'" r="'+(Math.min(fw,fh)/5)+'" fill="#8b6a45"/>');
    else if(f.type==='motorcycle')out.push('<rect x="'+fx+'" y="'+fy+'" width="'+fw+'" height="'+fh+'" rx="4" fill="#d6dce1" stroke="#52616c"/><text x="'+(fx+fw/2)+'" y="'+(fy+fh/2)+'" font-size="6" text-anchor="middle" fill="#263b4b">MOTOR</text>');
  });
  out.push('<rect x="'+(pad+d.building.x*scale)+'" y="'+(pad+d.building.y*scale)+'" width="'+(d.building.w*scale)+'" height="'+(d.building.h*scale)+'" fill="#e7e4d8" stroke="#263b2b" stroke-width="3"/>');
  d.rooms.forEach(function(r){
    var x=pad+r.x*scale,y=pad+r.y*scale,w=r.w*scale,h=r.h*scale;
    out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+(r.zone==='privat'?'#e6e9f0':r.zone==='servis'?'#f2e6d9':'#e4eee4')+'" stroke="#44544a" stroke-width="1.5"/>');
    out.push('<text x="'+(x+w/2)+'" y="'+(y+h/2-2)+'" font-size="'+clamp(Math.min(w,h)*0.12,7,11)+'" text-anchor="middle" fill="#202820">'+escapeHtml(r.name)+'</text>');
    out.push('<text x="'+(x+w/2)+'" y="'+(y+h/2+9)+'" font-size="7" text-anchor="middle" fill="#48534b">'+fmt(r.w,1)+'×'+fmt(r.h,1)+' m</text>');
    var doorW=Math.min(0.85,Math.max(0.65,Math.min(r.w,r.h)*0.35))*scale;
    if(r.doorSide&&r.doorPosition!=null){
      var dc=(r.doorPosition-(r.doorSide==='kiri'||r.doorSide==='kanan'?r.y:r.x))*scale;
      var dx=x,dy=y;
      if(r.doorSide==='kiri'||r.doorSide==='kanan'){
        dx=r.doorSide==='kiri'?x:x+w;dy=y+dc;
        out.push('<path d="M '+dx+' '+(dy-doorW/2)+' L '+dx+' '+(dy+doorW/2)+'" stroke="#f5f4ee" stroke-width="4"/>');
        out.push('<path d="M '+dx+' '+(dy-doorW/2)+' L '+(dx+(r.doorSide==='kiri'?doorW:-doorW))+' '+(dy-doorW/2)+'" stroke="#725b42" stroke-width="1.5" fill="none"/>');
        out.push('<path d="M '+(dx+(r.doorSide==='kiri'?doorW:-doorW))+' '+(dy-doorW/2)+' A '+doorW+' '+doorW+' 0 0 '+(r.doorSide==='kiri'?1:0)+' '+dx+' '+(dy+doorW/2)+'" stroke="#9a8062" stroke-width="1" fill="none"/>');
      }else{
        dx=x+dc;dy=r.doorSide==='depan'?y:y+h;
        out.push('<path d="M '+(dx-doorW/2)+' '+dy+' L '+(dx+doorW/2)+' '+dy+'" stroke="#f5f4ee" stroke-width="4"/>');
        out.push('<path d="M '+(dx-doorW/2)+' '+dy+' L '+(dx-doorW/2)+' '+(dy+(r.doorSide==='depan'?doorW:-doorW))+'" stroke="#725b42" stroke-width="1.5" fill="none"/>');
        out.push('<path d="M '+(dx-doorW/2)+' '+(dy+(r.doorSide==='depan'?doorW:-doorW))+' A '+doorW+' '+doorW+' 0 0 '+(r.doorSide==='depan'?0:1)+' '+(dx+doorW/2)+' '+dy+'" stroke="#9a8062" stroke-width="1" fill="none"/>');
      }
    }
    if(r.windowSideName){
      var wx=x+w/2,wy=y+h/2,ww=Math.min(1.2,Math.max(.7,r.w*.45))*scale;
      if(r.windowSideName==='depan'||r.windowSideName==='belakang'){wy=r.windowSideName==='depan'?y:y+h;out.push('<path d="M '+(wx-ww/2)+' '+wy+' L '+(wx+ww/2)+' '+wy+'" stroke="#277da1" stroke-width="4"/>');}
      else{wx=r.windowSideName==='kiri'?x:x+w;var wh=Math.min(1.2,Math.max(.7,r.h*.45))*scale;out.push('<path d="M '+wx+' '+(wy-wh/2)+' L '+wx+' '+(wy+wh/2)+'" stroke="#277da1" stroke-width="4"/>');}
    }
    (r.furniture||[]).forEach(function(f){
      var fx=pad+f.x*scale,fy=pad+f.y*scale,fw=f.w*scale,fh=f.h*scale;
      out.push('<rect x="'+fx+'" y="'+fy+'" width="'+fw+'" height="'+fh+'" rx="2" fill="'+(f.type==='bed'?'#b9c9df':f.type==='sofa'?'#b9d7c0':f.type==='pond'?'#8ec8dc':'#d6d0c2')+'" stroke="#68736d" stroke-width=".8"/>');
    });
  });
  if(d.carport){out.push('<rect x="'+(pad+d.carport.x*scale)+'" y="'+(pad+d.carport.y*scale)+'" width="'+(d.carport.w*scale)+'" height="'+(d.carport.h*scale)+'" fill="#dce4e8" stroke="#456"/>');out.push('<text x="'+(pad+(d.carport.x+d.carport.w/2)*scale)+'" y="'+(pad+(d.carport.y+d.carport.h/2)*scale)+'" font-size="9" text-anchor="middle" fill="#243b4b">CARPORT</text>');}
  out.push('<text x="'+(pad+sw/2)+'" y="'+(pad+sh+15)+'" font-size="9" text-anchor="middle" fill="#333">Lebar '+W+' m</text>');
  out.push('<text x="9" y="'+(pad+sh/2)+'" font-size="9" fill="#333" transform="rotate(-90 9 '+(pad+sh/2)+')">Panjang '+H+' m</text>');
  out.push('</svg>');return out.join('');
}
function renderDesigns() {
  var host=$('tkde-results');if(!host)return;
  if(!state.designs.length){host.innerHTML='<p class="tkde-muted">Isi kebutuhan lalu tekan “Hasilkan alternatif desain”.</p>';return;}
  host.innerHTML=state.designs.map(function(d,i){
    return '<article class="tkde-design '+(state.selected===d.id?'chosen':'')+'"><div class="tkde-design-head"><div><strong>'+escapeHtml(d.title)+'</strong><small>'+escapeHtml(d.goal)+'</small></div><span class="tkde-status">'+escapeHtml(d.status)+'</span></div><p class="tkde-muted"><b>Karakter:</b> '+escapeHtml(d.concept.focus)+'</p><div class="tkde-drawing">'+svgFor(d)+'</div><p class="tkde-muted"><b>Kelebihan:</b> '+escapeHtml(d.concept.advantages)+'<br><b>Hal yang perlu diperhatikan:</b> '+escapeHtml(d.concept.tradeoffs)+'</p><div class="tkde-metrics"><span><b>'+fmt(d.building.area,1)+' m²</b><small>Tapak bangunan</small></span><span><b>'+fmt(d.openArea,1)+' m²</b><small>Sisa lahan bruto</small></span><span><b>'+d.score+'/100</b><small>Skor geometri awal</small></span></div><p class="tkde-muted">'+escapeHtml(d.warnings.concat(d.issues).slice(0,3).join(' ' )||'Tidak ditemukan benturan geometri pada pemeriksaan awal.')+'</p><button type="button" class="tkde-select" data-select="'+d.id+'">'+(state.selected===d.id?'Desain dipilih':'Pilih alternatif ini')+'</button></article>';
  }).join('');
  host.querySelectorAll('[data-select]').forEach(function(btn){btn.addEventListener('click',function(){state.selected=btn.getAttribute('data-select');renderDesigns();renderDetails();});});
}
function renderDetails() {
  var host=$('tkde-detail'),d=state.designs.find(function(x){return x.id===state.selected;});
  if(!host)return;
  if(!d){host.innerHTML='<p class="tkde-muted">Pilih salah satu alternatif untuk melihat analisis dan estimasi material.</p>';return;}
  var p=state.lastInput,mt=materialTakeoff(d,p);
  var ranked=state.designs.slice().sort(function(a,b){return b.score-a.score;}),recommended=ranked[0];
  host.innerHTML='<h3>Analisis '+escapeHtml(d.title)+'</h3><p>'+escapeHtml(d.concept.focus)+'</p><p><b>Kelebihan:</b> '+escapeHtml(d.concept.advantages)+'</p><p><b>Trade-off:</b> '+escapeHtml(d.concept.tradeoffs)+'</p>'+(recommended?'<p class="tkde-muted"><b>Rekomendasi mesin:</b> '+escapeHtml(recommended.title)+' berdasarkan skor geometri awal '+recommended.score+'/100. Ini bukan penilaian kelayakan; sirkulasi, bukaan, aturan daerah, struktur, dan kondisi tapak tetap harus diperiksa.</p>':'')+'<p>'+escapeHtml(sunAdvice(p,d))+'</p><h4>Pemeriksaan geometri</h4><ul><li>Luas tanah: '+fmt(p.plotW*p.plotH,1)+' m²</li><li>Luas tapak bangunan: '+fmt(d.building.area,1)+' m²</li><li>Ruang terbuka bruto: '+fmt(d.openArea,1)+' m²</li><li>Jumlah ruang yang tertampung: '+d.rooms.length+'</li><li>Status: '+escapeHtml(d.status)+'</li></ul><h4>Perabot dan area luar</h4><p class="tkde-muted">Denah menampilkan perkiraan posisi perabot utama sebagai uji ruang, bukan ukuran produk final. Area luar: '+(d.siteFeatures||[]).map(function(f){return escapeHtml(f.label);}).filter(function(v,i,a){return a.indexOf(v)===i;}).join(', ')+'</p><h4>Sirkulasi dan privasi ruang</h4><p>'+ (d.circulation.connectedFromLiving?'Jaringan ruang terhubung dari zona keluarga pada pemeriksaan sisi berbatasan.':'Belum semua ruang terhubung dari zona keluarga.') +'</p><p class="tkde-muted">Sisi berbatasan minimal 0,85 m dipakai sebagai kandidat hubungan pintu, bukan bukti pintu benar-benar dapat dipasang. Kandidat hubungan: '+d.circulation.edges.map(function(e){return escapeHtml(e.from)+' ↔ '+escapeHtml(e.to)+' ('+fmt(e.sharedWall,2)+' m)';}).join('; ')+'</p>'+(d.circulation.unreachable.length?'<p class="tkde-muted">Belum terjangkau: '+d.circulation.unreachable.map(escapeHtml).join(', ')+'</p>':'')+(d.circulation.privacyConflicts.length?'<p class="tkde-muted">Catatan privasi: '+d.circulation.privacyConflicts.map(escapeHtml).join('; ')+'</p>':'')+'<h4>Target bukaan cahaya dan ventilasi per ruang</h4><p class="tkde-muted">Acuan awal: <a href="https://pkp.go.id/s3/website-perumahan/prod-storage/p2p-jawa-ii/produk/buku-saku-rumah-layak-huni/01k0tn7dqg4j9h42qs0qrxf1sp.pdf" target="_blank" rel="noopener">Panduan Rumah Layak Huni Kementerian PKP</a> (pencahayaan 10%, penghawaan 5%) dan <a href="https://dpkp.palangkaraya.go.id/wp-content/uploads/sites/51/2021/06/SNI-03-6572-2001.pdf" target="_blank" rel="noopener">SNI 03-6572-2001</a> untuk prinsip ventilasi alami. Periksa edisi standar yang berlaku dan ketentuan daerah sebelum desain final. Angka berikut adalah target awal, bukan bukti kinerja.</p><div class="tkde-table-wrap"><table><thead><tr><th>Ruang</th><th>Luas lantai</th><th>Target bukaan cahaya (10%)</th><th>Target ventilasi (5%)</th><th>Akses sisi luar</th></tr></thead><tbody>'+d.rooms.map(function(r){return '<tr><td>'+escapeHtml(r.name)+'</td><td>'+fmt(r.floorArea,2)+' m²</td><td>'+fmt(r.daylightOpeningTarget,2)+' m²</td><td>'+fmt(r.ventilationOpeningTarget,2)+' m²</td><td>'+ (r.windowSide?escapeHtml(r.exteriorSides.join(', ')):'Tidak langsung')+'</td></tr>';}).join('')+'</tbody></table></div><p class="tkde-muted">Ketersediaan sisi luar tidak otomatis menjamin ventilasi silang. Posisi pintu, jendela yang dapat dibuka, arah angin, ukuran halaman/void, dan penghalang harus dirancang.</p><h4>Estimasi awal material</h4><div class="tkde-table-wrap"><table><thead><tr><th>Material</th><th>Dasar</th><th>Cadangan</th><th>Total</th><th>Harga satuan Rp</th><th>Subtotal</th></tr></thead><tbody>'+mt.rows.map(function(r,i){return '<tr><td>'+escapeHtml(r.name)+'<small>'+escapeHtml(r.formula)+'</small></td><td>'+fmt(r.base,2)+' '+r.unit+'</td><td>'+p.reserve+'%</td><td>'+fmt(r.purchase,2)+' '+r.unit+'</td><td><input type="number" min="0" step="any" placeholder="Isi harga" data-rate="'+i+'" aria-label="Harga '+escapeHtml(r.name)+'"></td><td id="tkde-sub-'+i+'">—</td></tr>';}).join('')+'</tbody></table></div><div class="tkde-cost-box"><h4>Estimasi jasa tenaga kerja</h4><p class="tkde-muted">Masukkan hari kerja dan upah berdasarkan harga tukang setempat atau penawaran mandor.</p><div class="tkde-labor-grid"><label>Hari tukang<input id="tkde-mason-days" type="number" min="0" step=".5" value="0"></label><label>Upah tukang / hari (Rp)<input id="tkde-mason-rate" type="number" min="0" step="1000" value="0"></label><label>Hari pekerja<input id="tkde-helper-days" type="number" min="0" step=".5" value="0"></label><label>Upah pekerja / hari (Rp)<input id="tkde-helper-rate" type="number" min="0" step="1000" value="0"></label></div><div class="tkde-cost-total" id="tkde-cost-total">Isi harga material dan upah untuk menghitung estimasi biaya.</div></div><h4>Tahapan konstruksi berikutnya</h4><ol><li>Persiapan dan pengukuran tapak — volume pekerjaan perlu data kondisi lahan.</li><li>Galian dan pondasi — menunggu tipe pondasi, data tanah, dan gambar struktur.</li><li>Sloof, kolom, balok dan struktur — menunggu perhitungan insinyur struktur.</li><li>Dinding, lantai, atap, plafon dan finishing — estimasi konseptual material di atas.</li><li>Listrik, air, sanitasi dan drainase — perlu gambar instalasi dan spesifikasi.</li></ol><h4>Batas perhitungan</h4><ul>'+mt.assumptions.map(function(x){return '<li>'+escapeHtml(x)+'</li>';}).join('')+'</ul><button type="button" class="tkde-export" id="tkde-export">Unduh data desain + estimasi (JSON)</button>';
  function updateCosts(){var materialTotal=0,hasMaterial=false;mt.rows.forEach(function(r,i){var input=host.querySelector('[data-rate="'+i+'"]'),rate=input&&input.value!==''?Number(input.value):NaN,cell=$('tkde-sub-'+i);if(Number.isFinite(rate)&&rate>=0){var sub=rate*r.purchase;materialTotal+=sub;hasMaterial=true;cell.textContent=money(sub);}else cell.textContent='—';});var md=Number($('tkde-mason-days').value)||0,mr=Number($('tkde-mason-rate').value)||0,hd=Number($('tkde-helper-days').value)||0,hr=Number($('tkde-helper-rate').value)||0,labor=md*mr+hd*hr;var complete=mt.rows.every(function(r,i){var el=host.querySelector('[data-rate="'+i+'"]');return el&&el.value!==''&&Number.isFinite(Number(el.value))&&Number(el.value)>=0;});$('tkde-cost-total').textContent='Material: '+(hasMaterial?money(materialTotal):'belum dihitung')+' · Jasa: '+(labor?money(labor):'belum dihitung')+' · Total terisi: '+(hasMaterial||labor?money(materialTotal+labor):'—')+(complete?'':' · Harga material belum lengkap');}
  host.querySelectorAll('[data-rate],#tkde-mason-days,#tkde-mason-rate,#tkde-helper-days,#tkde-helper-rate').forEach(function(el){el.addEventListener('input',updateCosts);});
  updateCosts();
  $('tkde-export').addEventListener('click',function(){var blob=new Blob([JSON.stringify({version:VERSION,design:d,input:p,materialEstimate:mt},null,2)],{type:'application/json'});var url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='tukangkit-'+d.id+'-estimasi.json';a.click();setTimeout(function(){URL.revokeObjectURL(url);},1000);});
}
function generate() {
  var p=parseInput(),errors=validateInput(p),status=$('tkde-status');
  if(errors.length){status.textContent=errors.join(' ');return;}
  state.lastInput=p;state.designs=[
    validateDesign(generateOne(p,0,'Alternatif A · Efisiensi','Prioritas luas efektif dan jalur ruang ringkas.'),p),
    validateDesign(generateOne(p,1,'Alternatif B · Kenyamanan','Prioritas ruang keluarga dan kamar yang lebih proporsional.'),p),
    validateDesign(generateOne(p,2,'Alternatif C · Halaman','Prioritas ruang terbuka dan pemisahan zona servis.'),p)
  ];
  state.selected=state.designs.slice().sort(function(a,b){return b.score-a.score;})[0].id;
  renderDesigns();renderDetails();
  status.textContent='Tiga alternatif konsep telah dihitung. Periksa status, peringatan, dan asumsi sebelum memilih.';
}
function mount() { return; /* legacy automatic layout builder retired: use Sketch-to-Plan. */
  var section=$('arsitek');if(!section||$('tkde-root'))return;
  var root=document.createElement('div');root.id='tkde-root';root.innerHTML='<div class="tkde-intro"><h3>Mesin Desain Otomatis · Tahap Awal</h3><p>Mesin lokal untuk menyusun alternatif tata ruang, memeriksa geometri dasar, dan menyiapkan estimasi material konseptual. Bukan gambar kerja siap bangun.</p></div><div class="tkde-panel"><h3>Data lahan dan kebutuhan</h3><div class="tkde-grid"><label>Lebar tanah (m)<input id="tkde-w" type="number" value="10" min="5" max="40" step=".1"></label><label>Panjang tanah (m)<input id="tkde-h" type="number" value="15" min="6" max="60" step=".1"></label><label>Arah utara pada denah<select id="tkde-north"><option value="0">Atas denah</option><option value="90">Kanan denah</option><option value="180">Bawah denah</option><option value="270">Kiri denah</option></select></label><label>Jumlah lantai<select id="tkde-floor"><option value="1">1 lantai</option><option value="2" disabled>2 lantai (belum tersedia)</option></select></label><label>Kamar tidur<input id="tkde-bed" type="number" min="1" max="8" value="3"></label><label>Kamar mandi<input id="tkde-bath" type="number" min="1" max="6" value="2"></label><label>Jumlah penghuni<input id="tkde-people" type="number" min="1" max="20" value="4"></label><label>Tinggi dinding (m)<input id="tkde-wallh" type="number" min="2.4" max="5" step=".1" value="3"></label><label>Jenis dinding<select id="tkde-wall"><option value="hebel">Bata ringan / hebel</option><option value="red">Bata merah</option></select></label><label>Ukuran keramik (cm)<input id="tkde-tile" type="number" min="20" max="120" value="60"></label><label>Cadangan material (%)<input id="tkde-reserve" type="number" min="0" max="20" value="7"></label><label>Parkir motor<input id="tkde-moto" type="number" min="0" max="6" value="2"></label></div><div class="tkde-checks"><label><input id="tkde-car" type="checkbox" checked> Carport 1 mobil</label><label><input id="tkde-garden" type="checkbox" checked> Taman</label><label><input id="tkde-koi" type="checkbox" checked> Kolam ikan</label><label><input id="tkde-laundry" type="checkbox" checked> Area cuci / jemur</label></div><button id="tkde-generate" class="tkde-primary" type="button">Hasilkan alternatif desain</button><p id="tkde-status" class="tkde-muted" aria-live="polite">Siap menghitung alternatif awal.</p></div><div class="tkde-panel"><h3>Alternatif desain</h3><div id="tkde-results"></div></div><div class="tkde-panel" id="tkde-detail"><p class="tkde-muted">Pilih salah satu alternatif untuk melihat rincian.</p></div>';
  section.appendChild(root);
  $('tkde-generate').addEventListener('click',generate);
  renderDesigns();
}
function addStyles(){
 var style=document.createElement('style');style.textContent='#tkde-root{margin:16px 0;color:var(--ink)}#tkde-root .tkde-intro,#tkde-root .tkde-panel{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:14px;margin:12px 0}#tkde-root h3{font-size:20px;margin:0 0 8px;color:var(--blue)}#tkde-root h4{margin:14px 0 6px;font-size:15px}#tkde-root p{margin:7px 0}#tkde-root .tkde-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#tkde-root label{display:block;font-size:12px;font-weight:700}#tkde-root input:not([type=checkbox]),#tkde-root select{display:block;width:100%;min-width:0;margin-top:4px;padding:9px;border:1px solid var(--line);border-radius:7px;background:var(--bg);color:var(--ink);font:inherit}#tkde-root .tkde-checks{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:12px 0}#tkde-root .tkde-checks label{padding:8px;background:var(--bg);border-radius:7px}#tkde-root .tkde-primary,#tkde-root .tkde-select,#tkde-root .tkde-export{width:100%;margin:8px 0;background:var(--blue);color:var(--onblue);border:1px solid var(--blue);border-radius:8px;padding:11px;font-weight:700}#tkde-root .tkde-muted{font-size:12px;color:var(--mute);line-height:1.5}#tkde-root .tkde-design{border:1px solid var(--line);border-radius:10px;padding:10px;margin:10px 0;background:var(--bg)}#tkde-root .tkde-design.chosen{border:2px solid var(--blue)}#tkde-root .tkde-design-head{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}#tkde-root .tkde-design-head strong,#tkde-root .tkde-design-head small{display:block}#tkde-root .tkde-design-head small{font-size:11px;color:var(--mute)}#tkde-root .tkde-status{font-size:10px;border:1px solid var(--line);border-radius:6px;padding:4px}#tkde-root .tkde-drawing{max-width:420px;margin:10px auto;background:#f5f4ee;border:1px solid var(--line);border-radius:8px;overflow:hidden}#tkde-root .tkde-drawing svg{display:block;width:100%;height:auto}#tkde-root .tkde-metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}#tkde-root .tkde-metrics span{background:var(--surface);border-radius:7px;padding:7px;min-width:0}#tkde-root .tkde-metrics b,#tkde-root .tkde-metrics small{display:block}#tkde-root .tkde-metrics b{font-size:13px}#tkde-root .tkde-metrics small{font-size:10px;color:var(--mute)}#tkde-root .tkde-table-wrap{overflow:auto}#tkde-root .tkde-cost-box{border:1px solid var(--line);border-radius:9px;padding:10px;margin:10px 0;background:var(--bg)}#tkde-root .tkde-labor-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#tkde-root .tkde-cost-total{font-weight:800;color:var(--blue);padding:10px 0}#tkde-root .tkde-cost-box input{min-width:0}#tkde-root table{width:100%;min-width:620px;border-collapse:collapse;font-size:12px}#tkde-root th,#tkde-root td{border-bottom:1px solid var(--line);padding:7px;text-align:left;vertical-align:top}#tkde-root td small{display:block;color:var(--mute);max-width:180px}#tkde-root td input{min-width:90px!important}#tkde-root ul{padding-left:20px;font-size:12px;line-height:1.5}#tkde-root button:focus-visible,#tkde-root input:focus-visible,#tkde-root select:focus-visible{outline:3px solid var(--org);outline-offset:2px}@media(max-width:380px){#tkde-root .tkde-grid{grid-template-columns:1fr}#tkde-root .tkde-metrics{grid-template-columns:1fr 1fr}}';
 document.head.appendChild(style);
}
window.TukangKitDesignEngine={version:VERSION,generate:function(input){var p=Object.assign({},defaults,input||{});var d=generateOne(p,0,'Rancangan utama','Satu rancangan utama yang harus lolos pemeriksaan geometri sebelum ditinjau lebih lanjut.');return [validateDesign(d,p)];},materialTakeoff:materialTakeoff,validateDesign:validateDesign};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){addStyles();mount();});else{addStyles();mount();}
})();