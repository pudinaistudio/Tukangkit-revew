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
function Viewer(canvas,status){
 this.canvas=canvas;this.status=status;this.instances=[];this.cutaway=false;this.ready=false;this.selectedId=null;
 if(!window.THREE||!THREE.OrbitControls)throw new Error('Pustaka 3D belum termuat. Periksa koneksi internet lalu muat ulang.');
 this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0xf1f3f4);
 this.camera=new THREE.PerspectiveCamera(42,1,.01,1000);
 this.renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true,alpha:false,powerPreference:'low-power'});
 this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
 this.renderer.shadowMap.enabled=false;
 this.scene.add(new THREE.HemisphereLight(0xffffff,0x77818b,1.45));
 var light=new THREE.DirectionalLight(0xffffff,1.05);light.position.set(7,12,8);this.scene.add(light);
 this.controls=new THREE.OrbitControls(this.camera,canvas);this.controls.enableDamping=true;this.controls.dampingFactor=.08;this.controls.enablePan=true;this.controls.minDistance=1.2;this.controls.maxDistance=80;this.controls.maxPolarAngle=Math.PI*.49;
 this.group=new THREE.Group();this.scene.add(this.group);
 var grid=new THREE.GridHelper(30,30,0x9ba5ad,0xd5dade);grid.position.y=-.012;this.scene.add(grid);
 this.resize();var self=this;this._resize=function(){self.resize();};window.addEventListener('resize',this._resize);
 this._animate=function(){if(!self.ready)return;self._raf=requestAnimationFrame(self._animate);self.controls.update();self.renderer.render(self.scene,self.camera);};this.ready=true;this._animate();
}
Viewer.prototype.resize=function(){var w=Math.max(280,this.canvas.clientWidth||this.canvas.parentElement.clientWidth||320),h=Math.max(260,this.canvas.clientHeight||390);this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();};
Viewer.prototype.load=function(instances){
 this.instances=instances||[];while(this.group.children.length)this.group.remove(this.group.children[0]);
 var bounds=new THREE.Box3(),self=this;
 this.instances.forEach(function(a){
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
Viewer.prototype.select=function(id){this.selectedId=id||null;this.group.children.forEach(function(mesh){if(!mesh.material||!mesh.material.emissive)return;mesh.material.emissive.setHex(mesh.userData.assetId===this.selectedId?0x554400:0x000000);mesh.material.emissiveIntensity=mesh.userData.assetId===this.selectedId?.75:0;},this);this.renderer.render(this.scene,this.camera);};
Viewer.prototype.setCutaway=function(enabled){
 this.cutaway=!!enabled;var walls=this.group.children.filter(function(m){return m.userData.assetCode==='DIND-BATA-001';});
 var minZ=Infinity;walls.forEach(function(m){minZ=Math.min(minZ,-m.position.z);});
 walls.forEach(function(m){m.visible=!(this.cutaway&&Math.abs((-m.position.z)-minZ)<.08);},this);
 this.renderer.render(this.scene,this.camera);
};
Viewer.prototype.reset=function(){this.load(this.instances);};
Viewer.prototype.dispose=function(){this.ready=false;cancelAnimationFrame(this._raf);window.removeEventListener('resize',this._resize);this.controls.dispose();this.renderer.dispose();};
window.TukangKit3DViewer=Viewer;
})();