# Denah 3D upstream port manifest

Pinned upstream source: `laanlabs/openPlan3D@41ae263129194f33668f86ef9a559d85881321c6`.

## Entry points inspected

- `src/routes/editor/+page.svelte` — editor route and composition root.
- `src/lib/components/editor/FloorPlanCanvas.svelte` — 2D drawing canvas, gestures, selection and editing.
- `src/lib/components/viewer3d/ThreeViewer.svelte` — 3D scene viewer and camera controls.
- `src/lib/models/types.ts` — native project data model.
- `src/lib/stores/project.ts` — project/editor state (to be included in the dependency closure).
- `src/lib/utils/editor2d/*` — 2D pointer, touch, selection, snapping and draw pipeline.
- `src/lib/utils/viewer3d/*` — 3D walls, openings, rooms, floors and stairs.
- `src/lib/utils/furniture* ` — furniture catalog, plan geometry, 3D model mapping and rendering.

## Architecture finding

The upstream editor is a full SvelteKit application, not a self-contained widget. Its editor route composes the canvas, toolbar, side panels, project stores, i18n, geometry, catalogs, 3D scene utilities, local persistence and import/export. Copying only the canvas or viewer component would leave unresolved imports and broken interactions.

TukangKit is currently a static single-page HTML application with its own 2D/3D engines and no root `package.json`. A safe full port therefore needs an isolated static build output mounted at a dedicated path/tab, plus a narrow project-data bridge. It must not replace the root app or merge upstream project storage into TukangKit until the bridge is tested.

## Port order

1. Bring in the upstream SvelteKit application and its full source/dependency closure under an isolated directory.
2. Build it as a static client-side app at a dedicated subpath (no server adapter requirement for the editor).
3. Remove/disable Firebase, cloud sync, AI rendering and other network/paid integrations from the port unless explicitly approved.
4. Keep IndexedDB/local project storage and editor core available offline after first load.
5. Add TukangKit tab/route **Denah 3D** as a separate entry to the isolated editor.
6. Add explicit import/export bridge for validated plan JSON; do not silently overwrite legacy project data.
7. Add browser regression coverage for drawing, touch gestures, object placement, save/reload, 2D/3D synchronization and export.
8. Only then consider merging the port branch into `main`.

## Explicitly not done

- No upstream source files other than the MIT license have been copied yet.
- No new editor is mounted in the app yet.
- No change has been made to the production `main` branch or existing editor.
- No paid service has been enabled.
