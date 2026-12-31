# OpenPlan3D port manifest

## Upstream
- Repository: https://github.com/laanlabs/openPlan3D
- Pinned revision: 41ae263129194f33668f86ef9a559d85881321c6
- License: MIT; preserve upstream LICENSE and notices.

## Import method
The complete upstream repository is pinned as a Git submodule at `vendor/openplan3d-upstream` through the root `.gitmodules` file. This is the authoritative complete source tree and avoids an incomplete manual copy of hundreds of files and binary furniture assets.

No duplicate editor source snapshot is maintained under this directory. The full pinned submodule is the single source of truth; keeping a second copy created stale, unused files and made it unclear which source was built. This directory retains only the MIT license, this manifest, and upstream attribution notes.

## Build verification
- Workflow: `.github/workflows/denah3d-port-check.yml`
- Runs on pushes to `feature/denah3d-openplan3d-port` and manually.
- Checks out the pinned submodule, installs dependencies from upstream lockfile, runs `npm run check` and `npm run build`.
- Latest workflow run is tracked at https://github.com/pudinaistudio/Tukangkit-revew/actions/runs/52087705317 .

## Integration boundary
- The pinned OpenPlan3D app is the primary Denah 2D/3D editor mounted from `denah3d-engine/` in the production app.
- The removed legacy canvas denah editor must not be reintroduced. Other `engine/` modules remain only while the root app still references them.
- Project account sync uses the existing Supabase `projek` table and adds the editor project under `data.openPlan3D`, preserving other fields. OpenPlan3D IndexedDB remains the offline/local fallback.
- Do not enable Firebase, Google authentication, hosted AI, or paid endpoints. No new paid infrastructure is required by this bridge.
- Keep the complete upstream SvelteKit dependency graph and static model assets in the pinned submodule; do not copy only selected source files.
- Production deployment and browser smoke tests are run by `.github/workflows/deploy-pages.yml`.
