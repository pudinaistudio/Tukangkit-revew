(function(){
'use strict';
var COLORS={'KOL-BET-001':'#aeb6bd','BAL-BET-001':'#8f9ba5','DIND-BATA-001':'#c98e68','PEL-BET-001':'#b8c0c5','POND-SET-001':'#858f98','PNT-STD-001':'#8b5e3c','JND-STD-001':'#6aa7c8','TUL-BESI-001':'#526b82'};
function shape(code,d){
 if(code==='KOL-BET-001')return [d.width,d.depth,d.height];
 if(code==='BAL-BET-001')return [d.length,d.width,d.depth];
 if(code==='DIND-BATA-001')return [d.length,d.thickness,d.height];
 if(code==='PEL-BET-001'||code==='POND-SET-001')return [d.length,d.width,d.thickness];
 if(code==='PNT-STD-001'||code==='JND-STD-001')return [d.width,d.thickness,d.height];
 if(code==='TUL-BESI-001')return [d.length,d.diameter,d.diameter];
 return null;
}
function project(p,cx,base,scale){return {x:cx+(p.x-p.y)*scale*.866,y:base+(p.x+p.y)*scale*.5-p.z*scale};}
function draw(canvas,instances){
 if(!canvas||!canvas.getContext)return {ok:false,error:'Kanvas tidak tersedia.'};
 var ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#f5f2e9';ctx.fillRect(0,0,w,h);
 var valid=(instances||[]).map(function(a){var dims=shape(a.code,a.dimensions);return dims?{a:a,d:dims}:null;}).filter(Boolean);
 if(!valid.length){ctx.fillStyle='#555';ctx.font='22px sans-serif';ctx.fillText('Pilih aset untuk melihat bentuknya',30,50);return {ok:true,count:0};}
 var maxSpan=valid.reduce(function(m,o){var p=o.a.position||{};return Math.max(m,Math.abs(p.x||0)+Math.abs(p.y||0)+o.d[0]+o.d[1]+o.d[2]);},1);
 var scale=Math.min(75,(Math.min(w,h)*.68)/Math.max(3,maxSpan*1.15));
 var cx=w/2,base=h*.76;
 // grid kerja
 ctx.strokeStyle='#e2ddcf';ctx.lineWidth=1;
 for(var g=-5;g<=5;g++){var a=project({x:g,y:-5,z:0},cx,base,scale),b=project({x:g,y:5,z:0},cx,base,scale),c=project({x:-5,y:g,z:0},cx,base,scale),d=project({x:5,y:g,z:0},cx,base,scale);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.moveTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.stroke();}
 valid.sort(function(a,b){var pa=a.a.position||{},pb=b.a.position||{};return (pa.x||0)+(pa.y||0)+(pa.z||0)-(pb.x||0)-(pb.y||0)-(pb.z||0);});
 valid.forEach(function(o){
  var a=o.a,d=o.d.slice(),p=a.position||{},x=(Number(p.x)||0)-d[0]/2,y=(Number(p.y)||0)-d[1]/2,z=Number(p.z)||0;if(a.rotation===90||a.rotation===270){var swap=d[0];d[0]=d[1];d[1]=swap;x=(Number(p.x)||0)-d[0]/2;y=(Number(p.y)||0)-d[1]/2;}
  var v=[{x:x,y:y,z:z},{x:x+d[0],y:y,z:z},{x:x+d[0],y:y+d[1],z:z},{x:x,y:y+d[1],z:z},{x:x,y:y,z:z+d[2]},{x:x+d[0],y:y,z:z+d[2]},{x:x+d[0],y:y+d[1],z:z+d[2]},{x:x,y:y+d[1],z:z+d[2]}].map(function(pt){return project(pt,cx,base,scale);});
  function face(ids,color){ctx.beginPath();ctx.moveTo(v[ids[0]].x,v[ids[0]].y);for(var i=1;i<ids.length;i++)ctx.lineTo(v[ids[i]].x,v[ids[i]].y);ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#35404a';ctx.lineWidth=1.3;ctx.stroke();}
  var col=COLORS[a.code]||'#9ba5aa';face([0,1,5,4],col);face([1,2,6,5],shade(col,-18));face([4,5,6,7],shade(col,18));
  var top=project({x:x+d[0]/2,y:y+d[1]/2,z:z+d[2]+.12},cx,base,scale);ctx.fillStyle='#29333a';ctx.font='bold 13px sans-serif';ctx.textAlign='center';ctx.fillText(a.code,top.x,top.y);
 });
 ctx.textAlign='left';ctx.fillStyle='#39443d';ctx.font='14px sans-serif';ctx.fillText('Pratinjau geometri konseptual • bukan gambar struktur final',14,22);
 return {ok:true,count:valid.length};
}
function shade(hex,amount){var n=parseInt(hex.slice(1),16),r=Math.max(0,Math.min(255,(n>>16)+amount)),g=Math.max(0,Math.min(255,((n>>8)&255)+amount)),b=Math.max(0,Math.min(255,(n&255)+amount));return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);}
function starter(){
 return {instances:[
  {id:'pondasi-1',code:'POND-SET-001',dimensions:{length:1.2,width:1.2,thickness:.3},position:{x:0,y:0,z:0}},
  {id:'kolom-1',code:'KOL-BET-001',dimensions:{width:.25,depth:.25,height:2.7},position:{x:0,y:0,z:.3}},
  {id:'balok-1',code:'BAL-BET-001',dimensions:{length:3,width:.25,depth:.3},position:{x:1.5,y:0,z:3}},
  {id:'dinding-1',code:'DIND-BATA-001',dimensions:{length:3,height:2.7,thickness:.12},position:{x:1.5,y:.35,z:.3}}
 ],connections:[]};
}
window.TukangKitAssetWorkshop={version:'0.1.0',draw:draw,starter:starter};
})();