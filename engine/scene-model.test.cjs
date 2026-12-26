const assert = require('node:assert/strict');
const model = require('../engine/scene-model.js');
const legacy = {
  projectId: 'legacy-1', projectName: 'Kamar 4x3', customLegacySetting: { keep: true },
  plot: { width: 4, depth: 3, polygon: [[0,0],[4,0],[4,3],[0,3]] },
  rooms: [{ id: 'r1', name: 'Kamar', x: 0, y: 0, w: 4, h: 3 }],
  objects: [{ id: 'bed1', kind: 'bed', name: 'Kasur', x: 1, y: 1, w: 2, h: 1.6, rotation: 90 }],
  utilities: [{ id: 'u1', type: 'electrical' }]
};
const scene = model.fromSketch(legacy);
assert.equal(scene.schema, 'tukangkit-scene-v1');
assert.equal(scene.parcel.width, 4);
assert.equal(scene.rooms[0].name, 'Kamar');
assert.equal(scene.objects[0].rotation, 90);
const roundTrip = model.toSketch(scene);
assert.equal(roundTrip.rooms[0].id, 'r1');
assert.equal(roundTrip.objects[0].kind, 'bed');
assert.equal(roundTrip.utilities.length, 1);
assert.deepEqual(roundTrip.customLegacySetting, { keep: true });
const history = model.createHistory(scene);
assert.equal(history.addObject({ id: 'chair1', kind: 'chair', x: 1, y: 1, w: .5, h: .5 }).ok, true);
assert.equal(history.get().objects.length, 2);
assert.equal(history.undo().ok, true);
assert.equal(history.get().objects.length, 1);
assert.equal(history.redo().ok, true);
assert.equal(history.get().objects.length, 2);
assert.equal(history.updateObject('chair1', { x: 2 }).ok, true);
assert.equal(history.get().objects[1].x, 2);
assert.equal(history.removeObject('chair1').ok, true);
assert.equal(history.get().objects.length, 1);
const bad = model.validate({ parcel: { width: 4, depth: 3 }, rooms: [
  { id: 'a', name: 'A', x: 0, y: 0, w: 3, h: 2 },
  { id: 'b', name: 'B', x: 2, y: 1, w: 2, h: 2 }
] });
assert.equal(bad.ok, false);
assert.ok(bad.errors.some(x => x.includes('bertumpang tindih')));
const exported = history.exportJSON();
assert.equal(model.importJSON(exported).ok, true);
const storage = { value: null, setItem(k,v){this.value=v;}, getItem(){return this.value;} };
assert.equal(history.save(storage).ok, true);
assert.equal(model.load(storage).scene.schema, 'tukangkit-scene-v1');
console.log('TukangKit unified scene model: all tests passed');
