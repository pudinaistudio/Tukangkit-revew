(function(){
'use strict';
function snapValue(value,step){
 var n=Number(value),grid=Number(step);
 if(!Number.isFinite(n))return 0;
 if(!Number.isFinite(grid)||grid<.01||grid>1)grid=.05;
 return Number((Math.round(n/grid)*grid).toFixed(6));
}
function snapPosition(position,step){
 position=position||{};
 return {x:snapValue(position.x,step),y:snapValue(position.y,step)};
}
window.TukangKitAssetSnap={version:'0.1.0',snapValue:snapValue,snapPosition:snapPosition};
})();
