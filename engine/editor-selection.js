(function(root){
'use strict';
function duplicate(source,id,offset){
 if(!source||typeof source!=='object'||!id)return {ok:false,error:'Objek sumber atau ID salinan tidak valid.'};
 var step=Number(offset);if(!Number.isFinite(step)||step<=0)step=.25;
 var copy=JSON.parse(JSON.stringify(source));copy.id=String(id);copy.x=Number(copy.x||0)+step;copy.y=Number(copy.y||0)+step;
 return {ok:true,object:copy};
}
root.TukangKitEditorSelection={duplicate:duplicate};
})(typeof window!=='undefined'?window:globalThis);
