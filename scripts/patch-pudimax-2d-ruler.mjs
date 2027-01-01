import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

function patch(path, edit) {
  const before = readFileSync(path, 'utf8');
  const after = edit(before);
  if (after !== before) writeFileSync(path, after);
}

const storePath = 'src/lib/stores/pudimaxRuler.ts';
mkdirSync(dirname(storePath), { recursive: true });
writeFileSync(storePath, `import { writable } from 'svelte/store';

// The ruler is a 2D-only drafting aid; it is deliberately not a FurnitureItem or 3D object.
export const pudimaxRulerActive = writable(false);
`);

const componentPath = 'src/lib/components/editor/PudimaxRulerOverlay.svelte';
mkdirSync(dirname(componentPath), { recursive: true });
writeFileSync(componentPath, String.raw`<script lang="ts">
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import { currentProject } from '$lib/stores/project';
  import { pudimaxRulerActive } from '$lib/stores/pudimaxRuler';
  import type { Editor2D } from '$lib/utils/editor2d/context';
  import type { Point } from '$lib/models/types';

  let { ed }: { ed: Editor2D } = $props();
  type Ruler = { id: string; kind: 'straight' | 'curve'; points: Point[] };
  let rulers = $state<Ruler[]>([]);
  let visible = $state(true);
  let undoStack: Ruler[][] = [];
  let redoStack: Ruler[][] = [];
  function cloneRulers(value: Ruler[]) { return value.map(r => ({...r, points:r.points.map(p => ({...p}))})); }
  function recordHistory() { undoStack=[...undoStack,cloneRulers(rulers)].slice(-100); redoStack=[]; }
  function undoRulers() { if(!undoStack.length) return; redoStack=[...redoStack,cloneRulers(rulers)]; rulers=cloneRulers(undoStack[undoStack.length-1]); undoStack=undoStack.slice(0,-1); persist(); }
  function redoRulers() { if(!redoStack.length) return; undoStack=[...undoStack,cloneRulers(rulers)]; rulers=cloneRulers(redoStack[redoStack.length-1]); redoStack=redoStack.slice(0,-1); persist(); }
  let mode = $state<'select' | 'straight' | 'curve'>('straight');
  let draft = $state<Point[]>([]);
  let dragDraft = $state(false);
  let moving: { ruler: number; point: number } | null = null;
  let movingLine: { ruler: number; start: Point; original: Point[] } | null = null;
  let activePointers = new Set<number>();
  let storageKey = '';

  function keyForFloor() {
    const projectId = get(currentProject)?.id ?? 'local';
    const floorId = ed.currentFloor?.id ?? 'floor';
    return 'pudimax-2d-rulers:' + projectId + ':' + floorId;
  }
  function persist() {
    if (!storageKey) return;
    try { localStorage.setItem(storageKey, JSON.stringify({ rulers, visible })); } catch { /* Keep drawing usable if storage is unavailable. */ }
  }
  function load() {
    storageKey = keyForFloor();
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
      rulers = Array.isArray(saved?.rulers) ? saved.rulers.filter((r: any) => r && (r.kind === 'straight' || r.kind === 'curve') && Array.isArray(r.points) && r.points.length >= 2) : [];
      visible = saved?.visible !== false;
    } catch { rulers = []; visible = true; }
  }
  onMount(load);
  $effect(() => {
    const floorId = ed.currentFloor?.id;
    const projectId = get(currentProject)?.id;
    if (floorId || projectId) load();
  });

  function world(e: PointerEvent): Point {
    const rect = ed.canvas.getBoundingClientRect();
    return ed.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
  }
  function snapPoint(p: Point): Point {
    return { x: ed.snap(p.x), y: ed.snap(p.y) };
  }
  function length(points: Point[], kind: 'straight' | 'curve') {
    if (points.length < 2) return 0;
    if (kind === 'straight') return Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
    const samples: Point[] = [];
    const catmull = (p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point => {
      const t2=t*t, t3=t2*t;
      return { x: .5*((2*p1.x)+(-p0.x+p2.x)*t+(2*p0.x-5*p1.x+4*p2.x-p3.x)*t2+(-p0.x+3*p1.x-3*p2.x+p3.x)*t3),
        y: .5*((2*p1.y)+(-p0.y+p2.y)*t+(2*p0.y-5*p1.y+4*p2.y-p3.y)*t2+(-p0.y+3*p1.y-3*p2.y+p3.y)*t3) };
    };
    const pts = points.length === 2 ? [points[0], points[0], points[1], points[1]] : points;
    if (pts.length === 4 && points.length === 2) return Math.hypot(points[1].x-points[0].x,points[1].y-points[0].y);
    for (let i=0;i<pts.length-1;i++) {
      const p0=pts[Math.max(0,i-1)], p1=pts[i], p2=pts[i+1], p3=pts[Math.min(pts.length-1,i+2)];
      for(let j=0;j<=20;j++) samples.push(catmull(p0,p1,p2,p3,j/20));
    }
    let total=0;
    for(let i=1;i<samples.length;i++) total += Math.hypot(samples[i].x-samples[i-1].x,samples[i].y-samples[i-1].y);
    return total;
  }
  function screenPath(points: Point[], kind: 'straight' | 'curve') {
    const p = points.map(v => ed.worldToScreen(v.x,v.y));
    if (p.length < 2) return '';
    if (kind === 'straight' || p.length === 2) return 'M ' + p[0].x + ' ' + p[0].y + ' L ' + p[p.length-1].x + ' ' + p[p.length-1].y;
    // Catmull-Rom converted to cubic Bezier: a smooth editable curve through every placed point.
    let d = 'M ' + p[0].x + ' ' + p[0].y;
    for(let i=0;i<p.length-1;i++) {
      const a=p[Math.max(0,i-1)], b=p[i], c=p[i+1], z=p[Math.min(p.length-1,i+2)];
      const c1={x:b.x+(c.x-a.x)/6,y:b.y+(c.y-a.y)/6};
      const c2={x:c.x-(z.x-b.x)/6,y:c.y-(z.y-b.y)/6};
      d += ' C ' + c1.x + ' ' + c1.y + ', ' + c2.x + ' ' + c2.y + ', ' + c.x + ' ' + c.y;
    }
    return d;
  }
  function labelPoint(points: Point[]) {
    const p=ed.worldToScreen((points[0].x+points[points.length-1].x)/2,(points[0].y+points[points.length-1].y)/2);
    return {x:p.x+10,y:p.y-12};
  }
  function formatted(value: number) {
    return value >= 100 ? (value/100).toFixed(2)+' m' : value.toFixed(0)+' cm';
  }
  function pointIndex(e: PointerEvent) {
    const target=e.target as SVGElement;
    const pi=target?.getAttribute?.('data-point');
    const ri=target?.getAttribute?.('data-ruler');
    return pi !== null && ri !== null ? {point:Number(pi),ruler:Number(ri)} : null;
  }
  function down(e: PointerEvent) {
    if (!$pudimaxRulerActive || !visible) return;
    activePointers.add(e.pointerId);
    if(activePointers.size > 1) { draft=[]; dragDraft=false; moving=null; movingLine=null; return; }
    const target=e.target as SVGElement;
    const hit=pointIndex(e);
    const lineIndex=Number(target?.getAttribute?.('data-ruler'));
    if(mode==='select') {
      if(hit && rulers[hit.ruler]) { recordHistory(); moving=hit; (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId); e.preventDefault(); return; }
      if(Number.isInteger(lineIndex) && target?.getAttribute?.('data-ruler') !== null && rulers[lineIndex]) {
        recordHistory(); movingLine={ruler:lineIndex,start:world(e),original:rulers[lineIndex].points.map(p=>({...p}))};
        (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId); e.preventDefault();
      }
      return;
    }
    if(hit && rulers[hit.ruler]) { recordHistory(); moving=hit; (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId); e.preventDefault(); return; }
    const p=snapPoint(world(e));
    if(mode==='straight') { draft=[p]; dragDraft=true; }
    else { draft=[...draft,p]; }
    (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function move(e: PointerEvent) {
    const p=snapPoint(world(e));
    if(activePointers.size > 1) return;
    if(movingLine) {
      const dx=p.x-movingLine.start.x, dy=p.y-movingLine.start.y;
      rulers[movingLine.ruler].points=movingLine.original.map(q=>({x:q.x+dx,y:q.y+dy}));
      rulers=[...rulers]; persist(); return;
    }
    if(moving) {
      rulers[moving.ruler].points[moving.point]=p;
      rulers=[...rulers]; persist(); return;
    }
    if(dragDraft && draft.length===1) draft=[draft[0],p];
  }
  function up(e: PointerEvent) {
    activePointers.delete(e.pointerId);
    if(movingLine) { movingLine=null; persist(); return; }
    if(moving) { moving=null; persist(); return; }
    if(dragDraft && draft.length===2) {
      if(Math.hypot(draft[1].x-draft[0].x,draft[1].y-draft[0].y)>1) { recordHistory(); rulers=[...rulers,{id:crypto.randomUUID(),kind:'straight',points:draft}]; }
      draft=[]; dragDraft=false; persist();
    }
  }
  function finishCurve() {
    if(draft.length>=2) { recordHistory(); rulers=[...rulers,{id:crypto.randomUUID(),kind:'curve',points:draft}]; }
    draft=[]; persist();
  }
  function undoPoint() {
    if (draft.length > 0) { draft=draft.slice(0,-1); return; }
    undoRulers();
  }
  function clearAll() { if(confirm('Hapus semua garis penggaris pada lantai ini?')) { if(rulers.length) recordHistory(); rulers=[]; draft=[]; persist(); } }
  function toggleVisible() { visible=!visible; persist(); }
  // The ruler overlay sits above the canvas, so the canvas touch handler cannot receive
  // pinch gestures while the ruler is active. Route two-finger gestures to the editor camera.
  let pinch: { dist: number; cx: number; cy: number } | null = null;
  function touchStart(e: TouchEvent) {
    if (e.touches.length < 2) return;
    e.preventDefault();
    draft=[]; dragDraft=false; moving=null; movingLine=null; activePointers.clear();
    const a=e.touches[0], b=e.touches[1];
    pinch={dist:Math.hypot(b.clientX-a.clientX,b.clientY-a.clientY),cx:(a.clientX+b.clientX)/2,cy:(a.clientY+b.clientY)/2};
  }
  function touchMove(e: TouchEvent) {
    if (!pinch || e.touches.length < 2) return;
    e.preventDefault();
    const a=e.touches[0], b=e.touches[1];
    const dist=Math.hypot(b.clientX-a.clientX,b.clientY-a.clientY);
    const cx=(a.clientX+b.clientX)/2, cy=(a.clientY+b.clientY)/2;
    const rect=ed.canvas.getBoundingClientRect(), sx=cx-rect.left, sy=cy-rect.top;
    const oldSx=pinch.cx-rect.left, oldSy=pinch.cy-rect.top;
    const nextZoom=Math.max(ed.minimumZoom,Math.min(10,ed.zoom*(dist/(pinch.dist||dist))));
    // Keep the world point beneath the previous pinch midpoint anchored beneath the new midpoint.
    const wx=(oldSx-ed.width/2)/ed.zoom+ed.camX, wy=(oldSy-ed.height/2)/ed.zoom+ed.camY;
    ed.camX=wx-(sx-ed.width/2)/nextZoom;
    ed.camY=wy-(sy-ed.height/2)/nextZoom;
    ed.zoom=nextZoom; ed.markDirty();
    pinch={dist,cx,cy};
  }
  function touchEnd(e: TouchEvent) {
    if (pinch) {
      e.preventDefault();
      if (e.touches.length < 2) pinch=null;
    }
  }
  function cancel() { draft=[]; dragDraft=false; moving=null; movingLine=null; pinch=null; pudimaxRulerActive.set(false); }
</script>

{#if $pudimaxRulerActive}
  <div class="absolute inset-0 z-30" data-pudimax-ruler-ui>
    <div class="absolute right-2 top-1/2 -translate-y-1/2 z-40 flex flex-col items-center gap-1 rounded-xl border border-slate-300 bg-white/95 p-1 shadow-lg">
      <button type="button" aria-label="Pilih dan pindahkan garis" title="Pilih / pindahkan" class="w-9 h-9 flex items-center justify-center rounded-lg {mode==='select'?'bg-blue-600 text-white':'bg-slate-100 text-slate-700'}" onclick={() => {mode='select';draft=[];dragDraft=false;}}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m5 3 14 10-7 1-3 7z"/></svg></button>
      <button type="button" aria-label="Penggaris lurus" title="Garis lurus" class="w-9 h-9 flex items-center justify-center rounded-lg {mode==='straight'?'bg-blue-600 text-white':'bg-slate-100 text-slate-700'}" onclick={() => {mode='straight';draft=[];}}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 19 20 5M7 16l2 2m2-7 2 2m2-7 2 2"/></svg></button>
      <button type="button" aria-label="Penggaris melengkung" title="Garis melengkung" class="w-9 h-9 flex items-center justify-center rounded-lg {mode==='curve'?'bg-blue-600 text-white':'bg-slate-100 text-slate-700'}" onclick={() => {mode='curve';draft=[];}}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 18c4-13 14-13 18-2"/><circle cx="3" cy="18" r="1.5"/><circle cx="21" cy="16" r="1.5"/></svg></button>
      {#if mode==='curve'}<button type="button" aria-label="Selesaikan garis lengkung" title="Selesai titik" class="w-9 h-9 flex items-center justify-center rounded-lg bg-blue-600 text-white" onclick={finishCurve}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg></button>{/if}
      <button type="button" aria-label="Undo" title="Undo titik atau garis" class="w-9 h-9 flex items-center justify-center rounded-lg bg-slate-100 text-slate-700" onclick={undoPoint}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"/><path d="M5 13a8 8 0 1 0 2-6L3 13"/></svg></button>
      <button type="button" aria-label="Redo" title="Ulangi perubahan" class="w-9 h-9 flex items-center justify-center rounded-lg bg-slate-100 text-slate-700" onclick={redoRulers}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 7v6h-6"/><path d="M19 13a8 8 0 1 1-2-6l4 6"/></svg></button>
      <button type="button" aria-label={visible?'Sembunyikan penggaris':'Tampilkan penggaris'} title={visible?'Sembunyikan':'Tampilkan'} class="w-9 h-9 flex items-center justify-center rounded-lg bg-slate-100 text-slate-700" onclick={toggleVisible}>{#if visible}<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>{:else}<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m3 3 18 18M10.6 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-4 4.7M6.2 6.2C3.5 8 2 12 2 12s3.5 7 10 7c1.4 0 2.6-.3 3.7-.8"/></svg>{/if}</button>
      <button type="button" aria-label="Hapus semua garis" title="Hapus semua" class="w-9 h-9 flex items-center justify-center rounded-lg bg-slate-100 text-slate-700" onclick={clearAll}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></svg></button>
      <button type="button" aria-label="Tutup penggaris" title="Tutup" class="w-9 h-9 flex items-center justify-center rounded-lg bg-slate-800 text-white" onclick={cancel}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
    </div>
    <svg class="absolute inset-0 h-full w-full" viewBox="0 0 {ed.width} {ed.height}" preserveAspectRatio="none"
      onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} onpointerleave={up}
      ontouchstart={touchStart} ontouchmove={touchMove} ontouchend={touchEnd} ontouchcancel={touchEnd}
      style:touch-action="none">
      {#if visible}
        {#each rulers as ruler,ri (ruler.id)}
          <path data-ruler={ri} d={screenPath(ruler.points,ruler.kind)} fill="none" stroke="#0ea5e9" stroke-width="2.5" stroke-dasharray="7 4" vector-effect="non-scaling-stroke"/>
          <text x={labelPoint(ruler.points).x} y={labelPoint(ruler.points).y} fill="#075985" stroke="white" stroke-width="3" paint-order="stroke" font-size="13" font-weight="700">{formatted(length(ruler.points,ruler.kind))}</text>
          {#each ruler.points as point,pi}
            <circle data-ruler={ri} data-point={pi} cx={ed.worldToScreen(point.x,point.y).x} cy={ed.worldToScreen(point.x,point.y).y} r="6" fill="#f8fafc" stroke="#0284c7" stroke-width="2"/>
          {/each}
        {/each}
      {/if}
      {#if draft.length>0}
        <path d={screenPath(draft,mode==='curve'?'curve':'straight')} fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>
        {#each draft as point}
          <circle cx={ed.worldToScreen(point.x,point.y).x} cy={ed.worldToScreen(point.x,point.y).y} r="5" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
        {/each}
      {/if}
    </svg>
    <div class="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-lg bg-slate-900/85 px-3 py-1.5 text-xs text-white pointer-events-none">
      {mode==='select'?'Pilih garis lalu tarik untuk memindahkannya. Zoom kanvas gunakan dua jari.':mode==='straight'?'Tarik dari titik awal ke titik akhir.':'Ketuk beberapa titik, geser titik biru untuk membentuk lengkungan, lalu Selesai titik.'}
    </div>
  </div>
{:else}
  {#if rulers.length>0 && visible}
    <svg class="pointer-events-none absolute inset-0 z-10 h-full w-full" viewBox="0 0 {ed.width} {ed.height}" preserveAspectRatio="none">
      {#each rulers as ruler}
        <path d={screenPath(ruler.points,ruler.kind)} fill="none" stroke="#0ea5e9" stroke-width="2.5" stroke-dasharray="7 4" vector-effect="non-scaling-stroke"/>
        <text x={labelPoint(ruler.points).x} y={labelPoint(ruler.points).y} fill="#075985" stroke="white" stroke-width="3" paint-order="stroke" font-size="13" font-weight="700">{formatted(length(ruler.points,ruler.kind))}</text>
      {/each}
    </svg>
  {/if}
{/if}
`);

patch('src/lib/components/sidebar/BuildPanel.svelte', (source) => {
  const importAnchor = "import ObjectsPanel from './objects/ObjectsPanel.svelte';";
  if (!source.includes(importAnchor)) throw new Error('BuildPanel import anchor missing');
  if (!source.includes("import { pudimaxRulerActive } from '$lib/stores/pudimaxRuler';")) source = source.replace(importAnchor, importAnchor + "\n  import { pudimaxRulerActive } from '$lib/stores/pudimaxRuler';");
  const wallEnd = `        </button>\n\n        <h3 class="text-xs font-semibold text-gray-400 uppercase mb-2 mt-3">{$t('buildTools.structure')}</h3>`;
  if (!source.includes('data-pudimax-ruler-button')) {
    if (!source.includes(wallEnd)) throw new Error('BuildPanel Draw Wall insertion anchor missing');
    const button = `        <button type="button" data-pudimax-ruler-button aria-label="Penggaris 2D" title="Penggaris 2D"
          class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors {$pudimaxRulerActive ? 'bg-blue-50 text-slate-800 ring-1 ring-blue-200' : 'hover:bg-gray-50 text-gray-700'}"
          aria-pressed={$pudimaxRulerActive} onclick={() => pudimaxRulerActive.update(v => !v)}>
          <div class="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h18v10H3z"/><path d="M7 7v4M11 7v2M15 7v4M19 7v2"/></svg>
          </div>
          <div class="text-left"><div class="font-medium">Penggaris</div><div class="text-xs text-gray-400">Panduan ukuran denah 2D</div></div>
        </button>

`;
    source = source.replace(wallEnd, `        </button>\n\n${button}        <h3 class="text-xs font-semibold text-gray-400 uppercase mb-2 mt-3">{$t('buildTools.structure')}</h3>`);
  }
  return source;
});

patch('src/lib/components/editor/FloorPlanCanvas.svelte', (source) => {
  const importAnchor = "import ContextMenu from './ContextMenu.svelte';";
  if (!source.includes(importAnchor)) throw new Error('FloorPlanCanvas component import anchor missing');
  if (!source.includes("import PudimaxRulerOverlay from './PudimaxRulerOverlay.svelte';")) source = source.replace(importAnchor, importAnchor + "\n  import PudimaxRulerOverlay from './PudimaxRulerOverlay.svelte';");
  const canvasAnchor = `  ></canvas>\n  <p id="plan-keyboard-help"`;
  if (!source.includes('PudimaxRulerOverlay')) throw new Error('Ruler overlay import missing');
  if (!source.includes('<PudimaxRulerOverlay')) {
    if (!source.includes(canvasAnchor)) throw new Error('FloorPlanCanvas canvas insertion anchor missing');
    source = source.replace(canvasAnchor, `  ></canvas>\n  <PudimaxRulerOverlay {ed} />\n  <p id="plan-keyboard-help"`);
  }
  return source;
});

console.log('Installed the PUDIMAX ARCH 2D-only ruler: straight drag, multi-point editable curves, visible dimensions, and per-project/per-floor local persistence.');
