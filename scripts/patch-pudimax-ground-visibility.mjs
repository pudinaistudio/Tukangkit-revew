import { readFileSync, writeFileSync } from 'node:fs';

const file = 'src/lib/components/viewer3d/ThreeViewer.svelte';
let source = readFileSync(file, 'utf8');
const stateAnchor = '  let sceneGround: THREE.Mesh;';
const stateBlock = "  let sceneGround: THREE.Mesh;\n  // PUDIMAX ARCH: presentation controls never alter model elevations or geometry.\n  let groundMode = $state<'normal' | 'transparent' | 'hidden'>('normal');\n  let groundTransparency = $state(85);\n  let groundPanelOpen = $state(false);\n\n  function applyGroundVisibility() {\n    if (!sceneGround || !siteFloor) return;\n    const transparent = groundMode === 'transparent';\n    const opacity = transparent ? 1 - groundTransparency / 100 : 1;\n    for (const mesh of [sceneGround, siteFloor]) {\n      mesh.visible = groundMode !== 'hidden';\n      mesh.renderOrder = transparent ? 1000 : 0;\n      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];\n      for (const material of materials) {\n        material.transparent = transparent;\n        material.opacity = opacity;\n        material.depthWrite = !transparent;\n        material.depthTest = !transparent;\n        material.needsUpdate = true;\n      }\n    }\n    markSceneDirty();\n  }\n\n  function setGroundMode(mode: 'normal' | 'transparent' | 'hidden') {\n    groundMode = mode;\n    applyGroundVisibility();\n  }\n\n  function setGroundTransparency(value: number) {\n    groundTransparency = Math.max(0, Math.min(100, value));\n    applyGroundVisibility();\n  }";
if (!source.includes('PUDIMAX ARCH: presentation controls never alter model elevations')) {
  if (!source.includes(stateAnchor)) throw new Error('Ground state insertion point not found');
  source = source.replace(stateAnchor, stateBlock);
}

const floorAddAnchor = '    scene.add(floorMesh);';
if (!source.includes('    scene.add(floorMesh);\n    applyGroundVisibility();')) {
  if (!source.includes(floorAddAnchor)) throw new Error('Site floor creation insertion point not found');
  source = source.replace(floorAddAnchor, floorAddAnchor + '\n    applyGroundVisibility();');
}

const toolbarMarker = '  <!-- Lighting Controls Toggle Button -->';
if (!source.includes('data-tk-ground-visibility')) {
  const start = source.indexOf(toolbarMarker);
  if (start < 0) throw new Error('3D toolbar insertion point not found');
  const end = source.indexOf('  </button>', start);
  if (end < 0) throw new Error('Wall transparency button closing tag not found');
  const insertAt = end + '  </button>'.length;
  const controls = "\n\n    <div data-tk-ground-control class=\"absolute bottom-4 left-[4.5rem] md:left-[6.5rem] z-[80] flex shrink-0 items-center\" onpointerdown={(event) => event.stopPropagation()}>\n    <!-- PUDIMAX ARCH: soil visibility, independent from structural geometry and elevation. -->\n    <button\n      type=\"button\"\n      data-tk-ground-visibility\n      onpointerdown={(event) => { event.preventDefault(); event.stopPropagation(); groundPanelOpen = !groundPanelOpen; }}\n      class=\"pointer-events-auto relative z-[80] inline-flex min-h-10 min-w-10 touch-manipulation select-none items-center justify-center p-2 rounded-lg transition-colors {groundMode !== 'normal' ? 'bg-amber-600 text-white ring-2 ring-amber-300' : 'bg-black/70 text-white hover:bg-black/80'}\"\n      title=\"Pengaturan tampilan tanah\"\n      aria-label=\"Pengaturan tampilan tanah\"\n      aria-expanded={groundPanelOpen}\n    >\n      <svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\">\n        <path d=\"M6 7h3l2 3h2l2-3h3l2 12h-5l-1-5h-2l-1 5H6L6 7z\"/>\n        <path d=\"M9 7V5h6v2M4 9l2-2m12 0 2 2\"/>\n        <circle cx=\"8.5\" cy=\"14\" r=\"2.5\"/>\n        <circle cx=\"15.5\" cy=\"14\" r=\"2.5\"/>\n      </svg>\n    </button>\n    {#if groundPanelOpen}\n      <section data-tk-ground-panel class=\"pointer-events-auto absolute bottom-full left-0 z-[100] mb-2 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-white/15 bg-slate-950/95 p-3 text-white shadow-xl backdrop-blur\">\n        <div class=\"mb-3 flex items-center justify-between gap-2\">\n          <h3 class=\"text-sm font-semibold\">Tampilan Tanah</h3>\n          <button type=\"button\" class=\"rounded px-2 py-1 text-lg leading-none hover:bg-white/15\" aria-label=\"Tutup pengaturan tanah\" onclick={() => groundPanelOpen = false}>×</button>\n        </div>\n        <div class=\"grid grid-cols-3 gap-1\" role=\"group\" aria-label=\"Mode tampilan tanah\">\n          <button type=\"button\" data-tk-ground-mode=\"normal\" aria-pressed={groundMode === 'normal'} onclick={() => setGroundMode('normal')} class=\"rounded-lg px-2 py-2 text-xs {groundMode === 'normal' ? 'bg-blue-600' : 'bg-white/10 hover:bg-white/20'}\">Normal</button>\n          <button type=\"button\" data-tk-ground-mode=\"transparent\" aria-pressed={groundMode === 'transparent'} onclick={() => setGroundMode('transparent')} class=\"rounded-lg px-2 py-2 text-xs {groundMode === 'transparent' ? 'bg-blue-600' : 'bg-white/10 hover:bg-white/20'}\">Transparan</button>\n          <button type=\"button\" data-tk-ground-mode=\"hidden\" aria-pressed={groundMode === 'hidden'} onclick={() => setGroundMode('hidden')} class=\"rounded-lg px-2 py-2 text-xs {groundMode === 'hidden' ? 'bg-blue-600' : 'bg-white/10 hover:bg-white/20'}\">Sembunyikan</button>\n        </div>\n        <label class=\"mt-4 block text-xs text-slate-200\" for=\"tk-ground-transparency\">\n          Transparansi tanah: <output data-tk-ground-value>{groundTransparency}%</output>\n        </label>\n        <input\n          id=\"tk-ground-transparency\"\n          data-tk-ground-slider\n          class=\"mt-2 w-full accent-blue-400\"\n          type=\"range\"\n          min=\"0\"\n          max=\"100\"\n          step=\"5\"\n          value={groundTransparency}\n          oninput={(event) => setGroundTransparency(Number(event.currentTarget.value))}\n          aria-label=\"Transparansi tanah 0 sampai 100 persen\"\n        />\n        <p class=\"mt-2 text-[11px] leading-relaxed text-slate-300\">Hanya mengubah tampilan permukaan tanah dan lantai dasar. Posisi, elevasi, ukuran, dan objek struktur tidak diubah.</p>\n      </section>\n    {/if}\n    </div>";
  source = source.slice(0, insertAt) + controls + source.slice(insertAt);
}

const rebuildEndAnchor = '    renderedSignature = signature;\n  }\n\n  function applyWallTransparency() {';
if (!source.includes('    // Re-apply ground visibility after every scene rebuild.')) {
  if (!source.includes(rebuildEndAnchor)) throw new Error('Scene rebuild insertion point not found');
  source = source.replace(rebuildEndAnchor, '    renderedSignature = signature;\n    // Re-apply ground visibility after every scene rebuild.\n    applyGroundVisibility();\n  }\n\n  function applyWallTransparency() {');
}

writeFileSync(file, source);
console.log('PUDIMAX ARCH ground visibility controls patched.');
