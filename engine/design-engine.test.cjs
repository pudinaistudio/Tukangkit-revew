const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync('engine/design-engine.js', 'utf8');
const window = {};
const document = { readyState: 'loading', addEventListener() {} };
vm.runInNewContext(source, { window, document, console, Math, Number, String, Object, Array, Blob, URL, setTimeout });
const engine = window.TukangKitDesignEngine;
assert.ok(engine, 'Design Engine API must be exposed');
const input = { plotW:10, plotH:15, north:0, bedrooms:3, bathrooms:2, floors:1, occupants:4, wallH:3, wallType:'hebel', tileSize:60, reserve:7, carport:true, motorcycles:2, garden:true, koi:true, laundry:true };
const designs = engine.generate(input);
console.log('ROOM_FIT:', JSON.stringify(designs.map(d => ({title:d.title, missing:d.missing, roomCount:d.rooms.length, area:d.building.area}))));
assert.equal(designs.length, 3, 'must produce three alternatives');
for (const d of designs) {
  assert.ok(d.building.area > 0, 'building area must be positive');
  assert.ok(d.building.x >= 0 && d.building.y >= 0, 'building origin must be inside site');
  assert.ok(d.building.x + d.building.w <= 10.01 && d.building.y + d.building.h <= 15.01, 'building must stay inside site');
  assert.equal(d.metrics.overlaps, 0, 'rooms must not overlap');
  assert.equal(d.metrics.missing, d.missing.length, 'unplaced rooms must be explicitly reported');
  assert.equal(d.missing.length, 0, 'all required rooms must fit the standard 10x15 family-home test');
  for (const r of d.rooms) {
    assert.ok(Number.isFinite(r.floorArea) && r.floorArea > 0, 'room floor area must be positive');
    assert.ok(Math.abs(r.daylightOpeningTarget - r.floorArea * 0.10) < 0.001, 'daylight target must use 10% of floor area');
    assert.ok(r.ventilationOpeningTarget >= r.floorArea * 0.05, 'ventilation target must be at least 5% of floor area or the room minimum');
    assert.ok(Array.isArray(r.exteriorSides), 'exterior exposure must be explicit');
    assert.ok(r.x >= d.building.x - .01 && r.y >= d.building.y - .01, 'room must start inside building');
    assert.ok(r.x + r.w <= d.building.x + d.building.w + .01 && r.y + r.h <= d.building.y + d.building.h + .01, 'room must end inside building');
  }
  assert.ok(!d.carport || !(d.carport.x < d.building.x+d.building.w && d.carport.x+d.carport.w > d.building.x && d.carport.y < d.building.y+d.building.h && d.carport.y+d.carport.h > d.building.y), 'carport must not overlap building');
  assert.ok(d.circulation && Array.isArray(d.circulation.edges), 'circulation graph must be reported');
  assert.equal(d.metrics.connectedFromLiving, d.circulation.connectedFromLiving, 'connectivity metric must match analysis');
  assert.ok(d.circulation.edges.every(edge => edge.sharedWall >= 0.85), 'door candidates need at least 0.85m shared boundary');
  assert.ok(d.circulation.edges.every(edge => edge.opening && edge.opening.width === 0.85 && Number.isFinite(edge.opening.center)), 'each door candidate must expose a centered 0.85m opening');
  assert.equal(d.circulation.doorSwingClearanceVerified, false, 'door swing clearance must never be claimed as verified');
  assert.equal(d.metrics.unreachable, d.circulation.unreachable.length, 'unreachable room count must match details');
  assert.ok(d.rooms.every(r => Array.isArray(r.furniture)), 'each room must expose a furniture layout');
  for (const r of d.rooms) for (const item of r.furniture) {
    assert.ok(item.x >= r.x - .01 && item.y >= r.y - .01, 'furniture must stay inside its room');
    assert.ok(item.x + item.w <= r.x + r.w + .02 && item.y + item.h <= r.y + r.h + .02, 'furniture must fit its room');
  }
  assert.ok(Array.isArray(d.siteFeatures), 'site landscape and access features must be listed');
  for (const item of d.siteFeatures) {
    assert.ok(item.x >= 0 && item.y >= 0 && item.x + item.w <= input.plotW + .01 && item.y + item.h <= input.plotH + .01, 'site feature must stay inside plot');
    assert.ok(!(item.x < d.building.x + d.building.w && item.x + item.w > d.building.x && item.y < d.building.y + d.building.h && item.y + item.h > d.building.y), 'site features must not overlap building');
  }
  const mt = engine.materialTakeoff(d, input);
  assert.ok(mt.rows.length >= 5, 'material estimate rows must exist');
  assert.ok(mt.rows.every(r => Number.isFinite(r.base) && r.base >= 0), 'material quantities must be finite and nonnegative');
}
console.log('PASS: 3 alternatives, room bounds, non-overlap, carport separation, and material quantities.');

const compact = engine.generate({ ...input, plotW:6, plotH:10, bedrooms:2, bathrooms:1, occupants:3, carport:false, motorcycles:0, garden:true, koi:false, laundry:false });
const spacious = engine.generate({ ...input, plotW:16, plotH:24, bedrooms:3, bathrooms:2, occupants:5, carport:true });
const compactBeds = compact[0].rooms.filter(r => r.kind === 'bed');
const spaciousBeds = spacious[0].rooms.filter(r => r.kind === 'bed');
assert.ok(compactBeds.length > 0 && spaciousBeds.length > 0, 'adaptive room sizing must retain bedroom definitions');
assert.ok(compactBeds.every(r => r.w <= 2.6 && r.h <= 2.7), 'compact-land bedrooms must not keep oversized fixed dimensions');
assert.ok(spaciousBeds.some(r => r.w > compactBeds[0].w || r.h > compactBeds[0].h), 'larger sites should allow more generous bedroom proportions');
const layoutSignature = d => d.rooms.map(r => [r.name, r.x.toFixed(2), r.y.toFixed(2), r.w.toFixed(2), r.h.toFixed(2)].join(':')).sort().join('|');
assert.notEqual(layoutSignature(designs[0]), layoutSignature(designs[1]), 'concept A and B must use different room layouts');
assert.notEqual(layoutSignature(designs[1]), layoutSignature(designs[2]), 'concept B and C must use different room layouts');
console.log('PASS: adaptive bedroom sizing and distinct concept layouts.');
