import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
const root = process.cwd();
const helper = await readFile(path.join(root, '../../scripts/pudimax-ring-beam-fit.ts'), 'utf8');
await writeFile(path.join(root, 'src/lib/utils/pudimaxRingBeamFit.ts'), helper);
const file = path.join(root, 'src/lib/components/viewer3d/ThreeViewer.svelte');
let source = await readFile(file, 'utf8');
const importAnchor = "  import { placedFurnitureY } from '$lib/utils/furnitureElevation';\n";
if (!source.includes("import { fitPudimaxRingBeam } from '$lib/utils/pudimaxRingBeamFit';")) {
  if (!source.includes(importAnchor)) throw new Error('Ring beam fit import anchor missing in ThreeViewer.svelte');
  source = source.replace(importAnchor, importAnchor + "  import { fitPudimaxRingBeam } from '$lib/utils/pudimaxRingBeamFit';\n");
}
const itemAnchor = "      const model = createPlacedFurnitureModel(fi, markSceneDirty, get(currentProject) ?? undefined, furnitureOffsets[i]);";
if (!source.includes('fitPudimaxRingBeam(fi, floor)')) {
  if (!source.includes(itemAnchor)) throw new Error('Ring beam model creation anchor missing in ThreeViewer.svelte');
  source = source.replace(itemAnchor, "      const fittedItem = fitPudimaxRingBeam(fi, floor);\n      const model = createPlacedFurnitureModel(fittedItem, markSceneDirty, get(currentProject) ?? undefined, furnitureOffsets[i]);");
}
await writeFile(file, source);
console.log('PUDIMAX ring beams now fit between column faces and sit at the connected wall top.');
