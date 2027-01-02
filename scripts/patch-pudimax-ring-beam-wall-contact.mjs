import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const file = path.join(root, 'src/lib/utils/editor2d/pointerMove.ts');
let source = await readFile(file, 'utf8');
const storeImport = "import { updateMeasurement, updateAnnotation, selectedElementIds";
if (source.includes(storeImport)) {
  const importLine = source.split('\n').find(line => line.startsWith(storeImport));
  if (!importLine || !importLine.endsWith("from '$lib/stores/project';")) throw new Error('Project store import anchor missing');
  if (!importLine.includes('updateFurniture')) source = source.replace(importLine, importLine.replace('updateRoom }', 'updateRoom, updateFurniture }'));
}
if (!source.includes('snapRingBeamToWallRun')) {
  const importAnchor = "import { northArrowSelected } from '$lib/stores/northArrow';";
  if (!source.includes(importAnchor)) throw new Error('pointerMove import anchor missing');
  source = source.replace(importAnchor, importAnchor + "\nimport { snapRingBeamToWallRun } from '$lib/utils/wallStructuralSupport';\nimport { getFurnitureSize } from '$lib/utils/furnitureCatalog';");
  const snapAnchor = '      const wallSnap = snapFurnitureToWall(ed, basePos, fi);';
  if (!source.includes(snapAnchor)) throw new Error('Furniture wall snap anchor missing');
  source = source.replace(snapAnchor, [
    '      // PUDIMAX ARCH: ring beams magnetically seat on wall tops, not against wall sides.',
    "      const ringBeamContact = fi.catalogId === 'ring_beam' && ed.currentFloor",
    "        ? snapRingBeamToWallRun(ed.currentFloor, basePos, fi.rotation || 0, getFurnitureSize(fi).depth, ed.zoom)",
    '        : null;',
    '      const wallSnap = ringBeamContact ?? snapFurnitureToWall(ed, basePos, fi);'
  ].join('\n'));
  const moveAnchor = '        transformFurnitureDuringDrag(ed.draggingFurnitureId, { position: wallSnap.position, rotation: wallSnap.rotation });';
  if (!source.includes(moveAnchor)) throw new Error('Furniture drag transform anchor missing');
  source = source.replace(moveAnchor, moveAnchor + "\n        if (ringBeamContact) updateFurniture(ed.draggingFurnitureId, { elevation: ringBeamContact.elevation });");
  await writeFile(file, source);
}
console.log('PUDIMAX ring beam drag now magnetically seats on wall top and stores matching elevation.');
