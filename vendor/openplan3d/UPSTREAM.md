# Upstream source and integration notes

TukangKit's isolated Denah 3D port is based on the public source project **openPlan3D**.

- Upstream: https://github.com/laanlabs/openPlan3D
- Upstream revision reviewed: `41ae263129194f33668f86ef9a559d85881321c6`
- Upstream license: MIT
- Upstream copyright: theLodgeStudio, 2026
- Upstream stack: SvelteKit, Svelte 5, TypeScript, Three.js, Vite.
- Upstream package name/version: `open3dfloorplan@0.9.0`.

## Porting boundary

This branch is an isolated integration workspace. Do not replace TukangKit's existing `index.html`, existing 2D editor, current 3D viewer, project store, or RAB workflow while porting. The new editor must be mounted separately under the **Denah 3D** tab and must not overwrite legacy project data.

The upstream application is not a single drop-in JavaScript file: it contains Svelte components, editor interaction modules, geometry/model utilities, asset catalogs, 3D rendering, import/export and persistence services. Port the complete dependency closure for the selected editor modules, not just a visual shell.

## Integration constraints

- Keep the editor client-side and usable without Firebase or paid AI/API services.
- Keep optional cloud/AI integrations disabled unless separately approved.
- Preserve required MIT copyright and license notices for copied upstream portions.
- Track every copied upstream path and any local modifications in this directory.
- Keep the existing TukangKit machine available until the new editor passes build, regression, deployment and Android verification.
- Do not claim parity for features that have not been integrated and tested.

## Current state

The pinned upstream editor is built from `vendor/openplan3d-upstream` and published under `denah3d-engine/`, embedded as the primary Denah 2D/3D workspace. The host page uses the upstream embed protocol with strict same-origin and iframe-source checks to synchronize projects with the existing Supabase account store. Browser IndexedDB remains the local fallback. The `vendor/openplan3d/` directory keeps only license and attribution documentation; duplicate source copies are intentionally not retained.
