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
