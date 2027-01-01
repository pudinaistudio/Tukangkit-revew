import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
async function patch(file, transform) {
  const full = path.join(root, file);
  const before = await readFile(full, 'utf8');
  const after = transform(before);
  if (after !== before) await writeFile(full, after);
}
function insert(source, marker, content, guard, file) {
  if (source.includes(guard)) return source;
  const at = source.indexOf(marker);
  if (at < 0) throw new Error('PUDIMAX element filter marker missing: ' + file + ' / ' + marker);
  return source.slice(0, at) + content + source.slice(at);
}

const helper = String.raw`import { get, writable } from 'svelte/store';
import type { FurnitureItem } from '$lib/models/types';

export type PudimaxElementFilter = 'all' | 'walls' | 'doors' | 'windows' | 'structures' | 'stairs' | 'objects';
export const pudimaxElementFilter = writable<PudimaxElementFilter>('all');

const STRUCTURE_CATALOG_IDS = new Set([
  'concrete_column', 'concrete_beam', 'sloof_beam', 'ring_beam',
  'pad_footing', 'strip_footing', 'concrete_slab',
]);

export function isPudimaxStructuralFurniture(item: Pick<FurnitureItem, 'catalogId'>): boolean {
  return STRUCTURE_CATALOG_IDS.has(item.catalogId);
}

export function pudimaxFilterAllows(kind: 'walls' | 'doors' | 'windows' | 'structures' | 'stairs' | 'objects' | 'furniture', item?: FurnitureItem): boolean {
  const filter = get(pudimaxElementFilter);
  if (filter === 'all') return true;
  if (filter === 'structures') return kind === 'structures' || (kind === 'furniture' && !!item && isPudimaxStructuralFurniture(item));
  if (filter === 'objects') return kind === 'objects' || (kind === 'furniture' && !!item && !isPudimaxStructuralFurniture(item));
  return filter === kind;
}
`;
await mkdir(path.join(root, 'src/lib/utils'), { recursive: true });
await writeFile(path.join(root, 'src/lib/utils/pudimaxElementFilter.ts'), helper);

const component = String.raw`<script lang="ts">
  import { onDestroy } from 'svelte';
  import { pudimaxElementFilter, type PudimaxElementFilter } from '$lib/utils/pudimaxElementFilter';

  let open = $state(false);
  let active = $state<PudimaxElementFilter>('all');
  const options: { id: PudimaxElementFilter; label: string; icon: string }[] = [
    { id: 'all', label: 'Semua elemen', icon: '▦' },
    { id: 'walls', label: 'Tembok', icon: '▤' },
    { id: 'doors', label: 'Pintu', icon: '🚪' },
    { id: 'windows', label: 'Jendela', icon: '▣' },
    { id: 'structures', label: 'Struktur', icon: '▥' },
    { id: 'stairs', label: 'Tangga', icon: '▧' },
    { id: 'objects', label: 'Furnitur & objek', icon: '▦' },
  ];
  const unsubscribe = pudimaxElementFilter.subscribe(value => { active = value; });
  onDestroy(() => unsubscribe());

  function choose(value: PudimaxElementFilter) {
    pudimaxElementFilter.set(value);
  }
</script>

<div data-tk-layer-filter-root class="pointer-events-auto absolute bottom-3 left-3 z-[70]">
  {#if open}
    <section data-tk-layer-filter-panel class="absolute bottom-12 left-0 w-56 max-w-[calc(100vw-1.5rem)] rounded-xl border border-slate-600/70 bg-slate-950/95 p-2 text-white shadow-2xl backdrop-blur">
      <div class="flex items-center justify-between px-2 pb-2 pt-1">
        <h3 class="text-xs font-semibold tracking-wide text-slate-200">Tampilkan kelompok</h3>
        <button type="button" class="rounded px-2 py-1 text-lg leading-none text-slate-300 hover:bg-white/10" aria-label="Tutup filter kelompok" onclick={() => open = false}>×</button>
      </div>
      <div class="grid gap-1">
        {#each options as option (option.id)}
          <button
            type="button"
            data-tk-layer-filter={option.id}
            aria-pressed={active === option.id}
            onclick={() => choose(option.id)}
            class="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-sm transition-colors {active === option.id ? 'bg-blue-600 text-white' : 'text-slate-200 hover:bg-white/10'}"
          >
            <span class="flex h-6 w-6 items-center justify-center rounded bg-white/10 text-base">{option.icon}</span>
            <span class="flex-1">{option.label}</span>
            {#if active === option.id}<span aria-hidden="true" class="text-xs">✓</span>{/if}
          </button>
        {/each}
      </div>
      <p class="px-2 pb-1 pt-2 text-[10px] leading-relaxed text-slate-400">Filter hanya mengatur tampilan dan pemilihan. Elemen tidak dihapus.</p>
    </section>
  {/if}
  <button
    type="button"
    data-tk-layer-filter-toggle
    title="Tampilkan kelompok elemen"
    aria-label="Tampilkan kelompok elemen"
    aria-expanded={open}
    onclick={() => open = !open}
    class="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 bg-slate-900/90 text-white shadow-lg transition-colors hover:bg-slate-800 active:scale-95 {active !== 'all' ? 'ring-2 ring-blue-400' : ''}"
  >
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 7.5 12 3l9 4.5-9 4.5-9-4.5Z"/>
      <path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5"/>
    </svg>
  </button>
</div>
`;
await mkdir(path.join(root, 'src/lib/components/editor'), { recursive: true });
await writeFile(path.join(root, 'src/lib/components/editor/PudimaxLayerFilter.svelte'), component);

await patch('src/lib/components/editor/FloorPlanCanvas.svelte', source => {
  let out = insert(source,
    "  import { clearAuxiliarySelection } from '$lib/utils/editor2d/selection';\n",
    "  import PudimaxLayerFilter from './PudimaxLayerFilter.svelte';\n",
    "import PudimaxLayerFilter", 'FloorPlanCanvas.svelte');
  out = insert(out,
    '  <p id="plan-keyboard-help" class="sr-only">{$t(\'canvas.keyboardHelp\')}</p>\n',
    '  <PudimaxLayerFilter />\n',
    '<PudimaxLayerFilter />', 'FloorPlanCanvas.svelte');
  return out;
});

await patch('src/lib/utils/editor2d/drawPlan.ts', source => {
  let out = insert(source,
    "import { getEntourageDef } from '$lib/utils/entourageCatalog';\n",
    "import { pudimaxFilterAllows, isPudimaxStructuralFurniture } from '$lib/utils/pudimaxElementFilter';\n",
    'pudimaxFilterAllows', 'drawPlan.ts');
  const replacements = [
    ["if (ed.layerVis.walls) {", "if (ed.layerVis.walls && pudimaxFilterAllows('walls')) {"],
    ["if (ed.showDoors) {", "if (ed.showDoors && pudimaxFilterAllows('doors')) {"],
    ["if (ed.showWindows) {", "if (ed.showWindows && pudimaxFilterAllows('windows')) {"],
    ["if (ed.layerVis.entourage) {", "if (ed.layerVis.entourage && pudimaxFilterAllows('objects')) {"],
    ["if (ed.showStairs && floor.stairs) {", "if (ed.showStairs && pudimaxFilterAllows('stairs') && floor.stairs) {"],
    ["if (ed.layerVis.columns && floor.columns) {", "if (ed.layerVis.columns && pudimaxFilterAllows('structures') && floor.columns) {"],
  ];
  for (const [from, to] of replacements) {
    if (out.includes(to)) continue;
    if (!out.includes(from)) throw new Error('drawPlan filter anchor missing: ' + from);
    out = out.replace(from, to);
  }
  const structuralLayerMarker = "  if (ed.layerVis.walls && pudimaxFilterAllows('walls')) {";
  const structuralLayerBlock = "  // Structural components such as sloof are rendered first so walls remain visually on top in 2D.\\n  if (ed.showFurniture) {\\n    for (const fi of byElevation(floor.furniture)) {\\n      if (!isPudimaxStructuralFurniture(fi)) continue;\\n      const selected = isSelected(fi.id);\\n      if (selected && ed.draggingFurnitureId === fi.id) drawAlignmentGuides(ed, fi);\\n      drawFurniture(ed, fi, selected);\\n    }\\n  }\\n\\n";
  if (!out.includes("Structural components such as sloof are rendered first")) {
    if (!out.includes(structuralLayerMarker)) throw new Error('Wall render-order anchor missing');
    out = out.replace(structuralLayerMarker, structuralLayerBlock + structuralLayerMarker);
  }
  const furnitureAnchor = "    for (const fi of byElevation(floor.furniture)) {\n      const selected = isSelected(fi.id);";
  const furnitureReplacement = "    for (const fi of byElevation(floor.furniture)) {\n      if (!pudimaxFilterAllows('furniture', fi) || isPudimaxStructuralFurniture(fi)) continue;\n      const selected = isSelected(fi.id);";
  if (!out.includes(furnitureReplacement)) {
    if (!out.includes(furnitureAnchor)) throw new Error('Furniture draw loop anchor missing');
    out = out.replace(furnitureAnchor, furnitureReplacement);
  }
  return out;
});

await patch('src/lib/utils/editor2d/hitTest.ts', source => {
  let out = insert(source,
    "import type { Editor2D, HandleType } from './context';\n",
    "import { pudimaxFilterAllows } from '$lib/utils/pudimaxElementFilter';\n",
    'pudimaxFilterAllows', 'hitTest.ts');
  const replacements = [
    ["return _findWallAt(p, ed.currentFloor.walls, ed.zoom);", "return pudimaxFilterAllows('walls') ? _findWallAt(p, ed.currentFloor.walls, ed.zoom) : null;"],
    ["return _findFurnitureAt(p, ed.currentFloor.furniture);", "return _findFurnitureAt(p, ed.currentFloor.furniture.filter(item => pudimaxFilterAllows('furniture', item)));"],
    ["return _findColumnAt(p, ed.currentFloor.columns);", "return pudimaxFilterAllows('structures') ? _findColumnAt(p, ed.currentFloor.columns) : null;"],
    ["return _findStairAt(p, ed.currentFloor.stairs);", "return pudimaxFilterAllows('stairs') ? _findStairAt(p, ed.currentFloor.stairs) : null;"],
    ["return _findDoorAt(p, ed.currentFloor.doors, ed.currentFloor.walls, ed.zoom);", "return pudimaxFilterAllows('doors') ? _findDoorAt(p, ed.currentFloor.doors, ed.currentFloor.walls, ed.zoom) : null;"],
    ["return _findWindowAt(p, ed.currentFloor.windows, ed.currentFloor.walls, ed.zoom);", "return pudimaxFilterAllows('windows') ? _findWindowAt(p, ed.currentFloor.windows, ed.currentFloor.walls, ed.zoom) : null;"],
  ];
  for (const [from, to] of replacements) {
    if (out.includes(to)) continue;
    if (!out.includes(from)) throw new Error('hitTest filter anchor missing: ' + from);
    out = out.replace(from, to);
  }
  return out;
});


await patch('src/lib/utils/editor2d/pointerDown.ts', source => {
  let out = insert(source,
    "import { findEntourageAt, positionOnWall } from '$lib/utils/hitTesting';\n",
    "import { pudimaxFilterAllows } from '$lib/utils/pudimaxElementFilter';\n",
    "pudimaxFilterAllows", 'pointerDown.ts');
  const from = "findEntourageAt(wp, ed.currentFloor.entourage, d => entourageAspect(d, ed.customEntourageDefs))";
  const to = "(pudimaxFilterAllows('objects') ? findEntourageAt(wp, ed.currentFloor.entourage, d => entourageAspect(d, ed.customEntourageDefs)) : null)";
  if (!out.includes(to)) {
    if (!out.includes(from)) throw new Error('Entourage hit-test filter anchor missing');
    out = out.replace(from, to);
  }
  return out;
});

console.log('PUDIMAX ARCH per-group 2D visibility and selection filter added.');
