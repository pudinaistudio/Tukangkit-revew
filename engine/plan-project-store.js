(function(root){
'use strict';
var KEY='tukangkit_plan_project_v1',MAX_CHARS=4500000,MAX_MARKS=8000,MAX_IMAGE_CHARS=2200000;
function finite(v,fallback,min,max){var n=Number(v);return Number.isFinite(n)&&n>=min&&n<=max?n:fallback;}
function normalize(input){
 if(!input||typeof input!=='object'||!Array.isArray(input.marks)||input.marks.length>MAX_MARKS)return null;
 var image=input.baseDataUrl==null?null:input.baseDataUrl;
 if(image!==null&&(typeof image!=='string'||!/^data:image\/(jpeg|png|webp);base64,/i.test(image)||image.length>MAX_IMAGE_CHARS))image=null;
 var state={version:1,marks:input.marks,pxPerMeter:finite(input.pxPerMeter,60,1,10000),viewScale:finite(input.viewScale,1,.25,4),viewX:finite(input.viewX,0,-100000,100000),viewY:finite(input.viewY,0,-100000,100000),baseDataUrl:image,savedAt:new Date().toISOString()};
 if(Object.prototype.hasOwnProperty.call(input,'assets')){
  if(!Array.isArray(input.assets)||input.assets.length>1000||input.assets.some(function(a){return !a||typeof a!=='object'||Array.isArray(a);}))return null;
  state.assets=JSON.parse(JSON.stringify(input.assets));
 }
 if(Object.prototype.hasOwnProperty.call(input,'assetRab')){
  if(!input.assetRab||typeof input.assetRab!=='object'||Array.isArray(input.assetRab)||Object.keys(input.assetRab).length>1000)return null;
  state.assetRab=JSON.parse(JSON.stringify(input.assetRab));
 }
 if(Object.prototype.hasOwnProperty.call(input,'assetRabProjectName')){
  if(typeof input.assetRabProjectName!=='string'||input.assetRabProjectName.length>80)return null;
  state.assetRabProjectName=input.assetRabProjectName;
 }
 return state;
}
function save(input,storage){
 try{
  storage=storage||root.localStorage;
  var state=normalize(input);if(!state)return {ok:false,error:'invalid-state'};
  var encoded=JSON.stringify(state);if(encoded.length>MAX_CHARS)return {ok:false,error:'too-large'};
  storage.setItem(KEY,encoded);return {ok:true,chars:encoded.length,savedAt:state.savedAt};
 }catch(error){return {ok:false,error:'storage-unavailable'};}
}
function load(storage){
 try{
  storage=storage||root.localStorage;var raw=storage.getItem(KEY);if(!raw)return {ok:true,state:null};
  if(raw.length>MAX_CHARS)return {ok:false,error:'too-large'};
  var parsed=JSON.parse(raw);if(!parsed||parsed.version!==1)return {ok:false,error:'unsupported-version'};
  var state=normalize(parsed);return state?{ok:true,state:state}:{ok:false,error:'invalid-state'};
 }catch(error){return {ok:false,error:'storage-unavailable'};}
}
function clear(storage){try{(storage||root.localStorage).removeItem(KEY);return {ok:true};}catch(error){return {ok:false,error:'storage-unavailable'};}}
root.TukangKitPlanProjectStore={version:'0.1.0',key:KEY,save:save,load:load,clear:clear};
})(typeof window!=='undefined'?window:globalThis);
