import { expect, it } from 'vitest';
import type { Floor, FurnitureItem, Wall } from '$lib/models/types';
import { wallSupportElevation, snapWallEndpointToStructure } from '$lib/utils/wallStructuralSupport';

const sloof: FurnitureItem = {
  id: 'sloof', catalogId: 'sloof_beam', position: { x: 0, y: 0 }, rotation: 0,
  width: 20, depth: 300, height: 25, scale: { x: 1, y: 1, z: 1 },
};
const floorWith = (furniture: FurnitureItem[]) => ({ furniture } as unknown as Floor);
const wall = (start: {x:number;y:number}, end: {x:number;y:number}): Wall =>
  ({ id: 'wall', start, end, height: 280, thickness: 15, color: '#888888' });

it('raises a wall to the actual top of a matching sloof footprint', () => {
  expect(wallSupportElevation(floorWith([sloof]), wall({x:0,y:-150},{x:0,y:150}))).toBeCloseTo(-15);
});
it('adds the sloof item elevation to the actual support top', () => {
  expect(wallSupportElevation(floorWith([{ ...sloof, elevation: 5 }]), wall({x:0,y:-150},{x:0,y:150}))).toBeCloseTo(-10);
});
it('matches rotated sloof beams and rejects walls not fully supported', () => {
  const rotated = { ...sloof, rotation: 90 };
  expect(wallSupportElevation(floorWith([rotated]), wall({x:150,y:0},{x:-150,y:0}))).toBeCloseTo(-15);
  expect(wallSupportElevation(floorWith([sloof]), wall({x:15,y:-150},{x:15,y:150}))).toBe(0);
  expect(wallSupportElevation(floorWith([sloof]), wall({x:0,y:-200},{x:0,y:200}))).toBe(0);
});
it('snaps wall endpoints to a nearby structural footprint edge', () => {
  const column: FurnitureItem = {
    id: 'column', catalogId: 'concrete_column', position: {x:100,y:100}, rotation: 0,
    width: 25, depth: 25, height: 300, scale: { x: 1, y: 1, z: 1 },
  };
  expect(snapWallEndpointToStructure(floorWith([column]), {x:85,y:100}, 1)).toEqual({x:87.5,y:100});
  expect(snapWallEndpointToStructure(floorWith([column]), {x:100,y:90}, 1, {x:100,y:0})).toEqual({x:100,y:87.5});
  expect(snapWallEndpointToStructure(floorWith([column]), {x:90,y:100}, 1, {x:0,y:100})).toEqual({x:87.5,y:100});
  expect(snapWallEndpointToStructure(floorWith([column]), {x:0,y:0}, 1)).toEqual({x:0,y:0});
});
it('uses a phone-friendly magnetic reach for structural joins', () => {
  const column: FurnitureItem = {
    id: 'column', catalogId: 'concrete_column', position: {x:100,y:100}, rotation: 0,
    width: 25, depth: 25, height: 300, scale: { x: 1, y: 1, z: 1 },
  };
  expect(snapWallEndpointToStructure(floorWith([column]), {x:140,y:100}, 1, {x:0,y:100})).toEqual({x:87.5,y:100});
});
