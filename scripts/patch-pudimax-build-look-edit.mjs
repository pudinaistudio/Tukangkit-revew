import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const file = path.join(process.cwd(), 'src/lib/components/sidebar/BuildPanel.svelte');
let source = await readFile(file, 'utf8');

if (!source.includes("import { viewOnly, setEditorMode } from '$lib/stores/viewOnly';")) {
  const marker = "  import ObjectsPanel from './objects/ObjectsPanel.svelte';\n";
  if (!source.includes(marker)) throw new Error('Look/Edit import marker missing in BuildPanel.svelte');
  source = source.replace(marker, marker + "  import { viewOnly, setEditorMode } from '$lib/stores/viewOnly';\n");
}

const guard = 'data-tk-build-edit-mode';
if (!source.includes(guard)) {
  const marker = '        {#if largeImageWarning}\n';
  if (!source.includes(marker)) throw new Error('Import Tampilan insertion point missing in BuildPanel.svelte');
  const button = `        <button
          type="button"
          data-tk-build-edit-mode
          aria-label={\$viewOnly ? 'Aktifkan pengeditan' : 'Aktifkan mode lihat'}
          class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors hover:bg-gray-50 text-gray-700"
          onclick={() => setEditorMode(\$viewOnly ? 'edit' : 'look')}
        >
          <div class="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center">
            {#if \$viewOnly}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>
            {:else}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>
            {/if}
          </div>
          <div class="text-left">
            <div class="font-medium">{\$viewOnly ? 'Enable editing' : 'Mode lihat'}</div>
            <div class="text-xs text-gray-400">{\$viewOnly ? 'Aktifkan alat untuk mengubah denah' : 'Geser tampilan tanpa mengubah objek'}</div>
          </div>
        </button>
`;
  source = source.replace(marker, button + marker);
}

await writeFile(file, source);
console.log('Added the shared Look/Edit mode control directly below Import Tampilan in Build.');
