# Asset and third-party license policy

PUDIMAX ARCH is developed as an independent construction-planning product. Matching a reference application's workflow does not mean copying its protected visual identity, illustrations, models, textures, or other content.

## Reference implementation

- The openPlan3D upstream source is pinned as a Git submodule at `vendor/openplan3d-upstream`.
- The inspected upstream revision is `41ae263129194f33668f86ef9a559d85881321c6`.
- Its repository-level source license is MIT. The upstream copyright and MIT license notice must remain with any substantial copied or modified source portions.
- The MIT source license does not automatically grant rights to third-party GLB models, textures, thumbnails, fonts, or other separately licensed catalog content. Each such asset needs its own provenance and license check before distribution.
- No upstream GLB catalog model or texture is approved for bundling into PUDIMAX ARCH merely because the source repository is MIT-licensed.

## PUDIMAX ARCH asset rules

- Prefer original parametric geometry and original GLB models created for this project.
- Use third-party assets only when their individual license explicitly permits the intended commercial use, modification, redistribution, and app-store distribution.
- Record the source, creator, license, required attribution, and any restrictions for each imported asset.
- Do not use paid or restricted assets, paid APIs, or paid infrastructure without the owner's explicit approval.
- Keep the editor's 2D and 3D object identity, dimensions, position, and rotation synchronized.
- Optimize original GLB files for Android: load on demand, keep textures small, reuse cached resources, and release GPU resources when instances are removed.

## Engineering note

Structural and reinforcement geometry in the catalog is for visualization and planning support only. It is not a construction-ready structural design or a substitute for calculations and review by a qualified structural engineer.
