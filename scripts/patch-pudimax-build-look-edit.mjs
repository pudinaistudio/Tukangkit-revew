import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const file = path.join(process.cwd(), 'src/lib/components/sidebar/BuildPanel.svelte');
let source = await readFile(file, 'utf8');

// The Look/Edit switch belongs in the persistent editor toolbar, not in place of
// the asset drawer. Remove the earlier Build-panel insertion if this patch is
// ever applied to a source tree that already contains it.
source = source.replace("  import { viewOnly, setEditorMode } from '$lib/stores/viewOnly';\\n", '');
const oldModeStart = source.indexOf('        <button\\n          type="button"\\n          data-tk-build-edit-mode');
if (oldModeStart >= 0) {
  const oldModeEnd = source.indexOf('        </button>\\n', oldModeStart);
  if (oldModeEnd < 0) throw new Error('Obsolete Build-panel Look/Edit button is incomplete');
  source = source.slice(0, oldModeStart) + source.slice(oldModeEnd + '        </button>\\n'.length);
}

// Put the real native Objects catalog one tap below Draw Wall in BUILD.
const shortcutMarker = 'data-tk-open-assets';
if (!source.includes(shortcutMarker)) {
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
  source = source.replace(anchor, shortcut + anchor);
}

await writeFile(file, source);
console.log('BUILD now opens the native asset catalog from an Aset shortcut below Draw Wall; Look/Edit stays in the persistent toolbar.');
