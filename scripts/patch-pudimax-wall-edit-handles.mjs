import { readFile, writeFile } from 'node:fs/promises';

const file = 'src/lib/utils/editor2d/pointerDown.ts';
let source = await readFile(file, 'utf8');
const early = "    if (!e.ctrlKey && !e.metaKey && startMultiSelectionDrag(ed, wp)) return;\n    // Check wall endpoint handles first (drag-to-resize walls)";
const late = "    // Selection handles come first: they belong to the already-selected element and are\n";
if (source.includes(early)) {
  source = source.replace(early, "    // Check wall endpoint handles before generic multi-selection dragging.\n");
  const index = source.indexOf(late);
  if (index < 0) throw new Error('Wall endpoint reorder marker missing');
  source = source.slice(0, index) +
    "    if (!e.ctrlKey && !e.metaKey && startMultiSelectionDrag(ed, wp)) return;\n\n" +
    source.slice(index);
} else if (!source.includes("Check wall endpoint handles before generic multi-selection dragging.")) {
  throw new Error('Expected wall selection flow was not found');
}
const wallHandle = source.indexOf('// Check wall endpoint handles before generic multi-selection dragging.');
const multiDrag = source.indexOf('startMultiSelectionDrag(ed, wp)', wallHandle);
const selectionHandles = source.indexOf('// Selection handles come first', wallHandle);
if (wallHandle < 0 || multiDrag < wallHandle || selectionHandles < multiDrag) {
  throw new Error('Wall handles must run before generic multi-selection drag');
}
await writeFile(file, source);
console.log('PUDIMAX ARCH wall endpoint and curve handles now take priority over generic selected-object dragging.');
