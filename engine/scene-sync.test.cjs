const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const handlers = Object.create(null);
const timers = [];
let timerId = 0;
let previewClicks = 0;
const preview = { click(){ previewClicks += 1; } };
const document = {
  addEventListener(name, callback){ handlers[name] = callback; },
  getElementById(id){ return id === 'assetWorkshopPreview' ? preview : null; }
};
const context = {
  document,
  setTimeout(fn, delay){ const item = { id: ++timerId, fn, delay, cleared: false }; timers.push(item); return item.id; },
  clearTimeout(id){ const item = timers.find(x => x.id === id); if (item) item.cleared = true; }
};
context.window = context;
context.globalThis = context;
vm.runInNewContext(fs.readFileSync(require.resolve('./scene-sync.js'), 'utf8'), context);
assert.equal(context.TukangKitSceneSync.getView(), '2d');
handlers['tukangkit:project-change']({ detail: { source: '2d', project: { projectId: 'p1' } } });
assert.equal(timers.length, 0, '2D-only mode must not rebuild the 3D scene');
handlers['tukangkit:design-view']({ detail: { view: '3d' } });
assert.equal(context.TukangKitSceneSync.getView(), '3d');
handlers['tukangkit:project-change']({ detail: { source: '2d', project: { projectId: 'p1', rooms: [] } } });
assert.equal(timers.length, 2, 'entering 3D schedules a pending-selection check before the plan refresh');
assert.equal(timers[1].delay, 240);
timers[0].fn();
timers[1].fn();
assert.equal(previewClicks, 1, '2D edits should refresh the visible 3D preview');
handlers['tukangkit:project-change']({ detail: { source: '3d', project: { projectId: 'p1', objects: [] } } });
assert.equal(timers.length, 2, '3D-originated changes must not reload the active 3D viewer');
let selectedAssetId = null, bridgeRefreshes = 0;
context.TukangKitAssetEditorBridge = {
  getInstances(){ return [{ id: 'asset-1', sourceObjectId: 'plan-object-1' }]; },
  setSelectedId(id){ selectedAssetId = id; },
  refresh(){ bridgeRefreshes += 1; }
};
assert.equal(context.TukangKitSceneSync.selectSourceObject('plan-object-1'), true);
assert.equal(timers[2].delay, 300);
timers[2].fn();
assert.equal(selectedAssetId, 'asset-1');
assert.equal(bridgeRefreshes, 1, 'newly inserted plan objects should be selected in the refreshed 3D viewer');
handlers['tukangkit:plan-object-select']({ detail: { objectId: 'plan-object-1' } });
assert.equal(selectedAssetId, 'asset-1', '2D selection should select its linked 3D asset');
assert.equal(bridgeRefreshes, 2);
handlers['tukangkit:plan-object-select']({ detail: { objectId: null } });
assert.equal(selectedAssetId, null, 'clearing the 2D selection should clear the 3D selection');
assert.equal(bridgeRefreshes, 3);
handlers['tukangkit:design-view']({ detail: { view: '2d' } });
handlers['tukangkit:project-change']({ detail: { source: '2d', project: { projectId: 'p1', rooms: [{ id: 'r1' }] } } });
assert.equal(timers.length, 3, '3D preview must stay idle while the user is in 2D');
const sketch = fs.readFileSync(require.resolve('./sketch-to-plan.js'), 'utf8');
const viewer = fs.readFileSync(require.resolve('./asset-3d-viewer.js'), 'utf8');
const sync = fs.readFileSync(require.resolve('./scene-sync.js'), 'utf8');
const html = fs.readFileSync(require.resolve('../index.html'), 'utf8');
assert.match(sketch, /beginExternalEdit:function/);
assert.match(viewer,/onAssetMove\(self\._drag\.id,asset\)===false/,'3D viewer must roll back movement rejected by the 2D parcel validator');
assert.match(html,/!engine\.updateExternalObjectPosition\(sourceId/,'linked 3D movement must reject positions outside the 2D parcel');
assert.match(sketch, /updateExternalObjectPosition:function/);
assert.match(sketch, /endExternalEdit:function/);
assert.match(sketch, /cancelExternalEdit:function/);
assert.match(viewer, /onAssetMoveStart/);
assert.match(viewer, /onAssetMoveEnd/);
assert.match(viewer, /onAssetMoveEnd\(cancelled\.id,asset,false\)/, 'Android pointer cancellation must roll back a partially moved shared object');
assert.match(sketch, /cancelExternalEdit:function\(\)\{if\(!externalEditOpen\)return false;externalEditOpen=false;if\(state\.undo\.length\)restore\(state\.undo\.pop\(\)\);return true;\}/, 'cancelled 3D edits must restore the pre-drag plan snapshot');
assert.match(html, /updateExternalObjectPosition\(sourceId/);
assert.match(html, /cancelExternalEdit/);
assert.match(sync, /selectSourceObject:function/);
assert.match(sync, /tukangkit:plan-object-select/);
assert.match(sketch, /notifyPlanObjectSelection\(state\.selectedObject\)/, 'selecting one or more plan objects must publish the primary source ID to the 3D viewer');
assert.match(sketch, /tk-ai-object-delete'\)\.addEventListener\('click',deleteSelectedObject\)/, 'the delete control must route through the multi-selection-aware delete handler');
assert.match(sketch, /function deleteSelectedObject\(\)\{var ids=state\.selectedObjects/, 'deleting a plan selection must remove every selected object');
assert.match(sketch, /state\.selectedObjects=\(state\.selectedObjects\|\|\[\]\)\.filter\(function\(id\)\{return id!==removed\.id;\}\);if\(state\.selectedObject===removed\.id\)\{state\.selectedObject=state\.selectedObjects\.length\?state\.selectedObjects\[state\.selectedObjects\.length-1\]:null;notifyPlanObjectSelection\(state\.selectedObject\);\}/, 'deleting a linked object from 3D must remove it from multi-selection and preserve any remaining selection');
assert.match(sketch, /tukangkit:design-view',\{detail:\{view:'2d'\}\}/, 'switching back to 2D must notify scene sync and stop background 3D refreshes');
assert.match(html, /planKindsByCode/);
assert.match(html, /removeExternalObject/);
assert.match(sketch,/selectExternalObject:function\(objectId\)/,'3D selection must be able to highlight its matching 2D plan object');
assert.match(html,/selectExternalObject\(picked\.sourceObjectId\)/,'selecting a linked 3D object must select its source object in the 2D plan');
assert.match(html, /updateExternalObject/);
assert.match(html, /Tidak ada ruang yang cukup luas/);
assert.match(html, /Penempatan dibatalkan/);
assert.ok(html.includes('sketch-to-plan.js?v=1.9.2'), 'shared editor test must match the loaded sketch engine version');
assert.ok(html.includes('asset-plan-bridge.js?v=0.8.0'));
assert.ok(html.includes('id="tk-workspace-visual-parity"'), '3D workspace should have its dedicated visual system');
assert.ok(html.includes('#assetWorkshop>.grid{grid-template-columns:repeat(4,minmax(0,1fr))'), 'wide screens should give the dimension controls a compact multi-column layout');
assert.ok(html.includes('#asset3DStage:not(:fullscreen):not(.tk-fullscreen) .asset-3d-wrap{height:clamp'), '3D stage should keep a responsive usable viewport');
assert.ok(html.includes('@media(max-width:520px)'), 'workspace controls should adapt to phone screens');
assert.match(html, /scene-sync\.js/);
console.log('TukangKit shared 2D/3D editor sync: all tests passed');
