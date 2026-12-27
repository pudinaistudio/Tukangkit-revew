# Reference engine integration plan

Status: integration branch created; source integration not yet performed.

## Goal

Build TukangKit on a maintainable editor foundation informed by openPlan3D and Aedifex, while preserving TukangKit's Indonesian construction workflow, existing project data, and Android-first usability.

## Repository safety

- Working branch: `integration/reference-engine-rebuild`
- Starting point: `feature/catalog-shared-objects-validation` at `25da5b874bde7b73c4e069f0729c38e4e2458916`
- Keep `main`, the existing feature branch, checkpoints, and open pull requests untouched.
- Do not delete legacy modules until equivalent functionality has been ported and verified.
- Do not merge this branch without explicit approval.

## Reference audit

### openPlan3D

- MIT-licensed application code; preserve Copyright (c) 2026 theLodgeStudio and the MIT notice for copied substantial portions.
- SvelteKit 3, Svelte 5, Vite, Three.js, Tailwind, Vitest, and Playwright.
- Relevant strengths: mature 2D floor-plan editor, rooms/walls/openings, furniture catalog, dimensions and annotations, 3D viewer/walkthrough, project library, undo/redo, import/export, and browser regression tests.
- Its agent guidance requires Node 24, production builds before browser tests, preservation of unknown project fields, and no direct pushes/merges to main.
- Its own model-source document identifies mixed asset licenses; no model or texture is approved merely because the application code is MIT.

### Aedifex

- MIT-licensed application code; preserve both Copyright (c) 2026 Pascal Group Inc. and Copyright (c) 2026 Aedifex Inc. notices for copied substantial portions.
- React 19 / Next.js 16 / Three.js / React Three Fiber / Bun workspace.
- Relevant strengths: semantic scene graph, strict core/viewer/editor separation, registry-driven node kinds, undoable scene mutations, 2D/3D behavioral parity, placement constraints, material workflow, and extensible catalog architecture.
- Its architecture rules are mandatory if its packages or patterns are adopted. The hosted AI routes and API-key integrations are not part of the free/offline baseline and must remain disabled unless separately approved.

## Integration decision

Do not combine both applications wholesale into the existing single-file HTML app. Their UI frameworks and build systems differ, and a blind merge would create dependency, routing, storage, and deployment conflicts.

Use a staged architecture:
1. Treat openPlan3D as the leading candidate for the 2D/3D editor shell and floor-plan interaction foundation.
2. Use Aedifex as a source of scene-model and editor architecture patterns; adopt individual modules only after dependency and license review. Avoid bringing its entire Next.js/Bun server stack into the Android-first static app without a clear need.
3. Keep TukangKit domain modules (Indonesian construction catalog, structural quantities, validation, RAB, soil/utility inputs, and construction-stage drawings) as the domain layer connected through explicit adapters.
4. Define and test a versioned project format before replacing storage or migrating existing user projects.
5. Keep all AI/API integrations optional; default to local deterministic behavior with no paid keys or subscriptions.

## Acceptance gates

- License/provenance audit completed for each copied source file, dependency, and bundled asset.
- Existing project data survives import/export and round trips without dropping unknown fields.
- Core drawing interactions work by touch on Android: draw, select, move, resize, rotate, delete, undo/redo, save/reopen.
- 2D and 3D representations stay synchronized for supported objects.
- RAB quantities are derived only from validated geometry and traceable formulas; no fabricated structural sizing.
- Unit tests, type checks, lint, production build, and focused browser tests pass before requesting a single consolidated Android test.
- No paid services or secrets are added by default.

## Current known baseline

TukangKit currently has a single `index.html` application entry point plus `engine/*.js` domain/editor modules and Node-based tests. This is materially different from both reference repositories. The first engineering task is therefore a compatibility and data-model audit, not a blind wholesale copy.
