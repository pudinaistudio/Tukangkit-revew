import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
const root=process.cwd();
const helper=`import { get, writable } from 'svelte/store';
import type { FurnitureItem } from '$lib/models/types';
export type PudimaxElementGroup = 'walls'|'doors'|'windows'|'ring_beams'|'sloof'|'columns'|'concrete_beams'|'foundations'|'slabs'|'stairs'|'objects';
export const PUDIMAX_ELEMENT_GROUPS: PudimaxElementGroup[] = ['walls','doors','windows','ring_beams','sloof','columns','concrete_beams','foundations','slabs','stairs','objects'];
export const pudimaxVisibleGroups = writable<Set<PudimaxElementGroup>>(new Set(PUDIMAX_ELEMENT_GROUPS));
const STRUCTURAL_GROUPS: Record<string,PudimaxElementGroup> = {ring_beam:'ring_beams',sloof_beam:'sloof',concrete_column:'columns',concrete_beam:'concrete_beams',pad_footing:'foundations',strip_footing:'foundations',concrete_slab:'slabs'};
export function pudimaxFurnitureGroup(item:Pick<FurnitureItem,'catalogId'>):PudimaxElementGroup{return STRUCTURAL_GROUPS[item.catalogId]??'objects';}
export function isPudimaxStructuralFurniture(item:Pick<FurnitureItem,'catalogId'>):boolean{return Object.prototype.hasOwnProperty.call(STRUCTURAL_GROUPS,item.catalogId);}
export function pudimaxFilterAllows(kind:PudimaxElementGroup|'structures'|'furniture',item?:FurnitureItem):boolean{const visible=get(pudimaxVisibleGroups);if(kind==='furniture')return !!item&&visible.has(pudimaxFurnitureGroup(item));if(kind==='structures')return visible.has('columns');return visible.has(kind);}
`;
const component=`<script lang="ts">
import {onDestroy} from 'svelte';
import {pudimaxVisibleGroups,PUDIMAX_ELEMENT_GROUPS,type PudimaxElementGroup} from '$lib/utils/pudimaxElementFilter';
let open=$state(false);let visible=$state<Set<PudimaxElementGroup>>(new Set(PUDIMAX_ELEMENT_GROUPS));
const options:{id:PudimaxElementGroup;label:string;icon:string}[]=[
{id:'walls',label:'Dinding',icon:'▤'},{id:'doors',label:'Pintu',icon:'🚪'},{id:'windows',label:'Jendela',icon:'▣'},
{id:'ring_beams',label:'Ring balok',icon:'▬'},{id:'sloof',label:'Sloof beton',icon:'▬'},{id:'columns',label:'Kolom beton',icon:'▥'},
{id:'concrete_beams',label:'Balok beton',icon:'▬'},{id:'foundations',label:'Pondasi',icon:'▦'},{id:'slabs',label:'Pelat beton',icon:'▱'},
{id:'stairs',label:'Tangga',icon:'▧'},{id:'objects',label:'Furnitur & objek',icon:'▦'}];
const unsubscribe=pudimaxVisibleGroups.subscribe(v=>visible=new Set(v));onDestroy(()=>unsubscribe());
function toggle(id:PudimaxElementGroup,checked:boolean){const next=new Set(visible);if(checked)next.add(id);else next.delete(id);pudimaxVisibleGroups.set(next);}
function toggleAll(checked:boolean){pudimaxVisibleGroups.set(checked?new Set(PUDIMAX_ELEMENT_GROUPS):new Set());}
</script>
<div data-tk-layer-filter-root class="pointer-events-auto absolute bottom-3 left-3 z-[70]">
{#if open}<section data-tk-layer-filter-panel class="absolute bottom-12 left-0 w-64 max-w-[calc(100vw-1.5rem)] max-h-[75vh] overflow-y-auto rounded-xl border border-slate-600/70 bg-slate-950/95 p-2 text-white shadow-2xl backdrop-blur">
<div class="flex items-center justify-between px-2 pb-2 pt-1"><h3 class="text-xs font-semibold tracking-wide text-slate-200">Tampilkan kelompok</h3><button type="button" class="rounded px-2 py-1 text-lg text-slate-300" aria-label="Tutup filter kelompok" onclick={()=>open=false}>×</button></div>
<label data-tk-layer-filter="all" class="flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold"><input type="checkbox" checked={visible.size===PUDIMAX_ELEMENT_GROUPS.length} onchange={e=>toggleAll(e.currentTarget.checked)} class="h-4 w-4 accent-blue-500"/><span>Semua elemen</span></label><div class="my-1 border-t border-white/10"></div>
<div class="grid gap-1">{#each options as option (option.id)}<label data-tk-layer-filter={option.id} class="flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm"><input type="checkbox" checked={visible.has(option.id)} onchange={e=>toggle(option.id,e.currentTarget.checked)} class="h-4 w-4 shrink-0 accent-blue-500"/><span class="flex h-6 w-6 items-center justify-center rounded bg-white/10">{option.icon}</span><span class="flex-1">{option.label}</span></label>{/each}</div>
<p class="px-2 pb-1 pt-2 text-[10px] leading-relaxed text-slate-400">Kelompok yang disembunyikan tetap tersimpan dan tidak bisa salah terpilih.</p></section>{/if}
<button type="button" data-tk-layer-filter-toggle title="Tampilkan kelompok elemen" aria-label="Tampilkan kelompok elemen" aria-expanded={open} onclick={()=>open=!open} class="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 bg-slate-900/90 text-white shadow-lg {visible.size!==PUDIMAX_ELEMENT_GROUPS.length?'ring-2 ring-blue-400':''}"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7.5 12 3l9 4.5-9 4.5-9-4.5Z"/><path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5"/></svg></button></div>`;
await writeFile(path.join(root,'src/lib/utils/pudimaxElementFilter.ts'),helper);
await writeFile(path.join(root,'src/lib/components/editor/PudimaxLayerFilter.svelte'),component);
async function edit(file,from,to,guard){const full=path.join(root,file),s=await readFile(full,'utf8');if(s.includes(guard))return;if(!s.includes(from))throw new Error('PUDIMAX group patch anchor missing: '+file);await writeFile(full,s.replace(from,to));}
async function insert(file,marker,value,guard){const full=path.join(root,file),s=await readFile(full,'utf8');if(s.includes(guard))return;const i=s.indexOf(marker);if(i<0)throw new Error('PUDIMAX group insert anchor missing: '+file);await writeFile(full,s.slice(0,i)+value+s.slice(i));}
await edit('src/lib/utils/editor2d/drawPlan.ts','      if (!isPudimaxStructuralFurniture(fi)) continue;',"      if (!pudimaxFilterAllows('furniture', fi) || !isPudimaxStructuralFurniture(fi)) continue;","if (!pudimaxFilterAllows('furniture', fi) || !isPudimaxStructuralFurniture(fi)) continue;");
await insert('src/lib/components/viewer3d/ThreeViewer.svelte',"  import { wallSupportElevation } from '$lib/utils/wallStructuralSupport';\n","  import { pudimaxFilterAllows, pudimaxVisibleGroups } from '$lib/utils/pudimaxElementFilter';\n",'pudimaxVisibleGroups');
await edit('src/lib/components/viewer3d/ThreeViewer.svelte','    for (const [i, fi] of floor.furniture.entries()) {\n      const model = createPlacedFurnitureModel',"    for (const [i, fi] of floor.furniture.entries()) {\n      if (!pudimaxFilterAllows('furniture', fi)) continue;\n      const model = createPlacedFurnitureModel","if (!pudimaxFilterAllows('furniture', fi)) continue;");
await edit('src/lib/components/viewer3d/ThreeViewer.svelte','    buildColumns(floor, wallGroup);',"    if (pudimaxFilterAllows('structures')) buildColumns(floor, wallGroup);","if (pudimaxFilterAllows('structures')) buildColumns(floor, wallGroup);");
await insert('src/lib/components/viewer3d/ThreeViewer.svelte','    const unsubSel = selectedElementId.subscribe((id) => {',"    let firstPudimaxGroupEmission = true;\n    const unsubPudimaxGroups = pudimaxVisibleGroups.subscribe(() => {\n      if (firstPudimaxGroupEmission) { firstPudimaxGroupEmission = false; return; }\n      if (currentFloor) rebuildScene();\n    });\n",'const unsubPudimaxGroups');
await edit('src/lib/components/viewer3d/ThreeViewer.svelte','      unsubSel();','      unsubSel();\n      unsubPudimaxGroups();','unsubPudimaxGroups();');
await edit('src/lib/utils/furnitureElevation.ts','      ring_beam: 260,','      ring_beam: 265,','ring_beam: 265,');
console.log('PUDIMAX structural groups and ring-beam elevation patched.');
