const assert=require('node:assert/strict');
const api=require('./site-utilities.js');
assert.equal(api.version,'0.1.0');
const empty=api.assess({});
assert.equal(empty.status,'incomplete');
assert.equal(empty.networks.length,5);
assert.ok(empty.issues.length>=5);
const sample={networks:[
{id:'clean-water',separationVerified:true,foundationCoordinationVerified:true,nodes:[{id:'src',type:'source'},{id:'dist',type:'distribution'}],edges:[{id:'cw1',from:'src',to:'dist',lengthM:8,sizeMm:20,material:'pipa sesuai desain'}]},
{id:'wastewater-black',nodes:[{id:'wc',type:'fixture'},{id:'sp',type:'septic'},{id:'out',type:'outfall'}],edges:[{id:'ww1',from:'wc',to:'sp',lengthM:4,sizeMm:100,slopePercent:1,invertStartM:1.2,invertEndM:1.1},{id:'ww2',from:'sp',to:'out',lengthM:3,sizeMm:100,slopePercent:1}]},
{id:'wastewater-grey',nodes:[{id:'g1',type:'fixture'},{id:'g2',type:'outfall'}],edges:[{id:'gw1',from:'g1',to:'g2',lengthM:5,sizeMm:75,slopePercent:1}]},
{id:'stormwater',nodes:[{id:'in',type:'inlet'},{id:'out',type:'outfall'}],edges:[{id:'sw1',from:'in',to:'out',lengthM:7,sizeMm:100,slopePercent:1}]},
{id:'electrical',nodes:[{id:'m',type:'meter'},{id:'p',type:'panel'},{id:'g',type:'grounding'}],edges:[{id:'el1',from:'m',to:'p',lengthM:4,cableMm2:4,protectionVerified:true},{id:'el2',from:'p',to:'g',lengthM:3,cableMm2:4,protectionVerified:true}]}
]};
sample.networks.forEach(function(net){net.nodes.forEach(function(node,i){node.x=1+i;node.y=1;});});
const good=api.assess(Object.assign({plot:{width:12,depth:8}},sample));
assert.equal(good.status,'needs-professional-review');
assert.equal(good.quantityReadiness,'measured-inputs-present');
const outside=JSON.parse(JSON.stringify(sample));outside.networks[0].nodes[0].x=20;outside.networks[0].nodes[0].y=2;assert.ok(api.assess(Object.assign({plot:{width:12,depth:8}},outside)).issues.some(x=>x.includes('di luar batas lahan')));
assert.equal(api.assess({networks:[sample.networks[0]]}).quantityReadiness,'not-ready');
const broken=JSON.parse(JSON.stringify(sample));
broken.networks[1].edges[0].to='missing';
assert.ok(api.assess(broken).issues.some(x=>x.includes('terputus')));
const uphill=JSON.parse(JSON.stringify(sample));
uphill.networks[1].edges[0].invertEndM=1.3;
assert.ok(api.assess(uphill).issues.some(x=>x.includes('tidak lebih rendah')));
const noSlope=JSON.parse(JSON.stringify(sample));
delete noSlope.networks[1].edges[0].slopePercent;
assert.ok(api.assess(noSlope).warnings.some(x=>x.includes('kemiringan')));
const noProtection=JSON.parse(JSON.stringify(sample));
noProtection.networks[4].edges[0].protectionVerified=false;
assert.ok(api.assess(noProtection).warnings.some(x=>x.includes('proteksi')));
const noLength=JSON.parse(JSON.stringify(sample));
noLength.networks[0].edges[0].lengthM=null;
assert.equal(api.assess(noLength).quantityReadiness,'not-ready');
console.log('PASS: site utilities network topology, endpoints, gravity fall, missing specifications, and quantity readiness.');
