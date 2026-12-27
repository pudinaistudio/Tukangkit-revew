# Third-party notices — TukangKit

This file records upstream code licenses for components intentionally evaluated for integration. It does not claim that every upstream file, dependency, model, texture, font, icon, or other asset is included in TukangKit.

## openPlan3D

- Source: https://github.com/laanlabs/openPlan3D
- Upstream license: MIT
- Copyright: Copyright (c) 2026 theLodgeStudio
- Scope: applies to upstream software covered by that repository's MIT license. Separately licensed or externally sourced assets remain subject to their own terms.

MIT License

Copyright (c) 2026 theLodgeStudio

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Aedifex

- Source: https://github.com/TangSY/aedifex
- Upstream license: MIT
- Copyright: Copyright (c) 2026 Pascal Group Inc. (https://github.com/pascalorg/editor); Copyright (c) 2026 Aedifex Inc.
- Scope: applies to upstream software covered by that repository's MIT license. Separately licensed or externally sourced assets remain subject to their own terms.

MIT License

Copyright (c) 2026 Pascal Group Inc. (https://github.com/pascalorg/editor)
Copyright (c) 2026 Aedifex Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

### openPlan3D room editing code integrated into TukangKit

- `engine/reference/openplan-wall-editing.js` adapts the fixed-endpoint wall-resize geometry from `src/lib/utils/wallEditing.ts`.
- The adapter adds four touch-friendly resize handles to the selected rectangular room in TukangKit's 2D editor. Dragging an edge keeps its opposite edge fixed, enforces TukangKit's 0.5 m minimum room dimension, and rejects parcel-boundary or room-overlap violations.
- The upstream copyright notice and MIT terms are retained in the source header and this file.

### Aedifex code integrated into TukangKit

- `engine/reference/aedifex-plan-footprint.js` is a JavaScript adaptation of `packages/core/src/lib/plan-footprint.ts` from the Aedifex repository.
- Its rotation-aware footprint corner and axis-aligned bounding-box calculations are used by `engine/asset-3d-viewer.js` for TukangKit 3D placement checks.
- The adapter changes the coordinate convention from Aedifex X/Z plus radians to TukangKit X/Y plus degree rotations. The upstream copyright notices and MIT terms are retained in the source header and this file.

## Integration rule

When substantial upstream code is copied, modified, or distributed, retain the relevant upstream copyright and license notice in this file and, where appropriate, in the copied source/package. Do not relabel upstream work as wholly original TukangKit work. Audit transitive dependency licenses and each asset's provenance independently before packaging or commercial release.
