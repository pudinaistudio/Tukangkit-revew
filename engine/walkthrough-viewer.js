(function(){
'use strict';
var Viewer=window.TukangKit3DViewer,Motion=window.TukangKitWalkthroughMotion,Stairs=window.TukangKitWalkthroughStairs,THREE=window.THREE;
if(!Viewer||!Motion||!Stairs||!THREE)return;
function num(v,f){var n=Number(v);return Number.isFinite(n)?n:f;}
function makeWalkSpace(viewer){
 var floor=viewer.instances.find(function(a){return a.id==='room-floor-001';})||viewer.instances.filter(function(a){return a.code==='PEL-BET-001'&&a.dimensions&&num(a.dimensions.length,0)>1&&num(a.dimensions.width,0)>1;}).sort(function(a,b){return num(b.dimensions.length,0)*num(b.dimensions.width,0)-num(a.dimensions.length,0)*num(a.dimensions.width,0);})[0];
 if(!floor)return {ok:false,message:'Walkthrough membutuhkan lantai ruangan yang sudah terbentuk.'};
 var d=floor.dimensions||{},p=floor.position||{},length=num(d.length,0),depth=num(d.width,0);
 if(length<1||depth<1)return {ok:false,message:'Ukuran lantai belum cukup untuk memulai Walkthrough.'};
 var radius=.18,offset=viewer.group.position,floorY=num(floor.position&&floor.position.z,0)+num(d.thickness,.1)+num(offset.y,0);
 // Keep all walkable floor elevations, but the motion engine only accepts the floor
 // matching the camera's current elevation. Stair footprints are the sole vertical links.
 var floorRegions=viewer.instances.filter(function(a){
  if(a.code!=='PEL-BET-001'||!a.dimensions)return false;
  var ad=a.dimensions,area=num(ad.length,0)*num(ad.width,0);
  return num(ad.length,0)>1&&num(ad.width,0)>1&&area>1.5;
 }).map(function(a){
  var ap=a.position||{},ad=a.dimensions||{},cx=num(ap.x,0)+offset.x,cz=-num(ap.y,0)+offset.z,l=num(ad.length,0),w=num(ad.width,0);
  return {minX:cx-l/2,maxX:cx+l/2,minZ:cz-w/2,maxZ:cz+w/2,floorY:num(ap.z,0)+num(ad.thickness,.1)+num(offset.y,0)};
 });
 if(!floorRegions.some(function(r){return Math.abs(r.floorY-floorY)<.22;}))return {ok:false,message:'Bidang lantai awal Walkthrough tidak ditemukan.'};
 var stairLinks=viewer.instances.filter(function(a){return a.code==='SITE-STAIR-001';}).map(function(a){return Stairs.fromAsset(a,{x:offset.x,y:offset.y,z:offset.z});}).filter(function(s){return s.ok;});
 var bounds={minX:Math.min.apply(null,floorRegions.map(function(r){return r.minX;})),maxX:Math.max.apply(null,floorRegions.map(function(r){return r.maxX;})),minZ:Math.min.apply(null,floorRegions.map(function(r){return r.minZ;})),maxZ:Math.max.apply(null,floorRegions.map(function(r){return r.maxZ;}))},obstacles=[];
 var bodyBottom=.08,bodyTop=1.78;
 function blocksWalk(a){
  var code=String(a.code||'');
  if(code==='SITE-STAIR-001')return false;
  if(code==='DIND-BATA-001'||['KOL-BET-001','BAL-BET-001','SLF-BET-001','RNG-BET-001'].indexOf(code)>=0)return true;
  // Furniture and room equipment are solid at walking height; door/window fittings and floor/ceiling finishes are not.
  return /^(BD-|FURN-|BATH-|KLOSET-|WASTAFEL-|SITE-)/.test(code);
 }
 viewer.instances.forEach(function(a){
  if(!blocksWalk(a))return;
  var box=Viewer.footprint(a);if(!box)return;
  // Vertical extents let collision checks follow the camera across floor levels.
  var candidate={minX:box.minX+offset.x,maxX:box.maxX+offset.x,minZ:-box.maxY+offset.z,maxZ:-box.minY+offset.z,minY:num(box.minZ,0)+num(offset.y,0),maxY:num(box.maxZ,0)+num(offset.y,0)};
  // Include perimeter and internal wall segments. The floor regions stop movement outside
  // the building, while real gaps in these wall segments form traversable doorways.
  var cx=(candidate.minX+candidate.maxX)/2,cz=(candidate.minZ+candidate.maxZ)/2;
  if(cx>=bounds.minX-.25&&cx<=bounds.maxX+.25&&cz>=bounds.minZ-.25&&cz<=bounds.maxZ+.25)obstacles.push(candidate);
 });
 var motion=Motion.create({regions:floorRegions,stairs:stairLinks,obstacles:obstacles,radius:radius,speed:1.35,turnSpeed:2.15,defaultY:floorY,bodyBottom:bodyBottom,bodyTop:bodyTop,elevationAt:function(x,z,currentY){for(var i=0;i<stairLinks.length;i++){var s=stairLinks[i];if(s.axis==='x'&&z>=s.minZ&&z<=s.maxZ){if(Stairs.contains(s,x,z,0))return Stairs.heightAt(s,x,z);if(s.highAt==='min'&&x<s.minX+radius*1.1&&currentY>s.baseY+.05)return s.topY;if(s.highAt==='max'&&x>s.maxX-radius*1.1&&currentY>s.baseY+.05)return s.topY;if(s.highAt==='min'&&x>s.maxX-radius*1.1&&currentY<s.topY-.05)return s.baseY;if(s.highAt==='max'&&x<s.minX+radius*1.1&&currentY<s.topY-.05)return s.baseY;}else if(s.axis!=='x'&&x>=s.minX&&x<=s.maxX){if(Stairs.contains(s,x,z,0))return Stairs.heightAt(s,x,z);if(s.highAt==='min'&&z<s.minZ+radius*1.1&&currentY>s.baseY+.05)return s.topY;if(s.highAt==='max'&&z>s.maxZ-radius*1.1&&currentY>s.baseY+.05)return s.topY;if(s.highAt==='min'&&z>s.maxZ-radius*1.1&&currentY<s.topY-.05)return s.baseY;if(s.highAt==='max'&&z<s.minZ+radius*1.1&&currentY<s.topY-.05)return s.baseY;}}return currentY;}});
 var floorCenterX=num(p.x,0)+offset.x,floorCenterZ=-num(p.y,0)+offset.z;
 var start={x:floorCenterX,z:floorCenterZ},found=!motion.isBlocked(start.x,start.z,floorY);
 if(!found){
  for(var ring=.25;ring<Math.min(length,depth)/2&&!found;ring+=.25){
   for(var angle=0;angle<Math.PI*2;angle+=Math.PI/8){var x=floorCenterX+Math.cos(angle)*ring,z=floorCenterZ+Math.sin(angle)*ring;if(!motion.isBlocked(x,z,floorY)){start={x:x,z:z};found=true;break;}}
  }
 }
 if(!found)return {ok:false,message:'Tidak ditemukan posisi awal yang aman di dalam ruangan.'};
 return {ok:true,motion:motion,start:start,eyeHeight:clampEye(num(d.thickness,.1)),floorY:floorY,bounds:bounds,regionCount:floorRegions.length,stairCount:stairLinks.length};
}
function clampEye(floorThickness){return Math.max(1.35,Math.min(1.72,1.62-floorThickness*.15));}
function smoothElevation(current,target,dt,rate){current=num(current,target);target=num(target,current);var alpha=Math.max(0,Math.min(1,num(dt,0)*Math.max(0,num(rate,12))));return current+(target-current)*alpha;}
Viewer.prototype.startWalkthrough=function(){
 if(!this.ready)return {ok:false,message:'Model 3D belum siap.'};
 if(this.moveMode)this.setMoveMode(false);
 var space=makeWalkSpace(this);if(!space.ok)return space;
 if(this._walkActive)this.stopWalkthrough();
 this._walkSaved={position:this.camera.position.clone(),quaternion:this.camera.quaternion.clone(),target:this.controls.target.clone(),cutaway:this.cutaway,wireframe:this.wireframe,near:this.camera.near,far:this.camera.far,controls:{enabled:this.controls.enabled,enableRotate:this.controls.enableRotate,enablePan:this.controls.enablePan,enableZoom:this.controls.enableZoom}};
 this.setCutaway(true);this.controls.enabled=false;this.controls.enableRotate=false;this.controls.enablePan=false;this.controls.enableZoom=false;
 this._walkSpace=space;this._walkPosition={x:space.start.x,z:space.start.z,y:space.floorY,yaw:0,pitch:0};this._walkInput={forward:0,strafe:0,turn:0};this._walkActive=true;
 var floorY=space.floorY;
 var eyeY=floorY+space.eyeHeight;this._walkCameraY=eyeY;
 this.camera.position.set(space.start.x,eyeY,space.start.z);this._applyWalkLook();
 var self=this,last=0;
 this._walkTick=function(now){if(!self._walkActive)return;var dt=last?Math.min(.05,(now-last)/1000):.016;last=now;self._walkPosition=space.motion.move(self._walkPosition,self._walkInput,dt);self.camera.position.x=self._walkPosition.x;var targetEyeY=self._walkPosition.y+space.eyeHeight;self._walkCameraY=smoothElevation(self._walkCameraY,targetEyeY,dt,12);self.camera.position.y=self._walkCameraY;self.camera.position.z=self._walkPosition.z;self._applyWalkLook();self.renderer.render(self.scene,self.camera);self._walkRaf=requestAnimationFrame(self._walkTick);};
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
 var saved=this._walkSaved;
 if(saved){if(this.cutaway!==saved.cutaway)this.setCutaway(saved.cutaway);if(this.wireframe!==saved.wireframe)this.setWireframe(saved.wireframe);this.camera.position.copy(saved.position);this.camera.quaternion.copy(saved.quaternion);this.controls.target.copy(saved.target);this.camera.near=saved.near;this.camera.far=saved.far;this.camera.updateProjectionMatrix();var controlState=saved.controls||{};this.controls.enabled=controlState.enabled!==undefined?controlState.enabled:true;this.controls.enableRotate=controlState.enableRotate!==undefined?controlState.enableRotate:!this.moveMode;this.controls.enablePan=controlState.enablePan!==undefined?controlState.enablePan:!this.moveMode;this.controls.enableZoom=controlState.enableZoom!==undefined?controlState.enableZoom:true;this.controls.update();}else{this.controls.enabled=true;this.controls.enableRotate=!this.moveMode;this.controls.enablePan=!this.moveMode;this.controls.enableZoom=true;}
 this._walkSpace=null;this._walkPosition=null;this._walkCameraY=null;this.renderer.render(this.scene,this.camera);return {ok:true,active:false};
};
var originalDispose=Viewer.prototype.dispose;
Viewer.prototype.dispose=function(){if(this._walkActive)this.stopWalkthrough();if(originalDispose)originalDispose.call(this);};
Viewer.createWalkSpace=makeWalkSpace;Viewer.smoothElevation=smoothElevation;
})();
