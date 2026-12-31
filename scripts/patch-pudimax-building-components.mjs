import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
const root = process.cwd();
async function insertBefore(file, marker, insertion, guard) {
  const full = path.join(root, file);
  const source = await readFile(full, 'utf8');
  if (source.includes(guard)) return;
  const at = source.indexOf(marker);
  if (at < 0) throw new Error('PUDIMAX ARCH insert marker missing: ' + file + ' / ' + marker);
  await writeFile(full, source.slice(0, at) + insertion + source.slice(at));
}
async function replaceExact(file, from, to, guard) {
  const full = path.join(root, file);
  const source = await readFile(full, 'utf8');
  if (source.includes(guard)) return;
  if (!source.includes(from)) throw new Error('PUDIMAX ARCH replacement marker missing: ' + file + ' / ' + from);
  await writeFile(full, source.replace(from, to));
}
async function replaceIfPresent(file, from, to) {
  const full = path.join(root, file);
  const source = await readFile(full, 'utf8');
  if (source.includes(to)) return;
  if (!source.includes(from)) throw new Error('PUDIMAX ARCH test count marker missing: ' + file + ' / ' + from);
  await writeFile(full, source.replace(from, to));
}
const catalogAdd =
"  // PUDIMAX ARCH — editable visual components; dimensions are not structural design values.\n" +
"  { id: 'concrete_column', name: 'Kolom Beton', category: 'Structures', icon: '▥', color: '#9ca3af', width: 25, depth: 25, height: 300 },\n" +
"  { id: 'concrete_beam', name: 'Balok Beton', category: 'Structures', icon: '▬', color: '#9ca3af', width: 20, depth: 300, height: 30 },\n" +
"  { id: 'sloof_beam', name: 'Sloof Beton', category: 'Structures', icon: '▬', color: '#78716c', width: 20, depth: 300, height: 25 },\n" +
"  { id: 'ring_beam', name: 'Ring Balok', category: 'Structures', icon: '▬', color: '#a8a29e', width: 15, depth: 300, height: 20 },\n" +
"  { id: 'pad_footing', name: 'Pondasi Telapak', category: 'Structures', icon: '▣', color: '#a1a1aa', width: 100, depth: 100, height: 45 },\n" +
"  { id: 'strip_footing', name: 'Batu Pondasi', category: 'Structures', icon: '▤', color: '#8b8174', width: 60, depth: 300, height: 45 },\n" +
"  { id: 'concrete_slab', name: 'Pelat Beton', category: 'Structures', icon: '▱', color: '#9ca3af', width: 300, depth: 300, height: 12 },\n";
await insertBefore('src/lib/utils/furnitureCatalog.ts',
"  { id: 'raised_bed', name: 'Raised Bed', category: 'Structures', icon: '🌱', color: '#7B5B3A', width: 180, depth: 90, height: 40 },\n",
catalogAdd, "id: 'concrete_column'");
await replaceExact('src/lib/utils/objectTaxonomy.ts',
"    'garage_door_single', 'garage_door_double', ...planters] },\n",
"    'garage_door_single', 'garage_door_double', ...planters, 'concrete_column', 'concrete_beam', 'sloof_beam', 'ring_beam', 'pad_footing', 'strip_footing', 'concrete_slab'] },\n",
"'concrete_column'");
await insertBefore('src/lib/utils/objectTaxonomy.ts',
"  { id: 'pool', label: 'catalogCategories.poolSpa', furniture: [...pools, 'lounger', 'umbrella', 'deck_patio'] },\n",
"  { id: 'building-components', label: 'catalogCategories.structures', furniture: ['concrete_column', 'concrete_beam', 'sloof_beam', 'ring_beam', 'pad_footing', 'strip_footing', 'concrete_slab'] },\n",
"'building-components'");
const modelCases =
"    case 'concrete_column':\n      createBuildingComponent(group, w, d, h, color, 'column');\n      break;\n" +
"    case 'concrete_beam':\n    case 'sloof_beam':\n    case 'ring_beam':\n      createBuildingComponent(group, w, d, h, color, 'beam');\n      break;\n" +
"    case 'pad_footing':\n      createBuildingComponent(group, w, d, h, color, 'pad');\n      break;\n" +
"    case 'strip_footing':\n      createBuildingComponent(group, w, d, h, color, 'strip');\n      break;\n" +
"    case 'concrete_slab':\n      createBuildingComponent(group, w, d, h, color, 'slab');\n      break;\n";
await insertBefore('src/lib/utils/furnitureModels3d.ts', "    default:\n      // Fallback to simple box\n", modelCases, "createBuildingComponent(group, w, d, h, color, 'column')");
const modelHelper = `// PUDIMAX ARCH — parametric reinforced-concrete visuals. Dimensions remain editable; reinforcement is illustrative only.
function createBuildingComponent(group: THREE.Group, w: number, d: number, h: number, color: string, kind: 'column' | 'beam' | 'pad' | 'strip' | 'slab'): void {
  const concrete = new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, transparent: false, opacity: 1, depthWrite: true });
  const edge = createMaterial('#737b83', 0.9, 0);
  const steel = new THREE.MeshStandardMaterial({ color: '#526f86', roughness: 0.34, metalness: 0.82 });
  const tieSteel = new THREE.MeshStandardMaterial({ color: '#9a6b36', roughness: 0.38, metalness: 0.78 });
  group.userData.pudimaxBuildingComponent = kind;
  const addBox = (sx: number, sy: number, sz: number, x: number, y: number, z: number, material = concrete) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.1, sx), Math.max(0.1, sy), Math.max(0.1, sz)), material);
    mesh.userData.pudimaxRole = material === concrete ? 'concrete' : 'detail';
    mesh.position.set(x, y, z); mesh.renderOrder = material === concrete ? 2 : 3; group.add(mesh);
  };
  const rod = (start: THREE.Vector3, end: THREE.Vector3, radius: number, material = steel) => {
    const delta = new THREE.Vector3().subVectors(end, start);
    const length = delta.length();
    if (length <= 0.1) return;
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 8), material);
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    mesh.userData.pudimaxRole = 'rebar'; mesh.visible = false;
    mesh.renderOrder = 4; group.add(mesh);
  };
  const stirrupXZ = (y: number, sx: number, sz: number, radius: number) => {
    const x0=-sx/2,x1=sx/2,z0=-sz/2,z1=sz/2;
    rod(new THREE.Vector3(x0,y,z0),new THREE.Vector3(x1,y,z0),radius,tieSteel);
    rod(new THREE.Vector3(x1,y,z0),new THREE.Vector3(x1,y,z1),radius,tieSteel);
    rod(new THREE.Vector3(x1,y,z1),new THREE.Vector3(x0,y,z1),radius,tieSteel);
    rod(new THREE.Vector3(x0,y,z1),new THREE.Vector3(x0,y,z0),radius,tieSteel);
  };
  const stirrupXY = (z: number, sx: number, sy: number, radius: number) => {
    const x0=-sx/2,x1=sx/2;
    rod(new THREE.Vector3(x0,cover,z),new THREE.Vector3(x1,cover,z),radius,tieSteel);
    rod(new THREE.Vector3(x1,cover,z),new THREE.Vector3(x1,h-cover,z),radius,tieSteel);
    rod(new THREE.Vector3(x1,h-cover,z),new THREE.Vector3(x0,h-cover,z),radius,tieSteel);
    rod(new THREE.Vector3(x0,h-cover,z),new THREE.Vector3(x0,cover,z),radius,tieSteel);
  };
  const cover = Math.max(2.5, Math.min(w, d, h) * 0.10);
  const barR = Math.max(1.2, Math.min(w, d, h) * 0.012);
  if (kind === 'column') {
    addBox(w, h, d, 0, h/2, 0);
    const xs=[-w/2+cover+barR,w/2-cover-barR], zs=[-d/2+cover+barR,d/2-cover-barR];
    for (const x of xs) for (const z of zs) rod(new THREE.Vector3(x,-Math.min(10,h*.08),z),new THREE.Vector3(x,h+Math.min(10,h*.08),z),barR);
    const step=Math.max(12,Math.min(22,h/8));
    for(let y=cover;y<h-cover;y+=step) stirrupXZ(y,Math.max(1,w-2*cover),Math.max(1,d-2*cover),Math.max(.8,barR*.58));
  } else if (kind === 'beam') {
    addBox(w,h,d,0,h/2,0);
    const xOffsets=[-w/2+cover+barR,w/2-cover-barR], yOffsets=[cover+barR,h-cover-barR];
    for(const x of xOffsets) for(const y of yOffsets) rod(new THREE.Vector3(x,y,-d/2-12),new THREE.Vector3(x,y,d/2+12),barR);
    const step=Math.max(12,Math.min(22,d/10));
    for(let z=-d/2+cover;z<=d/2-cover;z+=step) stirrupXY(z,Math.max(1,w-2*cover),Math.max(1,h-2*cover),Math.max(.8,barR*.58));
  } else if (kind === 'pad') {
    const baseH=h*.28;
    addBox(w,baseH,d,0,baseH/2,0);
    addBox(w*.38,h*.72,d*.38,0,baseH+h*.72/2,0);
    const lowerY=Math.max(cover+barR,baseH*.34);
    const upperY=lowerY+barR*2.2;
    const nX=Math.max(3,Math.min(12,Math.floor(w/22))), nZ=Math.max(3,Math.min(12,Math.floor(d/22)));
    const gridX:number[]=[], gridZ:number[]=[];
    for(let i=0;i<nX;i++) gridX.push(-w/2+cover+i*(w-2*cover)/(nX-1));
    for(let i=0;i<nZ;i++) gridZ.push(-d/2+cover+i*(d-2*cover)/(nZ-1));
    // Bottom mat: two crossing directions at separate elevations, giving the cage real depth.
    for(const x of gridX) rod(new THREE.Vector3(x,lowerY,-d/2+cover),new THREE.Vector3(x,lowerY,d/2-cover),barR);
    for(const z of gridZ) rod(new THREE.Vector3(-w/2+cover,upperY,z),new THREE.Vector3(w/2-cover,upperY,z),barR);
    // Concrete cover blocks lift the lowest bars clear of the footing's underside.
    const spacerSize=Math.max(5,Math.min(8,w*.07));
    const spacerH=Math.max(2,lowerY-barR);
    const supportXs=[-w*.30,0,w*.30], supportZs=[-d*.30,0,d*.30];
    for(const x of supportXs) for(const z of supportZs) {
      const spacer=new THREE.Mesh(new THREE.BoxGeometry(spacerSize,spacerH,spacerSize),edge);
      spacer.position.set(x,spacerH/2,z);
      spacer.userData.pudimaxRole='detail';
      spacer.renderOrder=3;
      group.add(spacer);
    }
    const starterW=w*.38*.30, starterD=d*.38*.30, starterH=Math.max(18,h*.65);
    const hookY=Math.max(cover+barR,lowerY+barR*2.2);
    const hookLength=Math.max(12,Math.min(w,d)*.14);
    for(const x of [-starterW,starterW]) for(const z of [-starterD,starterD]) {
      // Starter bars rise from hooked anchorage legs and continue into the column pedestal.
      rod(new THREE.Vector3(x,hookY,z),new THREE.Vector3(x,baseH+starterH,z),barR);
      rod(new THREE.Vector3(x,hookY,z),new THREE.Vector3(x-Math.sign(x)*hookLength,hookY,z),barR);
    }
  } else if (kind === 'strip') {
    const stonePalette = ['#77766f', '#8b8980', '#a19b8d', '#686d6b', '#aaa18f', '#817b70'];
    const across = Math.max(2, Math.ceil(w / 22)), along = Math.max(4, Math.ceil(d / 28)), courses = 3;
    const cellW = w / across, cellD = d / along, courseH = h / courses;
    for (let course = 0; course < courses; course++) for (let row = 0; row < along; row++) for (let col = 0; col < across; col++) {
      const seed = (course * 37 + row * 17 + col * 13) % 11;
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), createMaterial(stonePalette[(seed + row + col) % stonePalette.length], 0.96, 0));
      stone.scale.set(cellW * (0.49 + (seed % 3) * 0.035), courseH * 0.62, cellD * (0.47 + ((seed + 1) % 3) * 0.035));
      stone.position.set(-w/2+cellW*(col+.5)+((seed%3)-1)*cellW*.07,courseH*(course+.5),-d/2+cellD*(row+.5)+(((seed*3)%3)-1)*cellD*.07);
      group.add(stone);
    }
  } else {
    addBox(w,h,d,0,h/2,0);
    const y=Math.max(2.5,h*.22), nX=Math.max(3,Math.min(16,Math.floor(w/28))), nZ=Math.max(3,Math.min(16,Math.floor(d/28)));
    for(let i=0;i<nX;i++){const x=-w/2+cover+i*(w-2*cover)/(nX-1);rod(new THREE.Vector3(x,y,-d/2+cover),new THREE.Vector3(x,y,d/2-cover),barR);}
    for(let i=0;i<nZ;i++){const z=-d/2+cover+i*(d-2*cover)/(nZ-1);rod(new THREE.Vector3(-w/2+cover,y,z),new THREE.Vector3(w/2-cover,y,z),barR);}
  }
}

`;
await insertBefore('src/lib/utils/furnitureModels3d.ts', "// Living Room furniture\n", modelHelper, "function createBuildingComponent");
const iconHelpers =
"const drawStructuralColumn: DrawFn = (ctx, w, d) => { ctx.fillRect(-w/2, -d/2, w, d); ctx.strokeRect(-w/2, -d/2, w, d); ctx.strokeRect(-w*0.25, -d*0.25, w*0.5, d*0.5); };\n" +
"const drawStructuralBeam: DrawFn = (ctx, w, d) => { ctx.fillRect(-w/2, -d/2, w, d); ctx.strokeRect(-w/2, -d/2, w, d); ctx.beginPath(); ctx.moveTo(-w*0.35, 0); ctx.lineTo(w*0.35, 0); ctx.stroke(); };\n" +
"const drawPadFooting: DrawFn = (ctx, w, d) => { ctx.fillRect(-w/2, -d/2, w, d); ctx.strokeRect(-w/2, -d/2, w, d); ctx.strokeRect(-w*0.3, -d*0.3, w*0.6, d*0.6); ctx.strokeRect(-w*0.12, -d*0.12, w*0.24, d*0.24); };\n" +
"const drawStripFooting: DrawFn = (ctx, w, d) => { ctx.fillStyle = '#8b8174'; ctx.fillRect(-w/2, -d/2, w, d); ctx.strokeRect(-w/2, -d/2, w, d); const rows = Math.max(3, Math.floor(d/18)); const cols = Math.max(2, Math.floor(w/18)); for (let y=0;y<rows;y++) for (let x=0;x<cols;x++) { const cx=-w/2+(x+.5)*w/cols+(y%2?w/(cols*4):0); const cy=-d/2+(y+.5)*d/rows; ctx.beginPath(); ctx.ellipse(cx,cy,w/cols*.42,d/rows*.38,((x+y)%3)*.12,0,Math.PI*2); ctx.fillStyle=['#77766f','#a19b8d','#686d6b','#aaa18f'][(x*3+y)%4]; ctx.fill(); ctx.stroke(); } };\n" +
"const drawConcreteSlab: DrawFn = (ctx, w, d) => { ctx.fillRect(-w/2, -d/2, w, d); ctx.strokeRect(-w/2, -d/2, w, d); ctx.beginPath(); ctx.moveTo(-w*0.4, 0); ctx.lineTo(w*0.4, 0); ctx.moveTo(0, -d*0.4); ctx.lineTo(0, d*0.4); ctx.stroke(); };\n\n";
await insertBefore('src/lib/utils/furnitureIcons.ts', "/** Registry mapping catalogId → custom draw function */\n", iconHelpers, "const drawStructuralColumn");
await insertBefore('src/lib/utils/furnitureIcons.ts', "  sofa: drawSofa,\n",
"  concrete_column: drawStructuralColumn,\n  concrete_beam: drawStructuralBeam,\n  sloof_beam: drawStructuralBeam,\n  ring_beam: drawStructuralBeam,\n  pad_footing: drawPadFooting,\n  strip_footing: drawStripFooting,\n  concrete_slab: drawConcreteSlab,\n",
"  concrete_column: drawStructuralColumn,");
const setObjectsTest = path.join(root, 'tests/set-objects.test.ts');
let setObjectsSource = await readFile(setObjectsTest, 'utf8');
setObjectsSource = setObjectsSource
  .replace('expect(furnitureCatalog.filter(item => !item.set)).toHaveLength(196);', 'expect(furnitureCatalog.filter(item => !item.set)).toHaveLength(203);')
  .replace('expect(furnitureCatalog).toHaveLength(262);', 'expect(furnitureCatalog).toHaveLength(269);')
  .replace('new Set(furnitureCatalog.map(item => item.id)).size).toBe(262);', 'new Set(furnitureCatalog.map(item => item.id)).size).toBe(269);');
if (setObjectsSource.includes('expect(furnitureCatalog).toHaveLength(262);') ||
    setObjectsSource.includes('new Set(furnitureCatalog.map(item => item.id)).size).toBe(262);')) {
  throw new Error('PUDIMAX ARCH set-objects catalog counts were not updated');
}
await writeFile(setObjectsTest, setObjectsSource);
const taxonomyTest = path.join(root, 'tests/object-taxonomy.test.ts');
let taxonomySource = await readFile(taxonomyTest, 'utf8');
taxonomySource = taxonomySource.replace("expect(idsOf('general')).toHaveLength(196);", "expect(idsOf('general')).toHaveLength(203);");
await writeFile(taxonomyTest, taxonomySource);
console.log('Updated catalog regression counts for seven PUDIMAX ARCH building components.');

await insertBefore('src/lib/components/sidebar/BuildPanel.svelte',
"  import ObjectsPanel from './objects/ObjectsPanel.svelte';\n",
"  import { furnitureCatalog } from '$lib/utils/furnitureCatalog';\n" +
"  import { furnitureName } from '$lib/i18n/furnitureNames';\n" +
"  import { locale } from '$lib/i18n';\n" +
"  import { noteRecentFurniture } from '$lib/stores/objectShelf';\n" +
"  import FurnitureThumbnail from './FurnitureThumbnail.svelte';\n",
"import { furnitureCatalog }");
await insertBefore('src/lib/components/sidebar/BuildPanel.svelte',
"  function setTool(tool: Tool) {\n",
"  const pudimaxBuildingComponents = furnitureCatalog.filter(item => ['concrete_column', 'concrete_beam', 'sloof_beam', 'ring_beam', 'pad_footing', 'strip_footing', 'concrete_slab'].includes(item.id));\n" +
"  function placePudimaxBuildingComponent(item: (typeof pudimaxBuildingComponents)[number]) {\n" +
"    selectedTool.set('furniture');\n" +
"    placingFurnitureId.set(item.id);\n" +
"    noteRecentFurniture(item.id);\n" +
"  }\n\n",
"function placePudimaxBuildingComponent");
await insertBefore('src/lib/components/sidebar/BuildPanel.svelte',
"        <hr class=\"my-3 border-gray-200\" />\n\n        <h3 class=\"text-xs font-semibold text-gray-400 uppercase mb-2\">{$t('roomChoices.templates')}</h3>",
"        <section class=\"mt-3 pt-3 border-t border-gray-200 space-y-2\" data-tk-building-components>\n" +
"          <h3 class=\"text-xs font-semibold text-gray-500 uppercase\">Komponen Bangunan</h3>\n" +
"          <p class=\"text-[11px] text-gray-400\">Pilih komponen, lalu ketuk denah untuk menempatkannya.</p>\n" +
"          <div class=\"grid grid-cols-2 gap-2\">\n" +
"            {#each pudimaxBuildingComponents as item (item.id)}\n" +
"              <button type=\"button\" data-tk-structure-card={item.id}\n" +
"                class=\"flex flex-col items-center gap-1.5 p-2 rounded-lg border-2 transition-colors cursor-grab active:cursor-grabbing {currentTool === 'furniture' ? 'border-gray-100 hover:border-blue-300 hover:bg-blue-50' : 'border-gray-100 hover:border-blue-300 hover:bg-blue-50'}\"\n" +
"                onclick={() => placePudimaxBuildingComponent(item)}\n" +
"                draggable=\"true\" ondragstart={(e) => { e.dataTransfer?.setData('application/o3d-type', 'furniture'); e.dataTransfer?.setData('application/o3d-id', item.id); }}>\n" +
"                <div class=\"w-12 h-12 rounded-lg bg-gray-50 flex items-center justify-center p-1\">\n" +
"                  <FurnitureThumbnail catalogId={item.id} name={item.name} color={item.color} />\n" +
"                </div>\n" +
"                <span class=\"text-[11px] font-medium text-gray-700 text-center\">{furnitureName(item.id, $locale)}</span>\n" +
"                <span class=\"text-[9px] text-gray-400\">{item.width} × {item.depth} × {item.height} cm</span>\n" +
"              </button>\n" +
"            {/each}\n" +
"          </div>\n" +
"        </section>\n\n",
"data-tk-building-components");


const structuralNames = {
  de: { concrete_column: 'Betonstütze', concrete_beam: 'Betonträger', sloof_beam: 'Fundamentbalken', ring_beam: 'Ringbalken', pad_footing: 'Einzelfundament', strip_footing: 'Streifenfundament', concrete_slab: 'Betonplatte' },
  es: { concrete_column: 'Columna de hormigón', concrete_beam: 'Viga de hormigón', sloof_beam: 'Viga de cimentación', ring_beam: 'Viga de coronación', pad_footing: 'Zapata aislada', strip_footing: 'Cimentación corrida', concrete_slab: 'Losa de hormigón' },
  fr: { concrete_column: 'Poteau en béton', concrete_beam: 'Poutre en béton', sloof_beam: 'Longrine', ring_beam: 'Chaînage périphérique', pad_footing: 'Semelle isolée', strip_footing: 'Semelle filante', concrete_slab: 'Dalle en béton' },
  ja: { concrete_column: 'コンクリート柱', concrete_beam: 'コンクリート梁', sloof_beam: '基礎梁', ring_beam: 'リング梁', pad_footing: '独立基礎', strip_footing: '布基礎', concrete_slab: 'コンクリートスラブ' },
  ko: { concrete_column: '콘크리트 기둥', concrete_beam: '콘크리트 보', sloof_beam: '기초보', ring_beam: '테두리보', pad_footing: '독립기초', strip_footing: '줄기초', concrete_slab: '콘크리트 슬래브' },
  pt: { concrete_column: 'Pilar de concreto', concrete_beam: 'Viga de concreto', sloof_beam: 'Viga baldrame', ring_beam: 'Viga de respaldo', pad_footing: 'Sapata isolada', strip_footing: 'Sapata corrida', concrete_slab: 'Laje de concreto' },
  zh: { concrete_column: '混凝土柱', concrete_beam: '混凝土梁', sloof_beam: '地梁', ring_beam: '圈梁', pad_footing: '独立基础', strip_footing: '条形基础', concrete_slab: '混凝土楼板' },
};
for (const [language, names] of Object.entries(structuralNames)) {
  const file = path.join(root, 'src/lib/i18n/furniture', language + '.json');
  const dictionary = JSON.parse(await readFile(file, 'utf8'));
  Object.assign(dictionary, names);
  await writeFile(file, JSON.stringify(dictionary, null, 2) + '\n');
}

// A malformed or not-yet-translated dynamic catalog label must not crash the entire Objects panel.
const i18nFile = path.join(root, 'src/lib/i18n/index.ts');
let i18nSource = await readFile(i18nFile, 'utf8');
const unsafeTranslate = `  return (packs[language]?.dictionary[key] ?? en[key]).replace(/\\{(\\w+)\\}/g, (token, name) =>
    Object.hasOwn(variables, name) ? String(variables[name]) : token);`;
const safeTranslate = `  const template = typeof key === 'string' ? (packs[language]?.dictionary[key] ?? en[key]) : undefined;
  const safeTemplate = typeof template === 'string' ? template : (typeof key === 'string' ? key : '');
  return safeTemplate.replace(/\\{(\\w+)\\}/g, (token, name) =>
    Object.hasOwn(variables, name) ? String(variables[name]) : token);`;
if (!i18nSource.includes(safeTranslate)) {
  if (!i18nSource.includes(unsafeTranslate)) throw new Error('PUDIMAX ARCH safe translation fallback marker missing');
  i18nSource = i18nSource.replace(unsafeTranslate, safeTranslate);
  await writeFile(i18nFile, i18nSource);
}

await insertBefore('src/lib/utils/viewerEditing.ts',
"function draggedFurniture(item: FurnitureItem, handle: GizmoHandle, result: GizmoResult, furniture: readonly FurnitureItem[]): FurnitureItem {\n",
"function pudimaxStructuralSnap(item: FurnitureItem, position: Point, rotation: number, furniture: readonly FurnitureItem[]): Point {\n" +
"  const structural = new Set(['concrete_column', 'concrete_beam', 'sloof_beam', 'ring_beam', 'pad_footing', 'strip_footing']);\n" +
"  if (!structural.has(item.catalogId)) return position;\n" +
"  const size = (entry: FurnitureItem) => { const def = getFurnitureSize(entry); return { width: entry.width ?? def.width, depth: entry.depth ?? def.depth }; };\n" +
"  const own = size(item), ownBeam = ['concrete_beam','sloof_beam','ring_beam'].includes(item.catalogId);\n" +
"  const ownColumn = item.catalogId === 'concrete_column';\n" +
"  const ownFooting = ['pad_footing','strip_footing'].includes(item.catalogId);\n" +
"  const angle = rotation * Math.PI / 180, ux = Math.sin(angle), uy = Math.cos(angle);\n" +
"  const half = (ownBeam ? own.depth : own.width) / 2;\n" +
"  const ends = ownBeam ? [{ x: position.x - ux*half, y: position.y - uy*half }, { x: position.x + ux*half, y: position.y + uy*half }] : [];\n" +
"  const best: { value: { point: Point; distance: number } | null } = { value: null };\n" +
"  const offer = (point: Point, distance: number) => { if (distance <= 28 && (!best.value || distance < best.value.distance)) best.value = { point, distance }; };\n" +
"  for (const other of furniture) {\n" +
"    if (other.id === item.id || !structural.has(other.catalogId)) continue;\n" +
"    const otherSize = size(other), otherBeam = ['concrete_beam','sloof_beam','ring_beam'].includes(other.catalogId);\n" +
"    const otherColumn = other.catalogId === 'concrete_column';\n" +
"    const otherFooting = ['pad_footing','strip_footing'].includes(other.catalogId);\n" +
"    if (ownFooting && otherColumn) {\n" +
"      if (item.catalogId === 'pad_footing') {\n" +
"        const dx=other.position.x-position.x, dy=other.position.y-position.y;\n" +
"        offer(other.position, Math.hypot(dx,dy));\n" +
"      } else {\n" +
"        // A strip footing is a continuous run: align its centerline to the column, not its midpoint.\n" +
"        const a=rotation*Math.PI/180, vx=Math.sin(a), vy=Math.cos(a);\n" +
"        const along=(other.position.x-position.x)*vx+(other.position.y-position.y)*vy;\n" +
"        const nearest={x:position.x+vx*along,y:position.y+vy*along};\n" +
"        offer({x:position.x+other.position.x-nearest.x,y:position.y+other.position.y-nearest.y},Math.hypot(nearest.x-other.position.x,nearest.y-other.position.y));\n" +
"      }\n" +
"    }\n" +
"    if (ownColumn && otherFooting) {\n" +
"      if (other.catalogId === 'pad_footing') {\n" +
"        const dx=other.position.x-position.x, dy=other.position.y-position.y; offer(other.position, Math.hypot(dx,dy));\n" +
"      } else {\n" +
"        const a=other.rotation*Math.PI/180, vx=Math.sin(a), vy=Math.cos(a);\n" +
"        const along=(position.x-other.position.x)*vx+(position.y-other.position.y)*vy;\n" +
"        const nearest={x:other.position.x+vx*along,y:other.position.y+vy*along};\n" +
"        offer(nearest,Math.hypot(nearest.x-position.x,nearest.y-position.y));\n" +
"      }\n" +
"    }\n" +
"    if (ownBeam && otherColumn) {\n" +
"      for (const end of ends) offer({ x: position.x + other.position.x - end.x, y: position.y + other.position.y - end.y }, Math.hypot(end.x-other.position.x,end.y-other.position.y));\n" +
"    }\n" +
"    if (ownColumn && otherBeam) {\n" +
"      const a=other.rotation*Math.PI/180, vx=Math.sin(a), vy=Math.cos(a), len=otherSize.depth/2;\n" +
"      for (const sign of [-1,1]) { const end={x:other.position.x+vx*len*sign,y:other.position.y+vy*len*sign}; offer(end,Math.hypot(end.x-position.x,end.y-position.y)); }\n" +
"    }\n" +
"    if (ownBeam && otherBeam) {\n" +
"      const a=other.rotation*Math.PI/180, vx=Math.sin(a), vy=Math.cos(a), len=otherSize.depth/2;\n" +
"      const otherEnds=[{x:other.position.x-vx*len,y:other.position.y-vy*len},{x:other.position.x+vx*len,y:other.position.y+vy*len}];\n" +
"      for (const end of ends) for (const target of otherEnds) offer({x:position.x+target.x-end.x,y:position.y+target.y-end.y},Math.hypot(end.x-target.x,end.y-target.y));\n" +
"    }\n" +
"  }\n" +
"  return best.value ? best.value.point : position;\n" +
"}\n\n",
"function pudimaxStructuralSnap");
await replaceExact('src/lib/utils/viewerEditing.ts',
"import { furnitureElevation } from './furnitureElevation';\n",
"import { furnitureElevation } from './furnitureElevation';\nimport { getFurnitureSize } from './furnitureCatalog';\n",
"import { getFurnitureSize }");
await replaceExact('src/lib/utils/viewerEditing.ts',
"  return { ...item, rotation: result.rotation, ...(handle === 'move' ? { position: result.position } : {}) };",
"  return { ...item, rotation: result.rotation, ...(handle === 'move' ? { position: pudimaxStructuralSnap(item, result.position, result.rotation, furniture) } : {}) };",
"pudimaxStructuralSnap(item, result.position");


const pudimaxViewerState = `  // PUDIMAX ARCH — rebar inspection mode; default is solid concrete.
  let pudimaxShowRebar = $state(false);
  function applyPudimaxRebarView(show: boolean) {
    if (!scene) return;
    scene.traverse((object) => {
      const role = object.userData?.pudimaxRole;
      if (role === 'rebar') object.visible = show;
      if (role === 'concrete' && object instanceof THREE.Mesh) {
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          material.transparent = show;
          material.opacity = show ? 0.38 : 1;
          material.depthWrite = !show;
          material.needsUpdate = true;
        }
      }
    });
    markSceneDirty();
  }
  function togglePudimaxRebarView() {
    pudimaxShowRebar = !pudimaxShowRebar;
    applyPudimaxRebarView(pudimaxShowRebar);
  }

`;
await insertBefore('src/lib/components/viewer3d/ThreeViewer.svelte',
"  // Wall transparency toggle\n  let wallsTransparent = $state(false);\n",
pudimaxViewerState, "let pudimaxShowRebar");

await replaceExact('src/lib/components/viewer3d/ThreeViewer.svelte',
"    markSceneDirty();\n    renderedSignature = signature;\n  }\n\n  function applyWallTransparency() {",
"    applyPudimaxRebarView(pudimaxShowRebar);\n    markSceneDirty();\n    renderedSignature = signature;\n  }\n\n  function applyWallTransparency() {",
"applyPudimaxRebarView(pudimaxShowRebar)");

await insertBefore('src/lib/components/viewer3d/ThreeViewer.svelte',
"    <!-- Edit Mode Toggle (not in Look) -->",
"    <!-- PUDIMAX ARCH: reinforcement inspection toggle -->\n" +
"    <button type=\"button\" data-testid=\"pudimax-rebar-toggle\"\n" +
"      onclick={togglePudimaxRebarView}\n" +
"      class=\"p-2 rounded-lg transition-colors {pudimaxShowRebar ? 'bg-amber-600 text-white ring-2 ring-amber-300' : 'bg-black/70 text-white hover:bg-black/80'}\"\n" +
"      title={pudimaxShowRebar ? 'Tutup beton' : 'Tampilkan tulangan'}\n" +
"      aria-label={pudimaxShowRebar ? 'Tutup beton' : 'Tampilkan tulangan'}\n" +
"      aria-pressed={pudimaxShowRebar}>\n" +
"      <svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\">\n" +
"        <path d=\"M4 5h16M4 12h16M4 19h16M7 3v18M17 3v18\"/>\n" +
"      </svg>\n" +
"    </button>\n\n",
"pudimax-rebar-toggle");



 
  // PUDIMAX ARCH — visible FFL and exterior-ground reference markers in 3D.
  const pudimaxElevationMarkers = `  let pudimaxElevationMarkersVisible = $state(true);
  let pudimaxElevationMarkerGroup: THREE.Group | null = null;
  function pudimaxElevationLabel(text: string, color: string): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath(); ctx.roundRect(8, 8, 496, 112, 20); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 8; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 54px Arial';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 256, 66);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
    sprite.scale.set(145, 36, 1);
    // Datum labels are visual-only and must never intercept object selection or dragging.
    sprite.raycast = () => {};
    return sprite;
  }
  function buildPudimaxElevationMarkers() {
    if (!wallGroup) return;
    if (pudimaxElevationMarkerGroup) pudimaxElevationMarkerGroup.removeFromParent();
    const group = new THREE.Group();
    group.name = 'PUDIMAX_ELEVATION_DATUM_MARKERS';
    const bounds = new THREE.Box3().setFromObject(wallGroup);
    const minX = bounds.isEmpty() ? -500 : bounds.min.x - 120;
    const maxX = bounds.isEmpty() ? 500 : bounds.max.x + 120;
    const frontZ = bounds.isEmpty() ? 0 : bounds.min.z - 100;
    const floorY = activeFloorElevation;
    const groundY = floorY - 15;
    const makeLine = (y: number, color: number) => {
      const geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(minX, y, frontZ), new THREE.Vector3(maxX, y, frontZ)
      ]);
      const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, depthTest: false, transparent: true, opacity: 0.98 }));
      line.renderOrder = 999;
      // Reference lines are visual-only: exclude them from Three.js picking/raycast tests.
      line.raycast = () => {};
      group.add(line);
    };
    makeLine(floorY, 0x22c55e);
    makeLine(groundY, 0xa16207);
    const ffl = pudimaxElevationLabel('FFL  ±0.00', '#22c55e');
    ffl.position.set(minX + 100, floorY + 22, frontZ);
    const ground = pudimaxElevationLabel('TANAH  -0.15', '#d97706');
    ground.position.set(minX + 100, groundY - 22, frontZ);
    group.add(ffl, ground);
    group.visible = pudimaxElevationMarkersVisible;
    wallGroup.add(group);
    pudimaxElevationMarkerGroup = group;
  }
  function togglePudimaxElevationMarkers() {
    pudimaxElevationMarkersVisible = !pudimaxElevationMarkersVisible;
    if (pudimaxElevationMarkerGroup) pudimaxElevationMarkerGroup.visible = pudimaxElevationMarkersVisible;
    if (sceneGround) sceneGround.visible = pudimaxElevationMarkersVisible;
    markSceneDirty();
  }

`;
  await insertBefore('src/lib/components/viewer3d/ThreeViewer.svelte',
    "  // PUDIMAX ARCH — rebar inspection mode; default is solid concrete.",
    pudimaxElevationMarkers, "PUDIMAX_ELEVATION_DATUM_MARKERS");

  await insertBefore('src/lib/components/viewer3d/ThreeViewer.svelte',
    "    // Fit the orbit camera only for a new project, floor or stacking choice, so edits, Undo/Redo,",
    "    buildPudimaxElevationMarkers();\n",
    "buildPudimaxElevationMarkers();");

  await insertBefore('src/lib/components/viewer3d/ThreeViewer.svelte',
    "    <!-- Edit Mode Toggle (not in Look) -->",
    "    <!-- PUDIMAX ARCH: elevation datum and ground visibility -->\n" +
    "    <button type=\"button\" data-testid=\"pudimax-elevation-toggle\" onclick={togglePudimaxElevationMarkers}\n" +
    "      class=\"p-2 rounded-lg transition-colors {pudimaxElevationMarkersVisible ? 'bg-emerald-700 text-white ring-2 ring-emerald-300' : 'bg-black/70 text-white hover:bg-black/80'}\"\n" +
    "      title={pudimaxElevationMarkersVisible ? 'Sembunyikan patokan elevasi dan tanah' : 'Tampilkan patokan elevasi dan tanah'}\n" +
    "      aria-label=\"Tampilkan atau sembunyikan patokan elevasi\" aria-pressed={pudimaxElevationMarkersVisible}>\n" +
    "      <svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\">\n" +
    "        <path d=\"M3 6h18M3 12h18M3 18h18M7 3v18M17 3v18\"/><path d=\"M10 9l2 3 2-3\"/>\n" +
    "      </svg>\n" +
    "    </button>\n\n",
    "pudimax-elevation-toggle");

// PUDIMAX ARCH — Finished Floor Level datum: FFL is ±0.00 cm.
 // Building components receive sensible initial vertical positions relative to this datum.
 await replaceExact('src/lib/utils/furnitureElevation.ts',
 "export function placedFurnitureY(item: Pick<FurnitureItem, 'catalogId' | 'customModelId' | 'height' | 'scale' | 'elevation'>): number {\n  return FURNITURE_FLOOR_OFFSET + furnitureElevation(item);\n}",
 "export function placedFurnitureY(item: Pick<FurnitureItem, 'catalogId' | 'customModelId' | 'height' | 'scale' | 'elevation'>): number {\n  if (!item.customModelId) {\n    const structuralBaseY: Record<string, number> = {\n      pad_footing: -75,       // top of pedestal ≈ -30 cm\n      strip_footing: -90,     // top ≈ -45 cm\n      concrete_column: -30,   // starts at footing pedestal top\n      sloof_beam: -40,         // below finished floor\n      concrete_beam: 250,      // initial upper beam level\n      ring_beam: 260,          // initial ring-beam level\n      concrete_slab: 0,        // slab starts at FFL ±0.00\n    };\n    if (Object.prototype.hasOwnProperty.call(structuralBaseY, item.catalogId)) return structuralBaseY[item.catalogId];\n  }\n  return FURNITURE_FLOOR_OFFSET + furnitureElevation(item);\n}",
 "const structuralBaseY: Record<string, number>");
 await replaceExact('src/lib/components/viewer3d/ThreeViewer.svelte',
 "sceneGround.position.y = Math.min(0, ...entries.map(entry => entry.yOffset)) - 1;",
 "sceneGround.position.y = Math.min(0, ...entries.map(entry => entry.yOffset)) - 15;",
 "Math.min(0, ...entries.map(entry => entry.yOffset)) - 15");
 await replaceExact('src/lib/components/viewer3d/ThreeViewer.svelte',
 "sceneGround.position.y = -1;",
 "sceneGround.position.y = -15;",
 "sceneGround.position.y = -15");

console.log('Added seven native PUDIMAX ARCH building assets with 2D symbols, 3D procedural models, taxonomy, and a direct Rooms placement shelf.');
