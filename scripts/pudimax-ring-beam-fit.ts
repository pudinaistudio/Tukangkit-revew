import type { Floor, Wall } from '$lib/models/types';
import { getWallStartHeight, getWallEndHeight } from '$lib/models/types';
import type { FurnitureItem } from '$lib/models/types';
import { getFurnitureSize } from '$lib/utils/furnitureCatalog';
import { placedFurnitureY } from '$lib/utils/furnitureElevation';
import { wallSupportElevation } from '$lib/utils/wallStructuralSupport';

/**
 * Fit the rendered ring beam between the nearest two concrete columns.
 * This is a presentation transform only: saved item dimensions and coordinates are untouched.
 */
export function fitPudimaxRingBeam(item: FurnitureItem, floor: Pick<Floor, 'furniture' | 'walls'>): FurnitureItem {
  if (item.catalogId !== 'ring_beam') return item;
  const columns = floor.furniture.filter(candidate => candidate.catalogId === 'concrete_column' && !candidate.customModelId);
  if (columns.length < 2) return item;

  const angle = (item.rotation || 0) * Math.PI / 180;
  const axis = { x: -Math.sin(angle), y: Math.cos(angle) };
  const normal = { x: -axis.y, y: axis.x };
  const candidates: Array<{ a: FurnitureItem; b: FurnitureItem; score: number; dx: number; dy: number; length: number }> = [];
  for (let i = 0; i < columns.length; i++) for (let j = i + 1; j < columns.length; j++) {
    const a = columns[i], b = columns[j];
    const dx = b.position.x - a.position.x, dy = b.position.y - a.position.y;
    const length = Math.hypot(dx, dy);
    if (length < 80 || length > 1200) continue;
    const ux = dx / length, uy = dy / length;
    if (Math.abs(ux * axis.x + uy * axis.y) < Math.cos(Math.PI / 12)) continue;
    const midpoint = { x: (a.position.x + b.position.x) / 2, y: (a.position.y + b.position.y) / 2 };
    const offsetX = midpoint.x - item.position.x, offsetY = midpoint.y - item.position.y;
    const across = Math.abs(offsetX * normal.x + offsetY * normal.y);
    const along = Math.abs(offsetX * axis.x + offsetY * axis.y);
    if (across > 90 || along > 450) continue;
    const score = across * 3 + along + length * 0.0001;
    candidates.push({ a, b, score, dx, dy, length });
  }
  candidates.sort((a, b) => a.score - b.score);
  const pair = candidates[0];
  if (!pair) return item;

  const sizeA = getFurnitureSize(pair.a), sizeB = getFurnitureSize(pair.b);
  const ux = pair.dx / pair.length, uy = pair.dy / pair.length;
  const halfA = Math.abs(ux * Math.cos((pair.a.rotation || 0) * Math.PI / 180)) * sizeA.width / 2
    + Math.abs(uy * Math.sin((pair.a.rotation || 0) * Math.PI / 180)) * sizeA.depth / 2;
  const halfB = Math.abs(ux * Math.cos((pair.b.rotation || 0) * Math.PI / 180)) * sizeB.width / 2
    + Math.abs(uy * Math.sin((pair.b.rotation || 0) * Math.PI / 180)) * sizeB.depth / 2;
  const beamLength = Math.max(20, pair.length - halfA - halfB);
  const midpoint = { x: (pair.a.position.x + pair.b.position.x) / 2, y: (pair.a.position.y + pair.b.position.y) / 2 };
  const beamRotation = Math.atan2(-ux, uy) * 180 / Math.PI;

  // Where a wall spans this same pair, place the ring beam at the actual wall top
  // (including the sloof support elevation), not at a fixed guessed height.
  const matchingWalls = floor.walls.filter((wall: Wall) => {
    const wx = wall.end.x - wall.start.x, wy = wall.end.y - wall.start.y;
    const wallLength = Math.hypot(wx, wy);
    if (wallLength < 1 || Math.abs((wx / wallLength) * ux + (wy / wallLength) * uy) < Math.cos(Math.PI / 12)) return false;
    const wallMidX = (wall.start.x + wall.end.x) / 2, wallMidY = (wall.start.y + wall.end.y) / 2;
    const perpendicular = Math.abs((wallMidX - midpoint.x) * (-uy) + (wallMidY - midpoint.y) * ux);
    const overlap = Math.abs((wallMidX - midpoint.x) * ux + (wallMidY - midpoint.y) * uy);
    return perpendicular <= 25 && overlap <= Math.max(30, (wallLength + pair.length) / 2);
  });
  let bottomY: number | null = null;
  for (const wall of matchingWalls) {
    const wallTop = wallSupportElevation(floor, wall) + Math.max(getWallStartHeight(wall), getWallEndHeight(wall));
    bottomY = bottomY === null ? wallTop : Math.max(bottomY, wallTop);
  }
  if (bottomY === null) {
    bottomY = Math.max(
      placedFurnitureY(pair.a) + sizeA.height,
      placedFurnitureY(pair.b) + sizeB.height,
    );
  }

  return {
    ...item,
    position: midpoint,
    rotation: beamRotation,
    depth: beamLength,
    elevation: bottomY - 1.5,
  };
}
