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
      "  type TukangKitLayoutMode = 'android' | 'laptop';",
      "  let tukangKitLayoutMode = $state<TukangKitLayoutMode>('android');",
      "  function syncTukangKitLayoutMode() {",
      "",
      "",
      "    const effective = tukangKitLayoutMode;",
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
      "      if (saved === 'laptop' || saved === 'android') tukangKitLayoutMode = saved;",
      "    } catch { /* Automatic responsive layout remains the fallback. */ }",
      "    syncTukangKitLayoutMode();",
      "",
      "",
      "",
      "    return () => {};",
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
      '              <button type="button" data-tk-layout-choice="android" aria-pressed={tukangKitLayoutMode === \'android\'} onclick={() => setTukangKitLayoutMode(\'android\')} class="flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors {tukangKitLayoutMode === \'android\' ? \'border-blue-500 bg-blue-50 dark:bg-blue-900/20\' : \'border-gray-200 dark:border-gray-600\'}">',
      '                <span><strong class="block text-sm text-gray-800 dark:text-gray-100">HP</strong><small class="text-xs text-gray-500 dark:text-gray-400">Gunakan laci dan kanvas luas pada orientasi potret maupun lanskap.</small></span>',
      '                <span aria-hidden="true" class="text-blue-600">{tukangKitLayoutMode === \'android\' ? \'●\' : \'○\'}</span>',
      '              </button>',
      '              <button type="button" data-tk-layout-choice="laptop" aria-pressed={tukangKitLayoutMode === \'laptop\'} onclick={() => setTukangKitLayoutMode(\'laptop\')} class="flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors {tukangKitLayoutMode === \'laptop\' ? \'border-blue-500 bg-blue-50 dark:bg-blue-900/20\' : \'border-gray-200 dark:border-gray-600\'}">',
      '                <span><strong class="block text-sm text-gray-800 dark:text-gray-100">Laptop</strong><small class="text-xs text-gray-500 dark:text-gray-400">Pertahankan tata letak editor layar besar.</small></span>',
      '                <span aria-hidden="true" class="text-blue-600">{tukangKitLayoutMode === \'laptop\' ? \'●\' : \'○\'}</span>',
      '              </button>',
      '            </div>',
      '            <p class="text-xs text-gray-500 dark:text-gray-400">Pilihan tersimpan di perangkat ini. Pilih mode HP atau Laptop sesuai perangkat yang sedang digunakan.</p>',
      '          </section>',
      ''
    ].join('\n');
    source = source.replace(aiContentAnchor, layoutContent + aiContentAnchor);
  }

  return source;
});

// Keep the existing 2D drawer behavior on laptop. On Android it becomes the reference-style
// bottom sheet in both orientations; selecting a tool still closes it.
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
    source = source.replace(fab, '<button\n      data-tk-tools-toggle data-tk-2d-tools-toggle\n      class="md:hidden fixed bottom-4 left-4 w-12 h-12 rounded-full bg-blue-600 text-white shadow-lg active:bg-blue-700 transition-colors z-40 flex items-center justify-center"');
  }
  if (!source.includes('data-tk-2d-tools-toggle')) throw new Error('2D-only tools launcher marker was not installed');
  return source;
});

// Full Mode 3D is intentionally isolated; this pass only adjusts the 2D portrait drawer.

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
    '\t\t\t\t\tvar mode = "android";',
    '\t\t\t\t\ttry { var saved = localStorage.getItem("tukangkit-editor-layout-mode"); if (saved === "android" || saved === "laptop") mode = saved; } catch (e) {}',

    '\t\t\t\t\tvar effective = mode;',
    '\t\t\t\t\tdocument.documentElement.dataset.tkLayoutMode = mode;',
    '\t\t\t\t\tdocument.documentElement.dataset.tkLayoutEffective = effective;',
    '\t\t\t\t}',
    '\t\t\t\tapply();',


    '\t\t\t})();',
    '\t\t</script>'
  ].join('\n');
  return source.replace(anchor, bootstrap + '\n' + anchor);
});

// Keep host navigation inside the editor's own top bar; Settings remains in the native More menu.
patch('src/lib/components/toolbar/TopBar.svelte', (source) => {
  if (!source.includes('data-tk-host-back')) {
    const anchor = '  </a>\n\n  <div class="h-5 w-px bg-white/20 max-xl:hidden"></div>{/if}';
    if (!source.includes(anchor)) throw new Error('TopBar embedded navigation anchor not found');
    const replacement = [
      '  </a>',
      '{:else}',
      '  <button type="button" data-tk-host-back aria-label="Kembali ke Alat" title="Kembali ke Alat" onclick={() => window.parent.document.querySelector("nav button[data-t=alat]")?.click()} class="flex shrink-0 items-center gap-1 text-white/80 hover:text-white text-sm transition-colors px-1.5 py-1 rounded hover:bg-white/10">',
      '    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
      '    <span class="hidden sm:inline">Kembali</span>',
      '  </button>',
      '  <div class="h-5 w-px bg-white/20 max-xl:hidden"></div>{/if}'
    ].join('\n');
    source = source.replace(anchor, replacement);
  }
  return source;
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

// Make floor elevation discoverable and explain the vertical direction in plain Indonesian.
patch('src/lib/components/toolbar/FloorHeights.svelte', (source) => {
  const marker = 'TUKANGKIT_FLOOR_ELEVATION_GUIDANCE_V1';
  if (source.includes(marker)) return source;
  const section = '<section aria-label={$t(\'floors.title\')} class="space-y-3 border-t border-gray-200 dark:border-gray-700 pt-4">';
  if (!source.includes(section)) throw new Error('FloorHeights section anchor not found');
  source = source.replace(section, section + '\n  <!-- ' + marker + ' -->\n  <p class="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs leading-relaxed text-blue-900 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-100"><strong>Posisi lantai dari permukaan tanah (cm).</strong> Isi 0 untuk sejajar tanah, angka positif untuk menaikkan lantai (contoh 300 = 3 meter), dan angka negatif hanya untuk lantai basement.</p>');
  const label = '{$t(\'floors.elevation\')}';
  if (!source.includes(label)) throw new Error('Floor elevation label anchor not found');
  source = source.replace(label, 'Ketinggian permukaan lantai dari tanah (cm)');
  const input = '<input type="number" step="any" value={elevation} aria-describedby="floor-level-help-{index}"';
  if (!source.includes(input)) throw new Error('Floor elevation input anchor not found');
  source = source.replace(input, '<input data-tk-floor-elevation type="number" step="10" inputmode="decimal" title="0 = permukaan tanah; angka positif = naik; angka negatif = basement" value={elevation} aria-describedby="floor-level-help-{index}"');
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
    'html[data-tk-layout-effective="android"] [data-tk-2d-tools-toggle] { display: flex !important; bottom: max(12px, env(safe-area-inset-bottom)) !important; left: 50% !important; transform: translateX(-50%) !important; }',
    'html[data-tk-layout-effective="android"] .tk-3d-tools-drawer { position: fixed !important; top: auto !important; right: auto !important; bottom: max(12px, env(safe-area-inset-bottom)) !important; left: 50% !important; transform: translateX(-50%) !important; z-index: 80 !important; display: flex; flex-direction: column-reverse; align-items: flex-start; gap: 6px; max-width: calc(100vw - 16px); }',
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
    '  html[data-tk-layout-effective="android"] [data-plan-properties] { position: fixed !important; left: 8px !important; right: 8px !important; top: auto !important; bottom: 8px !important; width: auto !important; max-width: none !important; max-height: min(38dvh, 300px) !important; overflow-y: auto !important; z-index: 70 !important; padding: 8px 10px !important; border: 1px solid rgba(100,116,139,.45) !important; border-radius: 12px !important; box-shadow: 0 6px 22px rgba(0,0,0,.18) !important; }',
    '  html[data-tk-layout-effective="android"] [data-plan-properties] h3 { margin-bottom: 6px !important; }',
    '  html[data-tk-layout-effective="android"] [data-plan-properties] .space-y-3 { gap: 6px !important; }',
    '  html[data-tk-layout-effective="android"] .tk-3d-tools-drawer { top: auto !important; right: auto !important; bottom: max(12px, env(safe-area-inset-bottom)) !important; left: 50% !important; transform: translateX(-50%) !important; flex-direction: column-reverse !important; align-items: flex-start !important; width: auto !important; max-width: calc(100vw - 16px) !important; }',
    '  html[data-tk-layout-effective="android"] .tk-3d-tools-toggle { min-height: 42px !important; }',
    '  html[data-tk-layout-effective="android"] .tk-3d-tools-content { width: min(15rem, calc(100vw - 16px)) !important; max-height: min(58dvh, 420px) !important; }',
    '  html[data-tk-layout-effective="android"] .tk-3d-tools-drawer[data-open="true"] .tk-3d-tools-content { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-2d-tools-toggle] { bottom: max(12px, env(safe-area-inset-bottom)) !important; left: 50% !important; transform: translateX(-50%) !important; }',
    '}',
    '/* Laptop layout intentionally remains the original desktop arrangement. */',
    ''
  ].join('\n');
  return source + css + v2;
});



// Preserve the original draggable icon-position handle as a separate control.
patch('src/app.css', (source) => {
  if (source.includes('TUKANGKIT_TOOLS_DRAG_HANDLE_CSS')) return source;
  return source + [
    '',
    '/* TUKANGKIT_TOOLS_DRAG_HANDLE_CSS */',
    'html[data-tk-layout-effective="android"] [data-tk-2d-tools-toggle] { bottom: var(--tk-tools-bottom, max(12px, env(safe-area-inset-bottom))) !important; }',
    'html[data-tk-layout-effective="android"] .tk-3d-tools-drawer { bottom: var(--tk-tools-bottom, max(12px, env(safe-area-inset-bottom))) !important; }',
    'html[data-tk-layout-effective="android"] .tk-tools-height-handle { display: none !important; }',
    '',
    'html[data-tk-layout-effective="laptop"] .tk-tools-height-handle { display: none !important; }',
    ''
  ].join('\n');
});

// Add a second, independent handle inside each open tools panel.
// Keep the existing icon-position handle untouched.
patch('src/app.css', (source) => {
  const marker = '/* TUKANGKIT_TOOLS_PANEL_RESIZE_V2 */';
  if (source.includes(marker)) return source;
  return source + [
    '',
    marker,
    '@media (max-width: 767px) {',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] { height: var(--tk-2d-drawer-height, min(58dvh, 520px)) !important; }',
    '  html[data-tk-layout-effective="android"] .tk-3d-tools-content { max-height: var(--tk-3d-drawer-height, min(58dvh, 420px)) !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] { position: fixed !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] > .tk-tools-panel-resize-handle { position: absolute !important; top: 0 !important; left: 0 !important; right: 0 !important; }',
    '  html[data-tk-layout-effective="android"] .tk-3d-tools-content > .tk-tools-panel-resize-handle { position: sticky !important; top: 0 !important; }',
    '  html[data-tk-layout-effective="android"] .tk-tools-panel-resize-handle { display: flex; align-items: center; justify-content: center; height: 22px; min-height: 22px; width: 100%; z-index: 12; background: rgba(30,41,59,.92); color: white; border-radius: 10px 10px 0 0; touch-action: none; user-select: none; -webkit-user-select: none; cursor: ns-resize; }',
    '  html[data-tk-layout-effective="android"] .tk-tools-panel-resize-handle::after { content: ""; width: 38px; height: 4px; border-radius: 99px; background: currentColor; opacity: .9; box-shadow: 0 -5px 0 -1px currentColor, 0 5px 0 -1px currentColor; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] > div:not(.tk-tools-panel-resize-handle):not(.tk-tools-panel-move-handle) { padding-top: 22px !important; }',
    '  html[data-tk-layout-effective="laptop"] .tk-tools-panel-resize-handle { display: none !important; }',
    '}',
    ''
  ].join('\n');
});

patch('src/app.html', (source) => {
  if (source.includes('TUKANGKIT_TOOLS_DRAG_HANDLE')) return source;
  const anchor = '\t\t%sveltekit.head%';
  if (!source.includes(anchor)) throw new Error('app.html icon-position handle insertion point not found');
  const script = [
    '\t\t<!-- TUKANGKIT_TOOLS_DRAG_HANDLE -->',
    '\t\t<script>',
    '\t\t(function () {',
    '\t\t  var key = "tukangkit-tools-bottom-offset";',
    '\t\t  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }',
    '\t\t  function applySaved() {',
    '\t\t    var value = 12;',
    '\t\t    try { var saved = Number(localStorage.getItem(key)); if (Number.isFinite(saved) && saved >= 8) value = saved; } catch (e) {}',
    '\t\t    document.documentElement.style.setProperty("--tk-tools-bottom", value + "px");',
    '\t\t  }',
    '\t\t  function install(selector) {',
    '\t\t    var target = document.querySelector(selector);',
    '\t\t    if (!target || document.querySelector("[data-tk-tools-height-handle]")) return;',
    '\t\t    var handle = document.createElement("div");',
    '\t\t    handle.className = "tk-tools-height-handle";',
    '\t\t    handle.dataset.tkToolsHeightHandle = "shared";',
    '\t\t    handle.setAttribute("role", "slider");',
    '\t\t    handle.setAttribute("aria-label", "Geser untuk mengatur posisi tombol Tools");',
    '\t\t    handle.setAttribute("aria-orientation", "vertical");',
    '\t\t    handle.setAttribute("tabindex", "0");',
    '\t\t    handle.title = "Tarik naik atau turun untuk mengatur posisi Tools";',
    '\t\t    document.body.appendChild(handle);',
    '\t\t    var dragging = false;',
    '\t\t    handle.addEventListener("pointerdown", function (event) {',
    '\t\t      if (document.documentElement.dataset.tkLayoutEffective !== "android") return;',
    '\t\t      dragging = true; handle.setPointerCapture(event.pointerId); event.preventDefault(); event.stopPropagation();',
    '\t\t    });',
    '\t\t    handle.addEventListener("pointermove", function (event) {',
    '\t\t      if (!dragging) return;',
    '\t\t      var offset = clamp(window.innerHeight - event.clientY - 66, 8, Math.max(8, window.innerHeight - 110));',
    '\t\t      document.documentElement.style.setProperty("--tk-tools-bottom", offset + "px");',
    '\t\t      handle.setAttribute("aria-valuenow", String(Math.round(offset)));',
    '\t\t      event.preventDefault(); event.stopPropagation();',
    '\t\t    });',
    '\t\t    function finish() {',
    '\t\t      if (!dragging) return; dragging = false;',
    '\t\t      var current = getComputedStyle(document.documentElement).getPropertyValue("--tk-tools-bottom").trim();',
    '\t\t      try { localStorage.setItem(key, String(parseFloat(current) || 12)); } catch (e) {}',
    '\t\t    }',
    '\t\t    handle.addEventListener("pointerup", finish);',
    '\t\t    handle.addEventListener("pointercancel", finish);',
    '\t\t    handle.addEventListener("keydown", function (event) {',
    '\t\t      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;',
    '\t\t      var current = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--tk-tools-bottom")) || 12;',
    '\t\t      var next = clamp(current + (event.key === "ArrowUp" ? 12 : -12), 8, Math.max(8, window.innerHeight - 110));',
    '\t\t      document.documentElement.style.setProperty("--tk-tools-bottom", next + "px");',
    '\t\t      try { localStorage.setItem(key, String(next)); } catch (e) {}',
    '\t\t      event.preventDefault();',
    '\t\t    });',
    '\t\t  }',
    '\t\t  function scan() {',
    '\t\t    if (document.documentElement.dataset.tkLayoutEffective !== "android") return;',
    '\t\t    install("[data-tk-2d-tools-toggle]");',
    '\t\t  }',
    '\t\t  applySaved();',
    '\t\t  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scan); else scan();',
    '\t\t  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-tk-layout-effective"] });',
    '\t\t})();',
    '\t\t</script>'
  ].join('\n');
  return source.replace(anchor, script + '\n' + anchor);
});

patch('src/app.html', (source) => {
  const marker = 'TUKANGKIT_TOOLS_PANEL_RESIZE_V2';
  if (source.includes(marker)) return source;
  const anchor = '\t\t%sveltekit.head%';
  if (!source.includes(anchor)) throw new Error('app.html panel-resize insertion point not found');
  const script = [
    '\t\t<!-- TUKANGKIT_TOOLS_PANEL_RESIZE_V2 -->',
    '\t\t<script>',
    '\t\t(function () {',
    '\t\t  var keys = { twoD: "tukangkit-tools-panel-height-2d", threeD: "tukangkit-tools-panel-height-3d" };',
    '\t\t  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }',
    '\t\t  function mobile() { return document.documentElement.dataset.tkLayoutEffective === "android" && window.matchMedia("(max-width: 767px)").matches; }',
    '\t\t  function saved(key, fallback, max) { try { var n = Number(localStorage.getItem(key)); if (Number.isFinite(n) && n > 0) return clamp(n, 140, max); } catch (e) {} return fallback; }',
    '\t\t  function install(target, kind) {',
    '\t\t    if (!target || target.querySelector(":scope > .tk-tools-panel-resize-handle")) return;',
    '\t\t    var is2d = kind === "2d";',
    '\t\t    var key = is2d ? keys.twoD : keys.threeD;',
    '\t\t    var max = Math.floor(window.innerHeight * (is2d ? .78 : .78));',
    '\t\t    var fallback = Math.min(window.innerHeight * .58, is2d ? 520 : 420);',
    '\t\t    var height = saved(key, fallback, max);',
    '\t\t    target.style.setProperty(is2d ? "--tk-2d-drawer-height" : "--tk-3d-drawer-height", height + "px");',
    '\t\t    var handle = document.createElement("div");',
    '\t\t    handle.className = "tk-tools-panel-resize-handle";',
    '\t\t    handle.dataset.panel = kind;',
    '\t\t    handle.setAttribute("role", "slider");',
    '\t\t    handle.setAttribute("aria-label", "Tarik untuk mengatur tinggi panel Tools");',
    '\t\t    handle.setAttribute("aria-orientation", "vertical");',
    '\t\t    handle.setAttribute("aria-valuemin", "140");',
    '\t\t    handle.setAttribute("aria-valuemax", String(max));',
    '\t\t    handle.setAttribute("aria-valuenow", String(Math.round(height)));',
    '\t\t    handle.setAttribute("tabindex", "0");',
    '\t\t    handle.title = "Tarik ke atas untuk memperbesar panel, ke bawah untuk memperkecil";',
    '\t\t    if (is2d) target.insertBefore(handle, target.firstChild); else target.insertBefore(handle, target.firstChild);',
    '\t\t    var startY = 0, startHeight = height, dragging = false;',
    '\t\t    function setHeight(next, persist) {',
    '\t\t      height = clamp(next, 140, Math.max(140, window.innerHeight * .78));',
    '\t\t      target.style.setProperty(is2d ? "--tk-2d-drawer-height" : "--tk-3d-drawer-height", Math.round(height) + "px");',
    '\t\t      handle.setAttribute("aria-valuenow", String(Math.round(height)));',
    '\t\t      if (persist) { try { localStorage.setItem(key, String(Math.round(height))); } catch (e) {} }',
    '\t\t    }',
    '\t\t    handle.addEventListener("pointerdown", function (event) {',
    '\t\t      if (!mobile()) return;',
    '\t\t      dragging = true; startY = event.clientY; startHeight = height;',
    '\t\t      try { handle.setPointerCapture(event.pointerId); } catch (e) {}',
    '\t\t      event.preventDefault(); event.stopPropagation();',
    '\t\t    });',
    '\t\t    handle.addEventListener("pointermove", function (event) {',
    '\t\t      if (!dragging) return;',
    '\t\t      setHeight(startHeight + startY - event.clientY, false);',
    '\t\t      event.preventDefault(); event.stopPropagation();',
    '\t\t    });',
    '\t\t    function finish() { if (!dragging) return; dragging = false; setHeight(height, true); }',
    '\t\t    handle.addEventListener("pointerup", finish);',
    '\t\t    handle.addEventListener("pointercancel", finish);',
    '\t\t    handle.addEventListener("keydown", function (event) {',
    '\t\t      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;',
    '\t\t      setHeight(height + (event.key === "ArrowUp" ? 24 : -24), true); event.preventDefault();',
    '\t\t    });',
    '\t\t  }',
    '\t\t  function scan() {',
    '\t\t    if (!mobile()) return;',
    '\t\t    install(document.querySelector("[data-tk-build-drawer]"), "2d");',
    '\t\t    install(document.querySelector(".tk-3d-tools-content"), "3d");',
    '\t\t  }',
    '\t\t  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scan); else scan();',
    '\t\t  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-tk-layout-effective"] });',
    '\t\t  window.addEventListener("resize", scan);',
    '\t\t})();',
    '\t\t</script>'
  ].join('\n');
  return source.replace(anchor, script + '\n' + anchor);
});;





// TUKANGKIT_ANDROID_2D_PANEL_MOVE_V1
// A separate move grip changes only the 2D drawer's vertical offset.
// The existing top resize grip and the 2D launcher button remain independent.
patch('src/app.html', (source) => {
  const marker = 'TUKANGKIT_ANDROID_2D_PANEL_MOVE_V1';
  if (source.includes(marker)) return source;
  const anchor = '\t\t%sveltekit.head%';
  if (!source.includes(anchor)) throw new Error('2D panel move script insertion point not found');
  const script = [
    '\t\t<!-- TUKANGKIT_ANDROID_2D_PANEL_MOVE_V1 -->',
    '\t\t<script>',
    '\t\t(function () {',
    '\t\t  var key = "tukangkit-2d-panel-bottom-offset";',
    '\t\t  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }',
    '\t\t  function install() {',
    '\t\t    if (document.documentElement.dataset.tkLayoutEffective !== "android") return;',
    '\t\t    var panel = document.querySelector("[data-tk-build-drawer]");',
    '\t\t    if (!panel || panel.querySelector(":scope > .tk-tools-panel-move-handle")) return;',
    '\t\t    var move = document.createElement("div");',
    '\t\t    move.className = "tk-tools-panel-move-handle";',
    '\t\t    move.textContent = "GESER PANEL";',
    '\t\t    move.setAttribute("role", "slider");',
    '\t\t    move.setAttribute("aria-label", "Geser panel 2D ke atas atau bawah");',
    '\t\t    move.setAttribute("aria-orientation", "vertical");',
    '\t\t    move.setAttribute("tabindex", "0");',
    '\t\t    move.title = "Tarik untuk menggeser posisi panel ke atas atau bawah";',
    '\t\t    panel.insertBefore(move, panel.firstChild);',
    '\t\t    var offset = 0, startY = 0, startOffset = 0, dragging = false;',
    '\t\t    offset = 0; try { localStorage.removeItem(key); } catch (e) {}',
    '\t\t    function limit() { return Math.max(0, window.innerHeight - panel.getBoundingClientRect().height); }',
    '\t\t    function apply(save) {',
    '\t\t      offset = clamp(offset, 0, limit());',
    '\t\t      panel.style.setProperty("--tk-2d-panel-bottom-offset", Math.round(offset) + "px");',
    '\t\t      move.setAttribute("aria-valuenow", String(Math.round(offset)));',
    '\t\t      if (save) { try { localStorage.setItem(key, String(Math.round(offset))); } catch (e) {} }',
    '\t\t    }',
    '\t\t    apply(false);',
    '\t\t    move.addEventListener("pointerdown", function (e) {',
    '\t\t      if (document.documentElement.dataset.tkLayoutEffective !== "android") return;',
    '\t\t      dragging = true; startY = e.clientY; startOffset = offset;',
    '\t\t      try { move.setPointerCapture(e.pointerId); } catch (err) {}',
    '\t\t      e.preventDefault(); e.stopPropagation();',
    '\t\t    });',
    '\t\t    move.addEventListener("pointermove", function (e) {',
    '\t\t      if (!dragging) return;',
    '\t\t      offset = startOffset + startY - e.clientY; apply(false);',
    '\t\t      e.preventDefault(); e.stopPropagation();',
    '\t\t    });',
    '\t\t    function finish() { if (!dragging) return; dragging = false; apply(true); }',
    '\t\t    move.addEventListener("pointerup", finish);',
    '\t\t    move.addEventListener("pointercancel", finish);',
    '\t\t    move.addEventListener("keydown", function (e) {',
    '\t\t      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;',
    '\t\t      offset += e.key === "ArrowUp" ? 20 : -20; apply(true); e.preventDefault();',
    '\t\t    });',
    '\t\t    window.addEventListener("resize", function () { apply(false); });',
    '\t\t  }',
    '\t\t  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install); else install();',
    '\t\t  new MutationObserver(install).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-tk-layout-effective"] });',
    '\t\t})();',
    '\t\t</script>'
  ].join('\n');
  return source.replace(anchor, script + '\n' + anchor);
});

// Restore the launcher to the screen edge (the automated accessibility check relies on this),
// while keeping it horizontally centered above the Elements area.
patch('src/app.css', (source) => {
  const marker = '/* TUKANGKIT_ANDROID_2D_PANEL_MOVE_V1_CSS */';
  if (source.includes(marker)) return source;
  return source + [
    '',
    marker,
    'html[data-tk-layout-effective="android"] [data-tk-2d-tools-toggle] { bottom: max(0px, env(safe-area-inset-bottom)) !important; }',
    '@media (max-width: 767px) {',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] { bottom: var(--tk-2d-panel-bottom-offset, 0px) !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] > .tk-tools-panel-move-handle { position: absolute !important; top: 22px !important; left: 0 !important; right: 0 !important; height: 24px !important; min-height: 24px !important; display: flex !important; align-items: center !important; justify-content: center !important; z-index: 13 !important; color: #fff !important; background: #334155 !important; border-bottom: 1px solid #64748b !important; font: 700 9px/1 sans-serif !important; letter-spacing: .12em !important; touch-action: none !important; user-select: none !important; -webkit-user-select: none !important; cursor: ns-resize !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] > div:not(.tk-tools-panel-resize-handle):not(.tk-tools-panel-move-handle) { padding-top: 46px !important; }',
    '}',
    ''
  ].join('\n');
});


/* TUKANGKIT_2D_PANEL_CONTENT_LAYOUT_FIX_V1
 * Give the actual BuildPanel component its own bounded flex column.
 * This prevents the drawer's drag/resize wrapper rules from collapsing its tab and content areas.
 */
patch('src/lib/components/sidebar/BuildPanel.svelte', (source) => {
  const root = '<div class="w-64 bg-white border-r border-gray-200 flex flex-col h-full overflow-hidden">';
  if (source.includes('data-tk-build-panel-root')) return source;
  if (!source.includes(root)) throw new Error('BuildPanel root element anchor not found');
  return source.replace(root, '<div data-tk-build-panel-root class="w-64 bg-white border-r border-gray-200 flex flex-col h-full overflow-hidden">');
});

patch('src/app.css', (source) => {
  const marker = '/* TUKANGKIT_2D_PANEL_CONTENT_LAYOUT_FIX_V1 */';
  if (source.includes(marker)) return source;
  return source + [
    '',
    marker,
    '@media (max-width: 767px) {',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] > div:not(.tk-tools-panel-resize-handle):not(.tk-tools-panel-move-handle) { box-sizing: border-box !important; display: flex !important; flex-direction: column !important; min-height: 0 !important; height: 100% !important; overflow: hidden !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-panel-root] { box-sizing: border-box !important; display: flex !important; flex: 1 1 auto !important; flex-direction: column !important; width: 100% !important; min-width: 0 !important; min-height: 0 !important; height: 100% !important; max-height: 100% !important; overflow: hidden !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-panel-root] > div:first-child { display: flex !important; flex: 0 0 auto !important; width: 100% !important; min-height: 42px !important; position: relative !important; z-index: 2 !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-panel-root] > div:last-child { display: block !important; flex: 1 1 0% !important; width: 100% !important; min-width: 0 !important; min-height: 0 !important; height: auto !important; max-height: none !important; overflow-x: hidden !important; overflow-y: auto !important; overscroll-behavior: contain !important; -webkit-overflow-scrolling: touch !important; }',
    '}',
    ''
  ].join('\n');
});

console.log('Applied TukangKit responsive editor layout: Laptop preserved; Android uses collapsible 2D and 3D tool drawers.');


// Prevent the resize grip from inheriting the drawer's full-height child rule.
patch('src/app.css', (source) => {
  const fix = '/* TUKANGKIT_PANEL_HANDLE_SIZE_FIX */';
  if (source.includes(fix)) return source;
  return source + [
    '',
    fix,
    '@media (max-width: 767px) {',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] > .tk-tools-panel-resize-handle { height: 22px !important; min-height: 22px !important; max-height: 22px !important; width: 100% !important; }',
    '  html[data-tk-layout-effective="android"] .tk-3d-tools-content > .tk-tools-panel-resize-handle { height: 22px !important; min-height: 22px !important; max-height: 22px !important; flex: 0 0 22px !important; }',
    '}',
    ''
  ].join('\n');
});


// TUKANGKIT_FLOOR_HEIGHTS_IN_BUILD_PANEL_V1
// Keep the existing Project Settings control, and expose the same floor-height editor
// directly from Build → Draw without duplicating or changing the underlying store.
patch('src/lib/components/sidebar/BuildPanel.svelte', (source) => {
  if (!source.includes("import ObjectsPanel from './objects/ObjectsPanel.svelte';")) {
    throw new Error('BuildPanel ObjectsPanel import anchor not found');
  }
  if (!source.includes("import FloorHeights from '$lib/components/toolbar/FloorHeights.svelte';")) {
    source = source.replace(
      "import ObjectsPanel from './objects/ObjectsPanel.svelte';",
      "import ObjectsPanel from './objects/ObjectsPanel.svelte';\n  import FloorHeights from '$lib/components/toolbar/FloorHeights.svelte';"
    );
  }
  if (!source.includes('let showFloorHeights = $state(false);')) {
    const anchor = "  let constructionOpen = $state(true);";
    if (!source.includes(anchor)) throw new Error('BuildPanel state anchor not found');
    source = source.replace(anchor, anchor + "\n  let showFloorHeights = $state(false);");
  }
  const section = '        <h3 class="text-xs font-semibold text-gray-400 uppercase mb-2 mt-3">{$t(\'buildTools.structure\')}</h3>';
  if (!source.includes(section)) throw new Error('BuildPanel structure section anchor not found');
  if (!source.includes('data-tk-build-floor-heights')) {
    const control = [
      '        <button type="button" data-tk-build-floor-heights aria-expanded={showFloorHeights}',
      '          class="w-full flex items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-left text-sm text-blue-900 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-100"',
      '          onclick={() => showFloorHeights = !showFloorHeights}>',
      '          <span class="flex items-center gap-2">',
      '            <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-white/80 text-lg dark:bg-slate-800" aria-hidden="true">↕</span>',
      '            <span><strong class="block font-semibold">Ketinggian Lantai</strong><small class="block text-xs opacity-75">Atur posisi lantai dari permukaan tanah</small></span>',
      '          </span>',
      '          <span aria-hidden="true">{showFloorHeights ? "▲" : "▼"}</span>',
      '        </button>',
      '        {#if showFloorHeights}',
      '          <div class="mt-2 rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">',
      '            <FloorHeights />',
      '          </div>',
      '        {/if}',
      ''
    ].join('\n');
    source = source.replace(section, section + '\n' + control);
  }
  return source;
});


// TUKANGKIT_3D_COMPACT_LEFT_RAIL_V1
// Compact Full Mode tool launcher: slim icon rail on the left, small content panel beside it.
patch('src/app.css', (source) => {
  const marker = '/* TUKANGKIT_3D_COMPACT_LEFT_RAIL_V1 */';
  if (source.includes(marker)) return source;
  return source + [
    '',
    marker,
    '@media (max-width: 767px) {',
    '  html[data-tk-layout-effective="android"] .tk-3d-tools-drawer { position: fixed !important; top: 50% !important; left: 8px !important; right: auto !important; bottom: auto !important; transform: translateY(-50%) !important; display: flex !important; flex-direction: row !important; align-items: center !important; gap: 6px !important; max-width: calc(100vw - 16px) !important; z-index: 90 !important; }',
    '  html[data-tk-layout-effective="android"] .tk-3d-tools-toggle { width: 38px !important; min-width: 38px !important; height: 42px !important; min-height: 42px !important; padding: 0 !important; justify-content: center !important; border-radius: 10px !important; font-size: 0 !important; }',
    '  html[data-tk-layout-effective="android"] .tk-3d-tools-toggle svg { width: 18px !important; height: 18px !important; }',
    '  html[data-tk-layout-effective="android"] .tk-3d-tools-content { width: min(154px, calc(100vw - 58px)) !important; max-width: calc(100vw - 58px) !important; height: var(--tk-3d-drawer-height, min(40dvh, 260px)) !important; max-height: min(78dvh, 560px) !important; padding: 5px !important; border: 1px solid rgba(148,163,184,.28) !important; border-radius: 10px !important; gap: 4px !important; grid-template-columns: minmax(0, 1fr) !important; box-shadow: 0 5px 18px rgba(0,0,0,.24) !important; overflow-y: auto !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] { height: var(--tk-2d-drawer-height, min(35dvh, 264px)) !important; max-height: 78dvh !important; border-radius: 14px 14px 0 0 !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] > div { border-radius: 14px 14px 0 0 !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] > div > div:last-child { padding: 8px 10px max(10px, env(safe-area-inset-bottom)) !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-2d-tools-toggle] { min-height: 24px !important; padding: 0 !important; font-size: 0 !important; }',
    '  html[data-tk-layout-effective="android"] [data-plan-properties] { max-height: min(30dvh, 220px) !important; padding: 7px 9px !important; }',
    '  html[data-tk-layout-effective="android"] .tk-3d-tools-content > button { min-height: 34px !important; height: auto !important; padding: 6px 8px !important; border-radius: 7px !important; justify-content: flex-start !important; gap: 7px !important; font-size: 11px !important; line-height: 1.2 !important; }',
    '  html[data-tk-layout-effective="android"] .tk-3d-tools-content > .tk-tools-panel-resize-handle { min-height: 22px !important; height: 22px !important; }',
    '  html[data-tk-layout-effective="android"] .tk-3d-tools-content > button { min-height: 30px !important; padding: 5px 7px !important; font-size: 10px !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] button:not(.tk-tools-panel-resize-handle) { min-height: 32px !important; padding: 6px 8px !important; font-size: 11px !important; line-height: 1.2 !important; gap: 6px !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] input, html[data-tk-layout-effective="android"] [data-tk-build-drawer] select { min-height: 32px !important; height: 32px !important; padding: 5px 7px !important; font-size: 11px !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] label { font-size: 11px !important; line-height: 1.25 !important; gap: 5px !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] h3, html[data-tk-layout-effective="android"] [data-tk-build-drawer] h4 { font-size: 11px !important; line-height: 1.25 !important; margin-top: 8px !important; margin-bottom: 6px !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] .h-9.w-9, html[data-tk-layout-effective="android"] [data-tk-build-drawer] .h-10.w-10 { width: 28px !important; height: 28px !important; min-width: 28px !important; min-height: 28px !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] .gap-3 { gap: 7px !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] .gap-2 { gap: 5px !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] .p-3 { padding: 8px !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] .px-3 { padding-left: 8px !important; padding-right: 8px !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] .py-2, html[data-tk-layout-effective="android"] [data-tk-build-drawer] .py-2\\.5 { padding-top: 5px !important; padding-bottom: 5px !important; }',
    '}',
    '/* Keep the full desktop toolbar arrangement unchanged. */',
    ''
  ].join('\n');
});


// TUKANGKIT_ANDROID_DRAWERS_FINAL_INTERACTION_V5
// One resize implementation only: pointer capture is owned by the actual grip (V2).
// Explicitly stabilize the mobile drawer geometry and the 3D left rail after all legacy rules.
patch('src/app.css', (source) => {
  const marker = '/* TUKANGKIT_ANDROID_DRAWERS_FINAL_INTERACTION_V5 */';
  if (source.includes(marker)) return source;
  return source + [
    '',
    marker,
    '@media (max-width: 767px) {',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] { box-sizing: border-box !important; height: var(--tk-2d-drawer-height, min(35dvh, 264px)) !important; max-height: 78dvh !important; overflow: hidden !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] > .tk-tools-panel-resize-handle { position: absolute !important; inset: 0 0 auto 0 !important; width: 100% !important; height: 34px !important; min-height: 34px !important; max-height: 34px !important; touch-action: none !important; pointer-events: auto !important; z-index: 100 !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] > div:not(.tk-tools-panel-resize-handle):not(.tk-tools-panel-move-handle) { padding-top: 34px !important; min-height: 0 !important; height: 100% !important; }',
    '  html[data-tk-layout-effective="android"] .tk-tools-panel-resize-handle { height: 34px !important; min-height: 34px !important; max-height: 34px !important; flex: 0 0 34px !important; cursor: ns-resize !important; user-select: none !important; -webkit-user-select: none !important; }',
    '}',
    ''
  ].join('\n');
});

// Slim launcher styling is intentionally disabled until the 2D and Full Mode controls
// are verified as separate DOM elements. Do not target the shared [data-tk-tools-toggle] selector.


// TUKANGKIT_2D_PORTRAIT_MOVABLE_BOTTOM_GRIP_V1
// A slim 2D-only bottom launcher. Long-press then drag to reposition; a normal tap opens Build.
// The Full Mode .tk-3d-tools-* rail is deliberately not selected or modified.
patch('src/app.css', (source) => {
  const marker = '/* TUKANGKIT_2D_PORTRAIT_MOVABLE_BOTTOM_GRIP_V1 */';
  if (source.includes(marker)) return source;
  return source + [
    '',
    marker,
    '@media (max-width: 767px) and (orientation: portrait) {',
    '  html[data-tk-layout-effective="android"] [data-tk-2d-tools-toggle] { position: fixed !important; left: 50% !important; right: auto !important; top: auto !important; bottom: max(10px, env(safe-area-inset-bottom)) !important; transform: translateX(-50%) !important; width: 68px !important; min-width: 68px !important; height: 24px !important; min-height: 24px !important; padding: 0 !important; border: 0 !important; border-radius: 999px !important; background: transparent !important; box-shadow: none !important; color: transparent !important; font-size: 0 !important; touch-action: none !important; z-index: 95 !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-2d-tools-toggle] > :not(.tk-2d-portrait-grip-line) { display: none !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-2d-tools-toggle]::before { content: ""; display: block; width: 48px; height: 5px; margin: auto; border-radius: 999px; background: #64748b; opacity: .78; box-shadow: 0 1px 3px rgba(0,0,0,.18); }',
    '  html[data-tk-layout-effective="android"] [data-tk-2d-tools-toggle]:active::before { background: #2563eb; opacity: 1; }',
    '}',
    ''
  ].join('\n');
});

// Add long-press repositioning to the distinct 2D portrait launcher only.
patch('src/app.html', (source) => {
  const marker = 'TUKANGKIT_2D_GRIP_DRAG_V1';
  if (source.includes(marker)) return source;
  const script = [
    '<!-- ' + marker + ' -->',
    '<script>',
    '(function () {',
    '  var selector = "html[data-tk-layout-effective=android] [data-tk-2d-tools-toggle]";',
    '  var key = "tukangkit-2d-grip-position";',
    '  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }',
    '  function install() {',
    '    var el = document.querySelector(selector);',
    '    if (!el || el.dataset.tkGripDragReady) return;',
    '    el.dataset.tkGripDragReady = "true";',
    '    try {',
    '      var saved = JSON.parse(localStorage.getItem(key) || "null");',
    '      if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {',
    '        el.style.setProperty("left", clamp(saved.x, 0, innerWidth - 68) + "px", "important");',
    '        el.style.setProperty("top", clamp(saved.y, 0, innerHeight - 24) + "px", "important");',
    '        el.style.setProperty("bottom", "auto", "important");',
    '        el.style.setProperty("transform", "none", "important");',
    '      }',
    '    } catch (e) {}',
    '    var timer = 0, startX = 0, startY = 0, baseX = 0, baseY = 0, dragging = false, moved = false, suppressClick = false;',
    '    el.addEventListener("pointerdown", function (ev) {',
    '      if (ev.button !== 0 || !matchMedia("(max-width: 767px) and (orientation: portrait)").matches) return;',
    '      startX = ev.clientX; startY = ev.clientY;',
    '      var r = el.getBoundingClientRect(); baseX = r.left; baseY = r.top;',
    '      dragging = false; moved = false;',
    '      timer = window.setTimeout(function () {',
    '        dragging = true;',
    '        try { el.setPointerCapture(ev.pointerId); } catch (e) {}',
    '        el.dataset.tkGripDragging = "true";',
    '      }, 480);',
    '    });',
    '    el.addEventListener("pointermove", function (ev) {',
    '      if (timer && !dragging && (Math.abs(ev.clientX - startX) > 10 || Math.abs(ev.clientY - startY) > 10)) { clearTimeout(timer); timer = 0; }',
    '      if (!dragging) return;',
    '      moved = true;',
    '      var x = clamp(baseX + ev.clientX - startX, 0, innerWidth - 68);',
    '      var y = clamp(baseY + ev.clientY - startY, 0, innerHeight - 24);',
    '      el.style.setProperty("left", x + "px", "important");',
    '      el.style.setProperty("top", y + "px", "important");',
    '      el.style.setProperty("right", "auto", "important");',
    '      el.style.setProperty("bottom", "auto", "important");',
    '      el.style.setProperty("transform", "none", "important");',
    '      ev.preventDefault(); ev.stopPropagation();',
    '    });',
    '    function finish() {',
    '      if (timer) { clearTimeout(timer); timer = 0; }',
    '      if (dragging && moved) {',
    '        var r = el.getBoundingClientRect();',
    '        try { localStorage.setItem(key, JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top) })); } catch (e) {}',
    '        suppressClick = true;',
    '      }',
    '      dragging = false; el.removeAttribute("data-tk-grip-dragging");',
    '    }',
    '    el.addEventListener("pointerup", finish);',
    '    el.addEventListener("pointercancel", finish);',
    '    el.addEventListener("click", function (ev) {',
    '      if (!suppressClick) return;',
    '      suppressClick = false; ev.preventDefault(); ev.stopImmediatePropagation();',
    '    }, true);',
    '  }',
    '  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install); else install();',
    '  new MutationObserver(install).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-tk-layout-effective"] });',
    '})();',
    '</script>'
  ].join('\n');
  return source.replace('</body>', script + '\n</body>');
});




// TUKANGKIT_PORTRAIT_2D_HANDLE_LAUNCHER_V3
// Replace the actual OpenPlan3D 2D tools FAB icon with a slim line.
// Keep the original button click handler, aria label, and panel behavior intact.
patch('src/routes/editor/+page.svelte', (source) => {
  const originalClass = 'class="md:hidden fixed bottom-4 left-4 w-12 h-12 rounded-full bg-blue-600 text-white shadow-lg active:bg-blue-700 transition-colors z-40 flex items-center justify-center"';
  const slimClass = 'class="md:hidden fixed bottom-4 left-4 w-12 h-12 rounded-full bg-transparent text-slate-600 shadow-none z-40 flex items-center justify-center"';
  if (source.includes(originalClass)) source = source.replace(originalClass, slimClass);
  else if (!source.includes(slimClass)) throw new Error('Original 2D tools button class anchor not found');

  // Add stable selectors to the real 2D launcher; CSS must not depend on a missing attribute.
  if (source.includes('aria-expanded={buildPanelOpen}') && !source.includes('data-tk-2d-tools-toggle')) {
    source = source.replace('aria-expanded={buildPanelOpen}', 'aria-expanded={buildPanelOpen}\n      data-tk-tools-toggle\n      data-tk-2d-tools-toggle');
  }

  const originalIcon = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>';
  const slimLine = '<span class="tk-2d-portrait-grip-line" aria-hidden="true"></span>';
  if (source.includes(originalIcon)) source = source.replace(originalIcon, slimLine);
  else if (!source.includes(slimLine)) {
    const buttonStart = source.indexOf('<!-- Tools drawer FAB (mobile only) -->');
    const buttonEnd = buttonStart >= 0 ? source.indexOf('    </button>', buttonStart) : -1;
    if (buttonStart < 0 || buttonEnd < 0) throw new Error('2D tools launcher button boundaries not found');
    const buttonBlock = source.slice(buttonStart, buttonEnd);
    const iconMatch = buttonBlock.match(/<svg\b[\s\S]*?<\/svg>/);
    if (!iconMatch) throw new Error('2D tools launcher SVG was not found inside its button');
    source = source.slice(0, buttonStart) + buttonBlock.replace(iconMatch[0], slimLine) + source.slice(buttonEnd);
  }

  if (source.includes(originalIcon)) throw new Error('2D tools icon was not removed');
  return source;
});

// Remove the long-press reposition handler: launcher remains a predictable tap target.
// The separate panel grip controls drawer height.
patch('src/app.html', (source) => {
  const marker = '<!-- TUKANGKIT_2D_GRIP_DRAG_V1 -->';
  const start = source.indexOf(marker);
  if (start < 0) return source;
  const scriptStart = source.indexOf('<script>', start);
  const scriptEnd = source.indexOf('</script>', scriptStart);
  if (scriptStart < 0 || scriptEnd < 0) throw new Error('Portrait grip drag handler boundaries are incomplete');
  return source.slice(0, start) + source.slice(scriptEnd + '</script>'.length);
});

// Override only the portrait 2D launcher styles left by the earlier experimental grip.
// Full Mode 3D and laptop layout are untouched.
patch('src/app.css', (source) => {
  const marker = '/* TUKANGKIT_PORTRAIT_2D_HANDLE_LAUNCHER_V3_CSS */';
  if (source.includes(marker)) return source;
  return source + [
    '',
    marker,
    '@media (max-width: 767px) and (orientation: portrait) {',
    '  [data-tk-2d-tools-toggle] { position: fixed !important; inset-block-end: 0px !important; bottom: 0px !important; margin: 0 !important; left: 16px !important; right: auto !important; top: auto !important; transform: translateY(0) !important; display: flex !important; align-items: center !important; justify-content: center !important; width: 68px !important; min-width: 68px !important; height: 24px !important; min-height: 24px !important; padding: 0 !important; border: 0 !important; border-radius: 999px !important; background: transparent !important; color: inherit !important; box-shadow: none !important; z-index: 95 !important; }',
    '  [data-tk-2d-tools-toggle] .tk-2d-portrait-grip-line { display: block !important; visibility: visible !important; width: 48px !important; min-width: 48px !important; height: 4px !important; min-height: 4px !important; border-radius: 999px !important; background: #475569 !important; opacity: 1 !important; box-shadow: 0 0 0 1px rgba(71,85,105,.2) !important; pointer-events: none !important; flex: 0 0 48px !important; }',
    '  [data-tk-2d-tools-toggle]::before { content: none !important; display: none !important; }',
    '}',
    ''
  ].join('\n');
});


// TUKANGKIT_ANDROID_2D_PANEL_STABILITY_V1
// Keep the portrait 2D drawer and its scroll region inside a single stable height box.
// The resize grip stays separate and the laptop/full-mode layout is not affected.
patch('src/app.css', (source) => {
  const marker = '/* TUKANGKIT_ANDROID_2D_PANEL_STABILITY_V1 */';
  if (source.includes(marker)) return source;
  return source + [
    '',
    marker,
    '@media (max-width: 767px) {',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] { box-sizing: border-box !important; display: flex !important; flex-direction: column !important; min-height: 140px !important; overflow: hidden !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] > div:not(.tk-tools-panel-resize-handle):not(.tk-tools-panel-move-handle) { box-sizing: border-box !important; flex: 1 1 auto !important; width: 100% !important; min-width: 0 !important; min-height: 0 !important; height: 100% !important; overflow: hidden !important; padding-top: 34px !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] > div:not(.tk-tools-panel-resize-handle):not(.tk-tools-panel-move-handle) > div:last-child { box-sizing: border-box !important; min-height: 0 !important; max-height: 100% !important; overflow-x: hidden !important; overflow-y: auto !important; overscroll-behavior: contain !important; -webkit-overflow-scrolling: touch !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-build-drawer] > .tk-tools-panel-resize-handle { flex: 0 0 34px !important; }',
    '}',
    ''
  ].join('\n');
});


// High-contrast visible handle for Android portrait 2D only.
// The bright hit-area and dark center line remain part of the existing launcher button.
patch('src/app.css', (source) => {
  const marker = '/* TUKANGKIT_PORTRAIT_2D_HIGH_CONTRAST_HANDLE_V1 */';
  if (source.includes(marker)) return source;
  return source + [
    '',
    marker,
    '@media (max-width: 767px) and (orientation: portrait) {',
    '  [data-tk-2d-tools-toggle] { background: #facc15 !important; border: 2px solid #111827 !important; box-shadow: 0 2px 7px rgba(0,0,0,.55) !important; }',
    '  [data-tk-2d-tools-toggle] > .tk-2d-portrait-grip-line { display: block !important; visibility: visible !important; width: 48px !important; min-width: 48px !important; height: 5px !important; min-height: 5px !important; background: #111827 !important; opacity: 1 !important; border-radius: 999px !important; box-shadow: none !important; flex: 0 0 48px !important; }',
    '  [data-tk-2d-tools-toggle]::before { content: none !important; display: none !important; }',
    '}',
    ''
  ].join('\n');
});

// Final correction: only the 2D launcher is positioned at the lower-left edge.
// The existing Build panel remains a bottom-centered sheet; its open/close state is untouched.
patch('src/app.css', (source) => {
  const marker = '/* TUKANGKIT_PORTRAIT_2D_LAUNCHER_FINAL_POSITION_V1 */';
  if (source.includes(marker)) return source;
  return source + [
    '',
    marker,
    '@media (max-width: 767px) and (orientation: portrait) {',
    '  html[data-tk-layout-effective="android"] [data-tk-2d-tools-toggle] { position: fixed !important; inset: auto auto 0 16px !important; left: 16px !important; right: auto !important; top: auto !important; bottom: 0px !important; margin: 0 !important; transform: none !important; width: 68px !important; min-width: 68px !important; height: 24px !important; min-height: 24px !important; padding: 0 !important; display: flex !important; align-items: center !important; justify-content: center !important; z-index: 95 !important; }',
    '  html[data-tk-layout-effective="android"] [data-tk-2d-tools-toggle] > .tk-2d-portrait-grip-line { display: block !important; visibility: visible !important; width: 48px !important; height: 5px !important; background: #111827 !important; opacity: 1 !important; }',
    '}',
    ''
  ].join('\n');
});

// Keep the 2D launcher visible on Android even when Chrome requests the desktop site.
// This is deliberately not limited by viewport width or orientation. The drawer behavior
// and its bottom-centered position are unchanged; only the launcher hit-area/line is styled.
patch('src/app.css', (source) => {
  const marker = '/* TUKANGKIT_PORTRAIT_2D_LAUNCHER_DESKTOP_MODE_FIX_V1 */';
  if (source.includes(marker)) return source;
  return source + [
    '',
    marker,
    'html[data-tk-layout-effective="android"] [data-tk-2d-tools-toggle] { position: fixed !important; inset: auto auto 0 50% !important; left: 50% !important; right: auto !important; top: auto !important; bottom: 0px !important; width: 68px !important; min-width: 68px !important; height: 26px !important; min-height: 26px !important; padding: 0 !important; display: flex !important; align-items: center !important; justify-content: center !important; background: #facc15 !important; border: 2px solid #111827 !important; border-radius: 999px !important; box-shadow: 0 2px 7px rgba(0,0,0,.55) !important; transform: translateX(-50%) !important; z-index: 999 !important; }',
    'html[data-tk-layout-effective="android"] [data-tk-2d-tools-toggle] > .tk-2d-portrait-grip-line { display: block !important; visibility: visible !important; width: 48px !important; min-width: 48px !important; height: 5px !important; min-height: 5px !important; flex: 0 0 48px !important; background: #111827 !important; opacity: 1 !important; border-radius: 999px !important; pointer-events: none !important; }',
    'html[data-tk-layout-effective="android"] [data-tk-2d-tools-toggle]::before { content: none !important; display: none !important; }',
    ''
  ].join('\n');
});


// Add the shared host asset catalog button to the actual upstream editor built by deploy-pages.yml.
// This file runs inside vendor/openplan3d-upstream, so the control appears beside Draw Wall in Mesin Baru.
patch('src/lib/components/sidebar/BuildPanel.svelte', (source) => {
  if (source.includes('data-tukangkit-open-assets')) return source;
  const anchor = "        <h3 class=\"text-xs font-semibold text-gray-400 uppercase mb-2 mt-3\">{$t('buildTools.structure')}</h3>";
  if (!source.includes(anchor)) throw new Error('BuildPanel STRUCTURE heading anchor not found; asset button was not inserted.');
  const button = [
    '        <button',
    '          type="button"',
    '          data-tukangkit-open-assets',
    '          class="w-full flex items-center gap-3 px-3 py-2.5 mt-2 rounded-lg text-sm font-semibold transition-colors bg-blue-50 text-slate-800 ring-1 ring-blue-200 hover:bg-blue-100"',
    '          aria-label="Buka katalog aset konstruksi"',
    '          onclick={() => window.parent.postMessage({ type: \'tukangkit-open-asset-picker\' }, \'*\')}',
    '        >',
    '          <div class="w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center text-blue-700">',
    '            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5 12 3l9 4.5-9 4.5-9-4.5Z"/><path d="M3 12l9 4.5 9-4.5M3 16.5 12 21l9-4.5"/></svg>',
    '          </div>',
    '          <div class="text-left">',
    '            <div class="font-medium">Aset</div>',
    '            <div class="text-xs text-blue-600">Pondasi, pembesian & komponen bangunan</div>',
    '          </div>',
    '        </button>',
    ''
  ].join('\\n');
  return source.replace(anchor, button + anchor);
});
