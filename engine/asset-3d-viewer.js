(function(){
'use strict';
var COLORS={'KOL-BET-001':0xaeb6bd,'BAL-BET-001':0x8f9ba5,'DIND-BATA-001':0xc98e68,'PEL-BET-001':0xb8c0c5,'POND-SET-001':0x858f98,'PNT-STD-001':0x8b5e3c,'JND-STD-001':0x6aa7c8,'TUL-BESI-001':0x526b82};
function size(a){var d=a.dimensions||{};switch(a.code){
case 'KOL-BET-001':return [d.width,d.depth,d.height];
case 'BAL-BET-001':return [d.length,d.width,d.depth];
case 'DIND-BATA-001':return [d.length,d.thickness,d.height];
case 'PEL-BET-001':case 'POND-SET-001':return [d.length,d.width,d.thickness];
case 'PNT-STD-001':case 'JND-STD-001':return [d.width,d.thickness,d.height];
case 'TUL-BESI-001':return [d.length,d.diameter,d.diameter];
default:return null;}}
function metadataParts(a){
 var d=a.dimensions||{},p=a.position||{},w=Number(d.width)||0,h=Number(d.height)||0,t=Number(d.thickness)||.03;
 var x=Number(p.x)||0,y=-(Number(p.y)||0),z=Number(p.z)||0,parts=[];
 function add(sx,sy,sz,px,py,pz,color,role,shape,rotation){if(sx>0&&sy>0&&sz>0)parts.push({size:[sx,sy,sz],position:[px,py,pz],color:color,role:role,shape:shape||'box',rotation:rotation||[0,0,0]});}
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
  add(w,r,r,x,z+r/2,y-.035,0x526d7d,'window-frame-bottom');
  add(w,r,r,x,z+h-r/2,y-.035,0x526d7d,'window-frame-top');
  add(r,h,r,x-w/2+r/2,z+h/2,y-.035,0x526d7d,'window-frame-left');
  add(r,h,r,x+w/2-r/2,z+h/2,y-.035,0x526d7d,'window-frame-right');
 }else if(a.code==='KCA-JND-001'&&w>0&&h>0){
  add(w,h,Math.max(t,.006),x,z+h/2,y-.012,0x8bc8df,'window-glass');
 }
 return parts;
}
function Viewer(canvas,status){
 this.canvas=canvas;this.status=status;this.instances=[];this.cutaway=false;this.wireframe=false;this.ready=false;this.selectedId=null;
 if(!window.THREE||!THREE.OrbitControls)throw new Error('Pustaka 3D belum termuat. Periksa koneksi internet lalu muat ulang.');
 this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0xf1f3f4);
 this.camera=new THREE.PerspectiveCamera(42,1,.01,1000);
 this.renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true,alpha:false,powerPreference:'low-power'});
 this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
 this.renderer.shadowMap.enabled=false;
 this.scene.add(new THREE.HemisphereLight(0xffffff,0x77818b,1.45));
 var light=new THREE.DirectionalLight(0xffffff,1.05);light.position.set(7,12,8);this.scene.add(light);
 this.controls=new THREE.OrbitControls(this.camera,canvas);this.controls.enableDamping=true;this.controls.dampingFactor=.08;this.controls.enableRotate=true;this.controls.enablePan=true;this.controls.minDistance=1.2;this.controls.maxDistance=80;this.controls.maxPolarAngle=Math.PI*.49;
 // Explicit mobile gestures: one finger orbits the complete model; two fingers zoom/pan.
 if(this.controls.touches&&THREE.TOUCH){this.controls.touches.ONE=THREE.TOUCH.ROTATE;this.controls.touches.TWO=THREE.TOUCH.DOLLY_PAN;}
 this.group=new THREE.Group();this.group.name='TukangKitCompleteModel';this.scene.add(this.group);
 var grid=new THREE.GridHelper(30,30,0x9ba5ad,0xd5dade);grid.position.y=-.012;this.scene.add(grid);
 this.resize();var self=this;this._resize=function(){self.resize();};window.addEventListener('resize',this._resize);
 this._tapStart=null;
 this._pointerDown=function(e){if(!e.isPrimary)return;self._tapStart={x:e.clientX,y:e.clientY};};
 this._pointerUp=function(e){
  if(!e.isPrimary||!self._tapStart)return;
  var dx=e.clientX-self._tapStart.x,dy=e.clientY-self._tapStart.y;self._tapStart=null;
  if(dx*dx+dy*dy>64)return;
  self.pick(e.clientX,e.clientY);
 };
 canvas.addEventListener('pointerdown',this._pointerDown);
 canvas.addEventListener('pointerup',this._pointerUp);this._pointerCancel=function(){self._tapStart=null;};canvas.addEventListener('pointercancel',this._pointerCancel);
 this._animate=function(){if(!self.ready)return;self._raf=requestAnimationFrame(self._animate);self.controls.update();self.renderer.render(self.scene,self.camera);};this.ready=true;this._animate();
}
Viewer.prototype.resize=function(){var w=Math.max(280,this.canvas.clientWidth||this.canvas.parentElement.clientWidth||320),h=Math.max(260,this.canvas.clientHeight||390);this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();};
Viewer.prototype.load=function(instances){
 this.instances=instances||[];while(this.group.children.length)this.group.remove(this.group.children[0]);
 var bounds=new THREE.Box3(),self=this;
 this.instances.forEach(function(a){
  var p=a.position||{};
  var special=metadataParts(a);
  if(special.length){
   special.forEach(function(part){
    var g=part.shape==='cylinder'?new THREE.CylinderGeometry(part.size[0]/2,part.size[0]/2,part.size[1],16):new THREE.BoxGeometry(part.size[0],part.size[1],part.size[2]);
    if(part.rotation&&part.rotation.some(function(v){return v!==0;})){g.rotateX(part.rotation[0]);g.rotateY(part.rotation[1]);g.rotateZ(part.rotation[2]);}
    var m=new THREE.MeshStandardMaterial({color:part.color,roughness:.48,metalness:part.role==='door-hinge'||part.role==='door-handle'?.48:.04,transparent:part.role==='window-glass',opacity:part.role==='window-glass'?.38:1});
    var piece=new THREE.Mesh(g,m);piece.position.set(part.position[0],part.position[1],part.position[2]);
    piece.userData.assetCode=a.code;piece.userData.assetId=a.id;piece.userData.baseColor=part.color;piece.userData.componentRole=part.role;piece.userData.geometryShape=part.shape||'box';
    self.group.add(piece);bounds.expandByObject(piece);
   });
   return;
  }
  var s=size(a);if(!s||s.some(function(n){return !Number.isFinite(Number(n))||Number(n)<=0;}))return;
  var geometry=a.code==='TUL-BESI-001'?new THREE.CylinderGeometry(Number(a.dimensions.diameter)/2,Number(a.dimensions.diameter)/2,Number(a.dimensions.length),12):new THREE.BoxGeometry(Number(s[0]),Number(s[2]),Number(s[1]));
  if(a.code==='TUL-BESI-001')geometry.rotateZ(Math.PI/2);
  var material=new THREE.MeshStandardMaterial({color:COLORS[a.code]||0x9ba5aa,roughness:.82,metalness:a.code==='TUL-BESI-001'?.42:.02});
  var mesh=new THREE.Mesh(geometry,material),p=a.position||{};
  if(a.code==='TUL-BESI-001'){mesh.rotation.x=-Math.PI/2;}
  else {mesh.position.set((Number(p.x)||0),(Number(p.z)||0)+Number(s[2])/2,-(Number(p.y)||0));}
  if(a.rotation===90||a.rotation===270)mesh.rotation.y=Math.PI/2;
  mesh.userData.assetCode=a.code;mesh.userData.assetId=a.id;mesh.userData.baseColor=COLORS[a.code]||0x9ba5aa;self.group.add(mesh);bounds.expandByObject(mesh);
 });
 if(bounds.isEmpty()){this.status.textContent='Belum ada bentuk 3D yang dapat ditampilkan.';return;}
 var center=bounds.getCenter(new THREE.Vector3()),size3=bounds.getSize(new THREE.Vector3());this.group.position.set(-center.x,-bounds.min.y,-center.z);
 var maxDim=Math.max(size3.x,size3.y,size3.z,2),dist=maxDim*2.35;
 this.camera.position.set(dist*.95,dist*.72,dist*1.15);this.camera.near=Math.max(.01,maxDim/1000);this.camera.far=maxDim*30;this.camera.updateProjectionMatrix();
 this.controls.target.set(0,size3.y*.42,0);this.controls.minDistance=maxDim*.55;this.controls.maxDistance=maxDim*12;this.controls.update();this.renderer.render(this.scene,this.camera);
};
Viewer.prototype.pick=function(clientX,clientY){
 if(!this.ready||!this.renderer||!this.camera)return null;
 var rect=this.canvas.getBoundingClientRect();if(!rect.width||!rect.height)return null;var x=(clientX-rect.left)/rect.width*2-1,y=-((clientY-rect.top)/rect.height)*2+1;
 var pointer=new THREE.Vector2(x,y),ray=new THREE.Raycaster();ray.setFromCamera(pointer,this.camera);
 var hits=ray.intersectObjects(this.group.children,false),id=hits.length?hits[0].object.userData.assetId:null;
 if(id){this.select(id);if(typeof this.onSelect==='function')this.onSelect(id);}
 return id;
};
Viewer.prototype.select=function(id){this.selectedId=id||null;this.group.children.forEach(function(mesh){if(!mesh.material||!mesh.material.emissive)return;mesh.material.emissive.setHex(mesh.userData.assetId===this.selectedId?0x554400:0x000000);mesh.material.emissiveIntensity=mesh.userData.assetId===this.selectedId?.75:0;},this);this.renderer.render(this.scene,this.camera);};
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
 this.cutaway=!!enabled;var walls=this.group.children.filter(function(m){return m.userData.assetCode==='DIND-BATA-001';});
 var minZ=Infinity;walls.forEach(function(m){minZ=Math.min(minZ,-m.position.z);});
 walls.forEach(function(m){m.visible=!(this.cutaway&&Math.abs((-m.position.z)-minZ)<.08);},this);
 this.renderer.render(this.scene,this.camera);
};
Viewer.prototype.reset=function(){this.wireframe=false;this.cutaway=false;this.load(this.instances);};
Viewer.prototype.dispose=function(){this.ready=false;cancelAnimationFrame(this._raf);window.removeEventListener('resize',this._resize);this.canvas.removeEventListener('pointerdown',this._pointerDown);this.canvas.removeEventListener('pointerup',this._pointerUp);this.canvas.removeEventListener('pointercancel',this._pointerCancel);this.controls.dispose();this.renderer.dispose();};
Viewer.metadataParts=metadataParts;
window.TukangKit3DViewer=Viewer;
})();