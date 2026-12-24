(function(){
'use strict';
function num(v){var n=Number(v);return Number.isFinite(n)?n:0;}
function profile(name){return window.TukangKitRoomStandards?window.TukangKitRoomStandards.get(name):{area:6,minW:1.8,minH:2,aspect:1,zone:'private',kind:String(name).trim()};}
function normalizeName(name){return window.TukangKitRoomStandards?window.TukangKitRoomStandards.normalizeName(name):String(name).trim();}
function isInstructionOrPlotToken(part){var s=String(part||'').toLowerCase().replace(/[×]/g,'x').trim();if(!s)return true;if(/^(lahan|tanah|plot|ukuran lahan|luas lahan)\b/.test(s))return true;if(/\b\d+(?:[.,]\d+)?\s*x\s*\d+(?:[.,]\d+)?\s*(?:m|meter)?\b/.test(s)&&/\b(lahan|tanah|plot|ukuran|meter)\b/.test(s))return true;if(/^(susun|atur|tata|zonasi|publik|privat|pribadi|servis|service|rekomendasi|sesuai|depan|tengah|belakang|buatkan|buat|tolong|otomatis)\b/.test(s))return true;if(/\b(zonasi|sesuai rekomendasi|di depan|di tengah|di belakang|publik di|privat di|area servis)\b/.test(s))return true;return false;}
function parseRequirements(value){
 var parts=String(value||'').split(/[\n,;]+/).map(function(x){return x.trim();}).filter(Boolean),out=[];
 parts.forEach(function(part){if(isInstructionOrPlotToken(part))return;var m=part.match(/^(\d+)\s+(.+)$/),count=m?Math.max(1,Math.min(12,Number(m[1]))):1,name=normalizeName(m?m[2]:part);if(isInstructionOrPlotToken(name))return;for(var i=0;i<count;i++)out.push({name:name+(count>1?' '+(i+1):''),kind:name});});
 return out;
}
function intersects(a,b){return a.x<b.x+b.w-.001&&a.x+a.w>b.x+.001&&a.y<b.y+b.h-.001&&a.y+a.h>b.y+.001;}
function contains(a,b){return b.x>=a.x-.001&&b.y>=a.y-.001&&b.x+b.w<=a.x+a.w+.001&&b.y+b.h<=a.y+a.h+.001;}
function splitFree(f,u){
 if(!intersects(f,u))return [f];var out=[];
 if(u.x>f.x+.001)out.push({x:f.x,y:f.y,w:u.x-f.x,h:f.h});
 if(u.x+u.w<f.x+f.w-.001)out.push({x:u.x+u.w,y:f.y,w:f.x+f.w-u.x-u.w,h:f.h});
 if(u.y>f.y+.001)out.push({x:f.x,y:f.y,w:f.w,h:u.y-f.y});
 if(u.y+u.h<f.y+f.h-.001)out.push({x:f.x,y:u.y+u.h,w:f.w,h:f.y+f.h-u.y-u.h});
 return out.filter(function(r){return r.w>.15&&r.h>.15;});
}
function related(a,b){
 var x=(a.kind+' '+b.kind).toLowerCase();
 return /dapur.*makan|makan.*dapur|keluarga.*tamu|tamu.*keluarga|mandi.*cuci|cuci.*mandi|keluarga.*makan|makan.*keluarga/.test(x);
}
function sharedEdge(a,b){
 var vertical=0,horizontal=0;
 if(Math.abs(a.x+a.w-b.x)<.015||Math.abs(b.x+b.w-a.x)<.015)vertical=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
 if(Math.abs(a.y+a.h-b.y)<.015||Math.abs(b.y+b.h-a.y)<.015)horizontal=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x));
 return Math.max(vertical,horizontal);
}
function pointSegmentDistance(p,a,b){var dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;if(!len)return Math.hypot(p.x-a.x,p.y-a.y);var t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/len));return Math.hypot(p.x-(a.x+t*dx),p.y-(a.y+t*dy));}
function segmentDistance(a,b,c,d){return Math.min(pointSegmentDistance(a,c,d),pointSegmentDistance(b,c,d),pointSegmentDistance(c,a,b),pointSegmentDistance(d,a,b));}
function polygonRectAllowed(poly,rect,setback,geometry){
 if(!geometry||!geometry.rectInside(poly,rect))return false;
 if(setback<=0)return true;
 var corners=[{x:rect.x,y:rect.y},{x:rect.x+rect.w,y:rect.y},{x:rect.x+rect.w,y:rect.y+rect.h},{x:rect.x,y:rect.y+rect.h}];
 for(var i=0;i<4;i++)for(var j=0;j<poly.length;j++)if(segmentDistance(corners[i],corners[(i+1)%4],poly[j],poly[(j+1)%poly.length])<setback-.001)return false;
 return true;
}
function pack(items,W,H,frontDepth,canPlace){
 var free=[{x:0,y:0,w:W,h:H}],placed=[],missing=[];
 var ordered=items.slice().sort(function(a,b){return b.targetArea-a.targetArea;});
 ordered.forEach(function(item){
  var best=null,bestScore=Infinity;
  [false,true].forEach(function(rot){
   var w=rot?item.baseH:item.baseW,h=rot?item.baseW:item.baseH;
   free.forEach(function(f){
    if(w>f.w+.001||h>f.h+.001)return;
    var candidate={x:f.x,y:f.y,w:w,h:h};
    if(canPlace&&!canPlace(candidate))return;
    if(placed.some(function(existing){return intersects(candidate,existing);}))return;
    var dw=f.w-w,dh=f.h-h,score=Math.min(dw,dh)*100+Math.max(dw,dh);
    var cx=f.x+w/2,cy=f.y+h/2;
    if(item.zone==='front')score+=Math.abs(cy-frontDepth/2)*5+Math.abs(cx-W/2)*.5;
    if(item.zone==='private')score+=Math.max(0,frontDepth+1-cy)*5;
    if(item.zone==='service')score+=Math.max(0,H-cy-1)*4;
    if(item.zone==='public')score+=Math.abs(cy-frontDepth-1)*2;
    placed.forEach(function(existing){
     var edge=sharedEdge(candidate,existing);
     if(edge>.001){score-=Math.min(edge,2.5)*(related(item,existing)?220:95);}
    });
    if(score<bestScore){bestScore=score;best={x:f.x,y:f.y,w:w,h:h,rotated:rot};}
   });
  });
  if(!best){missing.push(item.name);return;}
  var placedItem=Object.assign({},best,{id:'auto-room-'+(placed.length+1),name:item.name,kind:item.kind,zone:item.zone,generated:true,targetArea:item.targetArea});
  placed.push(placedItem);var next=[];free.forEach(function(f){next=next.concat(splitFree(f,placedItem));});
  free=next.filter(function(f,i,arr){return !arr.some(function(other,j){return i!==j&&contains(other,f);});});
 });
 return {placed:placed,missing:missing};
}
function generate(input){
 input=input||{};var plot=input.plot||{},W=num(plot.width||plot.w),H=num(plot.depth||plot.h),setback=Math.max(0,num(input.setback==null?.4:input.setback)),requirements=parseRequirements(input.requirements),errors=[],warnings=[],polygon=null,plotOffset={x:0,y:0},geometry=window.TukangKitPlotGeometry;
 if(Array.isArray(plot.polygon)){
  if(!geometry){errors.push('Mesin geometri lahan belum dimuat; bentuk lahan khusus belum dapat diproses dengan aman.');}
  else{var checked=geometry.validate(plot.polygon);if(!checked.ok)errors=errors.concat(checked.errors);else{plotOffset={x:checked.bounds.x,y:checked.bounds.y};W=checked.bounds.width;H=checked.bounds.depth;polygon=checked.polygon.map(function(p){return {x:p.x-plotOffset.x,y:p.y-plotOffset.y};});}}
 }
 if(W<5||H<6||W>40||H>60)errors.push('Ukuran lahan harus minimal 5 × 6 m dan maksimal 40 × 60 m.');
 if(!requirements.length)errors.push('Tuliskan minimal satu kebutuhan ruang.');
 if(requirements.length>18)errors.push('Maksimal 18 kebutuhan ruang per penyusunan.');
 var innerW=W-2*setback,innerH=H-2*setback;
 if(innerW<3||innerH<4)errors.push('Area efektif terlalu kecil setelah jarak tepi.');
 if(errors.length)return {ok:false,errors:errors,warnings:warnings,rooms:[],method:'constraint-pack-v0.4'};
 var items=requirements.map(function(r,i){var p=profile(r.name),area=p.area,w=Math.max(p.minW,Math.sqrt(area*p.aspect)),h=Math.max(p.minH,area/w);return {name:r.name,kind:r.kind,zone:p.zone,targetArea:area,baseW:w,baseH:h,order:i};});
 var total=items.reduce(function(s,r){return s+r.baseW*r.baseH;},0),usable=polygon?geometry.area(polygon):innerW*innerH;
 if(total>usable*.88)warnings.push('Luas kebutuhan ruang mendekati/melebihi kapasitas lahan. Mesin tidak akan menghapus ruang untuk memaksakan hasil.');
 var frontDepth=Math.min(innerH*.34,Math.max(3.2,items.some(function(x){return x.kind==='Carport';})?5.4:2.2));
 var packed=pack(items,innerW,innerH,frontDepth,polygon?function(r){return polygonRectAllowed(polygon,{x:r.x+setback,y:r.y+setback,w:r.w,h:r.h},setback,geometry);}:null);
 if(packed.missing.length){errors.push('Ruang berikut tidak dapat ditempatkan dengan ukuran minimum yang dipertahankan: '+packed.missing.join(', ')+'. Perlu lahan lebih besar, pengurangan kebutuhan atas persetujuan, atau desain bertingkat.');}
 var rooms=packed.placed.map(function(r){return Object.assign({},r,{x:Number((r.x+setback+plotOffset.x).toFixed(3)),y:Number((r.y+setback+plotOffset.y).toFixed(3)),w:Number(r.w.toFixed(3)),h:Number(r.h.toFixed(3))});});
 var overlap=[],connections=[];
 rooms.forEach(function(r,i){rooms.slice(i+1).forEach(function(q){if(intersects(r,q))overlap.push(r.name+' bertumpang tindih dengan '+q.name);var edge=sharedEdge(r,q);if(edge>=.85)connections.push({from:r.name,to:q.name,sharedWallM:Number(edge.toFixed(3)),doorCandidate:true,nominalWidthM:Number(Math.min(.9,edge*.8).toFixed(2))});});});
 var exposed=[];rooms.forEach(function(r){[['front',Math.abs(r.y-(plotOffset.y+setback))],['back',Math.abs(r.y+r.h-(plotOffset.y+H-setback))],['left',Math.abs(r.x-(plotOffset.x+setback))],['right',Math.abs(r.x+r.w-(plotOffset.x+W-setback))]].forEach(function(v){if(v[1]<.025)exposed.push({room:r.name,zone:r.zone,side:v[0],lengthM:Number((v[0]==='front'||v[0]==='back'?r.w:r.h).toFixed(3))});});});
 var publicWalls=exposed.filter(function(e){return e.zone==='public'&&e.lengthM>=.9;}).sort(function(a,b){return (a.side==='front'?-1:0)-(b.side==='front'?-1:0)||b.lengthM-a.lengthM;});
 var mainEntryCandidate=publicWalls.length?Object.assign({},publicWalls[0],{nominalWidthM:Number(Math.min(.9,publicWalls[0].lengthM*.8).toFixed(2)),status:'candidate-only'}):null;
 if(!connections.length&&rooms.length>1)warnings.push('Ruang belum membentuk hubungan dinding yang cukup untuk pintu internal; tata ulang ruang atau sediakan koridor yang dirancang secara eksplisit.');
 if(!mainEntryCandidate)warnings.push('Belum ditemukan sisi luar yang sesuai pada ruang publik untuk kandidat pintu utama; mesin tidak akan membuat pintu masuk secara paksa.');
 if(overlap.length)errors=errors.concat(overlap);
 if(rooms.length!==requirements.length)errors.push('Jumlah ruang hasil tidak sama dengan jumlah kebutuhan. Tidak boleh melanjutkan dengan ruang yang hilang.');
 rooms.forEach(function(r){var p=profile(r.name);var fitsNormal=r.w+0.001>=p.minW&&r.h+0.001>=p.minH;var fitsRotated=r.w+0.001>=p.minH&&r.h+0.001>=p.minW;if(!fitsNormal&&!fitsRotated)errors.push(r.name+' tidak memenuhi dimensi minimum profil ruang ('+p.minW+' × '+p.minH+' m), termasuk setelah rotasi.');});
 if(polygon)warnings.push('Batas poligon dan jarak minimum '+setback.toFixed(2)+' m diperiksa untuk setiap ruang. Ini belum menggantikan pemeriksaan sempadan legal, akses, drainase, dan aturan lokasi.');
 warnings.push('Semua ruang dipertahankan sebagai objek terpisah. Susunan ini masih studi tata letak berbasis batas ukuran, bukan rancangan arsitektur final.');
 warnings.push('Pintu, jendela, koridor, arah ayun, pencahayaan, ventilasi, akses difabel, dan aturan sempadan belum dinyatakan lolos; wajib diperiksa pada tahap desain.');
 warnings.push('Taman, carport, dan area servis adalah zona kebutuhan dalam tapak; pastikan tidak menghalangi akses kendaraan, drainase, dan jalur pejalan kaki.');
 return {ok:errors.length===0,errors:errors,warnings:warnings,rooms:rooms,plot:{width:W,depth:H,polygon:polygon?polygon.map(function(p){return {x:Number((p.x+plotOffset.x).toFixed(3)),y:Number((p.y+plotOffset.y).toFixed(3))};}):null},buildingBounds:{x:plotOffset.x+setback,y:plotOffset.y+setback,width:innerW,depth:innerH},method:polygon?'polygon-constrained-pack-v0.7':'constraint-pack-v0.7',version:'0.7.0',connections:connections,doorCandidates:connections,mainEntryCandidate:mainEntryCandidate,metrics:{requested:requirements.length,placed:rooms.length,missing:packed.missing,totalRoomArea:rooms.reduce(function(s,r){return s+r.w*r.h;},0),usableArea:usable}};
}
window.TukangKitPlanGenerator={version:'0.7.0',parseRequirements:parseRequirements,generate:generate};
})();