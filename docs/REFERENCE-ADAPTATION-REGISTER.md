# Licensed Reference Adaptation Register

This register records upstream source code that TukangKit may directly reuse or adapt. Every copied portion must keep its required notices. Review this register whenever an upstream pin changes.

## 1. openPlan3D — primary 2D/3D floor-plan editor

- Repository: https://github.com/laanlabs/openPlan3D
- Pinned revision in TukangKit: `41ae263129194f33668f86ef9a559d85881321c6`
- License: MIT
- Copyright: theLodgeStudio, 2026
- TukangKit location: `vendor/openplan3d-upstream` (Git submodule) and reviewed port snapshot in `vendor/openplan3d/`.
- Current use: isolated Denah 3D editor, built as a static app and mounted separately from the root TukangKit app.
- Keep: upstream `LICENSE`, source pin, local modifications and deployment checks.
- Do not enable: Firebase/cloud sync or handoffs, analytics, Google authentication, hosted AI or paid endpoints without explicit approval.
- Integration rule: preserve the root TukangKit project store, Supabase login/security, RAB and Mesin Lama. The new editor must not silently overwrite existing project data.

## 2. Aedifex — selective parametric geometry reference

- Repository: https://github.com/TangSY/aedifex
- License: MIT
- Copyright notices in upstream license: Pascal Group Inc. and Aedifex Inc., 2026.
- Relevant source paths reviewed:
  - `packages/core/src/schema/nodes/column.ts`
  - `packages/nodes/src/column/shape.ts`
  - `packages/nodes/src/column/renderer.tsx`
  - `packages/nodes/src/column/definition.ts`
  - `packages/nodes/src/column/parametrics.ts`
- Useful ideas/code: explicit cross-section and profile parameters; bounded dimensions; deterministic segment/profile calculations; context-specific resize handles; separate base, shaft and capital geometry.
- Compatibility boundary: the renderer is coupled to React, React Three Fiber, Aedifex scene/material registries and a WebGPU-oriented viewer. Do not import the full Aedifex editor or its AI stack into the Android-critical TukangKit runtime.
- Adaptation rule: copy only the smallest dependency-light geometry or validation functions that provide a measurable benefit. Convert types/interfaces to TukangKit's existing JavaScript/Three.js conventions, retain the MIT notice, add regression tests, and compare rendered output before replacing existing geometry.
- First adapted subset: `packages/nodes/src/column/shape.ts` at upstream commit `80c2a5dbce8c7145ec35d4164501acec71f3ced1`; ported bounded cross-section, shaft segment-count, twist, profile-scale and shaft-layout calculations to `engine/column-parametrics.js`. The corresponding tests are `engine/column-parametrics.test.cjs`; CI runs them from `engine-tests.yml`. The complete upstream MIT license is retained at `licenses/aedifex/LICENSE`.
- Scope note: this is a tested geometry-calculation port, not yet a replacement for the existing column renderer. Existing TukangKit column appearance and reinforcement geometry remain unchanged until a separate visual integration is proven safe.
- Structural caution: decorative column presets are not engineering specifications. Reinforcement sizes, cover, ties, lap lengths, anchorage, concrete grade and member dimensions must remain explicitly unapproved until supplied or verified by a qualified structural engineer.

## 3. Required review before each reuse

1. Pin the exact upstream commit; do not copy from an untracked moving branch.
2. Read the license at that commit and retain complete notices.
3. Check the license of every model, texture, font, icon, sample file and transitive dependency separately.
4. Copy/adapt only the required dependency closure; do not import cloud services or AI APIs by accident.
5. Add tests for the adapted behavior and tests that protect existing TukangKit behavior.
6. Run engine tests, design checks, static build, deployment and browser smoke tests before asking for a device test.
7. Keep the production path usable on Android without paid services or WebGPU-only features.
