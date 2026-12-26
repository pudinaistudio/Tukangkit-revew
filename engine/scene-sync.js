(function(root){
'use strict';
var view='2d',refreshTimer=null,lastRevision='';
function refreshFromPlan(){
 var button=document.getElementById('assetWorkshopPreview');
 if(!button){return {ok:false,error:'Tombol pratinjau 3D belum tersedia.'};}
 button.click();
 return {ok:true};
}
document.addEventListener('tukangkit:design-view',function(event){
 var next=event.detail&&event.detail.view;
 if(next==='2d'||next==='3d')view=next;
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
 version:'1.0.0',
 getView:function(){return view;},
 refresh:refreshFromPlan,
 getProject:function(){var engine=root.TukangKitSketchEngine;return engine&&engine.getProject?engine.getProject():null;}
};
})(typeof window!=='undefined'?window:globalThis);
