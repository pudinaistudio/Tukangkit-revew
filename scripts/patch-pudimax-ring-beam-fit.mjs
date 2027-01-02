import { readFile } from 'node:fs/promises';
import path from 'node:path';

// PUDIMAX ARCH: do not infer ring-beam coordinates from nearby columns or walls.
// The 3D viewer must render the same saved position, rotation, dimensions and
// elevation that the 2D editor stores. Inferred fitting made the two views disagree.
const root = process.cwd();
const file = path.join(root, 'src/lib/components/viewer3d/ThreeViewer.svelte');
const source = await readFile(file, 'utf8');
if (!source.includes("createPlacedFurnitureModel(fi, markSceneDirty, get(currentProject) ?? undefined, furnitureOffsets[i])")) {
  throw new Error('Expected direct saved furniture rendering path missing in ThreeViewer.svelte');
}
if (source.includes('fitPudimaxRingBeam(fi, floor)')) {
  throw new Error('Unexpected inferred ring-beam fitting is still active');
}
console.log('PUDIMAX ring beams render directly from saved shared 2D/3D object data.');
