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


/* TukangKit: place Full Mode beside Save inside the editor canvas toolbar. */
const toolbarFile = 'src/lib/components/toolbar/TopBar.svelte';
let toolbar = readFileSync(toolbarFile, 'utf8');
if (!toolbar.includes('tk-fullscreen-toggle')) {
  const saveFn = '  async function save() {\n    await manualSave();\n  }';
  if (!toolbar.includes(saveFn)) throw new Error('TopBar save function anchor not found');
  toolbar = toolbar.replace(saveFn, saveFn + `
  
  async function toggleTukangKitFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (error) {
      console.warn('Fullscreen mode is unavailable in this browser', error);
    }
  }`);
  const saveButton = '  <button onclick={save} title={$t(\'saveControls.saveHint\')}';
  if (!toolbar.includes(saveButton)) throw new Error('TopBar Save button anchor not found');
  toolbar = toolbar.replace(saveButton, `  <button
    type="button"
    data-tk-ai-architect
    onclick={() => window.parent.postMessage({ type: 'tukangkit-open-ai-architect' }, window.location.origin)}
    title="Buat denah dengan AI"
    aria-label="Buat denah dengan AI"
    class="tk-fullscreen-toggle shrink-0 whitespace-nowrap px-2.5 py-1.5 text-sm rounded-lg border border-white/30 text-white/90 hover:text-white hover:bg-white/10 transition-colors"
  >
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"/><path d="m19 14 1.1 2.9L23 18l-2.9 1.1L19 22l-1.1-2.9L15 18l2.9-1.1L19 14Z"/></svg>
    <span>AI</span>
  </button>
` + saveButton);
  toolbar = toolbar.replace(saveButton, `  <button
    type="button"
    data-tk-fullscreen-toggle
    onclick={toggleTukangKitFullscreen}
    title="Mode layar penuh"
    aria-label="Mode layar penuh"
    class="tk-fullscreen-toggle shrink-0 whitespace-nowrap px-2.5 py-1.5 text-sm rounded-lg border border-white/30 text-white/90 hover:text-white hover:bg-white/10 transition-colors"
  >
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/><path d="M8 21H5a2 2 0 0 1-2-2v-3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>
    <span class="max-sm:sr-only">Full</span>
  </button>
` + saveButton);
  writeFileSync(toolbarFile, toolbar);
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
        replaceState(resolve('/editor?id=' + demoProject.id), page.state);
        ready = true;
        return;
      }

` + editorInitAnchor);
}
writeFileSync(editorFile, editor);
