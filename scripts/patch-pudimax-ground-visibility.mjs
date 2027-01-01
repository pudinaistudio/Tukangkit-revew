import { readFileSync, writeFileSync } from 'node:fs';

const file = 'src/lib/components/viewer3d/ThreeViewer.svelte';
let source = readFileSync(file, 'utf8');

const stateAnchor = '  let sceneGround: THREE.Mesh;';
const stateBlock = \`  let sceneGround: THREE.Mesh;
  // PUDIMAX ARCH: presentation controls never alter model elevations or geometry.
  let groundMode = $state<'normal' | 'transparent' | 'hidden'>('normal');
  let groundTransparency = $state(55);
  let groundPanelOpen = $state(false);

  function applyGroundVisibility() {
    if (!sceneGround || !siteFloor) return;
    const transparent = groundMode === 'transparent';
    const opacity = transparent ? 1 - groundTransparency / 100 : 1;
    for (const mesh of [sceneGround, siteFloor]) {
      mesh.visible = groundMode !== 'hidden';
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        material.transparent = transparent;
        material.opacity = opacity;
        material.depthWrite = !transparent;
        material.needsUpdate = true;
      }
    }
    requestRender();
  }

  function setGroundMode(mode: 'normal' | 'transparent' | 'hidden') {
    groundMode = mode;
    applyGroundVisibility();
  }

  function setGroundTransparency(value: number) {
    groundTransparency = Math.max(0, Math.min(100, value));
    applyGroundVisibility();
  }\`;
if (!source.includes('PUDIMAX ARCH: presentation controls never alter model elevations')) {
  if (!source.includes(stateAnchor)) throw new Error('Ground state insertion point not found');
  source = source.replace(stateAnchor, stateBlock);
}

const floorAddAnchor = '    scene.add(floorMesh);';
if (!source.includes('    scene.add(floorMesh);\\n    applyGroundVisibility();')) {
  if (!source.includes(floorAddAnchor)) throw new Error('Site floor creation insertion point not found');
  source = source.replace(floorAddAnchor, floorAddAnchor + '\\n    applyGroundVisibility();');
}

const toolbarMarker = '    <!-- Wall Transparency Toggle -->';
if (!source.includes('data-tk-ground-visibility')) {
  const start = source.indexOf(toolbarMarker);
  if (start < 0) throw new Error('3D toolbar insertion point not found');
  const end = source.indexOf('    </button>', start);
  if (end < 0) throw new Error('Wall transparency button closing tag not found');
  const insertAt = end + '    </button>'.length;
  const controls = \`

    <!-- PUDIMAX ARCH: soil visibility, independent from structural geometry and elevation. -->
    <button
      type="button"
      data-tk-ground-visibility
      onclick={() => groundPanelOpen = !groundPanelOpen}
      class="p-2 rounded-lg transition-colors {groundMode !== 'normal' ? 'bg-amber-600 text-white ring-2 ring-amber-300' : 'bg-black/70 text-white hover:bg-black/80'}"
      title="Pengaturan tampilan tanah"
      aria-label="Pengaturan tampilan tanah"
      aria-expanded={groundPanelOpen}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/>
        <circle cx="12" cy="12" r="3"/>
      </svg>
    </button>
    {#if groundPanelOpen}
      <section data-tk-ground-panel class="absolute right-0 top-12 z-[60] w-64 rounded-xl border border-white/15 bg-slate-950/95 p-3 text-white shadow-xl backdrop-blur">
        <div class="mb-3 flex items-center justify-between gap-2">
          <h3 class="text-sm font-semibold">Tampilan Tanah</h3>
          <button type="button" class="rounded px-2 py-1 text-lg leading-none hover:bg-white/15" aria-label="Tutup pengaturan tanah" onclick={() => groundPanelOpen = false}>×</button>
        </div>
        <div class="grid grid-cols-3 gap-1" role="group" aria-label="Mode tampilan tanah">
          <button type="button" data-tk-ground-mode="normal" aria-pressed={groundMode === 'normal'} onclick={() => setGroundMode('normal')} class="rounded-lg px-2 py-2 text-xs {groundMode === 'normal' ? 'bg-blue-600' : 'bg-white/10 hover:bg-white/20'}">Normal</button>
          <button type="button" data-tk-ground-mode="transparent" aria-pressed={groundMode === 'transparent'} onclick={() => setGroundMode('transparent')} class="rounded-lg px-2 py-2 text-xs {groundMode === 'transparent' ? 'bg-blue-600' : 'bg-white/10 hover:bg-white/20'}">Transparan</button>
          <button type="button" data-tk-ground-mode="hidden" aria-pressed={groundMode === 'hidden'} onclick={() => setGroundMode('hidden')} class="rounded-lg px-2 py-2 text-xs {groundMode === 'hidden' ? 'bg-blue-600' : 'bg-white/10 hover:bg-white/20'}">Sembunyikan</button>
        </div>
        <label class="mt-4 block text-xs text-slate-200" for="tk-ground-transparency">
          Transparansi tanah: <output data-tk-ground-value>{groundTransparency}%</output>
        </label>
        <input
          id="tk-ground-transparency"
          data-tk-ground-slider
          class="mt-2 w-full accent-blue-400"
          type="range"
          min="0"
          max="100"
          step="5"
          value={groundTransparency}
          oninput={(event) => setGroundTransparency(Number(event.currentTarget.value))}
          aria-label="Transparansi tanah 0 sampai 100 persen"
        />
        <p class="mt-2 text-[11px] leading-relaxed text-slate-300">Hanya mengubah tampilan permukaan tanah dan lantai dasar. Posisi, elevasi, ukuran, dan objek struktur tidak diubah.</p>
      </section>
    {/if}\`;
  source = source.slice(0, insertAt) + controls + source.slice(insertAt);
}

writeFileSync(file, source);
console.log('PUDIMAX ARCH ground visibility controls patched.');
