/*
 * Adapted from openPlan3D src/lib/utils/wallEditing.ts
 * Copyright (c) 2026 theLodgeStudio.
 * MIT License. See docs/THIRD-PARTY-NOTICES.md.
 *
 * TukangKit adaptation: axis-aligned room perimeter editing in metre units.
 * The reference's fixed-endpoint resize rule is applied to room edges while
 * keeping the opposite edge anchored and rejecting invalid parcel geometry.
 */
(function(root){
'use strict';
var MIN_WALL_LENGTH=.5, WALL_JOIN_TOLERANCE=.02;
function wallLength(w){return Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y);}
function finitePoint(p){return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.y);}
function connectedWallEndpoints(walls,point,excludeId){
 var out=[];
 (walls||[]).forEach(function(w){if(w.id===excludeId)return;['start','end'].forEach(function(endpoint){if(Math.hypot(w[endpoint].x-point.x,w[endpoint].y-point.y)<WALL_JOIN_TOLERANCE)out.push({wallId:w.id,endpoint:endpoint});});});
 return out;
}
function resizeRoomEdge(room,edge,point,limits,contains){
 if(!room||!point||!['left','right','top','bottom'].includes(edge)||!finitePoint(point))return {ok:false,error:'Titik atau sisi ruang tidak valid.'};
 var min=MIN_WALL_LENGTH, x=room.x,y=room.y,w=room.w,h=room.h;
 if(edge==='left'){var right=x+w,nx=Math.max(limits.minX,Math.min(right-min,point.x));x=nx;w=right-nx;}
 if(edge==='right'){var nr=Math.min(limits.maxX,Math.max(x+min,point.x));w=nr-x;}
 if(edge==='top'){var bottom=y+h,ny=Math.max(limits.minY,Math.min(bottom-min,point.y));y=ny;h=bottom-ny;}
 if(edge==='bottom'){var nb=Math.min(limits.maxY,Math.max(y+min,point.y));h=nb-y;}
 var candidate={x:x,y:y,w:w,h:h};
 if(![x,y,w,h].every(Number.isFinite)||w<min||h<min)return {ok:false,error:'Ukuran sisi minimal 0,5 meter.'};
 if(typeof contains==='function'&&!contains(candidate))return {ok:false,error:'Perubahan ditolak karena melewati batas lahan atau menabrak ruang lain.'};
 return {ok:true,room:candidate};
}
root.TukangKitReferenceWallEditing={source:'openPlan3D wallEditing.ts',MIN_WALL_LENGTH:MIN_WALL_LENGTH,WALL_JOIN_TOLERANCE:WALL_JOIN_TOLERANCE,wallLength:wallLength,finitePoint:finitePoint,connectedWallEndpoints:connectedWallEndpoints,resizeRoomEdge:resizeRoomEdge};
})(typeof window!=='undefined'?window:globalThis);
