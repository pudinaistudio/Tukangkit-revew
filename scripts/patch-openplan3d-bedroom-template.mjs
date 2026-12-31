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
        replaceState(resolve('/editor') + '?id=' + encodeURIComponent(demoProject.id), page.state);
        ready = true;
        return;
      }

` + editorInitAnchor);
}
writeFileSync(editorFile, editor);


/* TukangKit workspace theme: patch the actual upstream source used by Pages.
   The upstream engine is checked out as a submodule during deployment, so styling
   vendor/openplan3d/src/app.css alone does not reach the published iframe. */
const appCssFile = 'src/app.css';
let appCss = readFileSync(appCssFile, 'utf8');
const themeMarker = '/* TUKANGKIT_WORKSPACE_THEME_V2 */';
if (!appCss.includes(themeMarker)) {
  appCss += `

${themeMarker}
:root {
  --tk-panel: #e7eaed;
  --tk-card: #f5f6f7;
  --tk-ink: #293640;
  --tk-muted: #65727d;
  --tk-line: #bdc6cc;
  --tk-blue: #49677f;
  --tk-blue-deep: #293946;
  --tk-orange: #d28a43;
}

/* Light theme: neutral slate workspace, restrained blue controls, orange AI/action accent. */
html:not(.dark) .bg-white { background-color: var(--tk-card) !important; }
html:not(.dark) .bg-gray-50,
html:not(.dark) .bg-slate-50 { background-color: var(--tk-panel) !important; }
html:not(.dark) .bg-gray-100,
html:not(.dark) .bg-slate-100 { background-color: #dce2e6 !important; }
html:not(.dark) .bg-gray-200,
html:not(.dark) .bg-slate-200 { background-color: #cbd3d9 !important; }
html:not(.dark) .text-gray-900,
html:not(.dark) .text-gray-800,
html:not(.dark) .text-slate-900,
html:not(.dark) .text-slate-800 { color: var(--tk-ink) !important; }
html:not(.dark) .text-gray-700,
html:not(.dark) .text-gray-600,
html:not(.dark) .text-slate-700,
html:not(.dark) .text-slate-600 { color: #46545f !important; }
html:not(.dark) .text-gray-500,
html:not(.dark) .text-slate-500 { color: var(--tk-muted) !important; }
html:not(.dark) .border-gray-100,
html:not(.dark) .border-gray-200,
html:not(.dark) .border-slate-100,
html:not(.dark) .border-slate-200 { border-color: var(--tk-line) !important; }

/* Primary buttons, selected tools, focus rings and hover states. */
html:not(.dark) .bg-blue-500,
html:not(.dark) .bg-blue-600,
html:not(.dark) .bg-blue-700,
html:not(.dark) .bg-indigo-500,
html:not(.dark) .bg-indigo-600,
html:not(.dark) .bg-indigo-700 { background-color: var(--tk-blue) !important; }
html:not(.dark) [class~="hover:bg-blue-700"]:hover,
html:not(.dark) [class~="hover:bg-blue-600"]:hover,
html:not(.dark) [class~="hover:bg-indigo-700"]:hover,
html:not(.dark) [class~="hover:bg-indigo-600"]:hover { background-color: var(--tk-blue-deep) !important; }
html:not(.dark) .text-blue-500,
html:not(.dark) .text-blue-600,
html:not(.dark) .text-blue-700,
html:not(.dark) .text-indigo-500,
html:not(.dark) .text-indigo-600,
html:not(.dark) .text-indigo-700 { color: var(--tk-blue) !important; }
html:not(.dark) .border-blue-300,
html:not(.dark) .border-blue-400,
html:not(.dark) .border-blue-500,
html:not(.dark) .border-indigo-300,
html:not(.dark) .border-indigo-400,
html:not(.dark) .border-indigo-500 { border-color: var(--tk-blue) !important; }
html:not(.dark) .ring-blue-400,
html:not(.dark) .ring-blue-500,
html:not(.dark) .ring-indigo-400,
html:not(.dark) .ring-indigo-500 { --tw-ring-color: var(--tk-blue) !important; }
html:not(.dark) [class~="hover:bg-gray-50"]:hover,
html:not(.dark) [class~="hover:bg-gray-100"]:hover,
html:not(.dark) [class~="hover:bg-slate-100"]:hover { background-color: #dce2e6 !important; }

/* Orange reserved for AI and prominent creation actions; red/green/amber remain semantic. */
html:not(.dark) .bg-orange-500,
html:not(.dark) .bg-orange-600 { background-color: var(--tk-orange) !important; }
html:not(.dark) .text-orange-500,
html:not(.dark) .text-orange-600,
html:not(.dark) .text-orange-700 { color: #a96522 !important; }
html:not(.dark) .border-orange-300,
html:not(.dark) .border-orange-400 { border-color: var(--tk-orange) !important; }

/* Dark theme uses the same identity without flattening status colors. */
html.dark .bg-gray-50,
html.dark .bg-slate-50 { background-color: #202a32 !important; }
html.dark .bg-white,
html.dark .bg-gray-100,
html.dark .bg-slate-100 { background-color: #293640 !important; }
html.dark .bg-gray-200,
html.dark .bg-slate-200 { background-color: #35434e !important; }
html.dark .text-gray-900,
html.dark .text-gray-800,
html.dark .text-slate-900,
html.dark .text-slate-800 { color: #edf1f4 !important; }
html.dark .text-gray-700,
html.dark .text-gray-600,
html.dark .text-slate-700,
html.dark .text-slate-600 { color: #c5cfd6 !important; }
html.dark .text-gray-500,
html.dark .text-slate-500 { color: #9eabb5 !important; }
html.dark .border-gray-100,
html.dark .border-gray-200,
html.dark .border-slate-100,
html.dark .border-slate-200 { border-color: #46545f !important; }
html.dark .bg-blue-500,
html.dark .bg-blue-600,
html.dark .bg-blue-700,
html.dark .bg-indigo-500,
html.dark .bg-indigo-600,
html.dark .bg-indigo-700 { background-color: #49677f !important; }
html.dark [class~="hover:bg-blue-700"]:hover,
html.dark [class~="hover:bg-blue-600"]:hover,
html.dark [class~="hover:bg-indigo-700"]:hover,
html.dark [class~="hover:bg-indigo-600"]:hover { background-color: #293946 !important; }
html.dark .text-blue-500,
html.dark .text-blue-600,
html.dark .text-blue-700,
html.dark .text-indigo-500,
html.dark .text-indigo-600,
html.dark .text-indigo-700 { color: #a9c0d1 !important; }
html.dark .border-blue-300,
html.dark .border-blue-400,
html.dark .border-blue-500,
html.dark .border-indigo-300,
html.dark .border-indigo-400,
html.dark .border-indigo-500 { border-color: #66869f !important; }
html.dark .bg-orange-500,
html.dark .bg-orange-600 { background-color: #c47b35 !important; }
html.dark .text-orange-500,
html.dark .text-orange-600,
html.dark .text-orange-700 { color: #e5a45f !important; }
html.dark .border-orange-300,
html.dark .border-orange-400 { border-color: #c47b35 !important; }

/* Inputs and dropdowns follow the workspace surfaces; 3D canvas/model is not recolored. */
html:not(.dark) input:not([type="checkbox"]):not([type="radio"]),
html:not(.dark) textarea,
html:not(.dark) select { background-color: #fff !important; color: var(--tk-ink) !important; border-color: var(--tk-line) !important; }
html.dark input:not([type="checkbox"]):not([type="radio"]),
html.dark textarea,
html.dark select { background-color: #202a32 !important; color: #edf1f4 !important; border-color: #46545f !important; }
`;
  writeFileSync(appCssFile, appCss);
}

const walkToolbarCss = "\n/* Keep the Walkthrough entry point visible first in the 3D toolbar on narrow phones. */\n.tk-walkthrough-toolbar {\n  max-width: calc(100% - 2rem);\n  flex-wrap: nowrap;\n  overflow-x: auto;\n  overscroll-behavior-x: contain;\n  scrollbar-width: none;\n}\n.tk-walkthrough-toolbar::-webkit-scrollbar { display: none; }\n.tk-walkthrough-toolbar > button { flex: 0 0 auto; }\n.tk-walkthrough-toggle { order: -1; }\n";
if (!appCss.includes('Keep the Walkthrough entry point visible first')) {
  appCss += '\n' + walkToolbarCss;
  writeFileSync(appCssFile, appCss);
}


// TukangKit: keep Walkthrough reachable in the embedded 3D toolbar on narrow Android screens.
// The published editor is built from the pinned upstream submodule; patch that source here.
const threeViewerFile = 'src/lib/components/viewer3d/ThreeViewer.svelte';
let threeViewer = readFileSync(threeViewerFile, 'utf8');
if (!threeViewer.includes('data-tk-walkthrough-toggle')) {
  const walkMarker = '    <!-- Walkthrough Mode Toggle Button -->';
  const toolbarOpen = '  <div class="absolute top-4 right-4 z-50 flex gap-1.5">';
  if (!threeViewer.includes(walkMarker) || !threeViewer.includes(toolbarOpen)) {
    throw new Error('3D Walkthrough toolbar insertion points not found');
  }
  const start = threeViewer.indexOf(walkMarker);
  const end = threeViewer.indexOf('</button>', start);
  if (end < 0) throw new Error('3D Walkthrough button closing tag not found');
  let walkButton = threeViewer.slice(start, end + '</button>'.length);
  threeViewer = threeViewer.slice(0, start) + threeViewer.slice(end + '</button>'.length);
  walkButton = walkButton.replace('    <!-- Walkthrough Mode Toggle Button -->', '    <!-- TukangKit Walkthrough: placed first so it stays visible on phones -->');
  walkButton = walkButton.replace('onclick={toggleWalkthroughMode}', 'data-tk-walkthrough-toggle\n      aria-pressed={walkthroughMode}\n      onclick={toggleWalkthroughMode}');
  walkButton = walkButton.replace('class="p-2 rounded-lg bg-black/70 text-white hover:bg-black/80 transition-colors"', 'class="tk-walkthrough-toggle p-2 rounded-lg bg-black/70 text-white hover:bg-black/80 transition-colors"');
  threeViewer = threeViewer.replace(toolbarOpen, toolbarOpen + '\n' + walkButton);
}
if (!threeViewer.includes('tk-walkthrough-toolbar')) {
  threeViewer = threeViewer.replace(
    'class="absolute top-4 right-4 z-50 flex gap-1.5"',
    'class="tk-walkthrough-toolbar absolute top-4 right-4 z-50 flex gap-1.5"'
  );
}
writeFileSync(threeViewerFile, threeViewer);


// TukangKit: expose the device-local project history as a third action beside Templates and New Project.
const libraryPageFile = 'src/routes/+page.svelte';
let libraryPage = readFileSync(libraryPageFile, 'utf8');
const historyButtonMarker = 'data-tk-project-history';
if (!libraryPage.includes(historyButtonMarker)) {
  const newButtonEnd = "          {$t('library.new')}\n        </button>";
  if (!libraryPage.includes(newButtonEnd)) throw new Error('Project library New Project button anchor not found');
  libraryPage = libraryPage.replace(newButtonEnd, newButtonEnd + `
        <button
          type="button"
          data-tk-project-history
          onclick={() => showHistoryDrawer = true}
          class="px-4 py-2.5 bg-white/10 text-white rounded-lg hover:bg-white/20 font-medium text-sm transition-all flex items-center gap-2 border border-white/20"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 2.64-6.36L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>
          History Project
        </button>`);
}

/* TukangKit: make deletion directly reachable on touch screens and allow an explicitly
   confirmed delete to remove the latest stored revision, even if another tab updated it. */
const datastoreFile = 'src/lib/services/datastore.ts';
let datastore = readFileSync(datastoreFile, 'utf8');
const deleteGuard = `          const expected = listed.has(id) ? listed.get(id) : opened.get(id);
          if (((await request(projects.get(id))) ?? null) !== (expected ?? null)) throw new ProjectConflictError();
          projects.delete(id);`;
if (datastore.includes(deleteGuard)) {
  datastore = datastore.replace(deleteGuard, `          // The user has confirmed deletion for this project ID. Delete the latest
          // committed revision rather than rejecting because another tab saved a newer revision.
          projects.delete(id);`);
  writeFileSync(datastoreFile, datastore);
}
const cardInfoAnchor = `              <p class="text-xs text-gray-400 mt-1">{formatDate(project.updatedAt, $locale)}</p>
            </div>`;
if (!libraryPage.includes('data-tk-delete-project')) {
  if (!libraryPage.includes(cardInfoAnchor)) throw new Error('Project card info insertion point not found');
  libraryPage = libraryPage.replace(cardInfoAnchor, `              <p class="text-xs text-gray-400 mt-1">{formatDate(project.updatedAt, $locale)}</p>
              <button
                type="button"
                data-tk-delete-project={project.id}
                onclick={() => openAction('delete', project)}
                class="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-500"
                aria-label={\`Hapus proyek \${project.name || $t('library.untitled')}\`}
              >
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg>
                Hapus
              </button>
            </div>`);
}


// TukangKit: History Project opens as a scrollable right-side drawer on mobile and desktop.
const historyStateAnchor = "  let showTemplateModal = $state(false);";
if (!libraryPage.includes('let showHistoryDrawer = $state(false);')) {
  if (!libraryPage.includes(historyStateAnchor)) throw new Error('History drawer state anchor not found');
  libraryPage = libraryPage.replace(historyStateAnchor, historyStateAnchor + "\n  let showHistoryDrawer = $state(false);");
}
const drawerAnchor = "  {#if actionDialog}";
if (!libraryPage.includes('data-tk-history-drawer')) {
  if (!libraryPage.includes(drawerAnchor)) throw new Error('History drawer insertion point not found');
  libraryPage = libraryPage.replace(drawerAnchor, "  {#if showHistoryDrawer}\n    <div class=\"fixed inset-0 z-[90] flex justify-end bg-black/50\" data-tk-history-drawer role=\"presentation\" onclick={(event) => { if (event.target === event.currentTarget) showHistoryDrawer = false; }}>\n      <aside role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"tk-history-drawer-title\" class=\"h-full w-full max-w-xl overflow-y-auto bg-gray-50 shadow-2xl dark:bg-slate-900\">\n        <div class=\"sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-white px-5 py-4 dark:border-slate-700 dark:bg-slate-800\">\n          <div>\n            <h2 id=\"tk-history-drawer-title\" class=\"text-lg font-bold text-gray-900 dark:text-white\">History Project</h2>\n            <p class=\"mt-1 text-xs text-gray-500 dark:text-gray-300\">{projects.length} proyek tersimpan di perangkat</p>\n          </div>\n          <button type=\"button\" aria-label=\"Tutup History Project\" onclick={() => showHistoryDrawer = false} class=\"rounded-lg px-3 py-2 text-xl text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-700\">×</button>\n        </div>\n        <div class=\"space-y-3 p-4\">\n          {#if loading}\n            <p role=\"status\" class=\"py-8 text-center text-sm text-gray-500\">Memuat riwayat proyek…</p>\n          {:else if libraryError}\n            <p role=\"alert\" class=\"rounded-lg bg-red-50 p-4 text-sm text-red-800\">{projectServiceMessage(libraryError, $locale)}</p>\n            <button type=\"button\" onclick={() => withLibraryError(refreshProjects)} class=\"rounded-lg border px-4 py-2 text-sm font-semibold\">Coba lagi</button>\n          {:else if projects.length === 0}\n            <p class=\"py-12 text-center text-sm text-gray-500\">Belum ada proyek tersimpan.</p>\n          {:else}\n            {#each projects as project (project.id)}\n              <article class=\"flex gap-3 rounded-xl border border-gray-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-800\">\n                <a href={resolve(`/editor?id=${encodeURIComponent(project.id)}`)} aria-label={`Buka ${project.name || $t('library.untitled')}`} class=\"h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-100 dark:bg-slate-700\">\n                  {#if Object.hasOwn(thumbnails, project.id) && thumbnails[project.id]}\n                    <img src={thumbnails[project.id]} alt=\"\" class=\"h-full w-full object-contain\" />\n                  {:else}\n                    <div class=\"flex h-full items-center justify-center text-gray-400\">▦</div>\n                  {/if}\n                </a>\n                <div class=\"min-w-0 flex-1\">\n                  <a href={resolve(`/editor?id=${encodeURIComponent(project.id)}`)} class=\"block truncate text-sm font-semibold text-gray-800 dark:text-white\">{project.name || $t('library.untitled')}</a>\n                  <p class=\"mt-1 text-xs text-gray-500 dark:text-gray-300\">{formatDate(project.updatedAt, $locale)}</p>\n                  <div class=\"mt-3 flex flex-wrap gap-2\">\n                    <a href={resolve(`/editor?id=${encodeURIComponent(project.id)}`)} class=\"inline-flex min-h-9 items-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white\">Buka</a>\n                    <button type=\"button\" data-tk-drawer-delete={project.id} onclick={() => openAction('delete', project)} class=\"inline-flex min-h-9 items-center rounded-lg border border-red-200 px-4 py-2 text-xs font-semibold text-red-600\">Hapus</button>\n                  </div>\n                </div>\n              </article>\n            {/each}\n          {/if}\n        </div>\n      </aside>\n    </div>\n  {/if}\n\n" + drawerAnchor);
}
writeFileSync(libraryPageFile, libraryPage);

// The old inline scroll target is intentionally omitted; History is now a drawer.
writeFileSync(libraryPageFile, libraryPage);



// TukangKit: use the full dynamic Android viewport for both editor modes and the History drawer.
const viewportEditorFile = 'src/routes/editor/+page.svelte';
let viewportEditor = readFileSync(viewportEditorFile, 'utf8');
const editorRoot = '  <div class="h-screen flex flex-col overflow-hidden">';
if (!viewportEditor.includes('data-tk-editor-viewport')) {
  if (!viewportEditor.includes(editorRoot)) throw new Error('Editor viewport root not found');
  viewportEditor = viewportEditor.replace(editorRoot, '  <div data-tk-editor-viewport class="tk-editor-viewport flex flex-col overflow-hidden">');
}
viewportEditor = viewportEditor.replace(
  'class="flex flex-1 overflow-hidden isolate"',
  'class="flex min-h-0 flex-1 overflow-hidden isolate"'
);
writeFileSync(viewportEditorFile, viewportEditor);

if (!libraryPage.includes('data-tk-history-drawer')) throw new Error('History drawer markup missing');
libraryPage = libraryPage.replace(
  'class="h-full w-full max-w-xl overflow-y-auto bg-gray-50 shadow-2xl dark:bg-slate-900"',
  'class="flex h-full min-h-0 w-full max-w-3xl flex-col bg-gray-50 shadow-2xl dark:bg-slate-900"'
);
libraryPage = libraryPage.replace(
  'class="space-y-3 p-4"',
  'class="min-h-0 flex-1 space-y-3 overflow-y-auto p-4"'
);
writeFileSync(libraryPageFile, libraryPage);

const viewportCssMarker = '/* TUKANGKIT_FULL_DYNAMIC_VIEWPORT_V1 */';
if (!appCss.includes(viewportCssMarker)) {
  appCss += `

${viewportCssMarker}
/* Android browser chrome changes the visible viewport; use the dynamic viewport
   so both 2D and 3D canvases extend to the actual bottom of the phone screen. */
html, body, #svelte {
  min-height: 100%;
}
.tk-editor-viewport {
  height: 100vh;
  height: 100dvh;
  min-height: 0;
  width: 100%;
  max-width: 100%;
}
.tk-editor-viewport > :nth-child(2) {
  min-height: 0;
  flex: 1 1 0%;
}
[data-tk-history-drawer] {
  height: 100vh;
  height: 100dvh;
}
`;
  writeFileSync(appCssFile, appCss);
}

/* PUDIMAX ARCH: add real native catalog entries before exposing the dedicated shelf. */
const foundationCatalogFile = 'src/lib/utils/furnitureCatalog.ts';
let foundationCatalog = readFileSync(foundationCatalogFile, 'utf8');
if (!foundationCatalog.includes("id: 'pad_footing'")) {
  const structureAnchor = '  // Structures\n';
  if (!foundationCatalog.includes(structureAnchor)) throw new Error('Furniture Structures catalog anchor not found');
  foundationCatalog = foundationCatalog.replace(structureAnchor, structureAnchor +
    "  { id: 'pad_footing', name: 'Pad Footing', category: 'Structures', icon: '▰', color: '#9ca3af', width: 120, depth: 120, height: 30 },\n" +
    "  { id: 'strip_footing', name: 'Strip Footing', category: 'Structures', icon: '▬', color: '#9ca3af', width: 200, depth: 50, height: 30 },\n");
  writeFileSync(foundationCatalogFile, foundationCatalog);
}
const foundationTaxonomyFile = 'src/lib/utils/objectTaxonomy.ts';
let foundationTaxonomy = readFileSync(foundationTaxonomyFile, 'utf8');
if (!foundationTaxonomy.includes("'pad_footing'")) {
  const structuresAnchor = "  { id: 'structures', label: 'catalogCategories.structures', furniture: ['pergola', 'gazebo', 'shed', 'greenhouse', 'greenhouse_small', 'trellis', 'arbor', 'deck_patio',\n    'garage_door_single', 'garage_door_double', ...planters] },";
  if (!foundationTaxonomy.includes(structuresAnchor)) throw new Error('Object structures taxonomy anchor not found');
  foundationTaxonomy = foundationTaxonomy.replace(structuresAnchor,
    "  { id: 'structures', label: 'catalogCategories.structures', furniture: ['pad_footing', 'strip_footing', 'pergola', 'gazebo', 'shed', 'greenhouse', 'greenhouse_small', 'trellis', 'arbor', 'deck_patio',\n    'garage_door_single', 'garage_door_double', ...planters] },");
  writeFileSync(foundationTaxonomyFile, foundationTaxonomy);
}

/* PUDIMAX ARCH: a dedicated foundation shelf beside My Items in the native Objects panel. */
const objectsPanelFile = 'src/lib/components/sidebar/objects/ObjectsPanel.svelte';
let objectsPanel = readFileSync(objectsPanelFile, 'utf8');
if (!objectsPanel.includes("id: 'foundation'")) {
  objectsPanel = objectsPanel.replace(
    "type View = ObjectGrouping | 'mine';",
    "type View = ObjectGrouping | 'mine' | 'foundation';"
  );
  objectsPanel = objectsPanel.replace(
    "    { id: 'mine', label: 'objectBrowse.mine' },",
    "    { id: 'mine', label: 'objectBrowse.mine' },\n    { id: 'foundation', label: 'Aset Pondasi' as any },"
  );
  objectsPanel = objectsPanel.replace(
    "  const grouping = $derived(session.view === 'mine' ? null : session.view);",
    "  const grouping = $derived(session.view === 'mine' || session.view === 'foundation' ? null : session.view);\n  const foundationItems = $derived(known(['pad_footing', 'strip_footing']));"
  );
  objectsPanel = objectsPanel.replace(
    "{:else}\n        <section aria-labelledby=\"objects-favorites\">",
    "{:else if session.view === 'foundation'}\n        <section aria-labelledby=\"objects-foundation\">\n          <h3 id=\"objects-foundation\" class=\"{sectionTitle} mb-1.5\">Aset Pondasi</h3>\n          <p class=\"text-xs text-gray-500 mb-2\">Komponen pondasi yang dapat dipilih dan ditempatkan pada denah.</p>\n          {#if foundationItems.length}\n            <div class=\"grid grid-cols-2 gap-2\">\n              {#each foundationItems as item (item.id)}{@render card(item, false, '')}{/each}\n            </div>\n          {:else}\n            <p class=\"text-xs text-gray-500\">Aset pondasi belum tersedia.</p>\n          {/if}\n        </section>\n      {:else}\n        <section aria-labelledby=\"objects-favorites\">"
  );
  objectsPanel = objectsPanel.replace(
    "class=\"flex gap-1 {session.view === 'mine' ? 'opacity-50' : ''}\"",
    "class=\"flex gap-1 {session.view === 'mine' || session.view === 'foundation' ? 'opacity-50' : ''}\""
  );
  objectsPanel = objectsPanel.replace(
    "onclick={() => { session.set = id; if (session.view === 'mine') session.view = 'kind'; }}",
    "onclick={() => { session.set = id; if (session.view === 'mine' || session.view === 'foundation') session.view = 'kind'; }}"
  );
  if (!objectsPanel.includes("id: 'foundation'") || !objectsPanel.includes("objects-foundation")) {
    throw new Error('PUDIMAX ARCH foundation shelf insertion failed');
  }
  writeFileSync(objectsPanelFile, objectsPanel);
}


/* PUDIMAX ARCH: move the Projects navigation from the top bar into the Build panel's Import row. */
const projectNavTopBarFile = 'src/lib/components/toolbar/TopBar.svelte';
let projectNavTopBar = readFileSync(projectNavTopBarFile, 'utf8');
const projectNavBlock = `  <!-- Back to Projects (an embedded editor has no library: docs/embedding-v1.md) -->
  {#if !$embedUi.active}<a
    href={resolve('/')}
    class="flex shrink-0 items-center gap-1 text-white/70 hover:text-white text-sm transition-colors"
    title={$t('projectToolbar.back')}
  >
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
    <span class="hidden sm:inline xl:max-[1439px]:sr-only">{$t('projectToolbar.projects')}</span>
  </a>

  <div class="h-5 w-px bg-white/20 max-xl:hidden"></div>{/if}

`;
if (projectNavTopBar.includes(projectNavBlock)) {
  const mobileProjectNavBlock = projectNavBlock
    .replace("href={resolve('/')}", "data-pudimax-project-nav-mobile\n    href={resolve('/')}")
    .replace('class="flex shrink-0', 'class="flex sm:hidden shrink-0')
    .replace("title={$t('projectToolbar.back')}", "aria-label=\"Back to Projects\"\n    title={$t('projectToolbar.back')}");
  projectNavTopBar = projectNavTopBar.replace(projectNavBlock, mobileProjectNavBlock);
} else if (projectNavTopBar.includes('data-pudimax-project-nav-mobile')) {
  // Mobile fallback is already in place.
} else {
  throw new Error('TopBar Projects navigation block not found; refusing to remove an unknown control');
}
writeFileSync(projectNavTopBarFile, projectNavTopBar);

const projectNavBuildPanelFile = 'src/lib/components/sidebar/BuildPanel.svelte';
let projectNavBuildPanel = readFileSync(projectNavBuildPanelFile, 'utf8');
if (!projectNavBuildPanel.includes("import { resolve } from '$app/paths';")) {
  const importAnchor = "  import { t } from '$lib/i18n';";
  if (!projectNavBuildPanel.includes(importAnchor)) throw new Error('BuildPanel import insertion point not found');
  projectNavBuildPanel = projectNavBuildPanel.replace(importAnchor, importAnchor + "\n  import { resolve } from '$app/paths';");
}
if (!projectNavBuildPanel.includes('data-pudimax-project-nav-moved')) {
  const importHeading = '        <h3 class="text-xs font-semibold text-gray-400 uppercase mb-2 mt-3">{$t(\'buildTools.import\')}</h3>';
  if (!projectNavBuildPanel.includes(importHeading)) throw new Error('BuildPanel Import section heading not found');
  projectNavBuildPanel = projectNavBuildPanel.replace(importHeading, importHeading + `
        {#if !isEmbedded()}
          <a
            data-pudimax-project-nav-moved
            href={resolve('/')}
            title={$t('projectToolbar.back')}
            class="mb-2 hidden min-h-10 w-full items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 sm:flex"
          >
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            <span>{$t('projectToolbar.projects')}</span>
          </a>
        {/if}`);
}
if (!projectNavBuildPanel.includes('data-pudimax-project-nav-moved')) {
  throw new Error('PUDIMAX ARCH Projects navigation relocation failed');
}
writeFileSync(projectNavBuildPanelFile, projectNavBuildPanel);
