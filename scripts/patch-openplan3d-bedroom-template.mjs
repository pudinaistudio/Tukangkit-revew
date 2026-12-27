import { readFileSync, writeFileSync } from 'node:fs';

const file = 'src/lib/utils/houseTemplates.ts';
let source = readFileSync(file, 'utf8');
const marker = 'function createBedroomFiveByThree(): Project {';
if (!source.includes(marker)) {
  const anchor = 'export const houseTemplates: HouseTemplate[] = [';
  if (!source.includes(anchor)) throw new Error('House template insertion point not found');
  const addition = `
/** TukangKit Android smoke-test template: a compact 5 × 3 metre bedroom. */
function createBedroomFiveByThree(): Project {
  const [top, right, bottom, left] = rectWalls(0, 0, 500, 300);
  const walls = [top, right, bottom, left];
  const doors = [door(bottom, 110, 'single', 80)];
  const windows = [win(top, 250, 'standard', 120)];
  const fur = [
    furniture('bed_queen', 250, 135),
    furniture('wardrobe', 420, 220),
    furniture('nightstand', 115, 70),
    furniture('nightstand', 115, 200),
  ];
  return makeProject('Kamar Tidur 5 × 3 m', makeFloor(walls, doors, windows, fur));
}

`;
  source = source.replace(anchor, addition + anchor);
  source = source.replace(anchor, anchor + `
  {
    name: 'Kamar Tidur 5 × 3 m',
    description: 'Contoh uji kamar 15 m² dengan pintu, jendela, ranjang queen, lemari, dan dua nakas.',
    icon: '🛏️',
    area: '15m²',
    tags: ['bedroom', 'demo', 'tukangkit'],
    create: createBedroomFiveByThree,
  },`);
  writeFileSync(file, source);
}

const editorFile = 'src/routes/editor/+page.svelte';
let editor = readFileSync(editorFile, 'utf8');
const viewOnlyImport = "import { viewOnly, startEditorMode } from '$lib/stores/viewOnly';";
if (!editor.includes("import { houseTemplates }")) {
  if (!editor.includes(viewOnlyImport)) throw new Error('Editor import insertion point not found');
  editor = editor.replace(viewOnlyImport, viewOnlyImport + "\n  import { houseTemplates } from '$lib/utils/houseTemplates';");
}
const editorInitAnchor = "      const id = url.searchParams.get('id');";
if (!editor.includes("tukangkit-bedroom-5x3")) {
  if (!editor.includes(editorInitAnchor)) throw new Error('Editor initialization insertion point not found');
  editor = editor.replace(editorInitAnchor, `      // TukangKit's explicit demo URL creates one 5 × 3 m bedroom on first open only.
      // The resulting project URL contains its saved ID, so refreshes never reset user edits.
      if (!url.searchParams.get('id') && url.searchParams.get('template') === 'tukangkit-bedroom-5x3') {
        const demoTemplate = houseTemplates.find((item) => item.tags.includes('tukangkit') && item.tags.includes('demo'));
        if (!demoTemplate) throw new Error('TukangKit 5 × 3 m demo template is missing');
        const demoProject = demoTemplate.create();
        loadProject(demoProject);
        await autoSave();
        replaceState(resolve(`/editor?id=${demoProject.id}`), page.state);
        ready = true;
        return;
      }

` + editorInitAnchor);
}
writeFileSync(editorFile, editor);
