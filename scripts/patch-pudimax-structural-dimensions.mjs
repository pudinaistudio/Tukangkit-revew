import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root=process.cwd();
async function patchFile(file, transform) {
  const full=path.join(root,file);
  const before=await readFile(full,'utf8');
  const after=transform(before);
  if(after!==before) await writeFile(full,after);
}
function insert(source, marker, content, guard, file) {
  if(source.includes(guard)) return source;
  const at=source.indexOf(marker);
  if(at<0) throw new Error('PUDIMAX structural dimension marker missing: '+file+' / '+marker);
  return source.slice(0,at)+content+source.slice(at);
}

// Copy the reviewed helper and shared toggle component into the pinned upstream build tree.
await writeFile(path.join(root,'src/lib/utils/pudimaxStructuralDimensions.ts'),
  await readFile('../../scripts/pudimax-structural-dimensions-helper.ts','utf8'));
await writeFile(path.join(root,'src/lib/components/editor/StructuralDimensionsToggle.svelte'),
  await readFile('../../scripts/pudimax-structural-dimensions-toggle.svelte','utf8'));
await writeFile(path.join(root,'src/lib/stores/pudimaxStructuralDimensions.ts'),
  "import { writable } from 'svelte/store';\n// Shared by the 2D and 3D editor views.\nexport const showAllStructuralDimensions = writable(false);\n");

await patchFile('src/lib/utils/editor2d/drawPlan.ts',s=>{
  let out=insert(s,"import { getEntourageDef } from '$lib/utils/entourageCatalog';\n",
    "import { showAllStructuralDimensions } from '$lib/stores/pudimaxStructuralDimensions';\nimport { drawPudimaxStructuralDimensions2D, isPudimaxStructuralBeam } from '$lib/utils/pudimaxStructuralDimensions';\n",
    'drawPudimaxStructuralDimensions2D','drawPlan.ts');
  const marker='  drawObjectDistances(ed, floor);\n';
  if(!out.includes('PUDIMAX ARCH: complete parametric beam dimensions')) {
    const block=[
      '  // PUDIMAX ARCH: complete parametric beam dimensions; selected item or all.',
      '  const showAllStructural = get(showAllStructuralDimensions);',
      '  if (ed.showFurniture) {',
      '    for (const item of floor.furniture) {',
      '      if (isPudimaxStructuralBeam(item) && (showAllStructural || isSelected(item.id))) {',
      '        drawPudimaxStructuralDimensions2D(ed.ctx, item, (x,y) => ed.worldToScreen(x,y));',
      '      }',
      '    }',
      '  }',
      ''
    ].join('\n');
    if(!out.includes(marker)) throw new Error('2D dimensions drawing anchor missing');
    out=out.replace(marker,block+marker);
  }
  return out;
});

await patchFile('src/lib/components/editor/FloorPlanCanvas.svelte',s=>{
  return s;
});


await patchFile('src/lib/components/sidebar/BuildPanel.svelte',s=>{
  let out=insert(s,"  import ObjectsPanel from './objects/ObjectsPanel.svelte';\n",
    "  import StructuralDimensionsToggle from '$lib/components/editor/StructuralDimensionsToggle.svelte';\n",
    'import StructuralDimensionsToggle','BuildPanel.svelte');
  out=insert(out,"        <h3 class=\"text-xs font-semibold text-gray-400 uppercase mb-2 mt-3\">{$t('buildTools.annotate')}</h3>\n",
    '        <div class="mb-2"><StructuralDimensionsToggle /></div>\n',
    'StructuralDimensionsToggle />','BuildPanel.svelte');
  return out;
});

await patchFile('src/lib/components/viewer3d/ThreeViewer.svelte',s=>{
  let out=insert(s,"  import type { SavedViewHost } from '$lib/utils/viewer3d/savedViewCamera';\n",
    "  import StructuralDimensionsToggle from '$lib/components/editor/StructuralDimensionsToggle.svelte';\n  import { showAllStructuralDimensions } from '$lib/stores/pudimaxStructuralDimensions';\n  import { createPudimaxStructuralDimensionOverlay } from '$lib/utils/pudimaxStructuralDimensions';\n",
    'createPudimaxStructuralDimensionOverlay','ThreeViewer.svelte');
  const buildAnchor="      if (model) { model.userData.pick = { kind: 'furniture', id: fi.id } satisfies PickTag; wallGroup.add(model); }";
  if(!out.includes('PUDIMAX ARCH: add dimensions to structural beams')) {
    const block=[
      '      if (model) {',
      "        model.userData.pick = { kind: 'furniture', id: fi.id } satisfies PickTag",
      '        // Dimension guides are visual only; model geometry and stored quantities remain unchanged.',
      '        const dimensions = createPudimaxStructuralDimensionOverlay(fi);',
      '        if (dimensions) model.add(dimensions);',
      '        wallGroup.add(model);',
      '      }'
    ].join('\n');
    if(!out.includes(buildAnchor)) throw new Error('3D furniture insertion anchor missing');
    out=out.replace(buildAnchor,block);
  }
  if(!out.includes('function updateStructuralDimensionVisibility()')) {
    const fn=[
      '  function updateStructuralDimensionVisibility() {',
      '    if (!wallGroup) return;',
      '    const selected = get(selectedElementId);',
      '    const showAll = get(showAllStructuralDimensions);',
      '    wallGroup.traverse((object) => {',
      '      if (object.userData.pudimaxStructuralDimensions) {',
      '        object.visible = showAll || object.userData.furnitureId === selected;',
      '      }',
      '    });',
      '  }',
      ''
    ].join('\n');
    out=insert(out,'  function buildWalls(floor: Floor) {',fn,'function updateStructuralDimensionVisibility()','ThreeViewer.svelte');
  }
  const selectedAnchor='      wallHighlight.apply(wallMeshMap, id);\n      markSceneDirty();';
  if(!out.includes('updateStructuralDimensionVisibility();')) {
    if(!out.includes(selectedAnchor)) throw new Error('3D selection subscription anchor missing');
    out=out.replace(selectedAnchor,'      wallHighlight.apply(wallMeshMap, id);\n      updateStructuralDimensionVisibility();\n      markSceneDirty();');
  }
  out=out.replace('    applyWallTransparency();\n  }\n\n  /** Cuts the openings',
    '    applyWallTransparency();\n    updateStructuralDimensionVisibility();\n  }\n\n  /** Cuts the openings');
  if(!out.includes('const stopStructuralDimensionToggle')) {
    const sub=[
      '    const stopStructuralDimensionToggle = showAllStructuralDimensions.subscribe(() => {',
      '      updateStructuralDimensionVisibility();',
      '      markSceneDirty();',
      '    });',
      ''
    ].join('\n');
    out=insert(out,'    const unsubSel = selectedElementId.subscribe((id) => {',sub,
      'const stopStructuralDimensionToggle','ThreeViewer.svelte');
    out=out.replace('      unsubSel();\n','      unsubSel();\n      stopStructuralDimensionToggle();\n');
  }
  return out;
});

console.log('PUDIMAX ARCH parametric beam dimensions added to 2D and 3D editor.');
