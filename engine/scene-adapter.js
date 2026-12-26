(function(root){
'use strict';
function unavailable(message){return {ok:false,error:message};}
function engine(){return root.TukangKitSketchEngine||null;}
function model(){return root.TukangKitSceneModel||null;}
function bridge(){return root.TukangKitAssetPlanBridge||null;}
var api={
 version:'1.0.0',
 capture:function(){var e=engine(),m=model();if(!e||!m||typeof e.getProject!=='function')return unavailable('Editor atau model proyek belum siap.');try{return {ok:true,scene:m.fromSketch(e.getProject())};}catch(err){return unavailable(err.message||'Gagal membaca proyek aktif.');}},
 createHistory:function(options){var current=this.capture();if(!current.ok)return current;return {ok:true,history:model().createHistory(current.scene,options)};},
 validate:function(scene){var m=model();return m?m.validate(scene):unavailable('Model proyek belum siap.');},\n applyHistory:function(history){if(!history||typeof history.get!=='function')return unavailable('Riwayat perubahan tidak valid.');return this.apply(history.get());},\n apply:function(scene){var e=engine(),m=model();if(!e||!m||typeof e.loadProject!=='function')return unavailable('Editor denah belum siap.');try{var payload=m.toSketch(scene),result=e.loadProject(payload);return result&&result.ok?{ok:true,project:e.getProject()}:unavailable(result&&result.error||'Editor menolak data proyek.');}catch(err){return unavailable(err.message||'Gagal menerapkan proyek.');}},
 buildActive3D:function(options){var current=this.capture();return current.ok?this.build3D(current.scene,options):current;},\n build3D:function(scene,options){var b=bridge(),m=model();if(!b||!m||typeof b.build!=='function')return unavailable('Penghubung aset 3D belum siap.');try{return b.build(m.toSketch(scene),options||{});}catch(err){return unavailable(err.message||'Gagal membentuk aset 3D.');}},
 exportJSON:function(scene){try{return JSON.stringify(model().normalize(scene),null,2);}catch(err){return '';}},
 importJSON:function(raw){var m=model();return m?m.importJSON(raw):unavailable('Model proyek belum siap.');},
 save:function(scene,storage){try{var history=model().createHistory(scene);return history.save(storage);}catch(err){return unavailable(err.message||'Gagal menyimpan proyek.');}},
 load:function(storage){var m=model();return m?m.load(storage):unavailable('Model proyek belum siap.')}
};
root.TukangKitSceneAdapter=api;
})(typeof window!=='undefined'?window:globalThis);
