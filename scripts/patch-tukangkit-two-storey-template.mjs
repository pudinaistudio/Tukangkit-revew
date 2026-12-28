import { readFileSync, writeFileSync } from 'node:fs';

const file = 'src/lib/utils/houseTemplates.ts';
let source = readFileSync(file, 'utf8');
const functionMarker = 'function createTukangKitTwoStoreySixByTwelve(): Project {';

if (!source.includes(functionMarker)) {
  const anchor = 'export const houseTemplates: HouseTemplate[] = [';
  if (!source.includes(anchor)) throw new Error('House template insertion point not found');

  const addition = `
/** TukangKit original two-storey family home template. Dimensions are in centimetres. */
function createTukangKitTwoStoreySixByTwelve(): Project {
  const [gTop, gRight, gBottom, gLeft] = rectWalls(0, 0, 600, 1200, 15, 280);
  // Ground floor: a flexible guest room/study at the rear-left and a bathroom at the rear-right.
  const gStudyRight = wall(300, 0, 300, 350);
  const gStudyBottom = wall(0, 350, 300, 350);
  const gBathLeft = wall(400, 0, 400, 230);
  const gBathBottom = wall(400, 230, 600, 230);
  const gWalls = [gTop, gRight, gBottom, gLeft, gStudyRight, gStudyBottom, gBathLeft, gBathBottom];
  const gDoors = [
    door(gBottom, 300, 'single', 100),
    door(gStudyBottom, 240, 'single', 90, true),
    door(gBathBottom, 520, 'single', 80, true),
  ];
  const gWindows = [
    win(gTop, 140, 'standard', 140),
    win(gTop, 500, 'standard', 80),
    win(gLeft, 650, 'standard', 150),
    win(gRight, 600, 'standard', 150),
    win(gBottom, 470, 'sliding', 180),
  ];
  const gFurniture = [
    furniture('bed_twin', 135, 145),
    furniture('wardrobe', 245, 265),
    furniture('toilet', 520, 75),
    furniture('sink_b', 520, 175),
    furniture('counter', 100, 450),
    furniture('sink_k', 220, 450),
    furniture('stove', 100, 550),
    furniture('fridge', 220, 550),
    furniture('sofa', 280, 1010),
    furniture('dining_table', 285, 690),
  ];
  const ground = makeFloor(gWalls, gDoors, gWindows, gFurniture);
  ground.name = 'Lantai 1';
  ground.level = 0;
  ground.elevation = 0;
  ground.stairs = [{
    id: uid(),
    position: { x: 390, y: 410 },
    rotation: 0,
    width: 100,
    depth: 340,
    riserCount: 17,
    direction: 'up',
    stairType: 'straight',
    height: 300,
  }];

  // Upper floor: two bedrooms at the rear/middle, a master bedroom at the front, and a bathroom.
  const [uTop, uRight, uBottom, uLeft] = rectWalls(0, 0, 600, 1200, 15, 280);
  const uBedRight = wall(300, 0, 300, 350);
  const uBedBottom = wall(300, 350, 600, 350);
  const uBathRight = wall(200, 0, 200, 220);
  const uBathBottom = wall(0, 220, 200, 220);
  const uBed3TopWall = wall(0, 350, 300, 350);
  const uBed3Bottom = wall(0, 760, 300, 760);
  const uBed3Right = wall(300, 350, 300, 760);
  const uMasterTop = wall(0, 850, 600, 850);
  const uWalls = [uTop, uRight, uBottom, uLeft, uBedRight, uBedBottom, uBathRight, uBathBottom, uBed3TopWall, uBed3Bottom, uBed3Right, uMasterTop];
  const uDoors = [
    door(uBedBottom, 450, 'single', 90, true),
    door(uBathBottom, 145, 'single', 80, true),
    door(uBed3TopWall, 240, 'single', 90, true),
    door(uMasterTop, 300, 'single', 100, true),
  ];
  const uWindows = [
    win(uTop, 100, 'standard', 100),
    win(uTop, 450, 'standard', 140),
    win(uRight, 570, 'standard', 140),
    win(uLeft, 500, 'standard', 140),
    win(uBottom, 300, 'sliding', 180),
  ];
  const uFurniture = [
    furniture('toilet', 55, 65),
    furniture('sink_b', 145, 165),
    furniture('bed_queen', 450, 140),
    furniture('bed_twin', 145, 545),
    furniture('bed_queen', 300, 1010),
    furniture('wardrobe', 520, 1040),
  ];
  const upper = makeFloor(uWalls, uDoors, uWindows, uFurniture);
  upper.name = 'Lantai 2';
  upper.level = 1;
  upper.elevation = 300;

  const project = makeProject('Rumah 2 Lantai 6 × 12 m', ground);
  project.description = 'Template rumah keluarga dua lantai pada lahan 6 × 12 m. Lantai 1 berisi ruang tamu/keluarga, ruang makan, area dapur terbuka, kamar fleksibel, kamar mandi dan tangga. Lantai 2 berisi tiga kamar tidur, kamar mandi dan area sirkulasi.';
  project.floors = [ground, upper];
  project.activeFloorId = ground.id;
  return project;
}

`;
  source = source.replace(anchor, addition + anchor);
}

const templateName = 'Rumah 2 Lantai 6 × 12 m';
if (!source.includes("name: '" + templateName + "'")) {
  const anchor = 'export const houseTemplates: HouseTemplate[] = [';
  const entry = `  {
    name: '${templateName}',
    description: 'Rumah keluarga 2 lantai: kamar fleksibel dan ruang keluarga di lantai 1, tiga kamar tidur dan kamar mandi di lantai 2, lengkap dengan tangga penghubung.',
    icon: '🏘️',
    area: '72 m² / lantai',
    tags: ['house', 'two-storey', 'stairs', 'tukangkit'],
    create: createTukangKitTwoStoreySixByTwelve,
  },
`;
  source = source.replace(anchor, anchor + '\n' + entry);
}
writeFileSync(file, source);
console.log('Added TukangKit two-storey 6 × 12 m house template.');
