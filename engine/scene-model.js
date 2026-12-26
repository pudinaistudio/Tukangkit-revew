(function(root){
'use strict';
var VERSION='1.0.0',SCHEMA='tukangkit-scene-v1',STORAGE_KEY='tukangkit_scene_v1',MAX_HISTORY=100,MAX_JSON_CHARS=4500000;
function isObject(v){return !!v&&typeof v==='object'&&!Array.isArray(v);}
function number(v,fallback){var n=Number(v);return Number.isFinite(n)?n:fallback;}
function id(prefix){return prefix+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);}
function clone(v){return v==null?v:JSON.parse(JSON.stringify(v));}
function cleanName(v,fallback){var s=String(v==null?'':v).trim();return s.slice(0,100)||fallback;}
function normalizePoint(p){return Array.isArray(p)?{x:number(p[0],0),y:number(p[1],0)}:{x:number(p&&p.x,0),y:number(p&&p.y,0)};}
function normalizeRect(o,prefix){
 o=isObject(o)?o:{};
 return Object.assign({},clone(o),{id:String(o.id||id(prefix)),x:number(o.x,0),y:number(o.y,0),w:Math.max(.01,number(o.w,1)),h:Math.max(.01,number(o.h,1)),rotation:((number(o.rotation,0)%360)+360)%360});
}
function normalizeScene(input){
 if(!isObject(input))throw new TypeError('Data proyek harus berupa objek.');
 var source=input.schema===SCHEMA?input:(input.project||input),plot=isObject(source.parcel)?source.parcel:(isObject(source.plot)?source.plot:{});
 var width=number(plot.width,number(plot.w,12)),depth=number(plot.depth,number(plot.h,6));
 if(width<=0||depth<=0||width>1000||depth>1000)throw new RangeError('Ukuran lahan tidak valid.');
 var levels=Array.isArray(source.levels)&&source.levels.length?source.levels.map(function(l,i){return {id:String(l.id||('L'+(i+1))),name:cleanName(l.name,'Lantai '+(i+1)),elevation:number(l.elevation,(i)*3),visible:l.visible!==false};}):[{id:'L1',name:'Lantai 1',elevation:0,visible:true}];
 var levelIds=levels.map(function(l){return l.id;});
 function levelOf(v){return levelIds.indexOf(String(v))>=0?String(v):levels[0].id;}
 var rooms=(Array.isArray(source.rooms)?source.rooms:[]).map(function(r){return Object.assign(normalizeRect(r,'room'),{name:cleanName(r.name,'Ruang'),type:String(r.type||'ruang'),levelId:levelOf(r.levelId)});});
 var objects=(Array.isArray(source.objects)?source.objects:[]).map(function(o){return Object.assign(normalizeRect(o,'object'),{kind:String(o.kind||o.type||'object'),name:cleanName(o.name,o.kind||'Objek'),levelId:levelOf(o.levelId)});});
 var polygon=Array.isArray(plot.polygon)?plot.polygon.map(normalizePoint):null;
 if(polygon&&polygon.length<3)polygon=null;
 var known={schema:1,version:1,projectId:1,id:1,name:1,projectName:1,unit:1,activeLevelId:1,parcel:1,plot:1,levels:1,rooms:1,objects:1,utilities:1,assets:1,workflow:1,constructionWorkflow:1,metadata:1,updatedAt:1,legacyData:1};var legacyData=isObject(source.legacyData)?clone(source.legacyData):{};Object.keys(source).forEach(function(k){if(!known[k]&&!Object.prototype.hasOwnProperty.call(legacyData,k))legacyData[k]=clone(source[k]);});var scene={schema:SCHEMA,version:1,projectId:String(source.projectId||source.id||id('project')),name:cleanName(source.name||source.projectName,'Proyek TukangKit'),unit:'m',activeLevelId:levelOf(source.activeLevelId),parcel:{width:width,depth:depth,polygon:polygon},levels:levels,rooms:rooms,objects:objects,utilities:Array.isArray(source.utilities)?clone(source.utilities):[],assets:Array.isArray(source.assets)?clone(source.assets):[],workflow:isObject(source.workflow)?clone(source.workflow):(isObject(source.constructionWorkflow)?clone(source.constructionWorkflow):null),metadata:isObject(source.metadata)?clone(source.metadata):{},legacyData:legacyData,updatedAt:String(source.updatedAt||new Date().toISOString())};
 return scene;
}
function fromSketch(project){
 project=isObject(project)?project:{};
 var plot=project.plot||{};
 return normalizeScene({schema:SCHEMA,projectId:project.projectId||project.id,name:project.projectName||project.name,parcel:{width:plot.width||plot.w,depth:plot.depth||plot.h,polygon:plot.polygon},rooms:project.rooms,objects:project.objects,utilities:project.utilities,workflow:project.constructionWorkflow,levels:project.levels,assets:project.assets});
}
function toSketch(sceneInput){
 var s=normalizeScene(sceneInput);
 return Object.assign({},clone(s.legacyData||{}),{schema:'tukangkit-sketch-v1',projectId:s.projectId,projectName:s.name,plot:{width:s.parcel.width,depth:s.parcel.depth,polygon:s.parcel.polygon?clone(s.parcel.polygon):null},rooms:clone(s.rooms),objects:clone(s.objects),utilities:clone(s.utilities),constructionWorkflow:clone(s.workflow),levels:clone(s.levels),assets:clone(s.assets),updatedAt:s.updatedAt});
}
function same(a,b){return JSON.stringify(a)===JSON.stringify(b);}
function validate(input){
 var s=normalizeScene(input),errors=[],warnings=[],seen=Object.create(null);
 function unique(items,label){items.forEach(function(x){if(seen[x.id])errors.push('ID duplikat '+label+': '+x.id);seen[x.id]=true;});}
 unique(s.rooms,'ruang');unique(s.objects,'objek');
 s.rooms.forEach(function(r,i){
  if(r.w<=0||r.h<=0)errors.push('Ukuran ruang '+r.name+' harus lebih besar dari nol.');
  if(r.x<0||r.y<0||r.x+r.w>s.parcel.width+.001||r.y+r.h>s.parcel.depth+.001)warnings.push('Ruang '+r.name+' berada di luar batas lahan.');
  for(var j=i+1;j<s.rooms.length;j++){var q=s.rooms[j];if(r.levelId===q.levelId&&r.x<q.x+q.w-.001&&r.x+r.w>q.x+.001&&r.y<q.y+q.h-.001&&r.y+r.h>q.y+.001)errors.push('Ruang '+r.name+' bertumpang tindih dengan '+q.name+'.');}
 });
 s.objects.forEach(function(o){if(o.x<0||o.y<0||o.x+o.w>s.parcel.width+.001||o.y+o.h>s.parcel.depth+.001)warnings.push('Objek '+o.name+' berada di luar batas lahan.');});
 if(!s.rooms.length)warnings.push('Belum ada ruang pada denah.');
 if(s.parcel.polygon&&s.parcel.polygon.length<3)errors.push('Batas lahan harus memiliki minimal tiga titik.');
 return {ok:errors.length===0,errors:errors,warnings:warnings,summary:{rooms:s.rooms.length,objects:s.objects.length,levels:s.levels.length,utilities:s.utilities.length}};
}
function createHistory(initial,options){
 options=options||{};var limit=Math.max(1,Math.min(500,number(options.limit,MAX_HISTORY))),current=normalizeScene(initial||{}),past=[],future=[],listeners=[];
 function emit(label){listeners.slice().forEach(function(fn){try{fn(snapshot(),label);}catch(e){}});}
 function snapshot(){return clone(current);}
 function commit(next,label){var normalized=normalizeScene(next);if(same(current,normalized))return {ok:true,changed:false,state:snapshot()};past.push(current);if(past.length>limit)past.shift();current=normalized;future=[];emit(label||'edit');return {ok:true,changed:true,state:snapshot()};}
 function patchCollection(collection,kind,action){
  var items=current[collection].slice(),index=items.findIndex(function(x){return x.id===String(action.id||'');});
  if(action.type==='add'){var item=normalizeRect(action.item,kind);item.levelId=String(item.levelId||current.activeLevelId);if(items.some(function(x){return x.id===item.id;}))return {ok:false,error:'duplicate-id'};items.push(item);}
  else if(action.type==='update'){if(index<0)return {ok:false,error:'not-found'};items[index]=Object.assign({},items[index],clone(action.patch||{}),{id:items[index].id});}
  else if(action.type==='remove'){if(index<0)return {ok:false,error:'not-found'};items.splice(index,1);}
  else return {ok:false,error:'unknown-action'};
  var next=snapshot();next[collection]=items;return commit(next,action.label||action.type+'-'+kind);
 }
 return {
  get:snapshot,
  canUndo:function(){return past.length>0;},canRedo:function(){return future.length>0;},
  subscribe:function(fn){if(typeof fn!=='function')return function(){};listeners.push(fn);return function(){listeners=listeners.filter(function(x){return x!==fn;});};},
  transact:function(label,mutator){if(typeof mutator!=='function')return {ok:false,error:'invalid-mutator'};var next=snapshot();try{var result=mutator(next);if(result===false)return {ok:false,error:'cancelled'};return commit(next,label);}catch(e){return {ok:false,error:e&&e.message||'transaction-failed'};}},
  addRoom:function(item){return patchCollection('rooms','room',{type:'add',item:item,label:'add-room'});},
  updateRoom:function(idValue,patch){return patchCollection('rooms','room',{type:'update',id:idValue,patch:patch,label:'update-room'});},
  removeRoom:function(idValue){return patchCollection('rooms','room',{type:'remove',id:idValue,label:'remove-room'});},
  addObject:function(item){return patchCollection('objects','object',{type:'add',item:item,label:'add-object'});},
  updateObject:function(idValue,patch){return patchCollection('objects','object',{type:'update',id:idValue,patch:patch,label:'update-object'});},
  removeObject:function(idValue){return patchCollection('objects','object',{type:'remove',id:idValue,label:'remove-object'});},
  setParcel:function(parcel){return this.transact('set-parcel',function(s){s.parcel=Object.assign({},s.parcel,clone(parcel||{}));});},
  setActiveLevel:function(levelId){if(!current.levels.some(function(l){return l.id===String(levelId);}))return {ok:false,error:'level-not-found'};return this.transact('set-active-level',function(s){s.activeLevelId=String(levelId);});},
  undo:function(){if(!past.length)return {ok:false,error:'nothing-to-undo'};future.push(current);current=past.pop();emit('undo');return {ok:true,state:snapshot()};},
  redo:function(){if(!future.length)return {ok:false,error:'nothing-to-redo'};past.push(current);current=future.pop();emit('redo');return {ok:true,state:snapshot()};},
  replace:function(next,label){return commit(next,label||'replace-project');},
  exportJSON:function(){return JSON.stringify(snapshot(),null,2);},
  save:function(storage,key){try{var raw=this.exportJSON();if(raw.length>MAX_JSON_CHARS)return {ok:false,error:'too-large'};(storage||root.localStorage).setItem(key||STORAGE_KEY,raw);return {ok:true,bytes:raw.length};}catch(e){return {ok:false,error:'storage-unavailable'};}},
  clearHistory:function(){past=[];future=[];}
 };
}
function importJSON(raw){if(typeof raw!=='string'||raw.length>MAX_JSON_CHARS)return {ok:false,error:'invalid-size'};try{var parsed=JSON.parse(raw);return {ok:true,scene:normalizeScene(parsed)};}catch(e){return {ok:false,error:e&&e.message||'invalid-json'};}}
function load(storage,key){try{var raw=(storage||root.localStorage).getItem(key||STORAGE_KEY);if(!raw)return {ok:true,scene:null};return importJSON(raw);}catch(e){return {ok:false,error:'storage-unavailable'};}}
root.TukangKitSceneModel={version:VERSION,schema:SCHEMA,storageKey:STORAGE_KEY,normalize:normalizeScene,fromSketch:fromSketch,toSketch:toSketch,validate:validate,createHistory:createHistory,importJSON:importJSON,load:load};
if(typeof module!=='undefined'&&module.exports)module.exports=root.TukangKitSceneModel;
})(typeof window!=='undefined'?window:globalThis);
