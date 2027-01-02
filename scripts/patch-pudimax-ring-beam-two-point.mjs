import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const file = path.join(root, 'src/lib/utils/editor2d/pointerDown.ts');
let source = await readFile(file, 'utf8');

if (!source.includes('PUDIMAX ARCH: draw ring beams from two points')) {
  const importLine = "import { northArrowSelected } from '$lib/stores/northArrow';";
  if (!source.includes(importLine)) throw new Error('pointerDown import anchor missing');
  source = source.replace(importLine, importLine + "\nimport { scaleFurniture } from '$lib/stores/project';");

  const anchor = "  if (tool === 'furniture' && ed.currentPlacingId) {";
  if (!source.includes(anchor)) throw new Error('Furniture placement handler missing');

  const branch = [
    "  // PUDIMAX ARCH: draw ring beams from two points, just like a wall.",
    "  // Each A-to-B pair creates one independent ring-beam member; the tool stays armed for the next segment.",
    "  if (tool === 'furniture' && ed.currentPlacingId === 'ring_beam') {",
    "    const point = { x: ed.snap(wp.x), y: ed.snap(wp.y) };",
    "    if (!ed.wallStart) {",
    "      ed.wallStart = point;",
    "      ed.initialFitDone = true;",
    "    } else {",
    "      const dx = point.x - ed.wallStart.x;",
    "      const dy = point.y - ed.wallStart.y;",
    "      const length = Math.hypot(dx, dy);",
    "      if (length > 5) {",
    "        const start = ed.wallStart;",
    "        const center = { x: (start.x + point.x) / 2, y: (start.y + point.y) / 2 };",
    "        // Furniture's local depth axis is its long axis (catalog depth = 300 cm).\n        // Match the 3D fitter's convention: rotation 0 points along +Y.\n        const angle = Math.atan2(-dx, dy) * 180 / Math.PI;",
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

console.log('PUDIMAX ring beam now uses two-point A-to-B drawing; each segment is saved as its own ring_beam object.');
