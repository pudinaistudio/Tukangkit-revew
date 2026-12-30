# TukangKit Reference Parity & Implementation Matrix

## Purpose

Build a useful, reliable construction workflow by studying proven interaction patterns in openPlan3D and Aedifex, then implementing original TukangKit equivalents. This is a behavior and usability reference, not a source-code or asset copy.

## Reference scope reviewed

- openPlan3D: user guide/features, floor-plan canvas, top toolbar, properties panel, furniture/catalog, project actions, import/export, persistence and browser regression strategy.
- Aedifex: editor guide, tool model, scene/node architecture, selection hierarchy, undo/redo, 2D/3D viewer controls, material workflow, AI preview/confirmation and scene persistence.
- TukangKit: current `index.html`, engine modules, asset library, drawing/3D/RAB bridges, and existing CI tests.

Reference repositories:
- https://github.com/laanlabs/openPlan3D
- https://github.com/TangSY/aedifex

## Product decision

TukangKit must first reach practical parity for the features relevant to Indonesian builders and mandors. It does not need to reproduce irrelevant platform features or desktop-only workflows. Keep the Android-first constraint: large touch targets, compact drawers, clear selected states, touch-safe canvas gestures, low-memory 3D, and recoverable local projects.

## Behavior parity matrix

| Area | Reference behavior to study | TukangKit target behavior | Verification required |
|---|---|---|---|
| Home / projects | Welcome screen, create/open project, project actions | Project list, new/open/rename/duplicate/archive/delete with confirmation | Project lifecycle tests; reload persistence |
| Main navigation | Clear top bar, toolbars, panels and contextual menus | Consistent Indonesian navigation and one obvious route between Rencana, Denah, 3D, Hitung, RAB and Gambar Kerja | Every visible navigation control opens the correct view |
| Drawing canvas | Select, wall/room drawing, snapping, guides, pan/zoom, context toolbar | Touch-first scaled plan canvas; walls/rooms/openings/dimensions; pinch zoom and pan without accidental placement | Pointer/touch tests; scale and coordinate tests |
| Selection & transforms | Hierarchical selection, independent objects, move/rotate/resize handles | Select wall, opening, furniture or asset independently; drag/rotate/resize/delete with visible handles | Nested selection tests; no accidental parent selection or duplication |
| Doors/windows/stairs | Catalog placement, wall attachment, dimensions, swing/flip, stair variants | Parametric openings and stairs attached to relevant structure with editable dimensions | Geometry, attachment, undo/redo tests |
| Furniture & construction catalog | Categorized catalog, thumbnails, drag/drop, rotation, snapping | Searchable Indonesian construction/room/site catalog with dimensions and placement controls | Catalog completeness; placement and persistence tests |
| Properties panel | Context-sensitive fields for selected item/room/wall | Selected object's dimensions, elevation, material, quantity, code and validation in one predictable panel | Field update changes model and dependent quantities |
| 2D / 3D | Switchable 2D/3D, real-time preview, camera orbit/pan/zoom, walkthrough | Stable 2D plan plus lightweight 3D preview; independent object editing; Android-friendly camera | 3D smoke tests; camera gestures; low-memory fallback |
| Materials / finishes | Material presets and per-surface editing | Material/brand/finish selection for walls, floor, roof and fixtures; feed quantities and RAB | Material assignment and quantity tests |
| Levels | Multi-floor building and level visibility | L1/L2 with separate plans and coordinated vertical references | Level visibility and cross-floor alignment tests |
| Undo / redo | Grouped history and keyboard/tool support | Undo/redo for every meaningful edit, including dimensions and object transforms | Operation history and round-trip tests |
| Save / recovery | Autosave status, local project storage, version history, import recovery | Visible save state, safe autosave, reopen/recovery, explicit backup/export | Offline/reload/quota/error-path tests |
| Import / export | JSON project, SVG/DXF/PDF/PNG and packages | JSON backup first; printable plan/PDF/image exports as supported; no silent data loss | Export/import round trip |
| AI assistant | Natural-language operations, preview ghosts, clarify ambiguous commands | Optional AI helper proposes plan changes; preview and confirm before modifying project | No unconfirmed destructive edits; validation tests |
| Validation | Room geometry and project diagnostics | Check dimensions, disconnected walls, openings, object bounds, missing data and unresolved engineering inputs | Clear error/warning/info states; fixture-based tests |
| Quantity / RAB | Not the main purpose of references | TukangKit-specific takeoff from validated geometry, editable local prices and labor | Quantity formula tests and traceable source geometry |
| Gambar kerja | Plan and 3D outputs | Construction-stage drawings and checklists derived from approved project data | Consistency between model, drawings and RAB |
| Mobile usability | Responsive panels and gestures | Android Chrome: landscape editor where useful, safe areas, 44px+ touch targets, no hover-only controls | Responsive viewport and physical-device checks |

## Screen and control conventions

1. Every button must have a single clear purpose, an Indonesian label or familiar icon, an accessible hit area, and a visible pressed/selected/disabled/loading state.
2. Destructive actions (delete project, remove object, reset) require undo or confirmation appropriate to impact.
3. Save state must distinguish saving, saved, offline/pending, and failed. Never show success before persistence confirms it.
4. Canvas gestures must not conflict: tap selects/places; drag moves the selected object or draws the active tool; pinch zooms; two-finger pan moves the viewport.
5. Context controls appear only for the selected object/tool. Do not clutter the main screen with every possible command.
6. Keep one consistent close/exit control for full-screen editing and preserve the current project when closing.
7. Use keyboard shortcuts only as an additional path; all core functions must remain accessible by touch.
8. AI changes must be previewed and explicitly accepted before application.

## Current TukangKit baseline observations

- The current public app entry point is a single `index.html`; a number of domain engines already exist under `engine/`.
- Existing engines cover architectural planning/refinement, vector editing, asset catalog/geometry/assembly, 3D viewing, construction workflow, site utilities, structural quantity takeoff and RAB bridges.
- Existing automated tests are predominantly engine-level. They do not yet prove that every visible button is connected to a working end-to-end user flow.
- Current work must preserve existing Supabase authentication and its security boundaries; never place service-role credentials in browser code.
- The existing asset library contains original parametric definitions, but catalogue registration alone does not prove every asset is rendered, editable, saved and connected to quantities.

## Implementation order

### Phase A — Audit and baseline
- Inventory every visible screen, button, form, modal, tab, gesture and navigation route in the current app.
- Trace each control to its handler and underlying engine; mark it working, partial, dead, duplicated, or unsafe.
- Record the reference pattern, relevant TukangKit implementation, gap, regression risk and test.

### Phase B — Interaction parity
- Normalize project lifecycle, main navigation, editor toolbar, selection/property panel, context menus and save status.
- Wire each visible control to a real operation; remove or disable controls that cannot yet work.
- Preserve the user's existing project data and editor constraints.

### Phase C — Editor parity
- Complete touch selection, independent object transforms, wall/opening placement, snapping, dimensions, undo/redo and 2D/3D navigation.
- Connect parametric assets to visible catalog placement, property editing and persistence.

### Phase D — Construction workflow parity
- Connect validated geometry to room/structure quantities, material selections, RAB and drawing outputs.
- Flag engineering-dependent values for qualified review; do not invent structural dimensions or claim safety.

### Phase E — Quality gates
- Unit tests for geometry, state transitions and quantity calculations.
- Integration tests for every major screen and button path.
- Browser tests for create → edit → undo/redo → save → reload → export/import.
- Android viewport/touch tests and one final real-device acceptance pass.
- Merge only when relevant checks pass; deploy and verify the published build.

## Legal and technical guardrails

- Prefer direct reuse or adaptation of proven reference source code when its exact repository revision and license permit redistribution. Do not spend time reimplementing an equivalent feature merely to keep the code original.
- For MIT-licensed code, retain the upstream copyright and complete license text with the copied or adapted portions, and record source repository, pinned revision, copied paths and local changes.
- Audit transitive dependencies separately. A project's MIT code license does not automatically license bundled models, textures, fonts, sample content or third-party packages.
- openPlan3D is already pinned as an isolated upstream submodule at `vendor/openplan3d-upstream`; keep its editor separate from the root TukangKit app and preserve local-only project storage. Cloud sync, Firebase handoffs, analytics, hosted AI and paid endpoints remain disabled unless explicitly approved.
- Aedifex is MIT-licensed (copyright notices for Pascal Group Inc. and Aedifex Inc.). Its column schema and procedural geometry are useful implementation sources, but its full editor is coupled to React, React Three Fiber and WebGPU. Port only the dependency-light geometry/parametric pieces needed by TukangKit's existing Three.js renderer; do not import its AI services or force a WebGPU-only runtime onto Android.
- Keep the existing TukangKit data model, Supabase security boundaries, RAB and Mesin Lama intact. Never overwrite existing user projects during migration.
- Do not claim the app is fully equivalent or problem-free until the matrix is tested and the known gaps are closed.
- Keep WebGPU-only or desktop-dependent techniques out of the critical Android path unless a compatible fallback exists.
