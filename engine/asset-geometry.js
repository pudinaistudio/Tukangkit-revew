(function(){
'use strict';
function dimensionsFor(code,d){
 d=d||{};
 var table={
  'KOL-BET-001':{x:'width',y:'depth',z:'height'},
  'BAL-BET-001':{x:'length',y:'width',z:'depth'},
  'SLF-BET-001':{x:'length',y:'width',z:'depth'},
  'RNG-BET-001':{x:'length',y:'width',z:'depth'},
  'DIND-BATA-001':{x:'length',y:'thickness',z:'height'},
  'PEL-BET-001':{x:'length',y:'width',z:'thickness'},
  'ATAP-PEL-001':{x:'length',y:'width',z:'thickness'},
  'POND-SET-001':{x:'length',y:'width',z:'thickness'},
  'POND-GALIAN-001':{x:'width',y:'depth',z:'height'},
  'BET-KURUS-001':{x:'width',y:'depth',z:'height'},
  'URUG-TANAH-001':{x:'width',y:'depth',z:'height'},
  'POND-MENERUS-001':{x:'length',y:'width',z:'thickness'},
  'POND-BEK-001':{x:'width',y:'depth',z:'height'},
  'POND-PED-001':{x:'width',y:'depth',z:'height'},
  'POND-CAKAR-001':{x:'width',y:'depth',z:'height'},
  'TUL-KOLOM-001':{x:'width',y:'depth',z:'height'},
  'TUL-TELAPAK-001':{x:'width',y:'depth',z:'height'},
  'TUL-MENERUS-001':{x:'length',y:'width',z:'depth'},
  'TUL-SLOOF-001':{x:'length',y:'width',z:'depth'},
  'PNT-STD-001':{x:'width',y:'thickness',z:'height'},
  'JND-STD-001':{x:'width',y:'thickness',z:'height'},
  'FURN-SOFA-001':{x:'width',y:'depth',z:'height'},
  'FURN-FRIDGE-001':{x:'width',y:'depth',z:'height'},
  'FURN-STOVE-001':{x:'width',y:'depth',z:'height'},
  'VEH-CAR-001':{x:'width',y:'depth',z:'height'},
  'VEH-MOTO-001':{x:'width',y:'depth',z:'height'},
  'PAGAR-PANEL-001':{x:'width',y:'depth',z:'height'}
 };
 if(code==='PIPA-PVC-001'){var pd=Number(d.depth);return {kind:'cylinder',length:Number(d.width),diameter:pd,radius:pd/2,x:Number(d.width),y:pd,z:pd,baseOffset:pd/2};}
 if(code==='TUL-BESI-001'){
  var dia=Number(d.diameter);return {kind:'cylinder',length:Number(d.length),diameter:dia,radius:dia/2,x:Number(d.length),y:dia,z:dia,baseOffset:dia/2};
 }
 var axes=table[code];if(!axes && d.width!==undefined && d.depth!==undefined && d.height!==undefined){axes={x:'width',y:'depth',z:'height'};}if(!axes)throw new Error('Kode aset belum memiliki geometri orisinal: '+code);
 var size={x:Number(d[axes.x]),y:Number(d[axes.y]),z:Number(d[axes.z])};
 Object.keys(size).forEach(function(k){if(!Number.isFinite(size[k])||size[k]<=0)throw new Error('Dimensi geometri '+k+' tidak valid.');});
 return {kind:'box',x:size.x,y:size.y,z:size.z,baseOffset:size.z/2};
}
function createGeometry(code,d,THREE){
 if(!THREE)throw new Error('Three.js belum tersedia; geometri hanya dapat dibuat saat renderer 3D aktif.');
 var s=dimensionsFor(code,d);
 if(s.kind==='cylinder'){
  var g=new THREE.CylinderGeometry(s.radius,s.radius,s.length,16,1,false);
  g.rotateZ(Math.PI/2);
  return g;
 }
 return new THREE.BoxGeometry(s.x,s.y,s.z);
}
function createMesh(code,d,THREE,options){
 options=options||{};
 var geometry=createGeometry(code,d,THREE);
 var material=options.material||new THREE.MeshStandardMaterial({color:options.color||0xb8b8b8,roughness:0.82,metalness:0.02});
 var mesh=new THREE.Mesh(geometry,material);
 var s=dimensionsFor(code,d);
 mesh.userData=mesh.userData||{};
 mesh.userData.tukangkit={code:code,original:true,dimensions:Object.assign({},d)};
 if(typeof mesh.position.set==='function')mesh.position.set(Number(options.x)||0,Number(options.y)||0,(Number(options.z)||0)+s.baseOffset);
 return mesh;
}
window.TukangKitAssetGeometry={version:'0.2.1',dimensionsFor:dimensionsFor,createGeometry:createGeometry,createMesh:createMesh};
})();