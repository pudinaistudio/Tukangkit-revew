import { readFile, writeFile } from 'node:fs/promises';

const helper = String.raw\`import { get, writable } from 'svelte/store';
import type { FurnitureItem } from '$lib/models/types';

export type PudimaxElementGroup = 'walls' | 'doors' | 'windows' | 'structures' | 'stairs' | 'objects';
export const PUDIMAX_ELEMENT_GROUPS: PudimaxElementGroup[] = ['walls', 'doors', 'windows', 'structures', 'stairs', 'objects'];
export const pudimaxVisibleGroups = writable<Set<PudimaxElementGroup>>(new Set(PUDIMAX_ELEMENT_GROUPS));

const STRUCTURE_CATALOG_IDS = new Set([
  'concrete_column', 'concrete_beam', 'sloof_beam', 'ring_beam',
  'pad_footing', 'strip_footing', 'concrete_slab',
]);

export function isPudimaxStructuralFurniture(item: Pick<FurnitureItem, 'catalogId'>): boolean {
  return STRUCTURE_CATALOG_IDS.has(item.catalogId);
}

export function pudimaxFilterAllows(kind: PudimaxElementGroup | 'furniture', item?: FurnitureItem): boolean {
  const visible = get(pudimaxVisibleGroups);
  if (kind === 'furniture') {
    return !!item && visible.has(isPudimaxStructuralFurniture(item) ? 'structures' : 'objects');
  }
  return visible.has(kind);
}
\`;

const component = String.raw\`<script lang="ts">
  import { onDestroy } from 'svelte';
  import { pudimaxVisibleGroups, PUDIMAX_ELEMENT_GROUPS, type PudimaxElementGroup } from '$lib/utils/pudimaxElementFilter';

  let open = $state(false);
  let visible = $state<Set<PudimaxElementGroup>>(new Set(PUDIMAX_ELEMENT_GROUPS));
  const options: { id: PudimaxElementGroup; label: string; icon: string }[] = [
    { id: 'walls', label: 'Tembok', icon: '▤' },
    { id: 'doors', label: 'Pintu', icon: '🚪' },
    { id: 'windows', label: 'Jendela', icon: '▣' },
    { id: 'structures', label: 'Struktur beton (kolom, balok, sloof)', icon: '▥' },
    { id: 'stairs', label: 'Tangga', icon: '▧' },
    { id: 'objects', label: 'Furnitur & objek', icon: '▦' },
  ];
  const unsubscribe = pudimaxVisibleGroups.subscribe(value => { visible = new Set(value); });
  onDestroy(() => unsubscribe());

  function toggle(id: PudimaxElementGroup, checked: boolean) {
    const next = new Set(visible);
    if (checked) next.add(id);
    else next.delete(id);
    pudimaxVisibleGroups.set(next);
  }

  function toggleAll(checked: boolean) {
    pudimaxVisibleGroups.set(checked ? new Set(PUDIMAX_ELEMENT_GROUPS) : new Set());
  }
</script>

<div data-tk-layer-filter-root class="pointer-events-auto absolute bottom-3 left-3 z-[70]">
  {#if open}
    <section data-tk-layer-filter-panel class="absolute bottom-12 left-0 w-64 max-w-[calc(100vw-1.5rem)] rounded-xl border border-slate-600/70 bg-slate-950/95 p-2 text-white shadow-2xl backdrop-blur">
      <div class="flex items-center justify-between px-2 pb-2 pt-1">
        <h3 class="text-xs font-semibold tracking-wide text-slate-200">Tampilkan kelompok</h3>
        <button type="button" class="rounded px-2 py-1 text-lg leading-none text-slate-300 hover:bg-white/10" aria-label="Tutup filter kelompok" onclick={() => open = false}>×</button>
      </div>
      <label class="flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold text-slate-100 hover:bg-white/10">
        <input type="checkbox" checked={visible.size === PUDIMAX_ELEMENT_GROUPS.length} onchange={(event) => toggleAll(event.currentTarget.checked)} class="h-4 w-4 accent-blue-500" />
        <span>Semua elemen</span>
      </label>
      <div class="my-1 border-t border-white/10"></div>
      <div class="grid gap-1">
        {#each options as option (option.id)}
          <label data-tk-layer-filter={option.id} class="flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm text-slate-200 hover:bg-white/10">
            <input type="checkbox" checked={visible.has(option.id)} onchange={(event) => toggle(option.id, event.currentTarget.checked)} class="h-4 w-4 shrink-0 accent-blue-500" />
            <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-white/10 text-base">{option.icon}</span>
            <span class="flex-1">{option.label}</span>
          </label>
        {/each}
      </div>
      <p class="px-2 pb-1 pt-2 text-[10px] leading-relaxed text-slate-400">Centang kelompok yang ingin ditampilkan. Kelompok tanpa centang disembunyikan sementara, tidak dihapus. Objek yang disembunyikan juga tidak bisa salah terpilih.</p>
    </section>
  {/if}
  <button type="button" data-tk-layer-filter-toggle title="Tampilkan kelompok elemen" aria-label="Tampilkan kelompok elemen" aria-expanded={open} onclick={() => open = !open}
    class="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 bg-slate-900/90 text-white shadow-lg transition-colors hover:bg-slate-800 active:scale-95 {visible.size !== PUDIMAX_ELEMENT_GROUPS.length ? 'ring-2 ring-blue-400' : ''}">
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 7.5 12 3l9 4.5-9 4.5-9-4.5Z"/><path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5"/>
    </svg>
  </button>
</div>
\`;

await writeFile('src/lib/utils/pudimaxElementFilter.ts', helper);
await writeFile('src/lib/components/editor/PudimaxLayerFilter.svelte', component);
console.log('PUDIMAX ARCH group visibility now uses independent checkboxes; unchecked groups are hidden from drawing and hit-testing.');
