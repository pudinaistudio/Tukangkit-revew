import { readFileSync, writeFileSync } from 'node:fs';

const file = 'src/lib/utils/houseTemplates.ts';
let source = readFileSync(file, 'utf8');
const marker = 'function createBedroomFiveByThree(): Project {';
if (!source.includes(marker)) {
  const anchor = 'export const houseTemplates: HouseTemplate[] = [';
  if (!source.includes(anchor)) throw new Error('House template insertion point not found');
  const addition = `
/** TukangKit Android smoke-test template: a compact 5 × 3 metre bedroom. */
function createBedroomFiveByThree(): Project {
  const [top, right, bottom, left] = rectWalls(0, 0, 500, 300);
  const walls = [top, right, bottom, left];
  const doors = [door(bottom, 110, 'single', 80)];
  const windows = [win(top, 250, 'standard', 120)];
  const fur = [
    furniture('bed_queen', 250, 135),
    furniture('wardrobe', 420, 220),
    furniture('nightstand', 115, 70),
    furniture('nightstand', 115, 200),
  ];
  return makeProject('Kamar Tidur 5 × 3 m', makeFloor(walls, doors, windows, fur));
}

`;
  source = source.replace(anchor, addition + anchor);
  source = source.replace(anchor, anchor + `
  {
    name: 'Kamar Tidur 5 × 3 m',
    description: 'Contoh uji kamar 15 m² dengan pintu, jendela, ranjang queen, lemari, dan dua nakas.',
    icon: '🛏️',
    area: '15m²',
    tags: ['bedroom', 'demo', 'tukangkit'],
    create: createBedroomFiveByThree,
  },`);
  writeFileSync(file, source);
}
