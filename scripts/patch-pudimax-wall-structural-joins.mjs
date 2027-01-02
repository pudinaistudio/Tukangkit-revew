import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
async function edit(file, from, to, guard) {
  const full = path.join(root, file);
  const source = await readFile(full, 'utf8');
  if (source.includes(guard)) return;
  if (!source.includes(from)) throw new Error('PUDIMAX ARCH structural wall patch marker missing: ' + file + ' / ' + from.slice(0, 100));
  await writeFile(full, source.replace(from, to));
}
async function insert(file, marker, value, guard) {
  const full = path.join(root, file);
  const source = await readFile(full, 'utf8');
  if (source.includes(guard)) return;
  const at = source.indexOf(marker);
  if (at < 0) throw new Error('PUDIMAX ARCH structural wall insert marker missing: ' + file + ' / ' + marker);
  await writeFile(full, source.slice(0, at) + value + source.slice(at));
}

const helper = await readFile(path.join(root, '../../scripts/pudimax-wall-structural-support.ts'), 'utf8');
await writeFile(path.join(root, 'src/lib/utils/wallStructuralSupport.ts'), helper);
await edit('src/lib/utils/furnitureElevation.ts',
  "if (Object.prototype.hasOwnProperty.call(structuralBaseY, item.catalogId)) return structuralBaseY[item.catalogId];",
  "if (Object.prototype.hasOwnProperty.call(structuralBaseY, item.catalogId)) return structuralBaseY[item.catalogId] + (typeof item.elevation === 'number' && Number.isFinite(item.elevation) ? item.elevation : 0);",
  "return structuralBaseY[item.catalogId] +");
const supportTest = await readFile(path.join(root, '../../scripts/pudimax-wall-structural-support.test.ts'), 'utf8');
await writeFile(path.join(root, 'tests/wall-structural-support.test.ts'), supportTest);

await insert('src/lib/utils/viewer3d/sceneWalls.ts',
  "import { ownColorCanvasTexture } from '$lib/utils/viewerTextures';\n",
  "import { wallSupportElevation } from '$lib/utils/wallStructuralSupport';\n",
  'wallSupportElevation');
await edit('src/lib/utils/viewer3d/sceneWalls.ts',
  "  for (const wall of floor.walls) {\n",
  "  for (const wall of floor.walls) {\n    const baseY = wallSupportElevation(floor, wall);\n",
  'const baseY = wallSupportElevation(floor, wall)');
await edit('src/lib/utils/viewer3d/sceneWalls.ts',
  "mesh.position.set(span.start.x + segment.offsetX * Math.cos(angle), 0, span.start.y + segment.offsetX * Math.sin(angle));",
  "mesh.position.set(span.start.x + segment.offsetX * Math.cos(angle), baseY, span.start.y + segment.offsetX * Math.sin(angle));",
  "mesh.position.set(span.start.x + segment.offsetX * Math.cos(angle), baseY");
await edit('src/lib/utils/viewer3d/sceneWalls.ts',
  "mesh.position.set(span.start.x + offsetX * Math.cos(angle), 0, span.start.y + offsetX * Math.sin(angle));",
  "mesh.position.set(span.start.x + offsetX * Math.cos(angle), baseY, span.start.y + offsetX * Math.sin(angle));\n            mesh.userData.wallId = wall.id;",
  "mesh.position.set(span.start.x + offsetX * Math.cos(angle), baseY");
await edit('src/lib/utils/viewer3d/sceneWalls.ts',
  "          0,\n          cy + localX * Math.sin(angle)",
  "          baseY,\n          cy + localX * Math.sin(angle)",
  "          baseY,\n          cy + localX");
await edit('src/lib/utils/viewer3d/sceneWalls.ts',
  "          bbMesh.position.set(cx + localX * Math.cos(angle), 0, cy + localX * Math.sin(angle));\n          bbMesh.rotation.y = -angle;",
  "          bbMesh.position.set(cx + localX * Math.cos(angle), baseY, cy + localX * Math.sin(angle));\n          bbMesh.rotation.y = -angle;\n          bbMesh.userData.wallId = wall.id;",
  "bbMesh.userData.wallId = wall.id");

await insert('src/lib/utils/editor2d/pointerMove.ts',
  "import { magneticSnap, MAGNETIC_SNAP, snapFurnitureToWall } from './snapping';\n",
  "import { snapWallEndpointToStructure } from '$lib/utils/wallStructuralSupport';\n",
  'snapWallEndpointToStructure');

await edit('src/lib/utils/editor2d/pointerMove.ts',
  "        else if (ed.currentSnapEnabled && !pt.snappedToEndpoint && !pt.snappedToWall) pt = angleSnapWithin(other, pt, MAGNETIC_SNAP / ed.zoom);\n      }\n    }\n    moveWallEndpoint(ed.draggingWallEndpoint.wallId, ed.draggingWallEndpoint.endpoint, pt);",
  "        else if (ed.currentSnapEnabled && !pt.snappedToEndpoint && !pt.snappedToWall) pt = angleSnapWithin(other, pt, MAGNETIC_SNAP / ed.zoom);\n        // Structural magnet also applies while moving an existing wall endpoint, not only while drawing.\n        if (!e.altKey && ed.currentSnapEnabled) pt = snapWallEndpointToStructure(ed.currentFloor, pt, ed.zoom, other);\n      }\n    }\n    moveWallEndpoint(ed.draggingWallEndpoint.wallId, ed.draggingWallEndpoint.endpoint, pt);",
  "Structural magnet also applies while moving an existing wall endpoint");

await insert('src/lib/utils/editor2d/snapping.ts',
  "import { followingEndpoints } from '$lib/utils/wallLock';\n",
  "import { snapWallEndpointToStructure } from '$lib/utils/wallStructuralSupport';\n",
  'snapWallEndpointToStructure');
await edit('src/lib/utils/editor2d/snapping.ts',
  "  if (!ed.wallStart) return endPt;",
  "  if (!ed.wallStart) return ed.currentSnapEnabled && !(ed.keyCursorOn && ed.keyCursorExact) && ed.currentFloor ? snapWallEndpointToStructure(ed.currentFloor, endPt, ed.zoom) : endPt;",
  "if (!ed.wallStart) return ed.currentSnapEnabled");
await edit('src/lib/utils/editor2d/snapping.ts',
  "  return endPt;\n}\n\nexport function typedWallLengthCm",
  "  if (ed.currentSnapEnabled && !(ed.keyCursorOn && ed.keyCursorExact) && ed.currentFloor) {\n    endPt = snapWallEndpointToStructure(ed.currentFloor, endPt, ed.zoom, ed.wallStart);\n  }\n  return endPt;\n}\n\nexport function typedWallLengthCm",
  "endPt = snapWallEndpointToStructure");

await insert('src/lib/components/viewer3d/ThreeViewer.svelte',
  "  import { placedFurnitureY } from '$lib/utils/furnitureElevation';\n",
  "  import { wallSupportElevation } from '$lib/utils/wallStructuralSupport';\n",
  'wallSupportElevation');
await edit('src/lib/components/viewer3d/ThreeViewer.svelte',
  "    partsOf(null);\n\n    // Furniture",
  "    partsOf(null);\n\n    // Move complete door/window groups with the same supported wall base as their wall body.\n    const openingWallIds = new Map<string, string>([\n      ...floor.doors.map(opening => [opening.id, opening.wallId] as [string, string]),\n      ...floor.windows.map(opening => [opening.id, opening.wallId] as [string, string]),\n    ]);\n    for (const child of wallGroup.children) {\n      const pick = child.userData.pick as PickTag | undefined;\n      if (pick?.kind !== 'door' && pick?.kind !== 'window') continue;\n      const wallId = openingWallIds.get(pick.id);\n      const wall = wallId ? floor.walls.find(candidate => candidate.id === wallId) : undefined;\n      if (wall) child.position.y += wallSupportElevation(floor, wall);\n    }\n\n    // Furniture",
  "const openingWallIds = new Map");
