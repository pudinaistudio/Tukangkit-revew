# OpenPlan3D port manifest

## Upstream
- Repository: https://github.com/laanlabs/openPlan3D
- Pinned revision: 41ae263129194f33668f86ef9a559d85881321c6
- License: MIT; preserve upstream LICENSE and notices.

## Import method
The complete upstream repository is pinned as a Git submodule at `vendor/openplan3d-upstream` through the root `.gitmodules` file. This is the authoritative complete source tree and avoids an incomplete manual copy of hundreds of files and binary furniture assets.

A small reviewed snapshot of the core editor files is also kept under `vendor/openplan3d/` for traceability:
- Editor route, 2D canvas, 3D viewer, model types, project store and app CSS.
- Main toolbar, build/properties/element panels and selected editor support components.
- Project services, local datastore, settings, import/export helpers and localization modules.
- Package metadata, Vite/TypeScript configuration, isolated Svelte configuration and app shell.
- MIT LICENSE and UPSTREAM attribution notes.

## Build verification
- Workflow: `.github/workflows/denah3d-port-check.yml`
- Runs on pushes to `feature/denah3d-openplan3d-port` and manually.
- Checks out the pinned submodule, installs dependencies from upstream lockfile, runs `npm run check` and `npm run build`.
- Latest workflow run is tracked at https://github.com/pudinaistudio/Tukangkit-revew/actions/runs/52087705317 .

## Integration boundary
- Keep this engine isolated from the existing TukangKit 2D/3D engine.
- Do not overwrite root `index.html`, existing project storage, or RAB.
- Do not enable Firebase/cloud sync, Google authentication, hosted AI, or paid endpoints.
- Do not publish or mount the new editor in the production UI until the build passes and the local-storage/export bridge and mobile interactions are reviewed.
- The upstream app is a full SvelteKit project, not a standalone component; its full dependency graph and static model assets must be retained.
- No production `main` changes have been made by this port branch.
