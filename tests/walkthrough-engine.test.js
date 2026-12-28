'use strict';

// Run with: node tests/walkthrough-engine.test.js
// Dependency-free regression checks for the isolated walkthrough geometry engines.
const assert = require('node:assert/strict');
const Motion = require('../engine/walkthrough-motion.js');
const Stairs = require('../engine/walkthrough-stairs.js');

function test(name, fn) {
  fn();
  process.stdout.write('PASS ' + name + '\n');
}

test('stair asset converts dimensions and orientation into a walkable footprint', () => {
  const stair = Stairs.fromAsset({
    code: 'SITE-STAIR-001',
    dimensions: { width: 1, depth: 2.4, height: 1.6 },
    position: { x: 2, y: -3, z: 0 },
    rotation: 0
  });
  assert.equal(stair.ok, true);
  assert.equal(stair.steps, 8);
  assert.equal(stair.axis, 'z');
  assert.equal(stair.minX, 1.5);
  assert.equal(stair.maxX, 2.5);
  assert.equal(stair.minZ, 1.8);
  assert.equal(stair.maxZ, 4.2);
});

test('stair elevation follows its configured high-end direction', () => {
  const stair = Stairs.fromAsset({
    code: 'SITE-STAIR-001',
    dimensions: { width: 1, depth: 2.4, height: 1.6 },
    position: { x: 0, y: 0, z: 0 },
    rotation: 0
  });
  const atHighEnd = Stairs.heightAt(stair, 0, stair.minZ + 0.01);
  const middle = Stairs.heightAt(stair, 0, (stair.minZ + stair.maxZ) / 2);
  const atLowEnd = Stairs.heightAt(stair, 0, stair.maxZ - 0.01);
  assert.ok(atHighEnd >= middle && middle >= atLowEnd);
  assert.ok(atHighEnd <= stair.topY);
  assert.equal(Stairs.heightAt(stair, 0, stair.maxZ + 0.1), null);
});

test('invalid stair rotations and dimensions are rejected', () => {
  const base = { code: 'SITE-STAIR-001', dimensions: { width: 1, depth: 2, height: 1 }, position: {} };
  assert.equal(Stairs.fromAsset({ ...base, rotation: 45 }).ok, false);
  assert.equal(Stairs.fromAsset({ ...base, dimensions: { width: 0, depth: 2, height: 1 } }).ok, false);
});

test('walk motion stays inside the configured floor region', () => {
  const motion = Motion.create({
    regions: [{ minX: -1, maxX: 1, minZ: -1, maxZ: 1, floorY: 0 }],
    radius: 0.18,
    speed: 1.6,
    defaultY: 0
  });
  assert.equal(motion.isBlocked(0, 0, 0), false);
  assert.equal(motion.isBlocked(0.95, 0, 0), true);
  const moved = motion.move({ x: 0, z: 0, y: 0, yaw: 0 }, { forward: 1 }, 0.05);
  assert.ok(moved.z < 0);
  assert.equal(moved.y, 0);
});

test('walk motion respects obstacle vertical clearance', () => {
  const obstacle = { minX: -0.3, maxX: 0.3, minZ: -0.6, maxZ: -0.2, minY: 0, maxY: 2 };
  const motion = Motion.create({
    regions: [{ minX: -2, maxX: 2, minZ: -2, maxZ: 2, floorY: 0 }],
    obstacles: [obstacle],
    radius: 0.18,
    defaultY: 0,
    bodyBottom: 0.08,
    bodyTop: 1.78
  });
  assert.equal(motion.isBlocked(0, -0.4, 0), true);
  assert.equal(motion.isBlocked(0, -0.4, 2), false);
});

test('stair footprint is the only vertical connector accepted by motion regions', () => {
  const stair = Stairs.fromAsset({
    code: 'SITE-STAIR-001',
    dimensions: { width: 1, depth: 2, height: 1 },
    position: { x: 0, y: 0, z: 0 },
    rotation: 0
  });
  const motion = Motion.create({
    regions: [{ minX: -1, maxX: 1, minZ: -1, maxZ: 1, floorY: 0 }],
    stairs: [stair],
    defaultY: 0
  });
  assert.equal(motion.isBlocked(0, 0, 0.5), false);
  assert.equal(motion.isBlocked(0.9, 1.5, 0.5), true);
});
