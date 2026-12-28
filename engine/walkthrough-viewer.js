(function(){
'use strict';
var Viewer=window.TukangKit3DViewer,Motion=window.TukangKitWalkthroughMotion,THREE=window.THREE;
if(!Viewer||!Motion||!THREE)return;
function num(v,f){var n=Number(v);return Number.isFinite(n)?n:f;}
function makeWalkSpace(viewer){
 var floor=viewer.instances.find(function(a){return a.id==='room-floor-001';})||viewer.instances.filter(function(a){return a.code==='PEL-BET-001'&&a.dimensions&&num(a.dimensions.length,0)>1&&num(a.dimensions.width,0)>1;}).sort(function(a,b){return num(b.dimensions.length,0)*num(b.dimensions.width,0)-num(a.dimensions.length,0)*num(a.dimensions.width,0);})[0];
 if(!floor)return {ok:false,message:'Walkthrough membutuhkan lantai ruangan yang sudah terbentuk.'};
 var d=floor.dimensions||{},p=floor.position||{},length=num(d.length,0),depth=num(d.width,0),wall=viewer.instances.find(function(a){return a.code==='DIND-BATA-001';}),thickness=wall?num(wall.dimensions&&wall.dimensions.thickness,.12):.12;
 if(length<1||depth<1)return {ok:false,message:'Ukuran lantai belum cukup untuk memulai Walkthrough.'};
 var radius=.18,halfX=length/2-thickness-radius,halfZ=depth/2-thickness-radius;
 if(halfX<=radius||halfZ<=radius)return {ok:false,message:'Ruangan terlalu sempit untuk kamera Walkthrough.'};
 var offset=viewer.group.position,floorCenterX=num(p.x,0)+offset.x,floorCenterZ=-num(p.y,0)+offset.z,bounds={minX:floorCenterX-halfX,maxX:floorCenterX+halfX,minZ:floorCenterZ-halfZ,maxZ:floorCenterZ+halfZ},obstacles=[];
 var floorY=num(floor.position&&floor.position.z,0)+num(floor.dimensions&&floor.dimensions.thickness,.1);
 var bodyBottom=floorY+.08,bodyTop=floorY+1.78;
 function blocksWalk(a){
  var code=String(a.code||'');
  if(code==='DIND-BATA-001'||['KOL-BET-001','BAL-BET-001','SLF-BET-001','RNG-BET-001'].indexOf(code)>=0)return true;
  // Furniture and room equipment are solid at walking height; door/window fittings and floor/ceiling finishes are not.
  return /^(BD-|FURN-|BATH-|KLOSET-|WASTAFEL-|SITE-)/.test(code);
 }
 viewer.instances.forEach(function(a){
  if(!blocksWalk(a))return;
  var box=Viewer.footprint(a);if(!box)return;
  // Skip objects above or below the camera body, such as ceiling fans and low floor trims.
  var objectBottom=num(box.minZ,0),objectTop=num(box.maxZ,objectBottom);
  if(objectTop<=bodyBottom||objectBottom>=bodyTop)return;
  var candidate={minX:box.minX+offset.x,maxX:box.maxX+offset.x,minZ:-box.maxY+offset.z,maxZ:-box.minY+offset.z};
  // The room perimeter is represented by the floor boundary; keep only obstacles within this room.
  var cx=(candidate.minX+candidate.maxX)/2,cz=(candidate.minZ+candidate.maxZ)/2;
  if(cx>bounds.minX+.15&&cx<bounds.maxX-.15&&cz>bounds.minZ+.15&&cz<bounds.maxZ-.15)obstacles.push(candidate);
 });
 var motion=Motion.create({bounds:bounds,obstacles:obstacles,radius:radius,speed:1.65,turnSpeed:2.15});
 var start={x:floorCenterX,z:floorCenterZ},found=!motion.isBlocked(start.x,start.z);
 if(!found){
  for(var ring=.25;ring<Math.min(length,depth)/2&&!found;ring+=.25){
   for(var angle=0;angle<Math.PI*2;angle+=Math.PI/8){var x=floorCenterX+Math.cos(angle)*ring,z=floorCenterZ+Math.sin(angle)*ring;if(!motion.isBlocked(x,z)){start={x:x,z:z};found=true;break;}}
  }
 }
 if(!found)return {ok:false,message:'Tidak ditemukan posisi awal yang aman di dalam ruangan.'};
 return {ok:true,motion:motion,start:start,eyeHeight:clampEye(num(d.thickness,.1)),bounds:bounds};
}
function clampEye(floorThickness){return Math.max(1.35,Math.min(1.72,1.62-floorThickness*.15));}
Viewer.prototype.startWalkthrough=function(){
 if(!this.ready)return {ok:false,message:'Model 3D belum siap.'};
 if(this.moveMode)this.setMoveMode(false);
 var space=makeWalkSpace(this);if(!space.ok)return space;
 if(this._walkActive)this.stopWalkthrough();
 this._walkSaved={position:this.camera.position.clone(),quaternion:this.camera.quaternion.clone(),target:this.controls.target.clone(),cutaway:this.cutaway,wireframe:this.wireframe,near:this.camera.near,far:this.camera.far};
 this.setCutaway(true);this.controls.enabled=false;this.controls.enableRotate=false;this.controls.enablePan=false;this.controls.enableZoom=false;
 this._walkSpace=space;this._walkPosition={x:space.start.x,z:space.start.z,yaw:0,pitch:0};this._walkInput={forward:0,strafe:0,turn:0};this._walkActive=true;
 var floor=this.instances.find(function(a){return a.id==='room-floor-001';}),floorY=num(floor&&floor.position&&floor.position.z,0)+num(floor&&floor.dimensions&&floor.dimensions.thickness,.1);
 var eyeY=floorY+space.eyeHeight+this.group.position.y;
 this.camera.position.set(space.start.x,eyeY,space.start.z);this._applyWalkLook();
 var self=this,last=0;
 this._walkTick=function(now){if(!self._walkActive)return;var dt=last?Math.min(.05,(now-last)/1000):.016;last=now;self._walkPosition=space.motion.move(self._walkPosition,self._walkInput,dt);self.camera.position.x=self._walkPosition.x;self.camera.position.z=self._walkPosition.z;self._applyWalkLook();self.renderer.render(self.scene,self.camera);self._walkRaf=requestAnimationFrame(self._walkTick);};
 this._walkRaf=requestAnimationFrame(this._walkTick);return {ok:true,message:'Walkthrough aktif. Tahan tombol arah untuk berjalan; geser area model untuk melihat sekeliling.'};
};
Viewer.prototype._applyWalkLook=function(){
 if(!this._walkPosition)return;var p=this._walkPosition,yaw=p.yaw,pitch=p.pitch||0;
 var direction=new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
 this.camera.lookAt(this.camera.position.clone().add(direction));this.camera.updateMatrixWorld(true);
};
Viewer.prototype.setWalkInput=function(key,value){if(!this._walkActive||!this._walkInput)return;if(Object.prototype.hasOwnProperty.call(this._walkInput,key))this._walkInput[key]=Math.max(-1,Math.min(1,num(value,0)));};
Viewer.prototype.lookWalk=function(dx,dy){if(!this._walkActive||!this._walkPosition)return;this._walkPosition.yaw-=num(dx,0)*.0045;this._walkPosition.pitch=Math.max(-.48,Math.min(.48,this._walkPosition.pitch-num(dy,0)*.0035));this._applyWalkLook();};
Viewer.prototype.stopWalkthrough=function(){
 if(!this._walkActive)return {ok:true,active:false};
 this._walkActive=false;if(this._walkRaf)cancelAnimationFrame(this._walkRaf);this._walkRaf=0;this._walkInput={forward:0,strafe:0,turn:0};
 var saved=this._walkSaved;this.controls.enabled=true;this.controls.enableRotate=!this.moveMode;this.controls.enablePan=!this.moveMode;this.controls.enableZoom=true;
 if(saved){if(this.cutaway&&!saved.cutaway)this.setCutaway(false);else if(!saved.cutaway)this.setCutaway(false);else if(saved.cutaway)this.setCutaway(true);this.camera.position.copy(saved.position);this.camera.quaternion.copy(saved.quaternion);this.controls.target.copy(saved.target);this.camera.near=saved.near;this.camera.far=saved.far;this.camera.updateProjectionMatrix();this.controls.update();}
 this._walkSpace=null;this._walkPosition=null;this.renderer.render(this.scene,this.camera);return {ok:true,active:false};
};
var originalDispose=Viewer.prototype.dispose;
Viewer.prototype.dispose=function(){if(this._walkActive)this.stopWalkthrough();if(originalDispose)originalDispose.call(this);};
Viewer.createWalkSpace=makeWalkSpace;
})();
