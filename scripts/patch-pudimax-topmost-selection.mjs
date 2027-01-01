import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
async function patch(file, transform) {
  const full = path.join(root, file);
  const before = await readFile(full, 'utf8');
  const after = transform(before);
  if (after !== before) await writeFile(full, after);
}

await patch('src/lib/utils/editor2d/hitTest.ts', source => {
  let out = source;
  const importLine = "import { pudimaxFilterAllows } from '$lib/utils/pudimaxElementFilter';\n";
  if (!out.includes(importLine)) throw new Error('PUDIMAX filter import missing in hitTest.ts');
  if (!out.includes('isPudimaxStructuralFurniture')) {
    out = out.replace(importLine, importLine + "import { isPudimaxStructuralFurniture } from '$lib/utils/pudimaxElementFilter';\n");
  }
  const from = `export function findFurnitureAt(ed: Editor2D, p: Point): FurnitureItem | null {
  if (!ed.currentFloor) return null;
  return _findFurnitureAt(p, ed.currentFloor.furniture.filter(item => pudimaxFilterAllows('furniture', item)));
}`;
  const to = `export function findFurnitureAt(ed: Editor2D, p: Point, layer: 'all' | 'objects' | 'structures' = 'all'): FurnitureItem | null {
  if (!ed.currentFloor) return null;
  const furniture = ed.currentFloor.furniture.filter(item =>
    pudimaxFilterAllows('furniture', item) &&
    (layer === 'all' || (layer === 'structures' ? isPudimaxStructuralFurniture(item) : !isPudimaxStructuralFurniture(item)))
  );
  return _findFurnitureAt(p, furniture);
}`;
  if (!out.includes(to)) {
    if (!out.includes(from)) throw new Error('Furniture hit-test wrapper anchor missing');
    out = out.replace(from, to);
  }
  return out;
});

await patch('src/lib/utils/editor2d/pointerDown.ts', source => {
  let out = source;
  const importLine = "import { pudimaxFilterAllows } from '$lib/utils/pudimaxElementFilter';\n";
  if (!out.includes(importLine)) throw new Error('PUDIMAX filter import missing in pointerDown.ts');
  if (!out.includes('topmost-layer selection')) {
    const furnitureFrom = '    const fi = findFurnitureAt(ed, wp);';
    const furnitureTo = "    // Regular furniture is painted above walls, so it wins before wall hit-testing.\n    const fi = findFurnitureAt(ed, wp, 'objects');";
    if (!out.includes(furnitureFrom)) throw new Error('Regular furniture selection anchor missing');
    out = out.replace(furnitureFrom, furnitureTo);

    const wallBlock = `    const wall = findWallAt(ed, wp);
    if (wall) {
      if (selectElement(wall.id, e.shiftKey)) return;
    } else {
`;
    const structuralBlock = `    // Structural furniture is painted below walls; only select it when no wall covers this point.
    const structuralFurniture = findFurnitureAt(ed, wp, 'structures');
    if (structuralFurniture) {
      if (selectElement(structuralFurniture.id, e.shiftKey, e.ctrlKey || e.metaKey)) return;
      if (!e.shiftKey && !structuralFurniture.locked) {
        ed.draggingFurnitureId = structuralFurniture.id;
        ed.dragOffset = { x: wp.x - structuralFurniture.position.x, y: wp.y - structuralFurniture.position.y };
        ed.dragStartRotation = structuralFurniture.rotation;
        ed.dragWasWallSnapped = false;
      }
      return;
    }

`;
    if (!out.includes(wallBlock)) throw new Error('Wall selection block anchor missing');
    out = out.replace(wallBlock, structuralBlock + wallBlock);
    out = out.replace('    // Structural furniture is painted below walls;', '    // topmost-layer selection: structural furniture is painted below walls;');
  }
  return out;
});

console.log('PUDIMAX ARCH 2D selection now follows the actual paint order: regular objects > openings > walls > structural furniture.');
