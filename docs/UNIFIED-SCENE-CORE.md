# Unified Scene Core

This module introduces a canonical, versioned project model shared by the 2D plan, 3D scene, and construction data layers.

## Contract

- Canonical schema: `tukangkit-scene-v1`; dimensions are metres.
- A project has one parcel, one or more levels, rooms, independent objects, utilities, assets, and workflow metadata.
- Every room/object has a stable ID and a level ID. Object rotation is normalized to 0–359 degrees.
- `fromSketch()` imports the existing `tukangkit-sketch-v1` payload without changing its source data. `toSketch()` provides a compatibility export for the current editor.
- `createHistory()` owns immutable snapshots and bounded undo/redo. Selection and camera state are intentionally not stored as design edits.
- JSON import/export and local persistence use a new storage key. The legacy sketch store is never overwritten or cleared by this module.
- Validation reports geometric overlap and out-of-bound conditions. It does not infer structural sizes or certify construction safety.

## Integration rule

New editor operations should update this canonical scene first. The 2D renderer and 3D builder should consume projections of the same scene; do not maintain separate editable copies. During migration, keep the legacy editor available until parity tests prove that existing projects round-trip without loss.

## Initial automated coverage

`tests/scene-model.test.cjs` verifies legacy import/export, object and room data preservation, undo/redo, mutation, geometry diagnostics, JSON round-trip, and isolated local storage.

## Compatibility adapter

`engine/scene-adapter.js` exposes a safe bridge for the existing editor:
- `capture()` reads the current sketch as a canonical scene.
- `createHistory()` starts a bounded edit history from the active project.
- `apply(scene)` maps a canonical scene back through the existing editor's validated project loader.
- `build3D(scene)` projects the same canonical data through the current 2D-to-3D asset bridge.
- `importJSON()`, `exportJSON()`, `save()`, and `load()` use the canonical schema and separate storage key.

The adapter is deliberately opt-in: merely loading it does not replace the active editor or silently overwrite the user's project.

## Shared editor synchronization milestone

- The 2D editor publishes a project-change event only after persisted project data actually changes; selection and camera-only changes do not cause a rebuild.
- While the user is in 3D view, 2D plan changes refresh the 3D preview after a short debounce.
- Dragging a plan-backed object in 3D updates the corresponding 2D object's top-left coordinates. The operation is recorded as one undoable edit, not one history entry per pointer movement.
- A drag that does not move an object is canceled and does not add a no-op history entry.
- 3D-originated edits do not trigger a redundant 3D reload, preserving the active viewer state.
- 3D-only assets without a matching 2D source object remain 3D-only for now; the next integration milestone will map catalog additions, deletions, rotations, and dimensions into the shared project model.

## Catalog objects linked to the shared plan

- Furniture and site catalog items that have a supported 2D object kind are inserted into the active plan, then projected into 3D using the same stable source object ID.
- Deleting a plan-backed object in 3D removes it from the 2D plan as well.
- Width, depth, height, and quarter-turn rotation changes in the 3D property editor are written back to the plan object and rebuilt from the shared source.
- Object height is preserved as explicit project data and overrides the 3D bridge's visual default.
- Catalog items without a safe 2D representation (including structural elements that require engineering context) remain 3D-only instead of being forced into an inaccurate plan symbol.
- Placement tries to find a free footprint inside the first room or parcel; if no free slot is found, the object is placed at the available area's origin and remains editable.

## Property editor parity

- Newly added shared catalog objects are selected immediately after the 3D preview rebuild, and both delete controls become available.
- The 2D object inspector exposes quarter-turn rotation values (0°, 90°, 180°, 270°).
- The 2D canvas draws and hit-tests the rotated footprint; dragging keeps the rotated footprint within the parcel bounds.
- Rotation remains project data and is passed through the shared 2D-to-3D bridge.
