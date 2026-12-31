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
- Keep this engine isolated from the existing TukangKit 2D/3D engine.
- Do not overwrite root `index.html`, existing project storage, or RAB.
- Do not enable Firebase/cloud sync, Google authentication, hosted AI, or paid endpoints.
- Do not publish or mount the new editor in the production UI until the build passes and the local-storage/export bridge and mobile interactions are reviewed.
- The upstream app is a full SvelteKit project, not a standalone component; its full dependency graph and static model assets must be retained.
- No production `main` changes have been made by this port branch.
