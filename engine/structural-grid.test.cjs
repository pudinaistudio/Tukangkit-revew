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
assert.equal(result.nodes.length,result.axes.x.length*result.axes.y.length);
assert.ok(result.beams.every(b=>b.spanM>0&&Number.isFinite(b.spanM)));
assert.ok(result.warnings.length>0,'must explain that this is only a concept grid');
const invalid=grid.build({building:{x:0,y:0,w:0,h:4},rooms:[]});
assert.equal(invalid.status,'invalid-footprint');
const outside=grid.build({building:{x:0,y:0,w:5,h:5},rooms:[{name:'Out',x:4,y:4,w:2,h:2}]});
assert.equal(outside.status,'needs-geometry-review');
assert.ok(outside.errors.length);
console.log('PASS: structural grid axes, candidate junctions, beam spans, and invalid geometry checks.');
