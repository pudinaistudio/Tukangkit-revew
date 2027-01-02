import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const file = path.join(root, 'src/lib/utils/editor2d/pointerDown.ts');
let source = await readFile(file, 'utf8');

if (!source.includes('PUDIMAX ARCH: draw ring beams from two points')) {
  const importLine = "import { northArrowSelected } from '$lib/stores/northArrow';";
  if (!source.includes(importLine)) throw new Error('pointerDown import anchor missing');
  source = source.replace(importLine, importLine + "\nimport { scaleFurniture } from '$lib/stores/project';
import { snapRingBeamPointToStructure } from '$lib/utils/wallStructuralSupport';");

  const anchor = "  if (tool === 'furniture' && ed.currentPlacingId) {";
  if (!source.includes(anchor)) throw new Error('Furniture placement handler missing');

  const branch = [
    "  // PUDIMAX ARCH: draw ring beams from two points, just like a wall.",
    "  // Each A-to-B pair creates one independent ring-beam member; the tool stays armed for the next segment.",
    "  if (tool === 'furniture' && ed.currentPlacingId === 'ring_beam') {",
    "    const rawPoint = { x: ed.snap(wp.x), y: ed.snap(wp.y) };
    const point = ed.currentSnapEnabled
      ? snapRingBeamPointToStructure(ed.currentFloor, rawPoint, ed.zoom, ed.wallStart ?? undefined)
      : rawPoint;",
    "    if (!ed.wallStart) {",
    "      ed.wallStart = point;",
    "      ed.initialFitDone = true;",
    "    } else {",
    "      const dx = point.x - ed.wallStart.x;",
    "      const dy = point.y - ed.wallStart.y;",
    "      const horizontal = Math.abs(dx) >= Math.abs(dy);",
    "      const length = horizontal ? Math.abs(dx) : Math.abs(dy);",
    "      if (length > 5) {",
    "        const start = ed.wallStart;",
    "        const end = horizontal ? { x: point.x, y: start.y } : { x: start.x, y: point.y };",
    "        const center = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };",
    "        // Local depth axis points along +Y at 0 degrees; horizontal is +/-90.\n        const angle = horizontal ? (dx >= 0 ? -90 : 90) : (dy >= 0 ? 0 : 180);",
    "        const catalog = getCatalogItem('ring_beam');",
    "        const baseDepth = Math.max(1, catalog?.depth ?? 300);",
    "        beginUndoGroup();",
    "        try {",
    "          const id = addFurniture('ring_beam', center);",
    "          rotateFurniture(id, angle);",
    "          // Scale only the long axis; preserve the catalog width and height exactly.\n          scaleFurniture(id, { x: 1, y: Math.max(0.2, length / baseDepth) });",
    "          selectedElementId.set(id);",
    "        } finally {",
    "          endUndoGroup('Draw ring beam');",
    "        }",
    "      }",
    "      ed.wallStart = null;",
    "    }",
    "    ed.markDirty();",
    "    return;",
    "  }",
    "",
    anchor
  ].join('\n');
  source = source.replace(anchor, branch);
  await writeFile(file, source);
}

console.log('PUDIMAX ring beam uses two-point drawing with magnetic wall-centreline and column-face snapping.');
