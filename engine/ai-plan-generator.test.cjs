const fs=require('node:fs');const vm=require('node:vm');const assert=require('node:assert/strict');const window={};vm.runInNewContext(fs.readFileSync('engine/plot-geometry.js','utf8'),{window,Math,Number,String,Object,Array});vm.runInNewContext(fs.readFileSync('engine/room-standards.js','utf8'),{window,Math,Number,String,Object,Array});vm.runInNewContext(fs.readFileSync('engine/ai-plan-generator.js','utf8'),{window,Math,Number,String,Object,Array});const api=window.TukangKitPlanGenerator;assert.ok(api);const names=api.parseRequirements('2 kamar tidur, ruang keluarga, dapur, kamar mandi, carport');assert.equal(names.length,6);assert.equal(names[0].name,'Kamar tidur 1');assert.equal(names[1].name,'Kamar tidur 2');const cleaned=api.parseRequirements('Lahan 10 x 15, 2 kamar tidur, susun zonasi sesuai rekomendasi: publik di depan/tengah, dapur, kamar mandi');assert.deepEqual(Array.from(cleaned.map(x=>x.name)),['Kamar tidur 1','Kamar tidur 2','Dapur','Kamar mandi'],'plot dimensions and zoning instructions must never become rooms');const result=api.generate({plot:{width:12,depth:8},requirements:'2 kamar tidur, ruang keluarga, dapur, kamar mandi, carport',setback:.4});assert.equal(result.ok,true);assert.equal(result.rooms.length,6);assert.equal(result.version,'0.6.0');
assert.equal(window.TukangKitRoomStandards.get('Dapur').area,5);
assert.equal(window.TukangKitRoomStandards.get('Dapur').minH,2.4);
for(const room of result.rooms){const standard=window.TukangKitRoomStandards.get(room.name);assert.ok(room.w+0.001>=Math.min(standard.minW,standard.minH)&&room.h+0.001>=Math.min(standard.minW,standard.minH),'generated room must preserve shared minimum short side');assert.ok(room.w*room.h+0.001>=standard.area,'generated room must preserve shared target area');}assert.ok(result.rooms.every(r=>r.x>=0&&r.y>=0&&r.x+r.w<=12.001&&r.y+r.h<=8.001));for(let i=0;i<result.rooms.length;i++)for(let j=i+1;j<result.rooms.length;j++){const a=result.rooms[i],b=result.rooms[j];assert.ok(!(a.x<b.x+b.w-.001&&a.x+a.w>b.x+.001&&a.y<b.y+b.h-.001&&a.y+a.h>b.y+.001),'rooms must not overlap');}assert.ok(result.rooms.some(r=>r.name==='Carport'&&r.zone==='front'));assert.ok(result.rooms.some(r=>r.name==='Kamar tidur 1'&&r.zone==='private'));assert.ok(result.warnings.some(x=>x.includes('Pintu, jendela')));assert.ok(result.rooms.every(r=>r.targetArea>0));assert.equal(api.generate({plot:{width:2,depth:2},requirements:'Kamar tidur'}).ok,false);
const linked=api.generate({plot:{width:12,depth:10},requirements:'Ruang keluarga, ruang makan, dapur, kamar mandi, area cuci'});
assert.equal(linked.ok,true);
function edge(a,b){if(Math.abs(a.x+a.w-b.x)<.015||Math.abs(b.x+b.w-a.x)<.015)return Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));if(Math.abs(a.y+a.h-b.y)<.015||Math.abs(b.y+b.h-a.y)<.015)return Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x));return 0;}
const kitchen=linked.rooms.find(r=>r.name==='Dapur'),dining=linked.rooms.find(r=>r.name==='Ruang makan');
assert.ok(edge(kitchen,dining)>0,'dapur dan ruang makan diupayakan berbagi sisi');assert.equal(api.generate({plot:{width:8,depth:8},requirements:''}).ok,false);assert.equal(api.generate({plot:{width:8,depth:8},requirements:Array(20).fill('ruang').join(',')}).ok,false);console.log('PASS: functional room profiles, zoning, counted requirements, bounds, overlap checks, and invalid-input handling.');
// Polygon constraints: all generated rooms must remain inside the actual parcel and respect a conservative edge setback.
const geo=window.TukangKitPlotGeometry;
const rectPoly=geo.preset('rectangle',12,10);
const polygonPlan=api.generate({plot:{polygon:rectPoly},requirements:'2 kamar tidur, ruang keluarga, dapur',setback:.4});
assert.equal(polygonPlan.ok,true,JSON.stringify(polygonPlan.errors));
assert.equal(polygonPlan.version,'0.6.0');
assert.ok(polygonPlan.rooms.every(r=>geo.rectInside(rectPoly,r)),'every room rectangle must remain inside parcel');
function distance(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);}
for(const r of polygonPlan.rooms){for(const p of [{x:r.x,y:r.y},{x:r.x+r.w,y:r.y},{x:r.x+r.w,y:r.y+r.h},{x:r.x,y:r.y+r.h}])for(let i=0;i<rectPoly.length;i++)assert.ok(distance(p,rectPoly[i],rectPoly[(i+1)%rectPoly.length])>=.399,'room corner must respect edge setback');}
const invalidPoly=api.generate({plot:{polygon:[{x:0,y:0},{x:8,y:8},{x:0,y:8},{x:8,y:0}]},requirements:'Kamar tidur'});
assert.equal(invalidPoly.ok,false,'self-intersecting parcel must be rejected');
const lPoly=geo.preset('lshape',12,10);
const lPlan=api.generate({plot:{polygon:lPoly},requirements:'ruang keluarga, dapur',setback:.3});
assert.equal(lPlan.ok,true,JSON.stringify(lPlan.errors));
assert.equal(lPlan.rooms.length,2);
assert.ok(lPlan.rooms.every(r=>geo.rectInside(lPoly,r)),'rooms in L-shaped parcel must not cross the concave cutout');
console.log('PASS: polygon-aware room containment, conservative edge setbacks, invalid polygon rejection, and L-shaped parcel constraints.');
