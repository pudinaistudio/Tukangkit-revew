import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const file = path.join(process.cwd(), 'src/lib/components/sidebar/BuildPanel.svelte');
let source = await readFile(file, 'utf8');

// Look/Edit stays in the persistent editor toolbar; it must not replace the asset drawer.
const newline = String.fromCharCode(10);
source = source.replace("  import { viewOnly, setEditorMode } from '$lib/stores/viewOnly';" + newline, '');
const oldModeAt = source.indexOf('data-tk-build-edit-mode');
if (oldModeAt >= 0) {
  const oldModeStart = source.lastIndexOf('<button', oldModeAt);
  const oldModeClose = source.indexOf('</button>', oldModeAt);
  if (oldModeStart < 0 || oldModeClose < 0) throw new Error('Obsolete Build-panel Look/Edit button is incomplete');
  source = source.slice(0, oldModeStart) + source.slice(oldModeClose + '</button>'.length);
}

// Put the native Objects catalog one tap below Draw Wall in BUILD.
if (!source.includes('data-tk-open-assets')) {
  const anchor = '        <h3 class="text-xs font-semibold text-gray-400 uppercase mb-2 mt-3">{$t(\'buildTools.structure\')}</h3>';
  if (!source.includes(anchor)) throw new Error('Draw Wall / Structure insertion point missing in BuildPanel.svelte');
  const shortcut = `        <button
          type="button"
          data-tk-open-assets
          aria-label="Buka katalog aset"
          class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors hover:bg-gray-50 text-gray-700"
          onclick={() => activeTab = 'objects'}
        >
          <div class="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center text-lg" aria-hidden="true">▦</div>
          <div class="text-left">
            <div class="font-medium">Aset</div>
            <div class="text-xs text-gray-400">Pilih dan tempatkan aset pada denah 2D</div>
          </div>
        </button>

`;
  source = source.replace(anchor, anchor + newline + shortcut);
}

await writeFile(file, source);

// GitHub Pages serves the editor as a static SPA fallback, not as a server route.
// A client-side SvelteKit goto('/editor') requests route data that the static host
// cannot provide; load the fallback document directly so the editor boots at its URL.
const libraryPage = path.join(process.cwd(), 'src/routes/+page.svelte');
let librarySource = await readFile(libraryPage, 'utf8');
const clientNavigation = "      goto(resolve(`/editor?id=${encodeURIComponent(project.id)}`));";
const staticNavigation = "      window.location.assign(resolve(`/editor?id=${encodeURIComponent(project.id)}`));";
if (!librarySource.includes(staticNavigation)) {
  if (!librarySource.includes(clientNavigation)) {
    throw new Error('PUDIMAX ARCH static editor navigation marker missing in src/routes/+page.svelte');
  }
  librarySource = librarySource.replace(clientNavigation, staticNavigation);
  await writeFile(libraryPage, librarySource);
}
console.log('BUILD keeps the native asset drawer and loads the editor through the GitHub Pages static fallback.');
