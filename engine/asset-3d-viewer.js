(function(){
'use strict';
var COLORS={'SITE-TREE-001':0x477b4b,'SITE-POOL-001':0x5ba9c8,'SITE-FISHPOND-001':0x4d9bb1,'SITE-CARPORT-001':0x87949c,'SITE-GATE-001':0x6c7880,'SITE-GARDEN-001':0x62834b,'SITE-STAIR-001':0x9a9b96,'BATH-WASHER-001':0xc5cdd1,'BATH-SHOWER-001':0x8bc8df,'FURN-TV-001':0x313b43,'FURN-SOFA-001':0x8b705c,'FURN-FRIDGE-001':0xb8c2c8,'FURN-STOVE-001':0x4f565c,'VEH-CAR-001':0x647f9a,'VEH-MOTO-001':0x9a4c35,'PAGAR-PANEL-001':0x8a9296,'KLOSET-001':0xf0eee8,'WASTAFEL-001':0xf6f5f0,'KOL-BET-001':0xaeb6bd,'BAL-BET-001':0x8f9ba5,'SLF-BET-001':0x777f86,'RNG-BET-001':0x9aa5ad,'ATAP-PEL-001':0xabb4bb,'DIND-BATA-001':0xc98e68,'PEL-BET-001':0xb8c0c5,'POND-SET-001':0x858f98,'POND-BEK-001':0x98734f,'PNT-STD-001':0x8b5e3c,'JND-STD-001':0x6aa7c8,'TUL-BESI-001':0x526b82,'LMP-LED-001':0xf4d36d,'SKR-LST-001':0xe8e8e2,'STP-LST-001':0xe8e8e2,'GRL-VNT-001':0x87949a,'KITCHEN-COUNTER-001':0x9a795b,'KITCHEN-ISLAND-001':0x9a795b,'KITCHEN-DISHWASHER-001':0xb8c2c8,'KITCHEN-MICROWAVE-001':0x454d55,'BATH-TUB-001':0xe7e8e4,'PLUMB-FLOORDRAIN-001':0x9da7ad,'PLUMB-SEPTIC-001':0x858f98,'PLUMB-PUMP-001':0x687780,'POND-GALIAN-001':0x8c765f,'BET-KURUS-001':0xaeb6bb,'POND-CAKAR-001':0x858f98,'POND-MENERUS-001':0x858f98,'URUG-TANAH-001':0x9b8060,'TUL-TELAPAK-001':0x526b82,'TUL-KOLOM-001':0x526b82,'TUL-MENERUS-001':0x526b82,'SET-POND-001':0x858f98,'SET-KOL-001':0xaeb6bd,'SET-SLF-001':0x777f86,'SET-RNG-001':0x9aa5ad,'URUG-PASIR-001':0xc9b27b};
function footprint(a){
 var d=a.dimensions||{},w=Number(d.length)||Number(d.width)||0,dep=Number(d.length)?(Number(d.width)||Number(d.depth)||Number(d.thickness)||0):(Number(d.depth)||Number(d.width)||Number(d.thickness)||Number(d.diameter)||0),p=a.position||{},height=Number(d.height)||Number(d.thickness)||Number(d.depth)||Number(d.diameter)||0,z=Number(p.z)||0;
 if(!(w>0&&dep>0))return null;
 var turn=((Number(a.rotation)||0)%360+360)%360;
 if(turn===90||turn===270){var swap=w;w=dep;dep=swap;}
 return {minX:(Number(p.x)||0)-w/2,maxX:(Number(p.x)||0)+w/2,minY:(Number(p.y)||0)-dep/2,maxY:(Number(p.y)||0)+dep/2,minZ:z,maxZ:z+height};
}
function isCollisionObstacle(a){
 // Only room walls block furniture. Furniture may overlap or stack with other furniture,
 // and columns/steel are not part of this furniture-to-wall placement rule.
 return !!a&&String(a.code||'')==='DIND-BATA-001';
}
function overlapDepths(a,b){
 if(!a||!b)return {x:0,y:0,z:0};
 return {
  x:Math.max(0,Math.min(a.maxX,b.maxX)-Math.max(a.minX,b.minX)),
  y:Math.max(0,Math.min(a.maxY,b.maxY)-Math.max(a.minY,b.minY)),
  z:Math.max(0,Math.min(a.maxZ,b.maxZ)-Math.max(a.minZ,b.minZ))
 };
}
function overlapArea(a,b){
 var v=overlapDepths(a,b);
 return v.x*v.y;
}
function isMovableCeiling(a){
 if(!a)return false;
 var id=String(a.id||''),code=String(a.code||'');
 return id==='room-ceiling-001'||id==='room-roof-deck-001'||code==='ATAP-PEL-001';
}
function isFixedAsset(a){
 if(isMovableCeiling(a))return false;
 var c=String(a.code||'');
 return /^room-/.test(String(a.id||''))||['DIND-BATA-001','BATA-MRH-001','HEBEL-001','KERAMIK-LANTAI-001','URUG-PASIR-001','KOL-BET-001','BAL-BET-001','SLF-BET-001','RNG-BET-001','POND-SET-001','POND-MENERUS-001','POND-PED-001','POND-CAKAR-001','SET-POND-001','SET-KOL-001','SET-SLF-001','SET-RNG-001','POND-BEK-001','POND-GALIAN-001','BET-KURUS-001','URUG-TANAH-001','TUL-TELAPAK-001','TUL-KOLOM-001','TUL-SLOOF-001','TUL-MENERUS-001','PEL-BET-001','ATAP-PEL-001','TUL-BESI-001','PNT-STD-001','JND-STD-001','KUS-PNT-001','ENG-PNT-001','HND-PNT-001','KUS-JND-001','KCA-JND-001','LMP-LED-001','SKR-LST-001','STP-LST-001','GRL-VNT-001','KIP-PLF-001'].indexOf(c)>=0;
}
function roomBounds(instances){
 var floor=(instances||[]).find(function(a){return a.id==='room-floor-001';});
 if(!floor)return null;
 var d=floor.dimensions||{},p=floor.position||{},wall=(instances||[]).find(function(a){return a.code==='DIND-BATA-001';}),th=wall?Number(wall.dimensions&&wall.dimensions.thickness)||.12:.12;
 var x=Number(p.x)||0,y=Number(p.y)||0,w=Number(d.length)||0,h=Number(d.width)||0;
 if(!(w>0&&h>0))return null;
 // The wall is 12 cm thick by default; furniture stays on its room-facing side.
 var inset=th;
 return {minX:x-w/2+inset,maxX:x+w/2-inset,minY:y-h/2+inset,maxY:y+h/2-inset};
}
function isSiteAsset(asset){return !!asset&&['VEH-CAR-001','VEH-MOTO-001','PAGAR-PANEL-001','SITE-TREE-001','SITE-POOL-001','SITE-FISHPOND-001','SITE-CARPORT-001','SITE-GATE-001','SITE-GARDEN-001','PLUMB-SEPTIC-001'].indexOf(String(asset.code||''))>=0;}
function canPlaceAsset(asset,instances,originalPosition){
 if(!asset)return false;
 // Ceiling/roof panels are independently movable; they do not use floor-level
 // furniture bounds or wall-penetration checks.
 if(isMovableCeiling(asset))return true;
 if(isFixedAsset(asset)&&!asset.sourceObjectId)return false;
 var candidate=footprint(asset),bounds=isSiteAsset(asset)?null:roomBounds(instances);
 if(!candidate)return true;
 var before=Object.assign({},asset,{position:originalPosition||asset.position}),base=footprint(before),tol=.0001;
 // Check each wall of the usable room independently. This also lets a misplaced
 // object be dragged back in without allowing it to move farther through a corner.
 if(bounds){
  var violations=[
   {now:Math.max(0,bounds.minX-candidate.minX),was:Math.max(0,bounds.minX-base.minX)},
   {now:Math.max(0,candidate.maxX-bounds.maxX),was:Math.max(0,base.maxX-bounds.maxX)},
   {now:Math.max(0,bounds.minY-candidate.minY),was:Math.max(0,bounds.minY-base.minY)},
   {now:Math.max(0,candidate.maxY-bounds.maxY),was:Math.max(0,base.maxY-bounds.maxY)}
  ];
  if(violations.some(function(v){return v.now>v.was+tol;}))return false;
 }
 for(var i=0;i<instances.length;i++){
  var other=instances[i];if(other===asset||!isCollisionObstacle(other))continue;
  var otherBox=footprint(other);if(!otherBox)continue;
  var previous=overlapDepths(base,otherBox),next=overlapDepths(candidate,otherBox);
  // A collision exists only when the objects overlap in all three dimensions.
  if(next.x>tol&&next.y>tol&&next.z>tol){
   // Compare each penetration axis independently. Area-only checks can miss a
   // corner collision when one axis gets deeper while the other gets shallower.
   if(next.x>previous.x+tol||next.y>previous.y+tol||next.z>previous.z+tol)return false;
   // Do not accept a stationary overlap as a valid final position.
   if(next.x>=previous.x-tol&&next.y>=previous.y-tol&&next.z>=previous.z-tol)return false;
  }
 }
 return true;
}
function size(a){var d=a.dimensions||{};switch(a.code){
case 'BD-BED-001':case 'BD-MAT-001':case 'BD-PIL-001':case 'BD-WRD-001':case 'BD-NSD-001':case 'BD-DSK-001':case 'BD-CHR-001':case 'BD-MIR-001':case 'BD-CRT-001':return [d.width,d.depth,d.height];
case 'SITE-TREE-001':case 'SITE-POOL-001':case 'SITE-FISHPOND-001':case 'SITE-CARPORT-001':case 'SITE-GATE-001':case 'SITE-GARDEN-001':case 'SITE-STAIR-001':case 'BATH-WASHER-001':case 'BATH-SHOWER-001':case 'FURN-TV-001':case 'KLOSET-001':case 'WASTAFEL-001':case 'KOL-BET-001':case 'FURN-SOFA-001':case 'FURN-FRIDGE-001':case 'FURN-STOVE-001':case 'VEH-CAR-001':case 'VEH-MOTO-001':case 'PAGAR-PANEL-001':return [d.width,d.depth,d.height];
case 'BAL-BET-001':case 'SLF-BET-001':case 'RNG-BET-001':return [d.length,d.width,d.depth];
 case 'POND-MENERUS-001':return [d.length,d.width,d.height];
case 'DIND-BATA-001':return [d.length,d.thickness,d.height];
case 'PEL-BET-001':case 'POND-SET-001':case 'ATAP-PEL-001':return [d.length,d.width,d.thickness];

 case 'POND-PED-001':case 'POND-BEK-001':return [d.width,d.depth,d.height];
case 'PNT-STD-001':case 'JND-STD-001':return [d.width,d.thickness,d.height];
case 'TUL-BESI-001':return [d.length,d.diameter,d.diameter];
case 'TUL-TELAPAK-001':return [d.width,d.depth,d.height];
case 'TUL-KOLOM-001':return [d.width,d.depth,d.height];
case 'TUL-SLOOF-001':return [d.length,d.width,d.depth];
case 'TUL-MENERUS-001':return [d.length,d.width,d.depth];
case 'LMP-LED-001':case 'SKR-LST-001':case 'STP-LST-001':case 'GRL-VNT-001':case 'KITCHEN-COUNTER-001':case 'KITCHEN-ISLAND-001':case 'KITCHEN-DISHWASHER-001':case 'KITCHEN-MICROWAVE-001':case 'BATH-TUB-001':case 'PLUMB-FLOORDRAIN-001':case 'PLUMB-SEPTIC-001':case 'PLUMB-PUMP-001':return [d.width,d.depth,d.height];
default:return null;}}
function ringBeamAlignment(a,instances){
 if(!a||a.code!=='RNG-BET-001'||!Array.isArray(instances))return {x:0,y:0};
 var d=a.dimensions||{},p=a.position||{},beamWidth=Number(d.width)||0;
 var floor=instances.find(function(v){return v.id==='room-floor-001';});
 if(!(beamWidth>0)||!floor)return {x:0,y:0};
 var fp=floor.position||{},fd=floor.dimensions||{},cx=Number(fp.x)||0,cy=Number(fp.y)||0;
 var rotated=((Number(a.rotation)||0)%180)!==0,normalAxis=rotated?'x':'y';
 var beamAlong=rotated?'y':'x',beamAlongPos=Number(p[beamAlong])||0,beamNormal=Number(p[normalAxis])||0;
 var best=null,bestDistance=Infinity;
 instances.forEach(function(wall){
  if(wall.code!=='DIND-BATA-001')return;
  var wd=wall.dimensions||{},wp=wall.position||{},wallRotated=((Number(wall.rotation)||0)%180)!==0;
  if(wallRotated!==rotated)return;
  var length=Number(wd.length)||0,thickness=Number(wd.thickness)||0;
  if(!(length>0&&thickness>0))return;
  var along=Number(wp[beamAlong])||0,normal=Number(wp[normalAxis])||0;
  if(Math.abs(beamAlongPos-along)>length/2+.15)return;
  var distance=Math.abs(beamNormal-normal);
  if(distance<bestDistance){bestDistance=distance;best={normal:normal,thickness:thickness};}
 });
 if(!best)return {x:0,y:0};
 var roomCenter=normalAxis==='x'?cx:cy;
 var roomHalfSpan=(Number(normalAxis==='x'?fd.length:fd.width)||0)/2;
 // Only align perimeter ring beams; internal partition beams keep their designed centerline.
 if(!(roomHalfSpan>0)||Math.abs(best.normal-roomCenter)<roomHalfSpan-.35)return {x:0,y:0};
 var outward=best.normal>=roomCenter?1:-1;
 var shift=outward*(beamWidth-best.thickness)/2;
 return normalAxis==='x'?{x:shift,y:0}:{x:0,y:shift};
}
function isStructuralInternalRole(role){return /^(?:structural-(?:longitudinal-bar|stirrup-|column-main-bar|column-tie|column-cage-|sloof-|slab-rebar-)|footing-(?:mat-bar-|bottom-rebar-|column-starter-)|column-starter-|continuous-footing-(?:longitudinal-bar|cross-bar))/.test(String(role||''));}
function metadataParts(a,instances){
 var code=a.code,d=a.dimensions||{},p=a.position||{},w=Number(d.width)||0,h=Number(d.height)||0,t=Number(d.thickness)||.03;
 var x=Number(p.x)||0,y=-(Number(p.y)||0),z=Number(p.z)||0,parts=[];
 function add(sx,sy,sz,px,py,pz,color,role,shape,rotation){if(sx>0&&sy>0&&sz>0)parts.push({size:[sx,sy,sz],position:[px,py,pz],color:color,role:role,shape:shape||'box',rotation:rotation||[0,0,0]});}

 // Parametric structural concrete and reinforcement cages. Dimensions are model inputs;
 // this geometry is a visual coordination aid, not a structural design calculation.
 var concreteCode=['POND-SET-001','POND-CAKAR-001','POND-PED-001','POND-MENERUS-001','KOL-BET-001','SLF-BET-001','BAL-BET-001','RNG-BET-001'];
 if(concreteCode.indexOf(code)>=0){
  var cw=Number(d.width)||Number(d.length)||0,cd=Number(d.depth)||Number(d.width)||0,ch=Number(d.height)||Number(d.thickness)||Number(d.depth)||0;
  if(code==='BAL-BET-001'||code==='SLF-BET-001'||code==='RNG-BET-001'){cw=Number(d.length)||0;cd=Number(d.width)||0;ch=Number(d.depth)||0;}
  if(code==='POND-SET-001'){cw=Number(d.length)||0;cd=Number(d.width)||0;ch=Number(d.thickness)||0;}
  if(cw>0&&cd>0&&ch>0)add(cw,ch,cd,x,z+ch/2,y,0xaeb8bf,'structural-concrete-body');
 }else if(code==='TUL-TELAPAK-001'&&w>0&&Number(d.depth)>0&&h>0){
  var fw=w,fd=Number(d.depth),fh=h,fc=Number(d.cover)||.04,fdia=Number(d.barDiameter)||.012,fx=Math.max(.08,Number(d.spacingX)||.15),fy=Math.max(.08,Number(d.spacingY)||.15);
  var fz=z+Math.min(fh*.28,Math.max(fc,fdia*2)),fminX=x-fw/2+fc,fmaxX=x+fw/2-fc,fminZ=y-fd/2+fc,fmaxZ=y+fd/2-fc;
  for(var by=fminZ;by<=fmaxZ+.0001;by+=fy)add(fw-2*fc,fdia,fdia,x,z+fz,by,0x536f87,'footing-mat-bar-x','rod');
  for(var bx=fminX;bx<=fmaxX+.0001;bx+=fx)add(fdia,fdia,fd-2*fc,bx,z+fz,y,0x536f87,'footing-mat-bar-y','rod');
  var starterCount=4,starterLen=Math.max(.2,Math.min(fh*.8,.7));
  for(var fsx of [-1,1])for(var fsy of [-1,1])add(fdia,starterLen,fdia,x+fsx*Math.min(fw*.16,fw/2-fc),z+fz+starterLen/2,y+fsy*Math.min(fd*.16,fd/2-fc),0x536f87,'column-starter-bar','rod');
 }else if(code==='TUL-KOLOM-001'&&w>0&&Number(d.depth)>0&&h>0){
  var kw=w,kd=Number(d.depth),kh=h,kcover=Number(d.cover)||.03,kbar=Number(d.mainBarDiameter)||.012,ktie=Number(d.tieDiameter)||.008,kspace=Math.max(.08,Number(d.tieSpacing)||.15);
  var kx=kw/2-kcover-kbar,kz=kd/2-kcover-kbar;
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(function(q){add(kbar,kh-2*kcover,kbar,x+q[0]*kx,z+kcover+(kh-2*kcover)/2,y+q[1]*kz,0x536f87,'column-main-bar','rod');});
  for(var ky=z+kcover;ky<=z+kh-kcover+.0001;ky+=kspace){
   add(kw-2*kcover,ktie,ktie,x,ky,y-kd/2+kcover,0x718b9d,'column-tie');
   add(kw-2*kcover,ktie,ktie,x,ky,y+kd/2-kcover,0x718b9d,'column-tie');
   add(ktie,ktie,kd-2*kcover,x-kw/2+kcover,ky,y,0x718b9d,'column-tie');
   add(ktie,ktie,kd-2*kcover,x+kw/2-kcover,ky,y,0x718b9d,'column-tie');
  }
 }else if((code==='TUL-SLOOF-001'||code==='TUL-MENERUS-001')&&Number(d.length)>0&&w>0&&h>0){
  var bl=Number(d.length),bw=w,bh=h,bc=Number(d.cover)||.03,bd=Number(d.mainBarDiameter)||Number(d.crossBarDiameter)||.012,bst=Math.max(.08,Number(d.tieSpacing)||Number(d.spacing)||.15);
  var bx0=x-bl/2+bc,bx1=x+bl/2-bc,bz0=y-bw/2+bc,bz1=y+bw/2-bc,by0=z+bc,by1=z+bh-bc;
  [[bz0,by0],[bz1,by0],[bz0,by1],[bz1,by1]].forEach(function(q){add(bl-2*bc,bd,bd,x,(q[1]),q[0],0x536f87,code==='TUL-MENERUS-001'?'continuous-footing-longitudinal-bar':'structural-longitudinal-bar','rod');});
  var stirrupRole=code==='TUL-MENERUS-001'?'continuous-footing-cross-bar':'structural-stirrup-loop',sd=Number(d.tieDiameter)||.008;
  for(var sx=bx0;sx<=bx1+.0001;sx+=bst){
   add(sd,bh-2*bc,sd,sx,z+bh/2,y-bw/2+bc,0x718b9d,stirrupRole,'rod');
   add(sd,bh-2*bc,sd,sx,z+bh/2,y+bw/2-bc,0x718b9d,stirrupRole,'rod');
   add(sd,sd,bw-2*bc,sx,z+bc,y,0x718b9d,stirrupRole,'rod');
   add(sd,sd,bw-2*bc,sx,z+bh-bc,y,0x718b9d,stirrupRole,'rod');
  }
 }
 if(a.code==='KUS-PNT-001'&&w>0&&h>0){
  var rail=Math.max(.035,Math.min(t,.09));
  add(rail,h,rail,x-w/2+rail/2,z+h/2,y-.035,0x795438,'door-frame-left');
  add(rail,h,rail,x+w/2-rail/2,z+h/2,y-.035,0x795438,'door-frame-right');
  add(w,rail,rail,x,z+h-rail/2,y-.035,0x795438,'door-frame-head');
 }else if(a.code==='ENG-PNT-001'){
  var hw=Math.max(w,.08),hh=Math.max(h,.1),ht=Math.max(t,.012);
  add(hw*.72,hh*.82,ht,x-hw*.12,z,y-.052,0xb8bec4,'door-hinge-leaf');
  add(hw*.72,hh*.82,ht,x+hw*.12,z,y-.052,0xb8bec4,'door-hinge-leaf');
  add(ht*1.65,hh,ht*1.65,x,z,y-.065,0x89939b,'door-hinge-pin','cylinder');
 }else if(a.code==='HND-PNT-001'){
  var rw=Math.max(w,.12),rh=Math.max(h,.12),rd=Math.max(t,.025);
  add(rw*.58,rh*.58,rd*.55,x-rw*.2,z,y-.06,0xc1a36b,'door-handle-rosette','cylinder',[Math.PI/2,0,0]);
  add(Math.max(.018,rd*.72),rw*.82,Math.max(.018,rd*.72),x+rw*.18,z,y-.085,0xc1a36b,'door-handle-lever','cylinder',[0,0,Math.PI/2]);
 }else if(a.code==='KUS-JND-001'&&w>0&&h>0){
  var r=Math.max(.035,Math.min(t,.08));
  var insideOffset=Number(p.y)>0?.035:-.035;
  add(w,r,r,x,z+r/2,y+insideOffset,0x526d7d,'window-frame-bottom');
  add(w,r,r,x,z+h-r/2,y+insideOffset,0x526d7d,'window-frame-top');
  add(r,h,r,x-w/2+r/2,z+h/2,y+insideOffset,0x526d7d,'window-frame-left');
  add(r,h,r,x+w/2-r/2,z+h/2,y+insideOffset,0x526d7d,'window-frame-right');
 }else if(a.code==='KCA-JND-001'&&w>0&&h>0){
  add(w,h,Math.max(t,.006),x,z+h/2,y+(Number(p.y)>0?.012:-.012),0x8bc8df,'window-glass');
 }else if(a.code==='KIP-PLF-001'&&w>0&&h>0){
  var fanRadius=w/2,bladePlane=z+h*.34,bladeThickness=Math.max(.012,Math.min(.022,w*.018));
  add(Math.max(.10,w*.13),h,Math.max(.10,w*.13),x,z+h/2,y,0x65717a,'fan-motor','cylinder');
  add(Math.max(.13,w*.17),bladeThickness*1.8,Math.max(.13,w*.17),x,bladePlane,y,0x87939b,'fan-hub','cylinder');
  // Three swept blades share one hub and radiate evenly as curved solid profiles.
  for(var blade=0;blade<3;blade++){var angle=blade*Math.PI*2/3;add(fanRadius,bladeThickness,Math.max(.018,w*.055),x,bladePlane,y,0xb8c2c8,'fan-blade','fan-blade',[0,angle,0]);}
 }else if(a.code==='GRL-VNT-001'&&w>0&&h>0){
  var rail=Math.max(.018,Math.min(t,.04));
  add(w,rail,rail,x,z+rail/2,y,0x687a83,'vent-grille-top');
  add(w,rail,rail,x,z+h-rail/2,y,0x687a83,'vent-grille-bottom');
  add(rail,h,rail,x-w/2+rail/2,z+h/2,y,0x687a83,'vent-grille-left');
  add(rail,h,rail,x+w/2-rail/2,z+h/2,y,0x687a83,'vent-grille-right');
  for(var bar=1;bar<=4;bar++)add(w-2*rail,rail*.55,rail*.55,x,z+h*bar/5,y,0x9aa8af,'vent-grille-bar');
 }

 // Additional original parametric models for kitchen, bathroom and plumbing.
 var modelDepth=Number(d.depth)||.5;
 if(code==='KITCHEN-COUNTER-001'&&w>0&&h>0){
  var toe=Math.min(.10,h*.12),topT=Math.max(.035,Math.min(.07,h*.08)),cabH=h-topT-toe;
  add(w,cabH,modelDepth,x,z+toe+cabH/2,y,0x987653,'kitchen-counter-cabinet');
  add(w+0.035,topT,modelDepth+0.035,x,z+h-topT/2,y,0xd2c9b9,'kitchen-counter-top');
  for(var kc=-1;kc<=1;kc++)if(kc!==0)add(w*.30,.025,.025,x+kc*w*.24,z+toe+cabH*.52,y-modelDepth/2-.018,0x6d5845,'kitchen-counter-door');
  add(w*.42,.025,.025,x,z+toe+cabH*.22,y-modelDepth/2-.02,0x6d5845,'kitchen-counter-drawer');
 }else if(code==='KITCHEN-ISLAND-001'&&w>0&&h>0){
  var islandTop=Math.max(.04,Math.min(.07,h*.08));
  add(w,h-islandTop,modelDepth,x,z+(h-islandTop)/2,y,0x987653,'kitchen-island-cabinet');
  add(w+0.06,islandTop,modelDepth+0.06,x,z+h-islandTop/2,y,0xd2c9b9,'kitchen-island-top');
  for(var ki=-1;ki<=1;ki++)if(ki!==0)add(w*.26,.025,.025,x+ki*w*.24,z+(h-islandTop)*.55,y-modelDepth/2-.018,0x6d5845,'kitchen-island-door');
  add(w*.42,.025,.025,x,z+(h-islandTop)*.22,y-modelDepth/2-.02,0x6d5845,'kitchen-island-drawer');
 }else if(code==='KITCHEN-DISHWASHER-001'&&w>0&&h>0){
  add(w,h,modelDepth,x,z+h/2,y,0xb8c2c8,'dishwasher-body');
  add(w*.94,h*.82,.035,x,z+h*.43,y-modelDepth/2-.02,0x89979f,'dishwasher-front');
  add(w*.94,.09,.025,x,z+h*.91,y-modelDepth/2-.04,0x3e4b53,'dishwasher-control');
  add(w*.35,.018,.025,x,z+h*.78,y-modelDepth/2-.045,0x53616a,'dishwasher-handle');
 }else if(code==='KITCHEN-MICROWAVE-001'&&w>0&&h>0){
  add(w,h,modelDepth,x,z+h/2,y,0x454d55,'microwave-body');
  add(w*.70,h*.72,.018,x-w*.10,z+h*.52,y-modelDepth/2-.012,0x18252d,'microwave-glass');
  add(w*.13,h*.68,.02,x+w*.38,z+h*.52,y-modelDepth/2-.02,0x9da7ad,'microwave-control-panel');
  for(var mb=0;mb<3;mb++)add(w*.07,.018,.025,x+w*.38,z+h*(.72-mb*.16),y-modelDepth/2-.035,0xd5d9d8,'microwave-button');
 }else if(code==='BATH-TUB-001'&&w>0&&h>0){
  var tubWall=Math.max(.035,Math.min(.07,w*.045)),tubBase=Math.max(.04,h*.12),innerW=Math.max(.1,w-2*tubWall),innerD=Math.max(.1,modelDepth-2*tubWall);
  add(w,tubBase,modelDepth,x,z+tubBase/2,y,0xe7e8e4,'bathtub-base');
  add(tubWall,h-tubBase,modelDepth,x-w/2+tubWall/2,z+tubBase+(h-tubBase)/2,y,0xd8ddd9,'bathtub-side-left');
  add(tubWall,h-tubBase,modelDepth,x+w/2-tubWall/2,z+tubBase+(h-tubBase)/2,y,0xd8ddd9,'bathtub-side-right');
  add(innerW,h-tubBase,tubWall,x,z+tubBase+(h-tubBase)/2,y-modelDepth/2+tubWall/2,0xd8ddd9,'bathtub-end-front');
  add(innerW,h-tubBase,tubWall,x,z+tubBase+(h-tubBase)/2,y+modelDepth/2-tubWall/2,0xd8ddd9,'bathtub-end-back');
  add(innerW,.018,innerD,x,z+tubBase+.02,y,0xf4f5f1,'bathtub-interior');
 }else if(code==='PLUMB-FLOORDRAIN-001'&&w>0&&h>0){
  var drainRim=Math.max(.006,Math.min(w,modelDepth)*.08);
  add(w,h*.45,modelDepth,x,z+h*.225,y,0x8b969c,'floor-drain-body');
  add(w*.94,h*.30,modelDepth*.94,x,z+h*.70,y,0xaeb8bd,'floor-drain-cover');
  for(var fd=1;fd<=3;fd++){
   add(w*.72,.004,drainRim,x,z+h*.86,y-modelDepth*.30+modelDepth*fd*.15,0x59656b,'floor-drain-slot');
   add(drainRim,.004,modelDepth*.72,x-w*.30+w*fd*.15,z+h*.86,y,0x59656b,'floor-drain-slot');
  }
 }else if(code==='PLUMB-SEPTIC-001'&&w>0&&h>0){
  var tankWall=Math.max(.08,Math.min(.14,Math.min(w,modelDepth)*.08)),tankBase=Math.max(.08,h*.08),tankInnerW=Math.max(.2,w-2*tankWall),tankInnerD=Math.max(.2,modelDepth-2*tankWall);
  add(w,tankBase,modelDepth,x,z+tankBase/2,y,0x858f98,'septic-tank-base');
  add(tankWall,h-tankBase,modelDepth,x-w/2+tankWall/2,z+(h+tankBase)/2,y,0x858f98,'septic-tank-wall');
  add(tankWall,h-tankBase,modelDepth,x+w/2-tankWall/2,z+(h+tankBase)/2,y,0x858f98,'septic-tank-wall');
  add(tankInnerW,h-tankBase,tankWall,x,z+(h+tankBase)/2,y-modelDepth/2+tankWall/2,0x858f98,'septic-tank-wall');
  add(tankInnerW,h-tankBase,tankWall,x,z+(h+tankBase)/2,y+modelDepth/2-tankWall/2,0x858f98,'septic-tank-wall');
  add(w,h*.08,modelDepth,x,z+h-tankBase*.5,y,0x9ca6ad,'septic-tank-cover');
  add(w*.20,.025,modelDepth*.16,x-w*.25,z+h+.012,y,0x606c74,'septic-access-cover');
  add(w*.20,.025,modelDepth*.16,x+w*.25,z+h+.012,y,0x606c74,'septic-access-cover');
 }else if(code==='PLUMB-PUMP-001'&&w>0&&h>0){
  var pumpBase=Math.max(.035,h*.12),motorR=Math.min(w,modelDepth)*.28;
  add(w,pumpBase,modelDepth,x,z+pumpBase/2,y,0x59656d,'pump-base');
  add(w*.62,h*.48,modelDepth*.58,x-w*.08,z+pumpBase+(h-pumpBase)*.25,y,0x9da7ad,'pump-motor-housing');
  add(motorR*2,h*.40,motorR*2,x-w*.08,z+pumpBase+(h-pumpBase)*.70,y,0x687780,'pump-motor','cylinder');
  add(w*.30,h*.26,modelDepth*.42,x+w*.25,z+pumpBase+(h-pumpBase)*.25,y,0x4e5c65,'pump-head');
  add(w*.20,.05,.05,x+w*.25,z+h*.48,y-modelDepth*.25,0x9da7ad,'pump-inlet');
  add(w*.20,.05,.05,x+w*.25,z+h*.62,y+modelDepth*.25,0x9da7ad,'pump-outlet');
 }


 // Foundation learning models: lightweight procedural cutaway geometry.
 if(code==='POND-GALIAN-001'&&w>0&&modelDepth>0&&h>0){
  var soil=Math.max(.06,Math.min(.16,Math.min(w,modelDepth)*.10)),base=Math.max(.025,soil*.35);
  add(w+soil*2,base,modelDepth+soil*2,x,z+base/2,y,0x665342,'excavation-bottom');
  add(soil,h,modelDepth+soil*2,x-w/2-soil/2,z+h/2,y,0x8c765f,'excavation-soil-left');
  add(soil,h,modelDepth+soil*2,x+w/2+soil/2,z+h/2,y,0x8c765f,'excavation-soil-right');
  add(w,h,soil,x,z+h/2,y-modelDepth/2-soil/2,0x9a8268,'excavation-soil-front');
  add(w,h,soil,x,z+h/2,y+modelDepth/2+soil/2,0x79664f,'excavation-soil-back');
  add(w,Math.max(.018,h*.025),modelDepth,x,z+h*.04,y,0x51463a,'excavation-cut-base');
 }else if(code==='BET-KURUS-001'&&w>0&&modelDepth>0&&h>0){
  add(w,h,modelDepth,x,z+h/2,y,0xaeb6bb,'lean-concrete-layer');
  add(w,.008,modelDepth,x,z+h+.004,y,0xd5dadd,'lean-concrete-top-face');
 }else if(code==='URUG-TANAH-001'&&w>0&&modelDepth>0&&h>0){
  var layers=Math.max(2,Math.min(5,Math.ceil(h/.12)));
  for(var ul=0;ul<layers;ul++)add(w,h/layers*.92,modelDepth,x,z+(ul+.5)*h/layers,y,ul%2?0x927754:0xa58a65,'backfill-compacted-layer-'+(ul+1));
 }else if(code==='TUL-TELAPAK-001'&&w>0&&modelDepth>0&&h>0){
  // Readable reinforcement mat: fewer, thicker bars with four starter bars.
  var bar=Math.max(.012,Number(d.barDiameter)||.016),cover=Math.max(.035,bar*3),clearX=Math.max(.05,w-2*cover),clearY=Math.max(.05,modelDepth-2*cover);
  var countX=4,countY=4;
  for(var ix=0;ix<countX;ix++){var px=-clearX/2+ix*clearX/(countX-1);add(clearY,bar,bar,x,z+cover+bar/2,y+px,0x526b82,'footing-mat-bar-x','rod');}
  for(var iy=0;iy<countY;iy++){var py=-clearY/2+iy*clearY/(countY-1);add(bar,bar,clearX,x+py,z+cover+bar/2,y,0x607f96,'footing-mat-bar-y','rod');}
  var starterOffset=Math.min(w,modelDepth)*.12,starterHeight=Math.max(.18,h-cover);
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(function(q){var bx=x+q[0]*starterOffset,by=y+q[1]*starterOffset;add(bar,starterHeight,bar,bx,z+cover+starterHeight/2,by,0x405d76,'column-starter-vertical','rod');});
 }else if(code==='TUL-MENERUS-001'&&Number(d.length)>0&&Number(d.width)>0&&Number(d.depth)>0){
  // Educational continuous footing cage: four longitudinal bars and repeated transverse bars.
  var cageLength=Number(d.length),cageWidth=Number(d.width),cageDepth=Number(d.depth),mainDia=Math.max(.006,Number(d.mainBarDiameter)||.012),crossDia=Math.max(.006,Number(d.crossBarDiameter)||.01),cageCover=Math.max(.02,Number(d.cover)||.04),innerWidth=Math.max(.05,cageWidth-2*cageCover),innerLength=Math.max(.05,cageLength-2*cageCover),barLevel=Math.min(cageDepth*.35,cageCover+mainDia/2),barOffset=Math.max(mainDia,cageWidth/2-cageCover-mainDia/2);
  [-1,1].forEach(function(side){add(innerLength,mainDia,mainDia,x,z+barLevel,y+side*barOffset,0x526b82,'continuous-footing-longitudinal-bar','rod');});
  [-1,1].forEach(function(side){add(innerLength,mainDia,mainDia,x,z+cageDepth-cageCover-mainDia/2,y+side*barOffset,0x607f96,'continuous-footing-longitudinal-bar-upper','rod');});
  var crossCount=Math.max(2,Math.min(160,Math.ceil(innerLength/(Number(d.spacing)||.15))+1));
  for(var ci=0;ci<crossCount;ci++){var cx=x-innerLength/2+ci*innerLength/(crossCount-1);add(crossDia,crossDia,innerWidth,cx,z+barLevel,y,0x71879a,'continuous-footing-cross-bar','rod');}
 }else if(code==='POND-MENERUS-001'&&Number(d.length)>0&&Number(d.width)>0&&Number(d.height)>0){
  // Batu Pondasi: susunan batu kali bermortar, bertumpuk dan mengisi bentuk persegi panjang.
  var stoneLength=Number(d.length),stoneWidth=Number(d.width),stoneHeight=Number(d.height);
  var courses=3,courseH=stoneHeight/courses,rockColors=[0x77736b,0x91897b,0x686b68,0xa49a89,0x827d73];
  for(var pc=0;pc<courses;pc++){
   var taper=.90+.10*(pc+.5)/courses,rowL=stoneLength*taper,rowW=stoneWidth*taper;
   var countL=Math.max(2,Math.min(18,Math.ceil(stoneLength/.34))),countW=Math.max(2,Math.min(8,Math.ceil(stoneWidth/.32)));
   for(var rx=0;rx<countL;rx++)for(var ry=0;ry<countW;ry++){
    var seed=(rx*7+ry*3+pc*2)%rockColors.length,cellL=rowL/countL,cellW=rowW/countW;
    var rockL=cellL*(.88+((seed%3)*.035)),rockW=cellW*(.86+((seed%2)*.06)),rockH=courseH*(.78+((seed%3)*.045));
    var offset=(pc%2)*cellL*.22,rockX=x-rowL/2+(rx+.5)*cellL+offset,rockY=y-rowW/2+(ry+.5)*cellW;
    add(rockL,rockH,rockW,rockX,z+(pc+.5)*courseH,rockY,rockColors[seed],'stone-kali-lapisan-'+(pc+1),'rock',[((seed%3)-1)*.10,((seed%4)-1.5)*.09,((seed%2)-.5)*.08]);
   }
  }
 }else if(code==='POND-PED-001'&&w>0&&modelDepth>0&&h>0){
  // Reinforced-concrete pedestal: wider footing neck, tapered shoulder and column bearing face.
  var pedBaseH=h*.30,pedNeckW=w*.62,pedNeckD=modelDepth*.62,pedNeckH=h*.58,capH=h*.12;
  add(w,pedBaseH,modelDepth,x,z+pedBaseH/2,y,0x858f98,'structural-concrete-body');
  add(w*.82,pedNeckH,modelDepth*.82,x,z+pedBaseH+pedNeckH/2,y,0x929ca3,'structural-concrete-body');
  add(pedNeckW,capH,pedNeckD,x,z+h-capH/2,y,0xaeb7bd,'structural-concrete-body');
  add(pedNeckW*.96,Math.max(.008,h*.012),pedNeckD*.96,x,z+h-.004,y,0xc4cbd0,'foundation-pedestal-column-seat');
 }else if(code==='POND-SET-001'&&w>0&&modelDepth>0&&h>0){
  // Legacy standalone pad rendered as a real stepped footing rather than a plain box.
  var legacyToe=h*.46,legacyMid=h*.32,legacyTop=h*.22;
  add(w,legacyToe,modelDepth,x,z+legacyToe/2,y,0x858f98,'structural-concrete-body');
  add(w*.78,legacyMid,modelDepth*.78,x,z+legacyToe+legacyMid/2,y,0x929ca3,'structural-concrete-body');
  add(w*.42,legacyTop,modelDepth*.42,x,z+legacyToe+legacyMid+legacyTop/2,y,0xaeb7bd,'structural-concrete-body');
}else if(code==='SET-POND-001'&&w>0&&modelDepth>0&&h>0){
  // Combined visual cutaway: stone footing, concrete pad/pedestal, visible rebar mat and column starters.
  var stoneH=h*.24,concreteH=h*.34,pedH=h-stoneH-concreteH;
  var stoneColors=[0x827c72,0x9b9182,0x6f716e,0xa69a88];
  for(var sr=0;sr<2;sr++)for(var sc=0;sc<2;sc++){
   var si=(sr*3+sc)%stoneColors.length;
   add(w*.47,stoneH*.88,modelDepth*.47,x-w*.25+(sc*w*.5),z+stoneH*.5,y-modelDepth*.25+(sr*modelDepth*.5),stoneColors[si],'combined-stone-footing','rock',[0,(si-1)*.045,0]);
  }
  var padZ=z+stoneH,padT=concreteH*.46,wallT=Math.max(.07,Math.min(w,modelDepth)*.12),wallH=concreteH-padT;
  // Open-front concrete cutaway keeps the reinforcement easy to see.
  add(w,padT,modelDepth,x,padZ+padT/2,y,0x929ca3,'combined-concrete-footing-base');
  add(wallT,wallH,modelDepth,x-w/2+wallT/2,padZ+padT+wallH/2,y,0x9aa5ad,'combined-concrete-cutaway-side');
  add(wallT,wallH,modelDepth,x+w/2-wallT/2,padZ+padT+wallH/2,y,0x9aa5ad,'combined-concrete-cutaway-side');
  add(w-wallT*2,wallH,wallT,x,padZ+padT+wallH/2,y+modelDepth/2-wallT/2,0xa7b0b6,'combined-concrete-cutaway-back');
  var bar=Math.max(.014,Math.min(w,modelDepth)*.018),innerW=w-2*wallT,innerD=modelDepth-2*wallT,matZ=padZ+padT+bar;
  for(var bi=0;bi<4;bi++){
   var bx=-innerW*.42+bi*innerW*.28,by=-innerD*.42+bi*innerD*.28;
   add(innerD,bar,bar,x,matZ,y+bx,0x526b82,'combined-rebar-x','rod');
   add(bar,bar,innerW,x+by,matZ,y,0x607f96,'combined-rebar-y','rod');
  }
  var pedW=w*.34,pedD=modelDepth*.34,pedX=x,pedY=y+modelDepth*.22;
  add(pedW,pedH,pedD,pedX,padZ+concreteH+pedH/2,pedY,0xb0b8be,'combined-concrete-pedestal');
  var starter=Math.max(.014,bar),starterOffset=Math.min(pedW,pedD)*.27,starterH=pedH+concreteH*.62;
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(function(q){
   add(starter,starterH,starter,pedX+q[0]*starterOffset,padZ+padT+starterH/2,pedY+q[1]*starterOffset,0x405d76,'combined-column-starter','rod');
  });
}else if(code==='SET-KOL-001'&&w>0&&modelDepth>0&&h>0){add(w,h,modelDepth,x,z+h/2,y,0xaeb6bd,'structural-concrete-body');var cv=Math.min(w,modelDepth)*.12,bar=Math.min(w,modelDepth)*.07,tie=Math.max(.006,bar*.55);[[-1,-1],[-1,1],[1,-1],[1,1]].forEach(function(q){add(bar,h*.9,bar,x+q[0]*(w/2-cv),z+h/2,y+q[1]*(modelDepth/2-cv),0x526b82,'structural-column-main-bar','rod');});for(var k=0;k<Math.min(40,Math.ceil(h/.18));k++){var lev=z+cv+(h-2*cv)*k/Math.max(1,Math.min(40,Math.ceil(h/.18))-1);add(w-2*cv,tie,tie,x,lev,y-modelDepth/2+cv,0x526b82,'structural-column-tie','rod');add(w-2*cv,tie,tie,x,lev,y+modelDepth/2-cv,0x526b82,'structural-column-tie','rod');}
 }else if((code==='SET-SLF-001'||code==='SET-RNG-001')&&Number(d.length)>0&&w>0&&modelDepth>0){var L=Number(d.length),B=w,D=modelDepth,cv=Math.min(B,D)*.12,bar=Math.min(B,D)*.07,tie=Math.max(.006,bar*.55);add(L,D,B,x,z+D/2,y,code==='SET-SLF-001'?0x777f86:0x9aa5ad,'structural-concrete-body');[-1,1].forEach(function(q){add(L*.9,bar,bar,x,z+D/2+q*(D/2-cv),y+B/2-cv,0x526b82,'structural-longitudinal-bar','rod');add(L*.9,bar,bar,x,z+D/2+q*(D/2-cv),y-B/2+cv,0x526b82,'structural-longitudinal-bar','rod');});for(var si=0;si<Math.min(60,Math.ceil(L/.18));si++){var along=x-L/2+cv+(L-2*cv)*si/Math.max(1,Math.min(60,Math.ceil(L/.18))-1);add(tie,D-2*cv,tie,along,z+D/2,y-B/2+cv,0x526b82,'structural-stirrup-side','rod');add(tie,D-2*cv,tie,along,z+D/2,y+B/2-cv,0x526b82,'structural-stirrup-side','rod');}
 }else if(code==='POND-CAKAR-001'&&w>0&&modelDepth>0&&h>0){
  // Simple concrete footing and raised pedestal; reinforcement is a separate asset.
  var padT=h*.32,pedW=w*.30,pedD=modelDepth*.30;
  add(w,padT,modelDepth,x,z+padT/2,y,0x9aa3aa,'footing-concrete-pad');
  add(pedW,h*.68,pedD,x,z+padT+h*.34,y,0xb0b8be,'footing-pedestal');
 }
 var structuralCode=a.code,sd=a.dimensions||{},len=Number(sd.length)||0,bw=Number(sd.width)||0,dep=Number(sd.depth)||Number(sd.thickness)||0,ht=Number(sd.height)||0;
 if(structuralCode==='DIND-BATA-001'&&len>0&&h>0&&t>0){
  var finish=Math.min(.018,t*.12),core=Math.max(.02,t-finish*2);
  add(len,h,core,x,z+h/2,y,0xc58d68,'structural-wall-masonry-core');
  add(len,h,finish,x,z+h/2,y-t/2+finish/2,0xd7c8ad,'structural-wall-finish-outside');
  add(len,h,finish,x,z+h/2,y+t/2-finish/2,0xe8e3d8,'structural-wall-finish-inside');
 }
 // Internal structural representation: longitudinal reinforcement and stirrup cages.
 // These are inspection visuals only; bar sizes/spacing are placeholders until an engineer's schedule is supplied.
 var dia=Math.max(.008,Math.min(.016,Math.min(bw||.2,dep||.2)*.07)),cover=Math.max(.025,dia*2.5);
 function rebar(sx,sy,sz,px,py,pz,role){add(sx,sy,sz,px,py,pz,0x526b82,'structural-'+role,'rod');}
 if(['SLF-BET-001','RNG-BET-001','BAL-BET-001'].indexOf(structuralCode)>=0&&len>0&&bw>0&&dep>0){
  add(len,dep,bw,x,z+dep/2,y,COLORS[structuralCode]||0x858f98,'structural-concrete-body');
  var stirrupCount=Math.max(2,Math.min(24,Math.ceil(len/.18)+1)),stirrupW=Math.max(.006,dia*.65),innerW=Math.max(.01,bw-2*cover-stirrupW),innerH=Math.max(.01,dep-2*cover-stirrupW);
  var ix=Math.max(dia*2,bw/2-cover-stirrupW-dia/2),iz=Math.max(dia*2,dep/2-cover-stirrupW-dia/2);
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(function(q){rebar(len*.9,dia,dia,x,z+dep/2+q[1]*iz,y+q[0]*ix,'longitudinal-bar');});
  for(var st=0;st<stirrupCount;st++){
   var sx=x-len/2+cover+(len-2*cover)*(st/(stirrupCount-1));
   rebar(stirrupW,innerH,stirrupW,sx,z+dep/2,y-innerW/2,'stirrup-side');
   rebar(stirrupW,innerH,stirrupW,sx,z+dep/2,y+innerW/2,'stirrup-side');
   rebar(stirrupW,stirrupW,innerW,sx,z+dep-cover-stirrupW/2,y,'stirrup-top');
   rebar(stirrupW,stirrupW,innerW,sx,z+cover+stirrupW/2,y,'stirrup-bottom');
  }
 }else if(structuralCode==='KOL-BET-001'&&w>0&&h>0){
  var cd=Number(sd.depth)||w;add(w,h,cd,x,z+h/2,y,COLORS[structuralCode]||0xaeb6bd,'structural-concrete-body');
  var cd=Number(sd.depth)||w,cov=Math.max(.025,Math.min(w,cd)*.12),bar=Math.max(.01,Math.min(.018,w*.075));
  var ties=Math.max(3,Math.min(24,Math.ceil(h/.2)+1)),th=Math.max(.006,bar*.55),tw=Math.max(.01,w-2*cov-th),td=Math.max(.01,cd-2*cov-th);
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(function(q){rebar(bar,h*.9,bar,x+q[0]*(w/2-cov-th-bar/2),z+h/2,y+q[1]*(cd/2-cov-th-bar/2),'column-main-bar');});
  for(var ti=0;ti<ties;ti++){var ty=z+cov+(h-2*cov)*ti/(ties-1),sideY=cd/2-cov-th/2,sideX=w/2-cov-th/2;rebar(tw,th,th,x,ty,y-sideY,'column-tie');rebar(tw,th,th,x,ty,y+sideY,'column-tie');rebar(th,th,td,x-sideX,ty,y,'column-tie');rebar(th,th,td,x+sideX,ty,y,'column-tie');}
 }else if(structuralCode==='TUL-SLOOF-001'&&len>0&&bw>0&&dep>0){
  // Horizontal learning cage: four longitudinal bars and repeated closed stirrups.
  // All dimensions remain illustrative and must come from approved reinforcement drawings.
  var sdMain=Math.max(.006,Number(sd.mainBarDiameter)||.012),sdTie=Math.max(.006,Number(sd.tieDiameter)||.008),sdCover=Math.max(.02,Number(sd.cover)||.03),sdSpacing=Math.max(.05,Number(sd.tieSpacing)||.15),innerW=Math.max(.02,bw-2*sdCover-sdMain),innerD=Math.max(.02,dep-2*sdCover-sdMain),barZ=dep/2-sdCover-sdMain/2,barY=bw/2-sdCover-sdMain/2;
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(function(q){rebar(Math.max(.05,len-2*sdCover),sdMain,sdMain,x,z+q[0]*barZ,y+q[1]*barY,'sloof-longitudinal-bar');});
  var tieN=Math.max(2,Math.min(80,Math.ceil(len/sdSpacing)+1));
  for(var si=0;si<tieN;si++){var along=x-len/2+sdCover+(len-2*sdCover)*si/(tieN-1),sideY=bw/2-sdCover-sdTie/2,sideZ=dep/2-sdCover-sdTie/2;rebar(sdTie,innerD,sdTie,along,z,y-sideY,'sloof-stirrup-side');rebar(sdTie,innerD,sdTie,along,z,y+sideY,'sloof-stirrup-side');rebar(sdTie,innerW,sdTie,along,z+sideZ,y,'sloof-stirrup-top');rebar(sdTie,innerW,sdTie,along,z-sideZ,y,'sloof-stirrup-bottom');}
 }else if(structuralCode==='TUL-KOLOM-001'&&bw>0&&dep>0&&ht>0){
  // Standalone column cage for inspection in 3D; values are illustrative only.
  var mainD=Math.max(.006,Number(sd.mainBarDiameter)||.012),tieD=Math.max(.006,Number(sd.tieDiameter)||.008),cageCover=Math.max(.02,Number(sd.cover)||.03),innerX=Math.max(.02,bw-2*cageCover-mainD),innerY=Math.max(.02,dep-2*cageCover-mainD),barX=bw/2-cageCover-mainD/2,barY=dep/2-cageCover-mainD/2;
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(function(q){rebar(mainD,Math.max(.05,ht-2*cageCover),mainD,x+q[0]*barX,z+ht/2,y+q[1]*barY,'column-cage-main-bar');});
  var tieCount=Math.max(2,Math.min(60,Math.ceil(ht/(Number(sd.tieSpacing)||.15))+1));
  for(var ci=0;ci<tieCount;ci++){var level=z+cageCover+(ht-2*cageCover)*ci/(tieCount-1),edgeX=bw/2-cageCover-tieD/2,edgeY=dep/2-cageCover-tieD/2;rebar(innerX,tieD,tieD,x,level,y-edgeY,'column-cage-tie-front');rebar(innerX,tieD,tieD,x,level,y+edgeY,'column-cage-tie-back');rebar(tieD,tieD,innerY,x-edgeX,level,y,'column-cage-tie-side');rebar(tieD,tieD,innerY,x+edgeX,level,y,'column-cage-tie-side');}
 }else if((structuralCode==='POND-SET-001'||structuralCode==='PEL-BET-001'||structuralCode==='ATAP-PEL-001')&&len>0&&(Number(sd.width)||0)>0&&(Number(sd.thickness)||0)>0){
  var slabW=Number(sd.width)||w,slabT=Number(sd.thickness)||h;add(len,slabT,slabW,x,z+slabT/2,y,COLORS[structuralCode]||0xb8c0c5,'structural-concrete-body');var barD=Math.max(.008,Math.min(.014,slabT*.12)),slabCover=Math.min(cover,Math.max(.008,slabT*.2)),spacing=Math.max(.10,Math.min(.20,Math.min(len,slabW)/5)),barZ=z+slabCover+barD/2;
  for(var bx=-slabW/2+slabCover;bx<=slabW/2-slabCover+.001;bx+=spacing)rebar(len-2*slabCover,barD,barD,x,barZ,y+bx,'slab-rebar-x');
  for(var by=-len/2+slabCover;by<=len/2-slabCover+.001;by+=spacing)rebar(barD,barD,slabW-2*slabCover,x+by,barZ,y,'slab-rebar-y');
 }
 // Original multipart conceptual models for household/site objects. These are
 // dimension-driven scene parts, not manufacturer-specific product geometry.
 var dep=Number(d.depth)||.5;
 if(code==='FURN-SOFA-001'&&w>0&&h>0){
  var seatH=Math.min(.48,h*.56),arm=Math.max(.07,Math.min(.16,w*.1));
  add(w,seatH,dep*.78,x,z+seatH/2,y,0x8b705c,'sofa-seat');
  add(w,.12,dep*.18,x,z+seatH+.06,y+dep*.32,0x765c4b,'sofa-back');
  add(arm,seatH+.12,dep*.82,x-w/2+arm/2,z+(seatH+.12)/2,y,0x765c4b,'sofa-arm-left');
  add(arm,seatH+.12,dep*.82,x+w/2-arm/2,z+(seatH+.12)/2,y,0x765c4b,'sofa-arm-right');
  add(w*.42,.07,dep*.55,x-w*.25,z+seatH+.035,y,0xb59a80,'sofa-cushion-left');
  add(w*.42,.07,dep*.55,x+w*.25,z+seatH+.035,y,0xb59a80,'sofa-cushion-right');
 }else if(code==='FURN-FRIDGE-001'&&w>0&&h>0){
  add(w,h,dep,x,z+h/2,y,0xb8c2c8,'fridge-cabinet');
  add(w*.94,h*.98,.035,x,z+h/2,y-dep/2-.018,0xd6dde0,'fridge-door');
  add(.025,h*.24,.035,x+w*.34,z+h*.58,y-dep/2-.045,0x56636b,'fridge-handle');
  add(w*.9,.025,dep*.92,x,z+h*.68,y,0x87949a,'fridge-freezer-divider');
 }else if(code==='FURN-STOVE-001'&&w>0&&h>0){
  add(w,h,dep,x,z+h/2,y,0x454b50,'stove-body');
  add(w*.98,.025,dep*.98,x,z+h-.012,y,0x252b30,'stove-glass-top');
  for(var burnerX of [-.27,.27])for(var burnerY of [-.25,.25])add(Math.max(.08,w*.24),.018,Math.max(.08,dep*.24),x+burnerX*w,z+h+.012,y+burnerY*dep,0x9ba4a9,'stove-burner','cylinder');
 }else if(code==='VEH-CAR-001'&&w>0&&h>0){
  var carDep=dep, wheelR=Math.min(.32,Math.max(.16,h*.13));
  add(w*.94,h*.34,carDep*.94,x,z+wheelR*2,y,0x647f9a,'car-body');
  add(w*.72,h*.30,carDep*.48,x,z+wheelR*2+h*.28,y,0x7895a9,'car-cabin');
  add(w*.66,h*.22,carDep*.42,x,z+wheelR*2+h*.3,y,0x9bc3d1,'car-windows');
  for(var wx of [-1,1])for(var wy of [-1,1])add(wheelR*2,wheelR*2,wheelR*2,x+wx*w*.47,z+wheelR,y+wy*carDep*.31,0x252a2e,'car-wheel','cylinder',[0,0,Math.PI/2]);
 }else if(code==='VEH-MOTO-001'&&w>0&&h>0){
  var mr=Math.min(.32,Math.max(.18,h*.18));
  add(w*.22,h*.24,dep*.28,x,z+mr*2,y,0x9a4c35,'motor-frame');
  add(w*.3,h*.2,dep*.18,x,z+mr*2+h*.18,y,0x4d5960,'motor-seat');
  add(w*.24,h*.32,dep*.16,x,z+mr*2+h*.42,y,0x9a4c35,'motor-tank');
  for(var my of [-1,1])add(mr*2,mr*2,mr*2,x,z+mr,y+my*dep*.34,0x252a2e,'motor-wheel','cylinder',[0,0,Math.PI/2]);
 }else if(code==='PAGAR-PANEL-001'&&w>0&&h>0){
  var post=Math.max(.06,Math.min(.12,w*.04));
  add(w,.10,dep,x,z+h-.05,y,0x707a80,'fence-top-rail');
  add(w,.10,dep,x,z+.05,y,0x707a80,'fence-bottom-rail');
  add(post,h,dep,x-w/2+post/2,z+h/2,y,0x747e84,'fence-post-left');
  add(post,h,dep,x+w/2-post/2,z+h/2,y,0x747e84,'fence-post-right');
  var pickets=Math.max(3,Math.min(18,Math.floor(w/.18)));
  for(var pi=1;pi<pickets;pi++)add(post*.65,h*.88,dep*.7,x-w/2+w*pi/pickets,z+h/2,y,0x929ba0,'fence-picket');
 }else if(code==='SITE-TREE-001'&&w>0&&h>0){
  var trunk=Math.max(.12,w*.12),canopy=Math.min(w,h)*.78;
  add(trunk,h*.58,trunk,x,z+h*.29,y,0x795438,'tree-trunk','cylinder');
  add(canopy,h*.48,canopy,x,z+h*.72,y,0x477b4b,'tree-canopy-lower','cylinder');
  add(canopy*.72,h*.34,canopy*.72,x,z+h*.88,y,0x5c9259,'tree-canopy-upper','cylinder');
 }else if((code==='SITE-POOL-001'||code==='SITE-FISHPOND-001')&&w>0&&h>0){
  var wallT=.12,baseT=.15,waterZ=z+h*.58;
  add(w,baseT,dep,x,z+baseT/2,y,0x8b999f,'pond-base');
  add(w,waterZ,wallT,x,z+waterZ/2,y-dep/2+wallT/2,0xb9c6ca,'pond-wall-front');
  add(w,waterZ,wallT,x,z+waterZ/2,y+dep/2-wallT/2,0xb9c6ca,'pond-wall-back');
  add(wallT,waterZ,dep,x-w/2+wallT/2,z+waterZ/2,y,0xb9c6ca,'pond-wall-left');
  add(wallT,waterZ,dep,x+w/2-wallT/2,z+waterZ/2,y,0xb9c6ca,'pond-wall-right');
  add(w-wallT*2,.025,dep-wallT*2,x,z+waterZ*.72,y,0x5ba9c8,'pond-water');
 }else if(code==='SITE-CARPORT-001'&&w>0&&h>0){
  var cp=.10;
  add(w,.10,dep,x,z+h-.08,y,0x87949c,'carport-roof');
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(function(q){add(cp,h-.1,cp,x+q[0]*(w/2-cp/2),z+(h-.1)/2,y+q[1]*(dep/2-cp/2),0x65737d,'carport-post');});
 }else if(code==='SITE-GATE-001'&&w>0&&h>0){
  var rail=Math.max(.05,h*.07);
  add(w,rail,dep,x,z+rail/2,y,0x6c7880,'gate-bottom');
  add(w,rail,dep,x,z+h-rail/2,y,0x6c7880,'gate-top');
  add(rail,h,dep,x-w/2+rail/2,z+h/2,y,0x59666f,'gate-hinge-post');
  add(rail,h,dep,x+w/2-rail/2,z+h/2,y,0x59666f,'gate-latch-post');
  for(var gi=1;gi<10;gi++)add(Math.max(.025,rail*.45),h*.82,dep*.65,x-w/2+w*gi/10,z+h/2,y,0x87949c,'gate-slat');
 }else if(code==='SITE-GARDEN-001'&&w>0&&h>0){
  add(w,.08,dep,x,z+.04,y,0x62834b,'garden-bed');
  for(var gx=1;gx<4;gx++)add(.025,.025,dep*.88,x-w/2+w*gx/4,z+.095,y,0x9aaa78,'garden-row');
  for(var gy=1;gy<4;gy++)add(w*.88,.025,.025,x,z+.095,y-dep/2+dep*gy/4,0x9aaa78,'garden-row');
 }else if(code==='SITE-STAIR-001'&&w>0&&h>0){
  var steps=8,stepH=Math.max(.12,h/steps),stepD=dep/steps;
  for(var si=0;si<steps;si++)add(w,stepH*(si+1),stepD,x,z+stepH*(si+1)/2,y+dep/2-stepD*(si+.5),0x9a9b96,'stair-step');
 }else if(code==='BATH-WASHER-001'&&w>0&&h>0){
  add(w,h,dep,x,z+h/2,y,0xc5cdd1,'washer-body');
  add(w*.62,h*.52,.035,x,z+h*.48,y-dep/2-.02,0x71838d,'washer-door-frame','cylinder',[Math.PI/2,0,0]);
  add(w*.45,h*.38,.04,x,z+h*.48,y-dep/2-.045,0x33434d,'washer-door-glass','cylinder',[Math.PI/2,0,0]);
  add(w*.7,.045,.04,x,z+h*.88,y-dep/2-.03,0x87949c,'washer-control');
 }else if(code==='BATH-SHOWER-001'&&w>0&&h>0){
  var glass=.025;
  add(w,.06,dep,x,z+.03,y,0xb9c9ce,'shower-base');
  add(glass,h*.85,dep*.75,x-w/2+glass/2,z+h*.425,y,0x8bc8df,'shower-glass-side');
  add(w*.72,h*.85,glass,x+w*.14,z+h*.425,y-dep/2+glass/2,0x8bc8df,'shower-glass-front');
  add(.035,h*.55,.035,x+w*.32,z+h*.7,y-dep*.25,0x87949c,'shower-pipe');
  add(.24,.035,.24,x+w*.32,z+h*.96,y-dep*.25,0x87949c,'shower-head','cylinder');
 }else if(code==='FURN-TV-001'&&w>0&&h>0){
  add(w,h,dep,x,z+h/2,y,0x313b43,'tv-body');
  add(w*.94,h*.9,.018,x,z+h/2,y-dep/2-.012,0x18252d,'tv-screen');
  add(w*.06,.12,.04,x,z+.06,y,0x87949c,'tv-stand');
 }
 // Bedroom furniture is modelled as independently selectable grouped sub-parts.
 if(code.indexOf('BD-')===0&&w>0){
  var dep=Number(d.depth)||.5,hei=Number(d.height)||.5;
  function furniture(sx,sy,sz,px,py,pz,color,role){add(sx,sz,sy,px,pz,py,color,role||code+'-part');}
  if(code==='BD-BED-001'){
   var leg=.07,rail=.09;
   [[-w/2+leg/2,-dep/2+leg/2],[w/2-leg/2,-dep/2+leg/2],[-w/2+leg/2,dep/2-leg/2],[w/2-leg/2,dep/2-leg/2]].forEach(function(q){furniture(leg,leg,hei,x+q[0],y+q[1],hei/2,0x795b43,'bed-leg');});
   furniture(w,rail,.10,x,y-dep/2+rail/2,hei-.05,0x795b43,'bed-side-rail');
   furniture(w,rail,.10,x,y+dep/2-rail/2,hei-.05,0x795b43,'bed-side-rail');
   furniture(rail,dep,.10,x-w/2+rail/2,y,hei-.05,0x795b43,'bed-end-rail');
   furniture(rail,dep,.10,x+w/2-rail/2,y,hei-.05,0x795b43,'bed-head-rail');
   furniture(w,rail,.72,x,y-dep/2+rail/2,hei,0x8a684e,'bed-headboard');
   furniture(w-2*rail,dep-2*rail,.035,x,y,hei-.0175,0x8a684e,'bed-support-platform');
  }else if(code==='BD-MAT-001'){
   furniture(w,dep,hei,x,y,z+hei/2,0xe8e3d9,'mattress');
  }else if(code==='BD-PIL-001'){
   furniture(w,dep,hei,x-w*.56,y,z+hei/2,0xf5f1e8,'pillow-left');
   furniture(w,dep,hei,x+w*.56,y,z+hei/2,0xf5f1e8,'pillow-right');
  }else if(code==='BD-WRD-001'){
   furniture(w,dep,hei,x,y,z+hei/2,0x9a795b,'wardrobe-body');
   furniture(w*.48,.035,hei*.92,x-w*.245,y-dep/2-.02,z+hei*.5,0xb18e6d,'wardrobe-door-left');
   furniture(w*.48,.035,hei*.92,x+w*.245,y-dep/2-.02,z+hei*.5,0xb18e6d,'wardrobe-door-right');
   furniture(w*.92,dep*.88,.025,x,y,z+hei*.34,0xd0b99d,'wardrobe-shelf');
   furniture(w*.92,dep*.88,.025,x,y,z+hei*.67,0xd0b99d,'wardrobe-shelf');
  }else if(code==='BD-NSD-001'){
   furniture(w,dep,hei*.82,x,y,z+hei*.41,0x987451,'nightstand-body');
   furniture(w*.9,.025,hei*.22,x,y-dep/2-.015,z+hei*.62,0xc29c6d,'nightstand-drawer');
   furniture(w*1.08,dep*1.08,.045,x,y,z+hei*.84,0x6f5138,'nightstand-top');
  }else if(code==='BD-DSK-001'){
   furniture(w,dep,.07,x,y,z+hei-.035,0x8a694a,'desk-top');
   var legx=w*.42,legy=dep*.4;
   [[-legx,-legy],[legx,-legy],[-legx,legy],[legx,legy]].forEach(function(q){furniture(.045,.045,hei-.07,x+q[0],y+q[1],(hei-.07)/2,0x514b45,'desk-leg');});
  }else if(code==='BD-CHR-001'){
   furniture(w,dep*.9,.09,x,y+dep*.04,z+hei*.48,0x6b6258,'chair-seat');
   furniture(w*.92,.07,hei*.48,x,y+dep*.42,z+hei*.74,0x6b6258,'chair-back');
   [[-w*.38,-dep*.35],[w*.38,-dep*.35],[-w*.38,dep*.35],[w*.38,dep*.35]].forEach(function(q){furniture(.04,.04,hei*.48,x+q[0],y+q[1],hei*.24,0x514b45,'chair-leg');});
  }else if(code==='BD-MIR-001'){
   furniture(w,dep,hei,x,y,z+hei/2,0x8fc4d3,'mirror-glass');
   var frame=.035;furniture(w+.04,dep,frame,x,y,z+frame/2,0x765c45,'mirror-frame-top');furniture(w+.04,dep,frame,x,y,z+hei-frame/2,0x765c45,'mirror-frame-bottom');furniture(frame,dep,hei,x-w/2,y,z+hei/2,0x765c45,'mirror-frame-left');furniture(frame,dep,hei,x+w/2,y,z+hei/2,0x765c45,'mirror-frame-right');
  }else if(code==='BD-CRT-001'){
   furniture(w*.44,dep,hei,x-w*.27,y,z+hei/2,0x7d91a6,'curtain-left');
   furniture(w*.44,dep,hei,x+w*.27,y,z+hei/2,0x7d91a6,'curtain-right');
   furniture(w*1.05,.035,.035,x,y,z+hei+.025,0x6c7277,'curtain-rod');
  }
 }
 var alignment=ringBeamAlignment(a,instances);
 if(alignment.x||alignment.y)parts.forEach(function(part){part.position[0]+=alignment.x;part.position[2]-=alignment.y;});
 // Apply each asset's plan rotation to every generated sub-part, including its internal steel cage.
 var turn=((Number(a.rotation)||0)%360+360)%360;
 if(turn===90||turn===180||turn===270){
  parts.forEach(function(part){
   var dx=part.position[0]-x,dz=part.position[2]-y;
   if(turn===90){part.position[0]=x+dz;part.position[2]=y-dx;}
   else if(turn===180){part.position[0]=x-dx;part.position[2]=y-dz;}
   else {part.position[0]=x-dz;part.position[2]=y+dx;}
   var angle=(turn===90?-1:turn===270?1:2)*Math.PI/2;
   if(part.shape==='rod'){
    if(turn===90||turn===270){var swap=part.size[0];part.size[0]=part.size[2];part.size[2]=swap;}
   }else if(part.shape==='cylinder'||part.rotation.some(function(v){return v!==0}))part.rotation[1]+=angle;
   else if(turn===90||turn===270){var swapBox=part.size[0];part.size[0]=part.size[2];part.size[2]=swapBox;}
  });
 }
 return parts;
}
var FINISH_TEXTURES=Object.create(null);
function tileTexture(){
 if(FINISH_TEXTURES.tile)return FINISH_TEXTURES.tile;
 var c=document.createElement('canvas');c.width=256;c.height=256;
 var x=c.getContext('2d');
 x.fillStyle='#aaa9a4';x.fillRect(0,0,256,256);
 // Four ceramic tiles with a fine grout gap and restrained stone-like variation.
 for(var row=0;row<2;row++)for(var col=0;col<2;col++){
  var ox=col*128,oy=row*128,seed=(row*7+col*13+19);
  x.fillStyle='#bdbbb4';x.fillRect(ox+3,oy+3,122,122);
  x.fillStyle='rgba(255,255,255,.22)';x.fillRect(ox+5,oy+5,118,2);x.fillRect(ox+5,oy+5,2,118);
  x.fillStyle='rgba(65,65,60,.10)';x.fillRect(ox+5,oy+121,118,2);x.fillRect(ox+121,oy+5,2,118);
  for(var n=0;n<95;n++){
   seed=(seed*9301+49297)%233280;
   var px=ox+7+(seed/233280)*114;
   seed=(seed*9301+49297)%233280;
   var py=oy+7+(seed/233280)*114;
   var alpha=.012+(seed/233280)*.035;
   x.fillStyle='rgba(74,76,73,'+alpha.toFixed(3)+')';x.fillRect(px,py,1.2,1.2);
  }
  x.fillStyle='rgba(255,255,255,.035)';x.fillRect(ox+8,oy+8,112,112);
 }
 x.strokeStyle='#777872';x.lineWidth=3;x.beginPath();x.moveTo(0,0);x.lineTo(256,0);x.moveTo(0,0);x.lineTo(0,256);x.stroke();
 var t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace||THREE.LinearSRGBColorSpace;t.anisotropy=4;
 FINISH_TEXTURES.tile=t;return t;
}

function finishTexture(kind){
 if(FINISH_TEXTURES[kind])return FINISH_TEXTURES[kind];
 var c=document.createElement('canvas');c.width=128;c.height=128;
 var x=c.getContext('2d');
 if(kind==='wood'){
  x.fillStyle='#9a795b';x.fillRect(0,0,128,128);
  for(var i=0;i<38;i++){var yy=(i*17)%128;x.strokeStyle=i%4===0?'rgba(55,35,20,.22)':'rgba(235,205,165,.13)';x.lineWidth=i%5===0?2:1;x.beginPath();x.moveTo(0,yy);x.bezierCurveTo(34,yy-5,80,yy+5,128,yy-2);x.stroke();}
 }else if(kind==='fabric'){
  x.fillStyle='#e7e1d7';x.fillRect(0,0,128,128);
  for(var j=0;j<128;j+=4){x.strokeStyle=j%8===0?'rgba(90,90,90,.10)':'rgba(255,255,255,.18)';x.beginPath();x.moveTo(j,0);x.lineTo(j,128);x.moveTo(0,j);x.lineTo(128,j);x.stroke();}
 }else if(kind==='curtain'){
  x.fillStyle='#7d91a6';x.fillRect(0,0,128,128);
  for(var k=0;k<128;k+=12){x.fillStyle='rgba(255,255,255,.10)';x.fillRect(k,0,4,128);x.fillStyle='rgba(20,35,55,.08)';x.fillRect(k+5,0,3,128);}
 }
 var t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace||THREE.LinearSRGBColorSpace;FINISH_TEXTURES[kind]=t;return t;
}
function finishedMaterial(part){
 var role=part.role||'',kind=null,rough=.55,metal=.02,transparent=false,opacity=1;
 if(/bed-|wardrobe-|nightstand-|desk-|mirror-frame|curtain-rod/.test(role)){kind='wood';rough=.72;}
 if(/mattress|pillow|chair-seat|chair-back/.test(role)){kind='fabric';rough=.95;}
 if(/curtain-/.test(role)){kind='curtain';rough=.98;}
 if(/mirror-glass|window-glass/.test(role)){rough=.12;metal=.12;transparent=true;opacity=.4;}
 if(/door-hinge|door-handle/.test(role)){rough=.28;metal=.62;}
 var options={color:part.color,roughness:rough,metalness:metal,transparent:transparent,opacity:opacity};
 if(kind)options.map=finishTexture(kind);
 return new THREE.MeshStandardMaterial(options);
}
function Viewer(canvas,status){
 this.canvas=canvas;this.canvas.style.touchAction='none';this.status=status;this.instances=[];this.cutaway=false;this.wireframe=false;this.airflowEnabled=false;this.airflowGroup=null;this.airflowCurves=[];this.ready=false;this.selectedId=null;this.selectedPartRole=null;
 if(!window.THREE||!THREE.OrbitControls)throw new Error('Pustaka 3D belum termuat. Periksa koneksi internet lalu muat ulang.');
 this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x252d35);
 this.camera=new THREE.PerspectiveCamera(42,1,.01,1000);
 this.renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true,alpha:false,powerPreference:'low-power'});
 var mobileViewport=(window.innerWidth||1024)<=760;this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,mobileViewport?1.25:1.6));
 this.renderer.shadowMap.enabled=false;
 this.scene.add(new THREE.HemisphereLight(0xffffff,0x77818b,1.45));
 var light=new THREE.DirectionalLight(0xffffff,1.05);light.position.set(7,12,8);this.scene.add(light);
 this.controls=new THREE.OrbitControls(this.camera,canvas);this.controls.enableDamping=true;this.controls.dampingFactor=.08;this.controls.enableRotate=true;this.controls.enablePan=true;this.controls.minDistance=1.2;this.controls.maxDistance=80;this.controls.maxPolarAngle=Math.PI*.49;
 // Explicit mobile gestures: one finger orbits the complete model; two fingers zoom/pan.
 if(this.controls.touches&&THREE.TOUCH){this.controls.touches.ONE=THREE.TOUCH.ROTATE;this.controls.touches.TWO=THREE.TOUCH.DOLLY_PAN;}
 this.group=new THREE.Group();this.group.name='TukangKitCompleteModel';this.scene.add(this.group);
 var grid=new THREE.GridHelper(30,60,0x788795,0x46535f);grid.position.y=-.012;this.scene.add(grid);
 this.resize();var self=this;this._resize=function(){self.resize();};window.addEventListener('resize',this._resize);this._resizeObserver=typeof ResizeObserver!=='undefined'?new ResizeObserver(function(){self.resize();}):null;if(this._resizeObserver)this._resizeObserver.observe(this.canvas.parentElement||this.canvas);
 this._tapStart=null;this.moveMode=false;this.snapEnabled=false;this.snapGrid=.05;this._drag=null;
 this._pointerDown=function(e){
  if(e.isPrimary===false)return;
  // Movement is gated by the explicit move-mode control. Outside that mode,
  // OrbitControls handles gestures and pointerup handles simple tap selection.
  if(!self.moveMode){self._tapStart={x:e.clientX,y:e.clientY};return;}
  // Use the exact same hit-test as a normal tap. This prevents a mismatch where
  // tap selection succeeds on pointerup but drag-start uses a different raycast.
  var id=self.pick(e.clientX,e.clientY);
  if(id){
   var asset=self.instances.find(function(a){return a.id===id;});
   var rect=self.canvas.getBoundingClientRect();
   self.camera.updateMatrixWorld(true);
   var right=new THREE.Vector3().setFromMatrixColumn(self.camera.matrixWorld,0);
   var up=new THREE.Vector3().setFromMatrixColumn(self.camera.matrixWorld,1);
   var distance=self.camera.position.distanceTo(self.controls.target);
   var scale=(2*distance*Math.tan(self.camera.fov*Math.PI/360))/Math.max(1,rect.height);
   self._drag={id:id,lastX:e.clientX,lastY:e.clientY,scale:scale,right:right,up:up,pointerId:e.pointerId,moved:false,origin:{x:Number(asset&&asset.position&&asset.position.x)||0,y:Number(asset&&asset.position&&asset.position.y)||0}};
   if(typeof self.onAssetMoveStart==='function')self.onAssetMoveStart(id,asset);
   self.controls.enabled=false;
   if(self.canvas.setPointerCapture&&e.pointerId!==undefined){try{self.canvas.setPointerCapture(e.pointerId);}catch(ignore){}}
   if(self.status)self.status.textContent='Aset siap dipindahkan: '+(asset?asset.name:id)+'. Geser jari sekarang.';
   e.preventDefault();e.stopImmediatePropagation();return;
  }
  self._tapStart={x:e.clientX,y:e.clientY};
 };
 this._pointerMove=function(e){
  if(!self._drag||e.pointerId!==self._drag.pointerId||self._drag.blocked)return;
  var sx=e.clientX-self._drag.lastX,sy=e.clientY-self._drag.lastY;
  if(Math.abs(sx)+Math.abs(sy)<.5)return;
  var delta=new THREE.Vector3(
   (self._drag.right.x*sx-self._drag.up.x*sy)*self._drag.scale,0,
   (self._drag.right.z*sx-self._drag.up.z*sy)*self._drag.scale
  );
  var dx=delta.x,dz=delta.z;
  if(Math.abs(dx)+Math.abs(dz)<.00001)return;
  var asset=self.instances.find(function(a){return a.id===self._drag.id;});
  if(!asset)return;
  var previous={x:Number(asset.position&&asset.position.x)||0,y:Number(asset.position&&asset.position.y)||0};
  var rawTarget={x:previous.x+dx,y:previous.y-dz},target=rawTarget;
  asset.position=asset.position||{};
  // Optional 5 cm precision grid inspired by professional plan editors.
  // It is OFF by default; when a snapped point would cross a wall, retain the
  // unsnapped finger position if that position is valid.
  if(self.snapEnabled&&window.TukangKitAssetSnap){
   var snapped=window.TukangKitAssetSnap.snapPosition(rawTarget,self.snapGrid);
   asset.position.x=snapped.x;asset.position.y=snapped.y;
   if(canPlaceAsset(asset,self.instances,previous))target=snapped;
   else target=rawTarget;
  }
  asset.position.x=target.x;asset.position.y=target.y;
  var appliedDelta=new THREE.Vector3(target.x-previous.x,0,-(target.y-previous.y));
  // Apply the same physical wall-solid collision rule on EVERY drag step,
  // not only when the pointer is released. The previous position is supplied so
  // furniture can always be pulled out of an invalid overlap, but cannot move
  // farther into a wall or finish a drag inside its thickness.
  var candidate=footprint(asset);
  var allowed=canPlaceAsset(asset,self.instances,previous);
  if(candidate&&!allowed){
   asset.position.x=previous.x;asset.position.y=previous.y;
   self._drag.lastX=e.clientX;self._drag.lastY=e.clientY;
   if(self.status)self.status.textContent='Batas benturan dinding tercapai. Furnitur tidak boleh masuk ke ketebalan tembok.';
   e.preventDefault();e.stopImmediatePropagation();return;
  }
  self.group.traverse(function(o){if(o!==self.group&&o.userData&&o.userData.assetId===self._drag.id)o.position.add(appliedDelta);});
  self._drag.lastX=e.clientX;self._drag.lastY=e.clientY;self._drag.moved=true;self.group.updateMatrixWorld(true);
  if(typeof self.onAssetMove==='function')self.onAssetMove(self._drag.id,asset);
  if(self.status)self.status.textContent='Geser aktif: '+(asset?asset.name:'aset')+' • posisi sedang diperbarui.';
  e.preventDefault();e.stopImmediatePropagation();
 };
 this._pointerUp=function(e){
  if(self._drag&&e.pointerId===self._drag.pointerId){
   var pointerId=self._drag.pointerId,dragState=self._drag,moved=dragState.moved,dragged=self.instances.find(function(a){return a.id===dragState.id;});
   // Every pointer-move step has already enforced wall collision. Do not validate
   // against the drag origin here: an asset may start trapped inside a wall and
   // must be allowed to remain at a safer intermediate position while being pulled out.
   if(typeof self.onAssetMoveEnd==='function')self.onAssetMoveEnd(dragState.id,dragged,moved);
   self._drag=null;self.controls.enabled=true;
   if(self.status&&moved)self.status.textContent='Posisi '+(dragged?dragged.name:'aset')+' berubah. Perubahan denah 2D ikut diperbarui.';
   if(self.canvas.releasePointerCapture&&pointerId!==undefined&&self.canvas.hasPointerCapture&&self.canvas.hasPointerCapture(pointerId)){try{self.canvas.releasePointerCapture(pointerId);}catch(ignore){}}
   e.preventDefault();e.stopImmediatePropagation();return;
  }
  if(!e.isPrimary||!self._tapStart)return;
  var dx=e.clientX-self._tapStart.x,dy=e.clientY-self._tapStart.y;self._tapStart=null;
  if(dx*dx+dy*dy>64)return;
  self.pick(e.clientX,e.clientY);
 };
 canvas.addEventListener('pointerdown',this._pointerDown,true);
 // Track the captured pointer at window level so Android browsers cannot lose a drag
 // when the finger crosses a canvas edge or another overlay.
 window.addEventListener('pointermove',this._pointerMove,true);
 window.addEventListener('pointerup',this._pointerUp,true);
 this._pointerCancel=function(e){if(self._drag&&e&&e.pointerId!==undefined&&self._drag.pointerId!==e.pointerId)return;if(self._drag&&typeof self.onAssetMoveEnd==='function'){var cancelled=self._drag,asset=self.instances.find(function(a){return a.id===cancelled.id;});self.onAssetMoveEnd(cancelled.id,asset,cancelled.moved);}self._tapStart=null;self._drag=null;self.controls.enabled=true;};
 window.addEventListener('pointercancel',this._pointerCancel,true);
 this._animate=function(now){if(!self.ready)return;self._raf=requestAnimationFrame(self._animate);self.controls.update();self.updateAirflow(now||0);self.renderer.render(self.scene,self.camera);};this.ready=true;this._animate();
}
Viewer.prototype.setMoveMode=function(enabled){this.moveMode=!!enabled;this._drag=null;this.controls.enabled=true;this.controls.enableRotate=!this.moveMode;this.controls.enablePan=!this.moveMode;this.controls.enableZoom=true;this.renderer.render(this.scene,this.camera);};
Viewer.prototype.setSnapMode=function(enabled,grid){this.snapEnabled=!!enabled;var value=Number(grid);this.snapGrid=Number.isFinite(value)&&value>=.01&&value<=1?value:.05;this.renderer.render(this.scene,this.camera);return {enabled:this.snapEnabled,grid:this.snapGrid};};
Viewer.prototype.resize=function(){if(!this.canvas||!this.renderer||!this.camera)return;var rect=this.canvas.getBoundingClientRect(),parent=this.canvas.parentElement,parentRect=parent?parent.getBoundingClientRect():rect,w=Math.floor(rect.width||parentRect.width||0),h=Math.floor(rect.height||this.canvas.clientHeight||390);if(w<1)return;h=Math.max(260,h);this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();if(this.ready)this.renderer.render(this.scene,this.camera);};
function attachGlbReplacement(viewer,asset,fallbackMesh){
 var glbEligibleCodes=['BD-BED-001','BD-WRD-001','BD-DSK-001','BD-CHR-001','BD-NSD-001','BD-MIR-001','FURN-SOFA-001','FURN-FRIDGE-001','FURN-STOVE-001','VEH-CAR-001','VEH-MOTO-001','KLOSET-001','WASTAFEL-001','KIP-PLF-001','BATH-WASHER-001','BATH-SHOWER-001','FURN-TV-001'];
 if(!asset||glbEligibleCodes.indexOf(asset.code)<0||!asset.glbUrl||!window.PUDIMAXGLB||typeof window.PUDIMAXGLB.cloneModel!=='function')return;
 var url=asset.glbUrl,expected=fallbackMesh.userData.assetId;
 window.PUDIMAXGLB.cloneModel(url).then(function(result){
  if(!result||!result.scene||fallbackMesh.parent!==viewer.group){if(result&&result.scene)window.PUDIMAXGLB.disposeClone(result.scene);return;}
  var root=result.scene,box=new THREE.Box3().setFromObject(root),raw=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
  if(!(raw.x>0&&raw.y>0&&raw.z>0)){window.PUDIMAXGLB.disposeClone(root);return;}
  var target=fallbackMesh.geometry&&fallbackMesh.geometry.parameters||{},targetW=Number(target.width)||raw.x,targetH=Number(target.height)||raw.y,targetD=Number(target.depth)||raw.z;
  root.scale.set(targetW/raw.x,targetH/raw.y,targetD/raw.z);
  root.position.set(fallbackMesh.position.x-center.x*root.scale.x,fallbackMesh.position.y-center.y*root.scale.y,fallbackMesh.position.z-center.z*root.scale.z);
  root.rotation.copy(fallbackMesh.rotation);
  root.userData.assetCode=asset.code;root.userData.assetId=expected;root.userData.glbUrl=url;root.userData.glbInstance=true;
  viewer.group.add(root);viewer.group.remove(fallbackMesh);
  if(fallbackMesh.geometry)fallbackMesh.geometry.dispose();
  if(fallbackMesh.material){if(Array.isArray(fallbackMesh.material))fallbackMesh.material.forEach(function(m){m.dispose();});else fallbackMesh.material.dispose();}
  viewer.renderer.render(viewer.scene,viewer.camera);
 }).catch(function(){/* Keep the parametric fallback when an optional GLB is unavailable. */});
}
Viewer.prototype.load=function(instances){
 this.resize();
 this.airflowEnabled=false;this.airflowGroup=null;this.airflowCurves=[];this.instances=instances||[];while(this.group.children.length){var stale=this.group.children[0];this.group.remove(stale);if(stale.userData&&stale.userData.glbInstance&&window.PUDIMAXGLB&&window.PUDIMAXGLB.disposeClone){window.PUDIMAXGLB.disposeClone(stale);continue;}if(stale.geometry)stale.geometry.dispose();var materials=[];['material','solidMaterial','wireMaterial','cutawayMaterial','wallOriginalMaterial','cutawayWallMaterial'].forEach(function(key){var value=stale.userData&&stale.userData[key]||stale[key];if(value)(Array.isArray(value)?value:[value]).forEach(function(m){if(m&&materials.indexOf(m)<0)materials.push(m);});});materials.forEach(function(m){m.dispose();});}
 var bounds=new THREE.Box3(),self=this;
 this.instances.forEach(function(a){
  var p=a.position||{};
  var special=metadataParts(a,self.instances);
  if(special.length){
   special.forEach(function(part){
    var g;if(part.shape==='fan-blade'){var bladeShape=new THREE.Shape(),root=part.size[0]*.075,tip=part.size[0]*.49;bladeShape.moveTo(root,-part.size[0]*.045);bladeShape.quadraticCurveTo(part.size[0]*.22,-part.size[0]*.085,tip,-part.size[0]*.025);bladeShape.quadraticCurveTo(part.size[0]*.535,0,tip,part.size[0]*.035);bladeShape.quadraticCurveTo(part.size[0]*.34,part.size[0]*.075,root,part.size[0]*.045);bladeShape.closePath();g=new THREE.ExtrudeGeometry(bladeShape,{depth:part.size[1],bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:part.size[1]*.18,bevelThickness:part.size[1]*.18,curveSegments:8});g.translate(0,0,-part.size[1]/2);g.rotateX(-Math.PI/2);}else if(part.shape==='rod'){var axis=part.size.indexOf(Math.max.apply(Math,part.size)),cross=part.size.filter(function(v,i){return i!==axis;}),radius=Math.max(.002,Math.min(cross[0],cross[1])/2),length=part.size[axis];g=new THREE.CylinderGeometry(radius,radius,length,12);if(axis===0)g.rotateZ(Math.PI/2);else if(axis===2)g.rotateX(Math.PI/2);}else if(part.shape==='rock'){g=new THREE.DodecahedronGeometry(1,0);g.scale(part.size[0]/2,part.size[1]/2,part.size[2]/2);}else if(part.shape==='cylinder'){g=new THREE.CylinderGeometry(Math.max(part.size[0],part.size[2])/2,Math.max(part.size[0],part.size[2])/2,part.size[1],16);}else g=new THREE.BoxGeometry(part.size[0],part.size[1],part.size[2]);
    if(part.rotation&&part.rotation.some(function(v){return v!==0;})){g.rotateX(part.rotation[0]);g.rotateY(part.rotation[1]);g.rotateZ(part.rotation[2]);}
    var m=finishedMaterial(part);
    var piece=new THREE.Mesh(g,m);piece.position.set(part.position[0],part.position[1],part.position[2]);
    piece.userData.assetCode=a.code;piece.userData.assetId=a.id;piece.userData.baseColor=part.color;piece.userData.componentRole=part.role;piece.userData.geometryShape=part.shape||'box';piece.userData.structuralInternal=isStructuralInternalRole(part.role);piece.userData.structuralSolid=part.role==='structural-concrete-body';if(piece.userData.structuralSolid)piece.userData.solidMaterial=m;if(piece.userData.structuralInternal)piece.visible=false;
    self.group.add(piece);bounds.expandByObject(piece);
   });
   return;
  }
  var s=size(a);if(!s||s.some(function(n){return !Number.isFinite(Number(n))||Number(n)<=0;}))return;
  var geometry=a.code==='TUL-BESI-001'?new THREE.CylinderGeometry(Number(a.dimensions.diameter)/2,Number(a.dimensions.diameter)/2,Number(a.dimensions.length),12):new THREE.BoxGeometry(Number(s[0]),Number(s[2]),Number(s[1]));
  if(a.code==='TUL-BESI-001')geometry.rotateZ(Math.PI/2);
  var isRoomFloor=a.id==='room-floor-001';
  var genericOptions={color:COLORS[a.code]||0x9ba5aa,roughness:.82,metalness:a.code==='TUL-BESI-001'?.42:.02};
  var material=new THREE.MeshStandardMaterial(genericOptions);
  var mesh=new THREE.Mesh(geometry,material),p=a.position||{};
  if(a.code==='TUL-BESI-001'){mesh.rotation.x=-Math.PI/2;}
  else {mesh.position.set((Number(p.x)||0),(Number(p.z)||0)+Number(s[2])/2,-(Number(p.y)||0));}
  if([90,180,270].indexOf(Number(a.rotation))>=0)mesh.rotation.y=Number(a.rotation)*Math.PI/180;
  mesh.userData.assetCode=a.code;mesh.userData.assetId=a.id;mesh.userData.baseColor=COLORS[a.code]||0x9ba5aa;attachGlbReplacement(self,a,mesh);mesh.userData.structuralSolid=['POND-SET-001','KOL-BET-001','SLF-BET-001','BAL-BET-001','RNG-BET-001','DIND-BATA-001','PEL-BET-001','ATAP-PEL-001'].indexOf(a.code)>=0;if(mesh.userData.structuralSolid)mesh.userData.solidMaterial=material;self.group.add(mesh);bounds.expandByObject(mesh);
  if(isRoomFloor){
   var tileMap=tileTexture().clone();tileMap.needsUpdate=true;tileMap.repeat.set(Math.max(1,Number(s[0])/1.2),Math.max(1,Number(s[1])/1.2));
   var tileMat=new THREE.MeshStandardMaterial({color:0xffffff,map:tileMap,bumpMap:tileMap,bumpScale:.0025,roughness:.38,metalness:.01});
   var top=new THREE.Mesh(new THREE.PlaneGeometry(Number(s[0]),Number(s[1])),tileMat);
   top.rotation.x=-Math.PI/2;top.position.set(mesh.position.x,mesh.position.y+Number(s[2])/2+.002,mesh.position.z);
   top.userData.assetCode=a.code;top.userData.assetId=a.id;top.userData.baseColor=0xbdbbb4;top.userData.componentRole='ceramic-tile-finish';
   self.group.add(top);bounds.expandByObject(top);
  }
 });
 if(bounds.isEmpty()){this.status.textContent='Belum ada bentuk 3D yang dapat ditampilkan. Periksa data ukuran dan kode aset.';return {ok:false,count:0,message:this.status.textContent};}
 var center=bounds.getCenter(new THREE.Vector3()),size3=bounds.getSize(new THREE.Vector3());this.group.position.set(-center.x,-bounds.min.y,-center.z);
 var maxDim=Math.max(size3.x,size3.y,size3.z,2),dist=maxDim*2.35;
 this.camera.position.set(dist*.95,dist*.72,dist*1.15);this.camera.near=Math.max(.01,maxDim/1000);this.camera.far=maxDim*30;this.camera.updateProjectionMatrix();
 this.controls.target.set(0,size3.y*.5,0);this.controls.minDistance=maxDim*.55;this.controls.maxDistance=maxDim*12;this.controls.update();this._outsideCamera={position:this.camera.position.clone(),target:this.controls.target.clone()};this.renderer.render(this.scene,this.camera);return {ok:true,count:this.group.children.length,instanceCount:this.instances.length};
};
Viewer.prototype.setView=function(view){
 if(!this.ready||!this.group||!this.camera)return {ok:false,message:'Model 3D belum siap.'};
 if(view==='inside'){this.setCutaway(true);return {ok:true,view:view};}
 if(this.cutaway)this.setCutaway(false);
 var bounds=new THREE.Box3().setFromObject(this.group),size=bounds.getSize(new THREE.Vector3());
 var center=bounds.getCenter(new THREE.Vector3()),maxDim=Math.max(size.x,size.y,size.z,2),dist=maxDim*2.35;
 this.controls.target.copy(center);
 if(view==='top')this.camera.position.set(center.x,center.y+dist,center.z+.001);
 else if(view==='front')this.camera.position.set(center.x,center.y+dist*.18,center.z+dist);
 else if(view==='side')this.camera.position.set(center.x+dist,center.y+dist*.18,center.z);
 else this.camera.position.set(center.x+dist*.95,center.y+dist*.72,center.z+dist*1.15);
 this.camera.near=Math.max(.01,maxDim/1000);this.camera.far=maxDim*30;this.camera.updateProjectionMatrix();this.controls.update();this.renderer.render(this.scene,this.camera);
 this._outsideCamera={position:this.camera.position.clone(),target:this.controls.target.clone()};
 return {ok:true,view:view};
};
Viewer.prototype.setAirflow=function(enabled){
 this.airflowEnabled=!!enabled;
 if(this.airflowGroup){this.group.remove(this.airflowGroup);this.airflowGroup.traverse(function(o){if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(function(m){m.dispose();});else o.material.dispose();}});this.airflowGroup=null;}
 this.airflowCurves=[];
 if(!this.airflowEnabled){this.renderer.render(this.scene,this.camera);return {ok:true,active:false};}
 var door=this.instances.find(function(a){return a.code==='PNT-STD-001';});
 var win=this.instances.find(function(a){return a.code==='JND-STD-001';});
 if(!door||!win){this.airflowEnabled=false;return {ok:false,message:'Model ini belum memiliki pintu dan jendela yang terdata untuk simulasi aliran silang.'};}
 var dp=door.position||{},wp=win.position||{},dd=door.dimensions||{},wd=win.dimensions||{};
 var start=new THREE.Vector3(Number(dp.x)||0,Math.max(.55,(Number(dd.height)||2.1)*.42),-(Number(dp.y)||0)-.16);
 var end=new THREE.Vector3(Number(wp.x)||0,Math.max(.65,(Number(wp.z)||.9)+(Number(wd.height)||1.2)*.55),-(Number(wp.y)||0)+.16);
 var group=new THREE.Group();group.name='AirflowVisualization';
 var colors=[0x19a9d6,0x20b8c7,0x4b9de0],self=this;
 for(var lane=0;lane<3;lane++){
  var offset=(lane-1)*.38;
  var a=start.clone();a.x+=offset;
  var b=end.clone();b.x+=offset;
  var mid1=a.clone().lerp(b,.32);mid1.y+=.28+(lane===1?.18:0);
  var mid2=a.clone().lerp(b,.68);mid2.y+=.42;
  var curve=new THREE.CubicBezierCurve3(a,mid1,mid2,b);
  this.airflowCurves.push(curve);
  var line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)),new THREE.LineBasicMaterial({color:colors[lane],transparent:true,opacity:.7}));
  line.userData.airflow=true;group.add(line);
  var dotGeometry=new THREE.SphereGeometry(.035,8,6),dotMaterial=new THREE.MeshBasicMaterial({color:colors[lane]});
  for(var i=0;i<8;i++){var dot=new THREE.Mesh(dotGeometry,dotMaterial);dot.userData.flowIndex=i;dot.userData.flowLane=lane;dot.userData.airflow=true;group.add(dot);}
 }
 var inlet=new THREE.Mesh(new THREE.ConeGeometry(.09,.22,12),new THREE.MeshBasicMaterial({color:0x18a9d6}));
 inlet.position.copy(start);inlet.position.z+=.05;inlet.rotation.x=Math.PI/2;inlet.userData.airflow=true;group.add(inlet);
 this.airflowGroup=group;this.group.add(group);this.renderer.render(this.scene,this.camera);
 return {ok:true,active:true};
};
Viewer.prototype.updateAirflow=function(now){
 if(!this.airflowEnabled||!this.airflowGroup||!this.airflowCurves.length)return;
 var dots=this.airflowGroup.children.filter(function(o){return o.userData.airflow&&o.userData.flowLane!==undefined;});
 var speed=.000055;
 dots.forEach(function(dot){var curve=this.airflowCurves[dot.userData.flowLane],u=((now*speed)+(dot.userData.flowIndex/8))%1;dot.position.copy(curve.getPointAt(u));},this);
};
Viewer.prototype.pick=function(clientX,clientY){
 if(!this.ready||!this.renderer||!this.camera)return null;
 var rect=this.canvas.getBoundingClientRect();if(!rect.width||!rect.height)return null;var x=(clientX-rect.left)/rect.width*2-1,y=-((clientY-rect.top)/rect.height)*2+1;
 var pointer=new THREE.Vector2(x,y),ray=new THREE.Raycaster();ray.setFromCamera(pointer,this.camera);
 // Transparent cutaway walls, glass and hidden ceiling surfaces must not block interior picking.
 var hits=ray.intersectObjects(this.group.children,true),hit=null;
 for(var i=0;i<hits.length;i++){
  var candidate=hits[i].object,material=candidate.material;
  if(!candidate.visible)continue;
  if(material&&material.transparent&&Number(material.opacity)<.5)continue;
  if(!candidate.userData.assetId)continue;
  hit=candidate;break;
 }
 var id=hit?hit.userData.assetId:null,role=hit?hit.userData.componentRole||null:null;
 if(id){this.select(id,role);if(typeof this.onSelect==='function')this.onSelect(id,role);}
 return id;
};
Viewer.prototype.select=function(id,role){this.selectedId=id||null;this.selectedPartRole=role||null;this.group.children.forEach(function(mesh){if(!mesh.material||!mesh.material.emissive)return;var sameAsset=mesh.userData.assetId===this.selectedId,active=sameAsset;mesh.material.emissive.setHex(active?0x554400:0x000000);mesh.material.emissiveIntensity=active?.75:0;},this);this.renderer.render(this.scene,this.camera);};
Viewer.prototype.setWireframe=function(enabled){
 this.wireframe=!!enabled;
 this.group.children.forEach(function(mesh){
  if(!mesh.userData.solidMaterial)mesh.userData.solidMaterial=mesh.material;
  if(this.wireframe){
   if(mesh.material!==mesh.userData.wireMaterial){var c=mesh.userData.baseColor||0x87939b;mesh.userData.wireMaterial=new THREE.MeshStandardMaterial({color:c,wireframe:true,transparent:true,opacity:.9,roughness:.7,metalness:.02});}
   mesh.material=mesh.userData.wireMaterial;
  }else mesh.material=mesh.userData.solidMaterial;
 },this);
 this.renderer.render(this.scene,this.camera);
};
Viewer.prototype.setCutaway=function(enabled){
 this.cutaway=!!enabled;this.group.children.forEach(function(m){if(m.userData.structuralInternal)m.visible=this.cutaway;if(m.userData.structuralSolid&&m.material){if(!m.userData.cutawayMaterial){m.userData.cutawayMaterial=(m.userData.solidMaterial||m.material).clone();m.userData.cutawayMaterial.transparent=true;m.userData.cutawayMaterial.opacity=.18;}m.material=this.cutaway?m.userData.cutawayMaterial:m.userData.solidMaterial||m.material;}},this);
 // Open the near/front wall and remove the ceiling so the room interior is directly visible.
 var walls=this.group.children.filter(function(m){return m.userData.assetCode==='DIND-BATA-001'&&!m.userData.structuralInternal;});
 var frontZ=-Infinity;walls.forEach(function(m){frontZ=Math.max(frontZ,m.position.z);});
 // Keep the remaining walls lightly transparent so the interior stays visible while orbiting 360 degrees.
 walls.forEach(function(m){
  if(!m.userData.wallOriginalMaterial)m.userData.wallOriginalMaterial=m.material;
  if(!m.userData.cutawayWallMaterial){
   m.userData.cutawayWallMaterial=m.userData.wallOriginalMaterial.clone();
   m.userData.cutawayWallMaterial.transparent=true;
   m.userData.cutawayWallMaterial.opacity=.16;
   m.userData.cutawayWallMaterial.depthWrite=false;
  }
  m.material=this.cutaway?m.userData.cutawayWallMaterial:m.userData.wallOriginalMaterial;
  m.visible=!(this.cutaway&&Math.abs(m.position.z-frontZ)<.08);
 },this);
 this.group.children.forEach(function(m){var id=m.userData.assetId||'';if(id==='room-ceiling-001'||id==='room-roof-deck-001')m.visible=!this.cutaway;},this);
 if(this.cutaway){
  var bounds=new THREE.Box3().setFromObject(this.group),size=bounds.getSize(new THREE.Vector3()),dist=Math.max(size.x,size.y,size.z,2)*1.9;
  var roomCenterY=size.y*.5;
  this.controls.target.set(0,roomCenterY,0);
  // Orbit around the room center; OrbitControls keeps one-finger drag as rotate on mobile.
  this.camera.position.set(0,roomCenterY+dist*.62,dist*1.55);
  this.camera.near=Math.max(.01,dist/1000);this.camera.far=dist*30;this.camera.updateProjectionMatrix();this.controls.update();
 }else if(this._outsideCamera){
  this.camera.position.copy(this._outsideCamera.position);this.controls.target.copy(this._outsideCamera.target);this.controls.update();
 }
 this.renderer.render(this.scene,this.camera);
};
Viewer.prototype.reset=function(){this.wireframe=false;this.cutaway=false;this.setAirflow(false);this.load(this.instances);};
Viewer.prototype.dispose=function(){this.ready=false;cancelAnimationFrame(this._raf);window.removeEventListener('resize',this._resize);if(this._resizeObserver)this._resizeObserver.disconnect();this.canvas.removeEventListener('pointerdown',this._pointerDown,true);window.removeEventListener('pointermove',this._pointerMove,true);window.removeEventListener('pointerup',this._pointerUp,true);window.removeEventListener('pointercancel',this._pointerCancel,true);this.controls.dispose();var geometries=new Set(),materials=new Set(),textures=new Set();if(this.scene)this.scene.traverse(function(object){if(object.geometry&&!geometries.has(object.geometry)){geometries.add(object.geometry);object.geometry.dispose();}var list=object.material?(Array.isArray(object.material)?object.material:[object.material]):[];list.forEach(function(material){if(!material||materials.has(material))return;materials.add(material);Object.keys(material).forEach(function(key){var value=material[key];if(value&&value.isTexture&&!textures.has(value)){textures.add(value);value.dispose();}});material.dispose();});});if(this.renderer&&this.renderer.renderLists&&this.renderer.renderLists.dispose)this.renderer.renderLists.dispose();this.renderer.dispose();};
Viewer.isStructuralInternalRole=isStructuralInternalRole;Viewer.metadataParts=metadataParts;Viewer.sizeFor=size;Viewer.footprint=footprint;Viewer.overlapArea=overlapArea;Viewer.roomBounds=roomBounds;Viewer.canPlaceAsset=canPlaceAsset;
window.TukangKit3DViewer=Viewer;
})();