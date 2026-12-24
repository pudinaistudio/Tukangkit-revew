const assert=require('node:assert/strict');
const grid=require('./structural-grid.js');
const result=grid.build({building:{x:0,y:0,w:8,h:10},rooms:[
 {name:'Ruang tamu',x:0,y:0,w:4,h:4},
 {name:'Kamar',x:4,y:0,w:4,h:4},
 {name:'Dapur',x:0,y:4,w:4,h:6},
 {name:'Kamar mandi',x:4,y:4,w:4,h:2}
]});
assert.equal(result.status,'concept-grid-only');
assert.ok(result.axes.x.includes(0)&&result.axes.x.includes(8));
assert.ok(result.axes.y.includes(0)&&result.axes.y.includes(10));
assert.equal(result.summary.xAxisCount,3);
assert.equal(result.summary.yAxisCount,4);
assert.ok(result.nodes.length>0&&result.nodes.length<result.axes.x.length*result.axes.y.length);
assert.ok(result.beams.every(b=>b.spanM>0&&Number.isFinite(b.spanM)));
assert.ok(result.beams.every(b=>{const a=result.nodes.find(n=>n.id===b.from),z=result.nodes.find(n=>n.id===b.to);return !!a&&!!z&&(b.axis==='x'?Math.abs(a.y-z.y)<.001:Math.abs(a.x-z.x)<.001);}));
const gap=grid.build({building:{x:0,y:0,w:10,h:10},rooms:[{name:'Kiri',x:0,y:0,w:3,h:3},{name:'Kanan',x:7,y:7,w:3,h:3}]});
assert.ok(!gap.nodes.some(p=>Math.abs(p.x-3)<.001&&Math.abs(p.y-7)<.001),'must not create false intersection in empty gap');
assert.ok(!gap.beams.some(b=>{const a=gap.nodes.find(p=>p.id===b.from),z=gap.nodes.find(p=>p.id===b.to);return b.axis==='x'&&Math.abs(a.y)<.001&&Math.min(a.x,z.x)<3.001&&Math.max(a.x,z.x)>6.999;}),'must not bridge separated room edges with the bounding rectangle perimeter');
assert.ok(gap.beams.every(b=>{const a=gap.nodes.find(n=>n.id===b.from),z=gap.nodes.find(n=>n.id===b.to);return [a,z].every(p=>p&&(
 b.axis==='x'?gap.axes.y.some(v=>Math.abs(v-p.y)<.001):gap.axes.x.some(v=>Math.abs(v-p.x)<.001)
));}));
assert.ok(result.warnings.length>0);
const invalid=grid.build({building:{x:0,y:0,w:0,h:4},rooms:[]});
assert.equal(invalid.status,'invalid-footprint');
const outside=grid.build({building:{x:0,y:0,w:5,h:5},rooms:[{name:'Out',x:4,y:4,w:2,h:2}]});
assert.equal(outside.status,'needs-geometry-review');assert.ok(outside.errors.length);
console.log('PASS: geometry-filtered structural nodes, wall-aligned candidate segments, and invalid geometry checks.');
