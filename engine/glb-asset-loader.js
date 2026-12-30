/* PUDIMAX ARCH — lazy GLB asset loader.
 * Original project assets only. Parametric viewer geometry remains the fallback.
 * Models are loaded on demand, cached once, and cloned per placed instance.
 */
(function(){
'use strict';
var modelCache=new Map(),pending=new Map();
function safeAssetUrl(url){
 if(typeof url!=='string'||!url)return false;
 return /^\.\/assets\/glb\/[a-zA-Z0-9_./-]+\.glb$/.test(url)&&url.indexOf('..')===-1;
}
function loadModel(url){
 if(!safeAssetUrl(url))return Promise.reject(new Error('Lokasi GLB aset tidak valid.'));
 if(modelCache.has(url))return Promise.resolve(modelCache.get(url));
 if(pending.has(url))return pending.get(url);
 if(!window.THREE||!THREE.GLTFLoader)return Promise.reject(new Error('GLTFLoader belum tersedia.'));
 var promise=new Promise(function(resolve,reject){
  new THREE.GLTFLoader().load(url,function(gltf){
   if(!gltf||!gltf.scene){reject(new Error('Isi GLB tidak memiliki scene.'));return;}
   var entry={scene:gltf.scene,animations:gltf.animations||[]};
   modelCache.set(url,entry);pending.delete(url);resolve(entry);
  },undefined,function(error){pending.delete(url);reject(error||new Error('GLB gagal dimuat.'));});
 });
 pending.set(url,promise);return promise;
}
function cloneModel(url){
 return loadModel(url).then(function(entry){
  var root=entry.scene.clone(true);
  root.traverse(function(node){
   if(node.isMesh){
    if(node.geometry)node.geometry=node.geometry.clone();
    if(node.material)node.material=Array.isArray(node.material)?node.material.map(function(m){return m.clone();}):node.material.clone();
    node.castShadow=false;node.receiveShadow=false;
   }
  });
  return {scene:root,animations:entry.animations.slice()};
 });
}
function disposeClone(root){
 if(!root)return;
 var geometries=new Set(),materials=new Set(),textures=new Set();
 root.traverse(function(node){
  if(node.geometry&&!geometries.has(node.geometry)){geometries.add(node.geometry);node.geometry.dispose();}
  var list=node.material?(Array.isArray(node.material)?node.material:[node.material]):[];
  list.forEach(function(material){
   if(!material||materials.has(material))return;materials.add(material);
   Object.keys(material).forEach(function(key){var value=material[key];if(value&&value.isTexture&&!textures.has(value)){textures.add(value);value.dispose();}});
   material.dispose();
  });
 });
}
function clear(){
 modelCache.clear();pending.clear();
}
window.PUDIMAXGLB={loadModel:loadModel,cloneModel:cloneModel,disposeClone:disposeClone,clear:clear,isSafeAssetUrl:safeAssetUrl,cacheSize:function(){return modelCache.size;}};
})();