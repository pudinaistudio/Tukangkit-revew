const fs=require('node:fs');const vm=require('node:vm');const assert=require('node:assert/strict');
const window={};vm.runInNewContext(fs.readFileSync('engine/plot-geometry.js','utf8'),{window,Math,Number,Array,Object});
const g=window.TukangKitPlotGeometry;assert.equal(g.version,'1.0.1');
const rect=g.preset('rectangle',10,12),trap=g.preset('trapezoid',10,12),l=g.preset('lshape',10,12);
assert.equal(g.validate(rect).ok,true);assert.equal(g.validate(trap).ok,true);assert.equal(g.validate(l).ok,true);
assert.equal(g.area(rect),120);assert.equal(g.rectInside(rect,{x:1,y:1,w:3,h:4}),true);
assert.equal(g.rectInside(trap,{x:0,y:0,w:2,h:2}),false);assert.equal(g.rectInside(l,{x:7,y:8,w:2,h:2}),false);
assert.equal(g.validate([{x:0,y:0},{x:4,y:4},{x:0,y:4},{x:4,y:0}]).ok,false);
assert.equal(g.containsPoint(l,{x:2,y:9}),true);assert.equal(g.containsPoint(l,{x:8,y:9}),false);
console.log('PASS: plot polygon validation, presets, area, point containment and room-rectangle containment.');

const trapezoid=g.preset('trapezoid',10,8);
assert.equal(g.segmentOnBoundary(trapezoid,{x:2,y:0},{x:8,y:0},.001),true,'segment on the top parcel edge should validate');
assert.equal(g.segmentOnBoundary(trapezoid,{x:2,y:2},{x:8,y:2},.001),false,'interior segment must not be treated as parcel boundary');
assert.equal(g.segmentOnBoundary(trapezoid,{x:0,y:0},{x:0,y:8},.001),false,'a segment that only touches one polygon corner is not a parcel edge');
const shifted=trapezoid.map(p=>({x:p.x+11,y:p.y+7}));
assert.equal(g.segmentOnBoundary(shifted,{x:13,y:7},{x:19,y:7},.001),true,'shifted parcel coordinates must be supported');
console.log('PASS: parcel edge segment validation.');
