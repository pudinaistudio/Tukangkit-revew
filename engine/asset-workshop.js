(function(){
'use strict';
var COLORS={'KOL-BET-001':'#aeb6bd','BAL-BET-001':'#8f9ba5','DIND-BATA-001':'#c98e68','PEL-BET-001':'#b8c0c5','POND-SET-001':'#858f98','POND-GALIAN-001':'#9a8064','URUG-TANAH-001':'#9b8060','BET-KURUS-001':'#aab2b8','POND-MENERUS-001':'#7e8993','POND-BEK-001':'#a7835b','POND-PED-001':'#788894','POND-CAKAR-001':'#697b88','TUL-KOLOM-001':'#526b82','TUL-TELAPAK-001':'#526b82','TUL-MENERUS-001':'#526b82','TUL-SLOOF-001':'#526b82','PNT-STD-001':'#8b5e3c','JND-STD-001':'#6aa7c8','TUL-BESI-001':'#526b82'};
var VIEWS=['iso','top','front','side','inside'];
function shape(code,d){
 if(code==='KOL-BET-001')return [d.width,d.depth,d.height];
 if(code==='BAL-BET-001')return [d.length,d.width,d.depth];
 if(code==='DIND-BATA-001')return [d.length,d.thickness,d.height];
 if(code==='PEL-BET-001'||code==='POND-SET-001'||code==='ATAP-PEL-001')return [d.length,d.width,d.thickness];
 if(code==='POND-GALIAN-001'||code==='BET-KURUS-001'||code==='URUG-TANAH-001')return [d.width,d.depth,d.height];
 if(code==='POND-MENERUS-001')return [d.length,d.width,d.thickness];
 if(code==='POND-BEK-001'||code==='POND-PED-001'||code==='POND-CAKAR-001'||code==='TUL-KOLOM-001'||code==='TUL-TELAPAK-001')return [d.width,d.depth,d.height];
 if(code==='TUL-MENERUS-001'||code==='TUL-SLOOF-001')return [d.length,d.width,d.depth];
 if(code==='PNT-STD-001'||code==='JND-STD-001')return [d.width,d.thickness,d.height];
 if(code==='TUL-BESI-001')return [d.length,d.diameter,d.diameter];
 return null;
}
function bounds(a){
 var d=shape(a.code,a.dimensions),p=a.position||{},x=Number(p.x)||0,y=Number(p.y)||0,z=Number(p.z)||0;
 if(a.rotation===90||a.rotation===270){var t=d[0];d[0]=d[1];d[1]=t;}
 return {x:x-d[0]/2,y:y-d[1]/2,z:z,x2:x+d[0]/2,y2:y+d[1]/2,z2:z+d[2],d:d};
}
function project(p,cx,base,scale){return {x:cx+(p.x-p.y)*scale*.866,y:base+(p.x+p.y)*scale*.5-p.z*scale};}
function shade(hex,amount){var n=parseInt(hex.slice(1),16),r=Math.max(0,Math.min(255,(n>>16)+amount)),g=Math.max(0,Math.min(255,((n>>8)&255)+amount)),b=Math.max(0,Math.min(255,(n&255)+amount));return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);}
function drawIso(ctx,w,h,valid,view){
 var visible=valid.slice();
 if(view==='inside'){
  var frontY=Math.min.apply(null,valid.filter(function(o){return o.a.code==='DIND-BATA-001';}).map(function(o){return bounds(o.a).y;}));
  visible=valid.filter(function(o){return !(o.a.code==='DIND-BATA-001'&&Math.abs(bounds(o.a).y-frontY)<.08);});
 }
 var all=visible.map(function(o){return bounds(o.a);}),minX=Math.min.apply(null,all.map(function(b){return b.x;})),maxX=Math.max.apply(null,all.map(function(b){return b.x2;})),minY=Math.min.apply(null,all.map(function(b){return b.y;})),maxY=Math.max.apply(null,all.map(function(b){return b.y2;})),maxZ=Math.max.apply(null,all.map(function(b){return b.z2;}));
 var span=Math.max(2,(maxX-minX)+(maxY-minY)),scale=Math.min(100,Math.min(w*.72,h*.68)/span),cx=w/2,base=h*.76;
 ctx.strokeStyle='#e2ddcf';ctx.lineWidth=1;
 for(var g=-5;g<=5;g++){var a=project({x:g,y:-5,z:0},cx,base,scale),b=project({x:g,y:5,z:0},cx,base,scale),c=project({x:-5,y:g,z:0},cx,base,scale),d=project({x:5,y:g,z:0},cx,base,scale);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.moveTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.stroke();}
 visible.sort(function(a,b){var pa=a.a.position||{},pb=b.a.position||{};return (pa.x||0)+(pa.y||0)+(pa.z||0)-(pb.x||0)-(pb.y||0)-(pb.z||0);});
 visible.forEach(function(o){
  var b=bounds(o.a),x=b.x,y=b.y,z=b.z,d=b.d;
  var v=[{x:x,y:y,z:z},{x:x+d[0],y:y,z:z},{x:x+d[0],y:y+d[1],z:z},{x:x,y:y+d[1],z:z},{x:x,y:y,z:z+d[2]},{x:x+d[0],y:y,z:z+d[2]},{x:x+d[0],y:y+d[1],z:z+d[2]},{x:x,y:y+d[1],z:z+d[2]}].map(function(pt){return project(pt,cx,base,scale);});
  function face(ids,color){ctx.beginPath();ctx.moveTo(v[ids[0]].x,v[ids[0]].y);for(var i=1;i<ids.length;i++)ctx.lineTo(v[ids[i]].x,v[ids[i]].y);ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#35404a';ctx.lineWidth=1.3;ctx.stroke();}
  var col=COLORS[o.a.code]||'#9ba5aa';face([0,1,5,4],col);face([1,2,6,5],shade(col,-18));face([4,5,6,7],shade(col,18));
 });
 return visible.length;
}
function drawOrtho(ctx,w,h,valid,view){
 var top=view==='top',axis=top?'x':view==='front'?'x':'y',vaxis=top?'y':'z';
 var boxes=valid.map(function(o){return {o:o,b:bounds(o.a)};});
 var minA=Math.min.apply(null,boxes.map(function(q){return q.b[axis];})),maxA=Math.max.apply(null,boxes.map(function(q){return q.b[axis+'2'];}));
 var minB=Math.min.apply(null,boxes.map(function(q){return q.b[vaxis];})),maxB=Math.max.apply(null,boxes.map(function(q){return q.b[vaxis+'2'];}));
 var spanA=Math.max(.5,maxA-minA),spanB=Math.max(.5,maxB-minB),scale=Math.min((w-100)/spanA,(h-100)/spanB),ox=(w-spanA*scale)/2-minA*scale,oy=h-42+minB*scale;
 // Grid and reference axes
 ctx.strokeStyle='#e4dfd3';ctx.lineWidth=1;
 for(var k=0;k<=Math.ceil(spanA);k++){var gx=ox+(minA+k)*scale;ctx.beginPath();ctx.moveTo(gx,30);ctx.lineTo(gx,h-35);ctx.stroke();}
 boxes.sort(function(a,b){return a.b.z-b.b.z;});
 boxes.forEach(function(q){
  var b=q.b,a0=b[axis],a1=b[axis+'2'],b0=b[vaxis],b1=b[vaxis+'2'];
  var left=ox+a0*scale,topY=oy-b1*scale,ww=(a1-a0)*scale,hh=(b1-b0)*scale;
  ctx.fillStyle=COLORS[q.o.a.code]||'#9ba5aa';ctx.globalAlpha=q.o.a.code==='PEL-BET-001'?.32:.88;ctx.fillRect(left,topY,Math.max(1,ww),Math.max(1,hh));ctx.globalAlpha=1;
  ctx.strokeStyle='#35404a';ctx.lineWidth=1.4;ctx.strokeRect(left,topY,Math.max(1,ww),Math.max(1,hh));
 });
 ctx.fillStyle='#39443d';ctx.font='14px sans-serif';ctx.textAlign='left';
 ctx.fillText(top?'Tampak atas • bidang X/Y':view==='front'?'Tampak depan • bidang X/Z':'Tampak samping • bidang Y/Z',14,22);
 ctx.textAlign='center';ctx.fillText((spanA).toFixed(2)+' m',w/2,h-12);ctx.textAlign='left';
 return boxes.length;
}
function draw(canvas,instances,view){
 if(!canvas||!canvas.getContext)return {ok:false,error:'Kanvas tidak tersedia.'};
 view=VIEWS.indexOf(view)>=0?view:'iso';
 var ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#f5f2e9';ctx.fillRect(0,0,w,h);
 var valid=(instances||[]).map(function(a){var dims=shape(a.code,a.dimensions);return dims?{a:a,d:dims}:null;}).filter(Boolean);
 if(!valid.length){ctx.fillStyle='#555';ctx.font='22px sans-serif';ctx.fillText('Pilih aset untuk melihat bentuknya',30,50);return {ok:true,count:0,view:view};}
 var count=view==='iso'||view==='inside'?drawIso(ctx,w,h,valid,view):drawOrtho(ctx,w,h,valid,view);
 if(view==='iso'||view==='inside'){ctx.fillStyle='#39443d';ctx.font='14px sans-serif';ctx.fillText(view==='inside'?'Tampilan dalam • dinding sisi depan disembunyikan':'Pratinjau isometrik • model konseptual',14,22);}
 return {ok:true,count:count,view:view};
}
function starter(){return {instances:[
 {id:'pondasi-1',code:'POND-SET-001',dimensions:{length:1.2,width:1.2,thickness:.3},position:{x:0,y:0,z:0}},
 {id:'kolom-1',code:'KOL-BET-001',dimensions:{width:.25,depth:.25,height:2.7},position:{x:0,y:0,z:.3}},
 {id:'balok-1',code:'BAL-BET-001',dimensions:{length:3,width:.25,depth:.3},position:{x:1.5,y:0,z:3}},
 {id:'dinding-1',code:'DIND-BATA-001',dimensions:{length:3,height:2.7,thickness:.12},position:{x:1.5,y:.35,z:.3}}
 ],connections:[]};}
window.TukangKitAssetWorkshop={version:'0.2.1',views:VIEWS.slice(),draw:draw,starter:starter};
})();