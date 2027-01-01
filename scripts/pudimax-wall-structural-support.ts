import type { Floor, Point, Wall } from '$lib/models/types';
import { getFurnitureSize } from '$lib/utils/furnitureCatalog';
import { placedFurnitureY } from '$lib/utils/furnitureElevation';

const STRUCTURAL_IDS = new Set([
  'concrete_column', 'concrete_beam', 'sloof_beam', 'ring_beam',
  'pad_footing', 'strip_footing', 'concrete_slab',
]);

/** A wall is raised only when one real sloof footprint supports its complete run. */
export function wallSupportElevation(floor: Pick<Floor, 'furniture'>, wall: Wall): number {
  const dx = wall.end.x - wall.start.x, dy = wall.end.y - wall.start.y;
  const length = Math.hypot(dx, dy);
  if (length < 1) return 0;
  const ux = dx / length, uy = dy / length;
  const wallHalf = Math.max(0, wall.thickness || 15) / 2;
  let best: { distance: number; top: number } | null = null;
  for (const item of floor.furniture) {
    if (item.catalogId !== 'sloof_beam') continue;
    const size = getFurnitureSize(item);
    if (![size.width, size.depth, size.height].every(Number.isFinite) || size.width <= 0 || size.depth <= 0 || size.height <= 0) continue;
    const angle = (item.rotation || 0) * Math.PI / 180;
    const ax = -Math.sin(angle), ay = Math.cos(angle);
    const nx = Math.cos(angle), ny = Math.sin(angle);
    if (Math.abs(ux * ax + uy * ay) < Math.cos(Math.PI / 18)) continue;
    const sx = wall.start.x - item.position.x, sy = wall.start.y - item.position.y;
    const ex = wall.end.x - item.position.x, ey = wall.end.y - item.position.y;
    const startAlong = sx * ax + sy * ay, endAlong = ex * ax + ey * ay;
    const startAcross = sx * nx + sy * ny, endAcross = ex * nx + ey * ny;
    const halfLength = size.depth / 2, halfWidth = size.width / 2;
    const edgeTolerance = Math.max(2, Math.min(8, halfWidth - wallHalf + 2));
    if (Math.max(Math.abs(startAcross), Math.abs(endAcross)) > edgeTolerance) continue;
    if (Math.min(startAlong, endAlong) < -halfLength - 2 || Math.max(startAlong, endAlong) > halfLength + 2) continue;
    if (length > size.depth + 4) continue;
    const distance = (Math.abs(startAcross) + Math.abs(endAcross)) / 2;
    if (!best || distance < best.distance) best = { distance, top: placedFurnitureY(item) + size.height };
  }
  return best?.top ?? 0;
}

/** Snap a wall endpoint to the nearest real structural footprint in the 2D plan. */
export function snapWallEndpointToStructure(floor: Pick<Floor, 'furniture'>, point: Point, zoom: number): Point {
  const radius = 24 / Math.max(0.05, zoom);
  let best: { point: Point; distance: number } | null = null;
  for (const item of floor.furniture) {
    if (!STRUCTURAL_IDS.has(item.catalogId)) continue;
    const size = getFurnitureSize(item);
    if (![size.width, size.depth].every(Number.isFinite) || size.width <= 0 || size.depth <= 0) continue;
    const angle = (item.rotation || 0) * Math.PI / 180;
    const dx = point.x - item.position.x, dy = point.y - item.position.y;
    let lx = dx * Math.cos(angle) + dy * Math.sin(angle);
    let ly = -dx * Math.sin(angle) + dy * Math.cos(angle);
    const hw = size.width / 2, hd = size.depth / 2;
    const inside = Math.abs(lx) <= hw && Math.abs(ly) <= hd;
    if (inside) {
      const toX = hw - Math.abs(lx), toY = hd - Math.abs(ly);
      if (toX <= toY) lx = Math.sign(lx || 1) * hw;
      else ly = Math.sign(ly || 1) * hd;
    } else {
      lx = Math.max(-hw, Math.min(hw, lx));
      ly = Math.max(-hd, Math.min(hd, ly));
    }
    const candidate = {
      x: item.position.x + lx * Math.cos(angle) - ly * Math.sin(angle),
      y: item.position.y + lx * Math.sin(angle) + ly * Math.cos(angle),
    };
    const distance = Math.hypot(candidate.x - point.x, candidate.y - point.y);
    if (distance <= radius && (!best || distance < best.distance)) best = { point: candidate, distance };
  }
  return best?.point ?? point;
}
