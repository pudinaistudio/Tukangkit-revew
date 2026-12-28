import { readFileSync, writeFileSync } from 'node:fs';

function patch(path, edit) {
  const original = readFileSync(path, 'utf8');
  const updated = edit(original);
  if (updated !== original) writeFileSync(path, updated);
  return updated;
}

// Add a persisted, reversible layout preference without changing project data or editor stores.
patch('src/lib/components/toolbar/SettingsDialog.svelte', (source) => {
  if (!source.includes("import { onDestroy, onMount } from 'svelte';")) {
    if (!source.includes("import { onDestroy } from 'svelte';")) throw new Error('SettingsDialog Svelte import anchor not found');
    source = source.replace("import { onDestroy } from 'svelte';", "import { onDestroy, onMount } from 'svelte';");
  }

  const tabType = "let activeTab = $state<'project' | 'dimensions' | 'appearance' | 'ai'>('project');";
  if (!source.includes("let activeTab = $state<'project' | 'dimensions' | 'appearance' | 'layout' | 'ai'>('project');")) {
    if (!source.includes(tabType)) throw new Error('SettingsDialog tab state anchor not found');
    source = source.replace(tabType, "let activeTab = $state<'project' | 'dimensions' | 'appearance' | 'layout' | 'ai'>('project');");
  }

  if (!source.includes('function syncTukangKitLayoutMode()')) {
    const anchor = "let activeTab = $state<'project' | 'dimensions' | 'appearance' | 'layout' | 'ai'>('project');";
    const state = [
      "  type TukangKitLayoutMode = 'auto' | 'laptop' | 'android';",
      "  let tukangKitLayoutMode = $state<TukangKitLayoutMode>('auto');",
      "  function syncTukangKitLayoutMode() {",
      "    const narrow = window.innerWidth < 768;",
      "    // Phone-sized screens always use Android layout; a saved laptop preference must not bring back side rails.",
      "    const effective = narrow ? 'android' : (tukangKitLayoutMode === 'android' ? 'android' : 'laptop');",
      "    document.documentElement.dataset.tkLayoutMode = tukangKitLayoutMode;",
      "    document.documentElement.dataset.tkLayoutEffective = effective;",
      "  }",
      "  function setTukangKitLayoutMode(mode: TukangKitLayoutMode) {",
      "    tukangKitLayoutMode = mode;",
      "    try { localStorage.setItem('tukangkit-editor-layout-mode', mode); } catch { /* Keep the current session usable when storage is blocked. */ }",
      "    syncTukangKitLayoutMode();",
      "  }",
      "  onMount(() => {",
      "    try {",
      "      const saved = localStorage.getItem('tukangkit-editor-layout-mode');",
      "      if (saved === 'auto' || saved === 'laptop' || saved === 'android') tukangKitLayoutMode = saved;",
      "    } catch { /* Automatic responsive layout remains the fallback. */ }",
      "    syncTukangKitLayoutMode();",
      "    const update = () => syncTukangKitLayoutMode();",
      "    window.addEventListener('resize', update, { passive: true });",
      "    window.addEventListener('orientationchange', update);",
      "    return () => { window.removeEventListener('resize', update); window.removeEventListener('orientationchange', update); };",
      "  });"
    ].join('\n');
    source = source.replace(anchor, anchor + '\n\n' + state);
  }

  const aiTabComment = '        <!-- AI images call an outside service: off while embedded (docs/embedding-v1.md). -->';
  if (!source.includes('data-tk-layout-tab')) {
    if (!source.includes(aiTabComment)) throw new Error('SettingsDialog layout tab insertion point not found');
    const layoutTab = [
      '        <button',
      '          type="button"',
      '          data-tk-layout-tab',
      "          class=\"px-4 py-2 text-sm font-medium transition-colors relative {activeTab === 'layout' ? 'text-slate-800 dark:text-slate-200' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}\"",
      "          onclick={() => activeTab = 'layout'}",
      '        >',
      '          Tampilan',
      "          {#if activeTab === 'layout'}<div class=\"absolute bottom-0 left-0 right-0 h-0.5 bg-slate-700 dark:bg-slate-300 rounded-t\"></div>{/if}",
      '        </button>'
    ].join('\n');
    source = source.replace(aiTabComment, layoutTab + '\n' + aiTabComment);
  }

  if (!source.includes("{:else if activeTab === 'layout'}")) {
    const aiContentAnchor = source.includes("        {:else if activeTab === 'ai' && !$embedUi.active}")
      ? "        {:else if activeTab === 'ai' && !$embedUi.active}"
      : "        {:else if activeTab === 'ai'}";
    if (!source.includes(aiContentAnchor)) throw new Error('SettingsDialog layout content insertion point not found');
    const layoutContent = [
      "        {:else if activeTab === 'layout'}",
      '          <section class="space-y-4" aria-labelledby="tk-layout-heading">',
      '            <div>',
      '              <h3 id="tk-layout-heading" class="text-sm font-semibold text-gray-800 dark:text-gray-100">Mode tampilan editor</h3>',
      '              <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">Pilih tata letak tanpa mengganti mesin, fitur, atau data proyek.</p>',
      '            </div>',
      '            <div class="grid gap-2">',
      '              <button type="button" data-tk-layout-choice="auto" aria-pressed={tukangKitLayoutMode === \'auto\'} onclick={() => setTukangKitLayoutMode(\'auto\')} class="flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors {tukangKitLayoutMode === \'auto\' ? \'border-blue-500 bg-blue-50 dark:bg-blue-900/20\' : \'border-gray-200 dark:border-gray-600\'}">',
      '                <span><strong class="block text-sm text-gray-800 dark:text-gray-100">Otomatis</strong><small class="text-xs text-gray-500 dark:text-gray-400">Laptop untuk layar besar, Android untuk layar kecil.</small></span>',
      '                <span aria-hidden="true" class="text-blue-600">{tukangKitLayoutMode === \'auto\' ? \'●\' : \'○\'}</span>',
      '              </button>',
      '              <button type="button" data-tk-layout-choice="laptop" aria-pressed={tukangKitLayoutMode === \'laptop\'} onclick={() => setTukangKitLayoutMode(\'laptop\')} class="flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors {tukangKitLayoutMode === \'laptop\' ? \'border-blue-500 bg-blue-50 dark:bg-blue-900/20\' : \'border-gray-200 dark:border-gray-600\'}">',
      '                <span><strong class="block text-sm text-gray-800 dark:text-gray-100">Laptop</strong><small class="text-xs text-gray-500 dark:text-gray-400">Pertahankan tata letak editor layar besar.</small></span>',
      '                <span aria-hidden="true" class="text-blue-600">{tukangKitLayoutMode === \'laptop\' ? \'●\' : \'○\'}</span>',
      '              </button>',
      '              <button type="button" data-tk-layout-choice="android" aria-pressed={tukangKitLayoutMode === \'android\'} onclick={() => setTukangKitLayoutMode(\'android\')} class="flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors {tukangKitLayoutMode === \'android\' ? \'border-blue-500 bg-blue-50 dark:bg-blue-900/20\' : \'border-gray-200 dark:border-gray-600\'}">',
      '                <span><strong class="block text-sm text-gray-800 dark:text-gray-100">Android</strong><small class="text-xs text-gray-500 dark:text-gray-400">Gunakan laci dan kanvas luas pada orientasi potret maupun lanskap.</small></span>',
      '                <span aria-hidden="true" class="text-blue-600">{tukangKitLayoutMode === \'android\' ? \'●\' : \'○\'}</span>',
      '              </button>',
      '            </div>',
      '            <p class="text-xs text-gray-500 dark:text-gray-400">Pilihan tersimpan di perangkat ini. Mode Otomatis adalah pilihan awal yang disarankan. Pada layar HP, mode Laptop dapat membuat panel terasa sempit.</p>',
      '          </section>',
      ''
    ].join('\n');
    source = source.replace(aiContentAnchor, layoutContent + aiContentAnchor);
  }

  return source;
});

// Keep the existing 2D drawer behavior on laptop. On Android it becomes a bottom sheet
// in portrait and a compact side drawer in landscape; selecting a tool still closes it.
patch('src/routes/editor/+page.svelte', (source) => {
  if (!source.includes('data-tk-build-drawer')) {
    const panel = '<div class="h-full max-md:fixed max-md:left-0 max-md:top-12 max-md:bottom-0 max-md:h-auto max-md:z-50 max-md:shadow-2xl max-md:transition-transform max-md:duration-200 {buildPanelOpen ? \'\' : \'max-md:-translate-x-full\'}">';
    if (!source.includes(panel)) throw new Error('2D BuildPanel wrapper anchor not found');
    source = source.replace(panel, '<div data-tk-build-drawer data-open={buildPanelOpen} class="h-full max-md:fixed max-md:left-0 max-md:top-12 max-md:bottom-0 max-md:h-auto max-md:z-50 max-md:shadow-2xl max-md:transition-transform max-md:duration-200 {buildPanelOpen ? \'\' : \'max-md:-translate-x-full\'}">');
  }
  if (!source.includes('data-tk-build-backdrop')) {
    const backdrop = '<div\n            class="md:hidden fixed inset-x-0 top-12 bottom-0 bg-black/40 z-40"';
    if (!source.includes(backdrop)) throw new Error('2D BuildPanel backdrop anchor not found');
    source = source.replace(backdrop, '<div\n            data-tk-build-backdrop\n            class="md:hidden fixed inset-x-0 top-12 bottom-0 bg-black/40 z-40"');
  }
  if (!source.includes('data-tk-tools-toggle')) {
    const fab = '<button\n      class="md:hidden fixed bottom-4 left-4 w-12 h-12 rounded-full bg-blue-600 text-white shadow-lg active:bg-blue-700 transition-colors z-40 flex items-center justify-center"';
    if (!source.includes(fab)) throw new Error('2D Tools button anchor not found');
    source = source.replace(fab, '<button\n      data-tk-tools-toggle\n      class="md:hidden fixed bottom-4 left-4 w-12 h-12 rounded-full bg-blue-600 text-white shadow-lg active:bg-blue-700 transition-colors z-40 flex items-center justify-center"');
  }
  return source;
});

// 3D controls keep their original actions, but are grouped into one collapsible Android drawer.
patch('src/lib/components/viewer3d/ThreeViewer.svelte', (source) => {
  if (!source.includes('let tk3dToolsOpen = $state(false);')) {
    const anchor = '  let walkthroughMode = $state(false);';
    if (!source.includes(anchor)) throw new Error('3D toolbar state insertion point not found');
    source = source.replace(anchor, anchor + '\n  let tk3dToolsOpen = $state(false);');
  }
  if (!source.includes('data-tk-3d-tools-toggle')) {
    const toolbar = '<div class="tk-walkthrough-toolbar absolute top-4 right-4 z-50 flex gap-1.5">';
    if (!source.includes(toolbar)) throw new Error('3D toolbar wrapper anchor not found after Walkthrough patch');
    const replacement = [
      '<div class="tk-3d-tools-drawer absolute top-4 right-4 z-50" data-open={tk3dToolsOpen}>',
      '    <button type="button" data-tk-3d-tools-toggle aria-expanded={tk3dToolsOpen} onclick={() => tk3dToolsOpen = !tk3dToolsOpen} class="tk-3d-tools-toggle items-center gap-2 rounded-lg bg-black/80 px-3 py-2 text-sm font-medium text-white shadow-lg">',
      '      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
      '      Tools 3D',
      '    </button>',
      '    <div class="tk-walkthrough-toolbar tk-3d-tools-content flex gap-1.5">'
    ].join('\n');
    source = source.replace(toolbar, replacement);
  }
  const close = '</div><!-- end 3D toolbar row -->';
  if (source.includes('data-tk-3d-tools-toggle') && !source.includes('</div></div><!-- end 3D toolbar row -->')) {
    if (!source.includes(close)) throw new Error('3D toolbar closing anchor not found');
    source = source.replace(close, '</div></div><!-- end 3D toolbar row -->');
  }
  return source;
});

// Set the responsive layout before first paint; SettingsDialog may not be mounted when the editor opens.
patch('src/app.html', (source) => {
  if (source.includes('TUKANGKIT_LAYOUT_BOOTSTRAP')) return source;
  const anchor = '\t\t%sveltekit.head%';
  if (!source.includes(anchor)) throw new Error('app.html head insertion point not found');
  const bootstrap = [
    '\t\t<!-- TUKANGKIT_LAYOUT_BOOTSTRAP -->',
    '\t\t<script>',
    '\t\t\t(function () {',
    '\t\t\t\tfunction apply() {',
    '\t\t\t\t\tvar mode = "auto";',
    '\t\t\t\t\ttry { var saved = localStorage.getItem("tukangkit-editor-layout-mode"); if (saved === "android" || saved === "laptop" || saved === "auto") mode = saved; } catch (e) {}',
    '\t\t\t\t\tvar narrow = window.innerWidth < 768;',
    '					var effective = narrow ? "android" : (mode === "android" ? "android" : "laptop");',
    '\t\t\t\t\tdocument.documentElement.dataset.tkLayoutMode = mode;',
    '\t\t\t\t\tdocument.documentElement.dataset.tkLayoutEffective = effective;',
    '\t\t\t\t}',
    '\t\t\t\tapply();',
    '\t\t\t\twindow.addEventListener("resize", apply, { passive: true });',
    '\t\t\t\twindow.addEventListener("orientationchange", apply);',
    '\t\t\t})();',
    '\t\t</script>'
  ].join('\n');
  return source.replace(anchor, bootstrap + '\n' + anchor);
});

// Add a compact, reversible properties-panel toggle. Selection stays active while the controls are collapsed.
patch('src/lib/components/sidebar/PropertiesPanel.svelte', (source) => {
  if (!source.includes('let tkPropertiesOpen = $state(true);')) {
    const stateAnchor = "  let { is3D = false }: { is3D?: boolean } = $props();";
    if (!source.includes(stateAnchor)) throw new Error('PropertiesPanel state anchor not found');
    source = source.replace(stateAnchor, stateAnchor + "\n  let tkPropertiesOpen = $state(true);\n  $effect(() => { if (selId || selRoomId) tkPropertiesOpen = true; });");
  }
  const panelStart = '<div data-plan-properties class="';
  if (!source.includes('data-tk-properties-toggle')) {
    const marker = '  <!-- Look (stores/viewOnly.ts): the details can be read, not changed. One fieldset turns every control off. -->';
    if (!source.includes(marker)) throw new Error('PropertiesPanel toggle insertion point not found');
    const toggle = [
      '  <div class="sticky top-0 z-10 -mx-1 mb-2 flex items-center justify-between gap-2 rounded-lg bg-white/95 px-2 py-1 shadow-sm dark:bg-slate-900/95" data-tk-properties-header>',
      '    <span class="text-xs font-semibold text-gray-600 dark:text-gray-200">Pengaturan objek</span>',
      '    <button type="button" data-tk-properties-toggle aria-expanded={tkPropertiesOpen} onclick={() => tkPropertiesOpen = !tkPropertiesOpen} class="rounded-md border border-gray-300 px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-100 dark:hover:bg-slate-700">{tkPropertiesOpen ? "Tutup" : "Buka pengaturan"}</button>',
      '  </div>'
    ].join('\n');
    source = source.replace(marker, toggle + '\n' + marker);
  }
  const fieldset = '<fieldset disabled={$viewOnly} class="m-0 min-w-0 border-0 p-0">';
  if (!source.includes('class:hidden={!tkPropertiesOpen}')) {
    if (!source.includes(fieldset)) throw new Error('PropertiesPanel fieldset anchor not found');
    source = source.replace(fieldset, '<fieldset disabled={$viewOnly} class="m-0 min-w-0 border-0 p-0" class:hidden={!tkPropertiesOpen}>');
  }
  return source;
});

// CSS is isolated behind an explicit effective-layout attribute. Laptop CSS remains untouched.
patch('src/app.css', (source) => {
  const marker = '/* TUKANGKIT_ANDROID_LAYOUT_V2 */';
  if (source.includes(marker)) return source;
  const css = [
    '',
    marker,
    'html, body, #svelte { min-height: 0; }',
    'html[data-tk-layout-effective="android"] [data-tk-build-backdrop] { display: block !important; position: fixed !important; inset: 3rem 0 0 !important; }',
    'html[data-tk-layout-effective="android"] [data-tk-build-drawer] { position: fixed !important; inset: auto 0 0 !important; width: 100vw !important; max-width: 100vw !important; height: min(58dvh, 560px) !important; max-height: 82dvh !important; z-index: 60 !important; transform: translateY(105%) !important; transition: transform 220ms ease !important; overflow: hidden !important; border-radius: 18px 18px 0 0; box-shadow: 0 -12px 36px rgba(0,0,0,.22); }',
    'html[data-tk-layout-effective="android"] [data-tk-build-drawer][data-open="true"] { transform: translateY(0) !important; }',
    'html[data-tk-layout-effective="android"] [data-tk-build-drawer] > div { width: 100% !important; height: 100% !important; border-radius: 18px 18px 0 0; border-top: 1px solid #cbd5e1; }',
    'html[data-tk-layout-effective="android"] [data-tk-build-drawer] > div > div:last-child { min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding-bottom: max(12px, env(safe-area-inset-bottom)); }',
    'html[data-tk-layout-effective="android"] [data-plan-properties] { position: fixed !important; left: 0 !important; right: 0 !important; top: auto !important; bottom: 0 !important; width: 100vw !important; max-width: 100vw !important; max-height: min(40dvh, 360px) !important; z-index: 55 !important; border-radius: 16px 16px 0 0; padding-bottom: max(12px, env(safe-area-inset-bottom)); overscroll-behavior: contain; }',
    'html[data-tk-layout-effective="android"] [data-properties-empty] { display: none !important; }',
    'html[data-tk-layout-effective="android"] [data-tk-tools-toggle] { display: flex !important; bottom: max(12px, env(safe-area-inset-bottom)) !important; left: max(12px, env(safe-area-inset-left)) !important; }',
    'html[data-tk-layout-effective="android"] .tk-3d-tools-drawer { position: absolute !important; top: max(8px, env(safe-area-inset-top)) !important; right: max(8px, env(safe-area-inset-right)) !important; display: flex; flex-direction: column; align-items: flex-end; gap: 6px; max-width: calc(100vw - 16px); }',
    'html[data-tk-layout-effective="android"] .tk-3d-tools-toggle { display: inline-flex !important; min-height: 42px; }',
    'html[data-tk-layout-effective="android"] .tk-3d-tools-content { display: none !important; width: min(15rem, calc(100vw - 16px)); max-height: 68dvh; overflow-y: auto; overscroll-behavior: contain; padding: 8px; border-radius: 12px; background: rgba(10,16,22,.88); backdrop-filter: blur(10px); box-shadow: 0 8px 28px rgba(0,0,0,.3); }',
    'html[data-tk-layout-effective="android"] .tk-3d-tools-drawer[data-open="true"] .tk-3d-tools-content { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }',
    'html[data-tk-layout-effective="android"] .tk-3d-tools-content > button { min-width: 0; min-height: 42px; justify-content: center; }',
    '@media (orientation: landscape) and (max-height: 700px) {',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] { inset: 0 auto 0 0 !important; width: min(42vw, 360px) !important; height: 100dvh !important; max-height: 100dvh !important; transform: translateX(-105%) !important; border-radius: 0 16px 16px 0; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer][data-open="true"] { transform: translateX(0) !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] > div { border-radius: 0 16px 16px 0; }',
    '  html[data-tk-layout-effective="android"] .tk-3d-tools-content { max-height: 78dvh; }',
    '}',
    'html[data-tk-layout-effective="laptop"] [data-tk-build-backdrop] { display: none !important; }',
    'html[data-tk-layout-effective="laptop"] [data-tk-build-drawer] { position: relative !important; inset: auto !important; width: 256px !important; height: 100% !important; max-height: none !important; transform: none !important; transition: none !important; z-index: auto !important; border-radius: 0 !important; box-shadow: none !important; }',
    'html[data-tk-layout-effective="laptop"] [data-plan-properties] { position: relative !important; inset: auto !important; max-height: none !important; border-radius: 0 !important; box-shadow: none !important; }',
    'html[data-tk-layout-effective="laptop"] .tk-3d-tools-toggle { display: none !important; }',
    'html[data-tk-layout-effective="laptop"] .tk-3d-tools-content { display: flex !important; }',
    '@media (prefers-reduced-motion: reduce) { html[data-tk-layout-effective="android"] [data-tk-build-drawer] { transition: none !important; } }',
    ''
  ].join('\n');
  const v2 = [
    '',
    marker,
    '/* Android: one bottom drawer in portrait AND landscape; never consume a permanent side rail. */',
    '@media (max-width: 767px) {',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] { inset: auto 0 0 !important; width: 100vw !important; max-width: 100vw !important; height: min(58dvh, 520px) !important; max-height: 78dvh !important; transform: translateY(105%) !important; border-radius: 18px 18px 0 0 !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer][data-open="true"] { transform: translateY(0) !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] > div { border-radius: 18px 18px 0 0 !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-backdrop] { inset: 3rem 0 0 !important; }',
    '  html[data-tk-layout-effective="android"] [data-plan-properties] { position: fixed !important; left: 8px !important; right: 8px !important; top: max(56px, calc(env(safe-area-inset-top) + 48px)) !important; bottom: auto !important; width: auto !important; max-width: none !important; max-height: min(27dvh, 220px) !important; overflow-y: auto !important; z-index: 70 !important; padding: 8px 10px !important; border: 1px solid rgba(100,116,139,.45) !important; border-radius: 12px !important; box-shadow: 0 6px 22px rgba(0,0,0,.18) !important; }',
    '  html[data-tk-layout-effective="android"] [data-plan-properties] h3 { margin-bottom: 6px !important; }',
    '  html[data-tk-layout-effective="android"] [data-plan-properties] .space-y-3 { gap: 6px !important; }',
    '  html[data-tk-layout-effective="android"] .tk-3d-tools-drawer { top: auto !important; right: 50% !important; bottom: max(10px, env(safe-area-inset-bottom)) !important; transform: translateX(50%) !important; align-items: center !important; width: calc(100vw - 20px) !important; max-width: 520px !important; }',
    '  html[data-tk-layout-effective="android"] .tk-3d-tools-toggle { min-height: 42px !important; }',
    '  html[data-tk-layout-effective="android"] .tk-3d-tools-content { width: 100% !important; max-height: min(48dvh, 360px) !important; }',
    '  html[data-tk-layout-effective="android"] .tk-3d-tools-drawer[data-open="true"] .tk-3d-tools-content { display: grid !important; grid-template-columns: repeat(4, minmax(0, 1fr)) !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-tools-toggle] { bottom: max(10px, env(safe-area-inset-bottom)) !important; left: 50% !important; transform: translateX(-50%) !important; }',
    '}',
    '/* Laptop layout intentionally remains the original desktop arrangement. */',
    ''
  ].join('\n');
  return source + css + v2;
});

console.log('Applied TukangKit responsive editor layout: Laptop preserved; Android uses collapsible 2D and 3D tool drawers.');
