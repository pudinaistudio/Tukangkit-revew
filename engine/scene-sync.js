(function(root){
'use strict';
var view='2d',refreshTimer=null,lastRevision='',pendingSourceObjectId=null;
function refreshFromPlan(){
 var button=document.getElementById('assetWorkshopPreview');
 if(!button){return {ok:false,error:'Tombol pratinjau 3D belum tersedia.'};}
 button.click();
 consumePendingSelection();
 return {ok:true};
}
function consumePendingSelection(){if(!pendingSourceObjectId)return false;var bridge=root.TukangKitAssetEditorBridge;if(!bridge||!bridge.getInstances)return false;var instance=(bridge.getInstances()||[]).find(function(item){return String(item.sourceObjectId)===String(pendingSourceObjectId);});if(!instance)return false;pendingSourceObjectId=null;if(bridge.setSelectedId)bridge.setSelectedId(instance.id);if(bridge.refresh)bridge.refresh();return true;}
document.addEventListener('tukangkit:design-view',function(event){
 var next=event.detail&&event.detail.view;
 if(next==='2d'||next==='3d')view=next;if(next==='3d')setTimeout(consumePendingSelection,0);
});
document.addEventListener('tukangkit:plan-object-select',function(event){
 if(view!=='3d')return;
 var bridge=root.TukangKitAssetEditorBridge;if(!bridge||!bridge.getInstances||!bridge.setSelectedId)return;
 var id=event.detail&&event.detail.objectId,instance=id==null?null:(bridge.getInstances()||[]).find(function(item){return String(item.sourceObjectId)===String(id);});
 bridge.setSelectedId(instance?instance.id:null);if(bridge.refresh)bridge.refresh();
});
document.addEventListener('tukangkit:project-change',function(event){
 var detail=event.detail||{};
 if(view!=='3d'||detail.source==='3d')return;
 var revision=detail.project&&detail.project.projectId?detail.project.projectId+':'+JSON.stringify(detail.project):JSON.stringify(detail.project||{});
 if(revision===lastRevision)return;
 lastRevision=revision;
 if(refreshTimer!==null)clearTimeout(refreshTimer);
 refreshTimer=setTimeout(function(){
  refreshTimer=null;
  refreshFromPlan();
 },240);
});
root.TukangKitSceneSync={
 version:'1.2.0',
 getView:function(){return view;},
 refresh:refreshFromPlan,
 selectSourceObject:function(id){pendingSourceObjectId=String(id||'');if(view==='3d')setTimeout(consumePendingSelection,300);return !!pendingSourceObjectId;},
 getProject:function(){var engine=root.TukangKitSketchEngine;return engine&&engine.getProject?engine.getProject():null;}
};
})(typeof window!=='undefined'?window:globalThis);
