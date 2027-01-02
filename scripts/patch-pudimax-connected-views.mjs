import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
const root = process.cwd();
async function patch(file, transform) { const full = path.join(root, file); const before = await readFile(full, 'utf8'); const after = transform(before); if (after !== before) await writeFile(full, after); }
await patch('src/lib/models/types.ts', source => {
  if (source.includes('frontDirection?: CompassDirection;')) return source;
  const marker = 'export interface Project {\n';
  if (!source.includes(marker)) throw new Error('Project interface anchor missing');
  return source.replace(marker, "export type CompassDirection = 'north' | 'east' | 'south' | 'west';\n\nexport type BuildingView = 'front' | 'top' | 'left' | 'right' | 'back';\n\n" + marker + '  /** Compass direction of the building front facade. */\n  frontDirection?: CompassDirection;\n  /** Last selected 2D view; all views share the same floor model. */\n  buildingView?: BuildingView;\n');
});
await patch('src/lib/stores/project.ts', source => {
  if (source.includes('export function setBuildingFrontDirection')) return source;
  const marker = 'export function updateProjectName(name: string) {';
  if (!source.includes(marker)) throw new Error('Project store anchor missing');
  const addition = "export function setBuildingFrontDirection(direction: import('$lib/models/types').CompassDirection) {\n  if (refusedInLook()) return;\n  const p = get(currentProject);\n  if (!p || p.frontDirection === direction) return;\n  snapshot('Changed building front direction', 'building-front-direction');\n  p.frontDirection = direction;\n  p.updatedAt = new Date();\n  currentProject.set({ ...p });\n}\n\nexport function setBuildingView(view: import('$lib/models/types').BuildingView) {\n  if (refusedInLook()) return;\n  const p = get(currentProject);\n  if (!p || p.buildingView === view) return;\n  p.buildingView = view;\n  p.updatedAt = new Date();\n  currentProject.set({ ...p });\n}\n\n";
  return source.replace(marker, addition + marker);
});
await mkdir(path.join(root, 'src/lib/components/editor'), { recursive: true });
await writeFile(path.join(root, 'src/lib/components/editor/PudimaxBuildingViews.svelte'), "<script lang=\"ts\">\n  import { currentProject, setBuildingFrontDirection, setBuildingView } from '$lib/stores/project';\n  import type { CompassDirection } from '$lib/models/types';\n\n  type View = 'front' | 'top' | 'left' | 'right' | 'back';\n  let { activeView = $bindable('top') }: { activeView: View } = $props();\n  let frontDirection = $derived($currentProject?.frontDirection ?? 'north');

  $effect(() => {
    const savedView = $currentProject?.buildingView ?? 'top';
    if (activeView !== savedView) activeView = savedView;
  });\n\n  const views: { id: View; label: string }[] = [\n    { id: 'front', label: 'Tampak depan' },\n    { id: 'top', label: 'Atas' },\n    { id: 'left', label: 'Samping kiri' },\n    { id: 'right', label: 'Samping kanan' },\n    { id: 'back', label: 'Belakang' }\n  ];\n\n  function changeDirection(value: string) {\n    if (value === 'north' || value === 'east' || value === 'south' || value === 'west') {\n      setBuildingFrontDirection(value as CompassDirection);\n    }\n  }\n</script>\n\n<div class=\"flex w-full shrink-0 flex-wrap items-center gap-2 border-b border-slate-300 bg-slate-950 px-2 py-2 text-white\">\n  <div class=\"flex min-w-0 flex-1 items-center gap-1 overflow-x-auto\" role=\"tablist\" aria-label=\"Tampilan bangunan 2D\">\n    {#each views as item (item.id)}\n      <button type=\"button\" role=\"tab\" aria-selected={activeView === item.id}\n        class=\"shrink-0 rounded-lg px-3 py-2 text-xs font-medium {activeView === item.id ? 'bg-blue-600 text-white' : 'bg-white/5 text-slate-200 hover:bg-white/15'}\"\n        onclick={() => { activeView = item.id; setBuildingView(item.id); }}>{item.label}</button>\n    {/each}\n  </div>\n  <label class=\"flex shrink-0 items-center gap-2 rounded-lg bg-white/5 px-2 py-1.5 text-[11px] text-slate-200\">\n    <span>Arah depan</span>\n    <select aria-label=\"Arah kompas depan rumah\" value={frontDirection}\n      onchange={(event) => changeDirection(event.currentTarget.value)}\n      class=\"max-w-28 rounded-md border border-white/20 bg-slate-900 px-2 py-1.5 text-xs text-white\">\n      <option value=\"north\">Utara ↑</option>\n      <option value=\"east\">Timur →</option>\n      <option value=\"south\">Selatan ↓</option>\n      <option value=\"west\">Barat ←</option>\n    </select>\n  </label>\n</div>\n");
await writeFile(path.join(root, 'src/lib/components/editor/PudimaxBuildingElevation.svelte'), `<script lang="ts">\n  import { onDestroy } from 'svelte';\n  import { currentProject, selectedElementId } from '$lib/stores/project';\n  import { viewOnly } from '$lib/stores/viewOnly';\n  import type { CompassDirection, Wall } from '$lib/models/types';\n\n  type View = 'front' | 'left' | 'right' | 'back';\n  let { view }: { view: View } = $props();\n  let project = $state($currentProject);\n  const unsubscribe = currentProject.subscribe(value => project = value);\n  onDestroy(unsubscribe);\n\n  const bearing: Record<CompassDirection, number> = { north: 0, east: 90, south: 180, west: 270 };\n  const label: Record<CompassDirection, string> = { north: 'Utara', east: 'Timur', south: 'Selatan', west: 'Barat' };\n  let floor = $derived(project?.floors.find(item => item.id === project.activeFloorId) ?? project?.floors[0] ?? null);\n  let front = $derived(project?.frontDirection ?? 'north');\n  let targetBearing = $derived((bearing[front] + (view === 'back' ? 180 : view === 'left' ? -90 : view === 'right' ? 90 : 0) + 360) % 360);\n  let sideName = $derived(label[(['north', 'east', 'south', 'west'] as CompassDirection[])[Math.round(targetBearing / 90) % 4]]);\n  let northAngle = $derived(project?.north?.angle ?? 0);\n\n  function makeProjection() {\n    if (!floor || floor.walls.length === 0) {\n      const base = floor?.elevation ?? (floor?.level ?? 0) * 300;\n      return { walls: [] as Wall[], minX: 0, maxX: 600, base, maxH: 320 };\n    }\n    const theta = (northAngle + targetBearing) * Math.PI / 180;\n    const nx = Math.sin(theta), ny = -Math.cos(theta);\n    const tx = Math.cos(theta), ty = Math.sin(theta);\n    const points = floor.walls.flatMap(wall => [wall.start, wall.end]);\n    const projections = points.map(point => point.x * nx + point.y * ny);\n    const edge = Math.max(...projections);\n    const span = Math.max(1, Math.max(...projections) - Math.min(...projections));\n    const tolerance = Math.max(35, span * 0.035);\n    const walls = floor.walls.filter(wall => {\n      const dx = wall.end.x - wall.start.x, dy = wall.end.y - wall.start.y;\n      const length = Math.hypot(dx, dy);\n      if (length < 1 || Math.abs(dx * nx + dy * ny) / length > 0.2) return false;\n      const middle = { x: (wall.start.x + wall.end.x) / 2, y: (wall.start.y + wall.end.y) / 2 };\n      return Math.abs(middle.x * nx + middle.y * ny - edge) <= tolerance;\n    });\n    const projected = walls.flatMap(wall => [\n      wall.start.x * tx + wall.start.y * ty,\n      wall.end.x * tx + wall.end.y * ty\n    ]);\n    const minX = projected.length ? Math.min(...projected) - 40 : 0;\n    const maxX = projected.length ? Math.max(...projected) + 40 : 600;\n    const maxH = Math.max(280, ...walls.map(wall => wall.height || 280),\n      ...floor.doors.map(door => door.height),\n      ...floor.windows.map(win => win.sillHeight + win.height)) + 40;\n    return { walls, minX, maxX, base: floor.elevation ?? (floor.level ?? 0) * 300, maxH };\n  }\n\n  let data = $derived(makeProjection());\n  let viewBox = $derived(data.minX + ' ' + (-(data.base + data.maxH)) + ' ' +\n    Math.max(100, data.maxX - data.minX) + ' ' + (data.base + data.maxH + 80));\n\n  function wallX(wall: Wall, endpoint: 'start' | 'end') {\n    const theta = (northAngle + targetBearing) * Math.PI / 180;\n    const tx = Math.cos(theta), ty = Math.sin(theta);\n    const point = wall[endpoint];\n    return point.x * tx + point.y * ty;\n  }\n  function xAt(wall: Wall, position: number) {\n    return wallX(wall, 'start') + (wallX(wall, 'end') - wallX(wall, 'start')) * position;\n  }\n  const structuralIds = ['concrete_column', 'concrete_beam', 'sloof_beam', 'ring_beam', 'pad_footing', 'strip_footing', 'concrete_slab'];\n  const foundationIds = ['pad_footing', 'strip_footing'];\n  let structuralItems = $derived((floor?.furniture ?? []).filter(item => structuralIds.includes(item.catalogId)));
  let foundationBottom = $derived(Math.min(data.base, ...structuralItems.filter(item => foundationIds.includes(item.catalogId)).map(item => data.base - (item.height ?? 45))));
  function structuralX(item: (typeof structuralItems)[number]) {
    const theta = (northAngle + targetBearing) * Math.PI / 180;
    return item.position.x * Math.cos(theta) + item.position.y * Math.sin(theta);
  }
  function structuralWidth(item: (typeof structuralItems)[number]) {
    const theta = (item.rotation ?? 0) * Math.PI / 180;
    const projection = (northAngle + targetBearing) * Math.PI / 180;
    return Math.abs((item.width ?? 25) * Math.cos(theta - projection)) + Math.abs((item.depth ?? 25) * Math.sin(theta - projection));
  }
  function structuralKind(item: (typeof structuralItems)[number]) {
    return foundationIds.includes(item.catalogId) ? 'foundation' : item.catalogId === 'concrete_column' ? 'column' : 'beam';
  }
  function selectWall(id: string) {
    if (!$viewOnly) selectedElementId.set(id);
  }
</script>\n\n<div class="flex h-full min-h-0 flex-col bg-slate-100 text-slate-800">\n  <div class="flex shrink-0 items-center justify-between gap-2 border-b border-slate-300 bg-white px-3 py-2">\n    <div class="text-sm font-semibold">Tampak {view === 'front' ? 'depan' : view === 'back' ? 'belakang' : view === 'left' ? 'samping kiri' : 'samping kanan'} · arah {sideName}</div>\n    <div class="text-[11px] text-slate-500">Ketuk tembok untuk memilihnya</div>\n  </div>\n  <div class="min-h-0 flex-1 overflow-auto p-2">\n    {#if data.walls.length}\n      <svg viewBox={viewBox} class="h-full min-h-[260px] w-full rounded-lg border border-slate-300 bg-white" role="img" aria-label={'Tampak bangunan dari arah ' + sideName}>\n        <line x1={data.minX} x2={data.maxX} y1={-data.base} y2={-data.base} stroke="#64748b" stroke-width="2" />\n        <!-- Shared structural objects: projected from the same floor furniture data. -->
        {#each structuralItems as item (item.id)}
          {@const kind = structuralKind(item)}
          {@const sx = structuralX(item)}
          {@const sw = Math.max(5, structuralWidth(item))}
          {@const itemHeight = item.height ?? 25}
          {@const itemLevel = data.base + (item.elevation ?? 0)}
          {#if kind === 'foundation'}
            <rect x={sx - sw / 2} y={-itemLevel} width={sw} height={itemHeight} fill="#a8a29e" stroke="#57534e" stroke-width="2" />
          {:else if kind === 'column'}
            <rect x={sx - sw / 2} y={-(itemLevel + itemHeight)} width={sw} height={itemHeight} fill="#9ca3af" stroke="#475569" stroke-width="2" />
          {:else}
            <rect x={sx - sw / 2} y={-(itemLevel + itemHeight)} width={sw} height={itemHeight} fill="#a8a29e" stroke="#475569" stroke-width="2" />
          {/if}
        {/each}
        <!-- Yellow finished-floor datum and red lowest-foundation datum. -->
        <line x1={data.minX} x2={data.maxX} y1={-data.base} y2={-data.base} stroke="#eab308" stroke-width="3" stroke-dasharray="12 5" />
        <text x={data.minX + 8} y={-data.base - 7} fill="#a16207" font-size="12">±0.00 · Batas lantai</text>
        <line x1={data.minX} x2={data.maxX} y1={-foundationBottom} y2={-foundationBottom} stroke="#dc2626" stroke-width="3" stroke-dasharray="12 5" />
        <text x={data.minX + 8} y={-foundationBottom - 7} fill="#b91c1c" font-size="12">Dasar pondasi</text>
        {#each data.walls as wall (wall.id)}\n          {@const x1 = Math.min(wallX(wall, 'start'), wallX(wall, 'end'))}\n          {@const x2 = Math.max(wallX(wall, 'start'), wallX(wall, 'end'))}\n          {@const h = wall.height || 280}\n          <g class="cursor-pointer" role="button" tabindex="0" aria-label="Pilih tembok" onclick={() => selectWall(wall.id)} onkeydown={(event) => { if (event.key === 'Enter' || event.key === ' ') selectWall(wall.id); }}>\n            <rect x={x1} y={-(data.base + h)} width={Math.max(1, x2 - x1)} height={h} fill={$selectedElementId === wall.id ? '#bfdbfe' : '#d6d3d1'} stroke={$selectedElementId === wall.id ? '#2563eb' : '#475569'} stroke-width="3" />\n            {#each (floor?.doors ?? []).filter(item => item.wallId === wall.id) as door (door.id)}\n              <rect x={xAt(wall, door.position) - door.width / 2} y={-(data.base + door.height)} width={door.width} height={door.height} fill="#f8fafc" stroke="#64748b" stroke-width="2" />\n            {/each}\n            {#each (floor?.windows ?? []).filter(item => item.wallId === wall.id) as win (win.id)}\n              <rect x={xAt(wall, win.position) - win.width / 2} y={-(data.base + win.sillHeight + win.height)} width={win.width} height={win.height} fill="#bae6fd" stroke="#0369a1" stroke-width="2" />\n            {/each}\n          </g>\n        {/each}\n      </svg>\n    {:else}\n      <div class="flex h-full min-h-[260px] items-center justify-center rounded-lg border border-dashed border-slate-400 bg-white p-6 text-center text-sm text-slate-500">\n        Belum ada tembok pada sisi {sideName}. Tambahkan atau atur tembok dari denah Atas.\n      </div>\n    {/if}\n  </div>\n  <div class="shrink-0 border-t border-slate-300 bg-white px-3 py-2 text-[11px] text-slate-500">\n    Tampilan ini membaca tembok dan bukaan dari data rumah yang sama. Pilih tembok untuk membuka pengaturan aslinya.\n  </div>\n</div>`);
await patch('src/lib/components/editor/PudimaxBuildingElevation.svelte', source => source.replace(
  "  let floor = $derived(project?.floors.find(item => item.id === project.activeFloorId) ?? project?.floors[0] ?? null);",
  "  let floor = $derived(project ? project.floors.find(item => item.id === project.activeFloorId) ?? project.floors[0] ?? null : null);"
));
await patch('src/lib/components/editor/PudimaxBuildingElevation.svelte', source => source.replace(
  "  let floor = $derived(project ? project.floors.find(item => item.id === project.activeFloorId) ?? project.floors[0] ?? null : null);",
  "  let floor = $derived(project?.floors.find(item => item.id === (project?.activeFloorId ?? '')) ?? project?.floors[0] ?? null);"
));
await patch('src/lib/components/editor/PudimaxBuildingElevation.svelte', source => source.replace(
  "  let sideName = $derived(label[(['north', 'east', 'south', 'west'] as CompassDirection[])[Math.round(targetBearing / 90) % 4]]);",
  "  let sideName = $derived(label[(['north', 'east', 'south', 'west'] as CompassDirection[])[((['north', 'east', 'south', 'west'] as CompassDirection[]).indexOf(front) + (view === 'back' ? 2 : view === 'left' ? 3 : view === 'right' ? 1 : 0)) % 4]]);"
));

await patch('src/routes/editor/+page.svelte', source => {
  if (source.includes('PudimaxBuildingViews')) return source;
  const marker = "  import LookHint from '$lib/components/editor/LookHint.svelte';\n";
  if (!source.includes(marker)) throw new Error('Editor import anchor missing');
  source = source.replace(marker, marker + "  import PudimaxBuildingViews from '$lib/components/editor/PudimaxBuildingViews.svelte';\n  import PudimaxBuildingElevation from '$lib/components/editor/PudimaxBuildingElevation.svelte';\n");
  const state = "  let mode = $state<'2d' | '3d'>('2d');\n";
  if (!source.includes(state)) throw new Error('Editor mode anchor missing');
  source = source.replace(state, state + "  let pudimax2DView = $state<'front' | 'top' | 'left' | 'right' | 'back'>('top');\n");
  const old = ["        {#if mode === '2d'}","          <FloorPlanCanvas />","          {#if !$viewOnly}<AlignmentToolbar />{/if}","          {#if $elevationWallId}","            <!-- Integrated elevation view replaces the plan canvas area (sidebars stay) -->","            <ElevationView />","          {/if}","        {:else}","          {#if ThreeViewer}","            <ThreeViewer />","          {:else}","            <div class=\"flex items-center justify-center h-full text-slate-400\">{$t('shortcuts.loading3d')}</div>","          {/if}","        {/if}"].join(String.fromCharCode(10));
  const next = ["        {#if mode === '2d'}","          {#if !$elevationWallId}<PudimaxBuildingViews bind:activeView={pudimax2DView} />{/if}","          {#if $elevationWallId}","            <div class=\"relative min-h-0 flex-1\"><FloorPlanCanvas /><ElevationView /></div>","          {:else if pudimax2DView === 'top'}","            <div class=\"relative min-h-0 flex-1\"><FloorPlanCanvas />{#if !$viewOnly}<AlignmentToolbar />{/if}</div>","          {:else}","            <div class=\"relative min-h-0 flex-1\"><PudimaxBuildingElevation view={pudimax2DView} /></div>","          {/if}","        {:else}","          <div class=\"relative min-h-0 flex-1\">","            {#if ThreeViewer}","              <ThreeViewer />","            {:else}","              <div class=\"flex items-center justify-center h-full text-slate-400\">{$t('shortcuts.loading3d')}</div>","            {/if}","          </div>","        {/if}"].join(String.fromCharCode(10));
  if (!source.includes(old)) throw new Error('Editor view branch anchor missing');
  source = source.replace(old, next);
  return source.replace('class="flex-1 min-w-0 relative"', 'class="flex-1 min-w-0 relative flex flex-col"');
});
console.log('PUDIMAX ARCH connected 2D tabs and compass facade views patched.');