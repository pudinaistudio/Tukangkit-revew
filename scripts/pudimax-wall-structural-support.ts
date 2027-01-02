import type { Floor, Point, Wall } from '$lib/models/types';
import { getWallStartHeight, getWallEndHeight } from '$lib/models/types';
import { getFurnitureSize } from '$lib/utils/furnitureCatalog';
import { placedFurnitureY } from '$lib/utils/furnitureElevation';

const STRUCTURAL_IDS = new Set([
  'concrete_column', 'concrete_beam', 'sloof_beam', 'ring_beam',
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
    if (item.catalogId !== 'sloof_beam' || item.customModelId) continue;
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

/**
 * Snap a wall endpoint to the face of the nearest structural footprint.
 * When the other endpoint is known, use the wall's direction to select the correct
 * entering face (especially important for square concrete columns).
 */
export function snapWallEndpointToStructure(
  floor: Pick<Floor, 'furniture'>,
  point: Point,
  zoom: number,
  anchor?: Point,
): Point {
  // A wider screen-space magnetic zone makes structural joins practical on phone touchscreens.
  const radius = 56 / Math.max(0.05, zoom);
  let best: { point: Point; distance: number; priority: number } | null = null;
  for (const item of floor.furniture) {
    if (!STRUCTURAL_IDS.has(item.catalogId)) continue;
    const size = getFurnitureSize(item);
    if (![size.width, size.depth].every(Number.isFinite) || size.width <= 0 || size.depth <= 0) continue;
    const angle = (item.rotation || 0) * Math.PI / 180;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const toLocal = (p: Point) => {
      const dx = p.x - item.position.x, dy = p.y - item.position.y;
      return { x: dx * cos + dy * sin, y: -dx * sin + dy * cos };
    };
    const hw = size.width / 2, hd = size.depth / 2;
    const p = toLocal(point);
    let candidate: { x: number; y: number } | null = null;

    if (anchor) {
      const a = toLocal(anchor);
      const dx = p.x - a.x, dy = p.y - a.y;
      if (Math.hypot(dx, dy) > 0.001) {
        const slab = (origin: number, direction: number, half: number): [number, number] | null => {
          if (Math.abs(direction) < 1e-8) return Math.abs(origin) <= half ? [-Infinity, Infinity] : null;
          const t1 = (-half - origin) / direction, t2 = (half - origin) / direction;
          return [Math.min(t1, t2), Math.max(t1, t2)];
        };
        const sx = slab(a.x, dx, hw), sy = slab(a.y, dy, hd);
        if (sx && sy) {
          const entry = Math.max(sx[0], sy[0]), exit = Math.min(sx[1], sy[1]);
          if (exit >= Math.max(0, entry)) {
            const t = entry >= 0 ? entry : exit;
            if (Number.isFinite(t)) candidate = { x: a.x + dx * t, y: a.y + dy * t };
          }
        }
      }
    }

    if (!candidate) {
      let lx = Math.max(-hw, Math.min(hw, p.x));
      let ly = Math.max(-hd, Math.min(hd, p.y));
      if (Math.abs(p.x) <= hw && Math.abs(p.y) <= hd) {
        const toX = hw - Math.abs(p.x), toY = hd - Math.abs(p.y);
        if (toX <= toY) lx = Math.sign(p.x || 1) * hw;
        else ly = Math.sign(p.y || 1) * hd;
      }
      candidate = { x: lx, y: ly };
    }

    const world = {
      x: item.position.x + candidate.x * cos - candidate.y * sin,
      y: item.position.y + candidate.x * sin + candidate.y * cos,
    };
    const distance = Math.hypot(world.x - point.x, world.y - point.y);
    if (distance > radius) continue;
    const priority = item.catalogId === 'concrete_column' ? 0 : 1;
    if (!best || priority < best.priority || (priority === best.priority && distance < best.distance)) {
      best = { point: world, distance, priority };
    }
  }
  return best?.point ?? point;
}


/**
 * Phone-friendly magnetic point for ring-beam drawing.
 * Prefer the nearest wall centreline or structural face within 56 screen pixels.
 * The second point uses the first point as a ray anchor, so the beam lands on the
 * near face of a column instead of its centre or far face.
 */
export function snapRingBeamPointToStructure(
  floor: Pick<Floor, 'furniture' | 'walls'>,
  point: Point,
  zoom: number,
  anchor?: Point,
): Point {
  // Ring beams connect to columns, not to the faces of other beam members.
  const columnsOnly = { furniture: floor.furniture.filter(item => item.catalogId === 'concrete_column'), walls: floor.walls } as Pick<Floor, 'furniture' | 'walls'>;
  const structural = snapWallEndpointToStructure(columnsOnly, point, zoom, anchor);
  const radius = 56 / Math.max(0.05, zoom);
  let wallPoint: Point | null = null;
  let wallDistance = radius;
  for (const wall of floor.walls) {
    const dx = wall.end.x - wall.start.x, dy = wall.end.y - wall.start.y;
    const length2 = dx * dx + dy * dy;
    if (length2 < 1) continue;
    const t = Math.max(0, Math.min(1, ((point.x - wall.start.x) * dx + (point.y - wall.start.y) * dy) / length2));
    const candidate = { x: wall.start.x + t * dx, y: wall.start.y + t * dy };
    const distance = Math.hypot(candidate.x - point.x, candidate.y - point.y);
    if (distance >= wallDistance) continue;
    if (anchor) {
      const al = Math.hypot(anchor.x - wall.start.x, anchor.y - wall.start.y);
      const ax = wall.end.x - wall.start.x, ay = wall.end.y - wall.start.y;
      const cross = Math.abs(ax * (anchor.y - wall.start.y) - ay * (anchor.x - wall.start.x)) / Math.sqrt(length2);
      if (cross > radius || al > Math.sqrt(length2) + radius) continue;
    }
    wallDistance = distance;
    wallPoint = candidate;
  }
  const structuralDistance = Math.hypot(structural.x - point.x, structural.y - point.y);
  const snapped = wallPoint && wallDistance <= structuralDistance ? wallPoint : structural;
  // Never let two taps collapse onto one magnetic point; retain the user's second point instead.
  if (anchor && Math.hypot(snapped.x - anchor.x, snapped.y - anchor.y) < 20) return point;
  return snapped;
}


/**
 * Magnetic contact for ring beams: align their long axis with a nearby wall,
 * centre their cross-section on the wall, and save the wall-top elevation.
 * This is a real placement transform (not a 3D-only visual guess), so 2D and 3D
 * consume identical saved coordinates.
 */
export function snapRingBeamToWallRun(
  floor: Pick<Floor, 'furniture' | 'walls'>,
  position: Point,
  rotation: number,
  beamLength: number,
  zoom: number,
): { position: Point; rotation: number; wallId: string; side: 'normal'; wallAngle: number; elevation: number } | null {
  const radius = 64 / Math.max(0.05, zoom);
  const angle = rotation * Math.PI / 180;
  const axis = { x: -Math.sin(angle), y: Math.cos(angle) };
  let best: { distance: number; position: Point; rotation: number; wallId: string; wallAngle: number; elevation: number } | null = null;
  for (const wall of floor.walls) {
    if (wall.curvePoint) continue;
    const dx = wall.end.x - wall.start.x, dy = wall.end.y - wall.start.y;
    const length = Math.hypot(dx, dy);
    if (length < Math.max(beamLength, 1)) continue;
    const ux = dx / length, uy = dy / length;
    if (Math.abs(ux * axis.x + uy * axis.y) < Math.cos(Math.PI / 12)) continue;
    const along = Math.max(beamLength / 2, Math.min(length - beamLength / 2,
      (position.x - wall.start.x) * ux + (position.y - wall.start.y) * uy));
    const centre = { x: wall.start.x + ux * along, y: wall.start.y + uy * along };
    const distance = Math.hypot(position.x - centre.x, position.y - centre.y);
    if (distance > radius || (best && distance >= best.distance)) continue;
    const wallAngle = Math.atan2(-ux, uy) * 180 / Math.PI;
    // 3D wall meshes start at Y=0; furniture origins sit 1.5 cm above floor.
    // Subtract that offset so the ring beam bottom meets the wall top exactly.
    const wallTop = Math.max(getWallStartHeight(wall), getWallEndHeight(wall));
    const elevation = Math.max(0, wallTop - 1.5);
    best = { distance, position: centre, rotation: wallAngle, wallId: wall.id, wallAngle, elevation };
  }
  return best ? { ...best, side: 'normal' } : null;
}
