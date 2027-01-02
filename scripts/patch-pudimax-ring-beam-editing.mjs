import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
async function patch(file, transform) {
  const full = path.join(root, file);
  const before = await readFile(full, 'utf8');
  const after = transform(before);
  if (after !== before) await writeFile(full, after);
}

await patch('src/lib/utils/editor2d/pointerMove.ts', source => {
  if (source.includes('PUDIMAX ARCH: keep ring beam thickness fixed while dragging')) return source;
  const anchor = '        const resized = resizeFurnitureFromHandle({\n';
  if (!source.includes(anchor)) throw new Error('Ring beam resize anchor missing in pointerMove.ts');
  const insert = [
    '        // PUDIMAX ARCH: keep ring beam thickness fixed while dragging; length remains editable.',
    "        const ringBeamResizeHandle = fi.catalogId === 'ring_beam'",
    "          ? (ed.draggingHandle === 'resize-tl' || ed.draggingHandle === 'resize-tr' ? 'resize-t' :",
    "             ed.draggingHandle === 'resize-bl' || ed.draggingHandle === 'resize-br' ? 'resize-b' :",
    "             ed.draggingHandle === 'resize-l' ? 'resize-t' : ed.draggingHandle === 'resize-r' ? 'resize-b' : ed.draggingHandle)",
    '          : ed.draggingHandle;',
    anchor
  ].join('\n');
  let out = source.replace(anchor, insert);
  const handleLine = '          handle: ed.draggingHandle,';
  if (!out.includes(handleLine)) throw new Error('Ring beam resize handle argument missing');
  out = out.replace(handleLine, '          handle: ringBeamResizeHandle,');
  return out;
});

await patch('src/lib/components/sidebar/PropertiesPanel.svelte', source => {
  const wrong = '<span class="text-xs text-gray-500">{selectedFurniture.catalogId === \'ring_beam\' ? \'Ketebalan ring balok (ubah di Pengaturan)\' : $t(\'openingProperties.width\')} ({unitLabel()})</span> <!-- PUDIMAX ARCH ring beam thickness property -->';
  if (source.includes(wrong)) source = source.replace(wrong, '<span class="text-xs text-gray-500">{$t(\'openingProperties.width\')} ({unitLabel()})</span>');
  const section = source.indexOf('{:else if selectedFurniture}');
  if (section < 0) throw new Error('Selected furniture properties section missing');
  const anchor = '<span class="text-xs text-gray-500">{$t(\'openingProperties.width\')} ({unitLabel()})</span>';
  const at = source.indexOf(anchor, section);
  if (at < 0) throw new Error('Furniture width property label missing');
  const replacement = '<span class="text-xs text-gray-500">{selectedFurniture.catalogId === \'ring_beam\' ? \'Ketebalan ring balok (ubah di Pengaturan)\' : $t(\'openingProperties.width\')} ({unitLabel()})</span> <!-- PUDIMAX ARCH ring beam thickness property -->';
  return source.slice(0, at) + replacement + source.slice(at + anchor.length);
});

await patch('src/lib/utils/furnitureModels3d.ts', source => {
  const anchor = "    case 'concrete_beam':\n    case 'sloof_beam':\n    case 'ring_beam':\n      createBuildingComponent(group, w, d, h, color, 'beam');\n      break;\n";
  if (!source.includes(anchor)) {
    if (source.includes('PUDIMAX ARCH ring beam is a shallow horizontal concrete member')) return source;
    throw new Error('Building beam model case missing');
  }
  const replacement = [
    "    case 'ring_beam': {",
    '      // PUDIMAX ARCH ring beam is a shallow horizontal concrete member, not a wall panel.',
    '      const beamHeight = Math.min(h, 35);',
    "      createBuildingComponent(group, w, d, beamHeight, color, 'beam');",
    '      break;',
    '    }',
    "    case 'concrete_beam':",
    "    case 'sloof_beam':",
    "      createBuildingComponent(group, w, d, h, color, 'beam');",
    '      break;',
    ''
  ].join('\n');
  return source.replace(anchor, replacement);
});

console.log('PUDIMAX ring beam: horizontal beam profile and locked drag-thickness applied.');
