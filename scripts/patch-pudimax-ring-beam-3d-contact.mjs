import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
const file = path.join(process.cwd(), 'src/lib/components/viewer3d/EditOverlay.svelte');
let source = await readFile(file, 'utf8');
if (!source.includes('PUDIMAX ARCH: 3D ring beam wall contact')) {
  const importAnchor = "  import { restingElevation } from '$lib/utils/furnitureStacking';";
  if (!source.includes(importAnchor)) throw new Error('EditOverlay import anchor missing');
  source = source.replace(importAnchor, importAnchor + "\n  import { getFurnitureSize } from '$lib/utils/furnitureCatalog';\n  import { snapRingBeamToWallRun } from '$lib/utils/wallStructuralSupport';");
  const moveAnchor = [
    "      if (target.kind === 'furniture') {",
    "        const landed = furnitureDragTarget(base, target.item, floor.walls, snapRules(), start.rotation);",
    "        result.position = landed.position; result.rotation = landed.rotation;",
    "      } else result.position = snapPlanPoint(base, snapRules());"
  ].join('\n');
  if (!source.includes(moveAnchor)) throw new Error('3D furniture drag branch anchor missing');
  const replacement = [
    "      if (target.kind === 'furniture') {",
    "        // PUDIMAX ARCH: 3D ring beam wall contact.",
    "        const ringBeamContact = target.item.catalogId === 'ring_beam'",
    "          ? snapRingBeamToWallRun(floor, base, start.rotation, getFurnitureSize(target.item).depth, 1)",
    "          : null;",
    "        if (ringBeamContact) {",
    "          result.position = ringBeamContact.position;",
    "          result.rotation = ringBeamContact.rotation;",
    "          result.elevation = ringBeamContact.elevation;",
    "        } else {",
    "          const landed = furnitureDragTarget(base, target.item, floor.walls, snapRules(), start.rotation);",
    "          result.position = landed.position; result.rotation = landed.rotation;",
    "        }",
    "      } else result.position = snapPlanPoint(base, snapRules());"
  ].join('\n');
  source = source.replace(moveAnchor, replacement);
  await writeFile(file, source);
}
console.log('PUDIMAX 3D ring beam dragging now magnetically seats on wall top.');
