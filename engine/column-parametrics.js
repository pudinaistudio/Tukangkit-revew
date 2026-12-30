'use strict';

// Adapted from TangSY/aedifex packages/nodes/src/column/shape.ts.
// Upstream revision: 80c2a5dbce8c7145ec35d4164501acec71f3ced1
// Copyright (c) 2026 Pascal Group Inc. and Aedifex Inc.
// See licenses/aedifex/LICENSE for the MIT license and required notice.

function finite(value, fallback) {
  var n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
function getSegments(node) {
  var section = node && node.crossSection;
  if (section === 'octagonal') return 8;
  if (section === 'sixteen-sided') return 16;
  if (section === 'square' || section === 'rectangular') return 4;
  return 32;
}
function getShaftProfile(node) {
  return node && node.shaftProfile || (finite(node && node.shaftTaper, 0) > 0 ? 'tapered' : 'straight');
}
function getShaftSegmentCount(node) {
  node = node || {};
  var profile = getShaftProfile(node);
  var taper = Math.max(0, finite(node.shaftTaper, 0));
  var twist = Math.abs(finite(node.shaftTwistStep, 0)) > 0.001;
  var requested = Math.floor(finite(node.shaftSegmentCount, twist ? 12 : 24));
  if (profile === 'straight' && taper <= 0 && !twist) return 1;
  return clamp(Math.max(twist ? 4 : 1, requested), 1, 64);
}
function getShaftTwistRadians(node, index) {
  return finite(node && node.shaftTwistStep, 0) * Math.PI * finite(index, 0) / 180;
}
function getShaftScaleAt(node, t) {
  node = node || {};
  t = clamp(finite(t, 0), 0, 1);
  var profile = getShaftProfile(node);
  var taper = clamp(finite(node.shaftTaper, 0), 0, 0.85);
  var start = clamp(finite(node.shaftStartScale, 1), 0.2, 2);
  var end = clamp(finite(node.shaftEndScale, start), 0.2, 2);
  var defaultBulge = profile === 'bulged' ? 0.16 : profile === 'baluster' ? 0.2 : profile === 'hourglass' ? 0.18 : 0;
  var bulge = clamp(finite(node.shaftBulge, defaultBulge), -0.5, 0.8);
  var linear = (start + (end - start) * t) * (1 - taper * t);
  var sine = Math.sin(Math.PI * t);
  var hourglass = Math.abs(t - 0.5) * 2;
  var scale = profile === 'bulged' || profile === 'baluster'
    ? linear + bulge * sine
    : profile === 'hourglass'
      ? linear - bulge * (1 - hourglass)
      : linear;
  return clamp(scale, 0.1, 2.8);
}
function columnShaftLayout(node) {
  node = node || {};
  var height = Math.max(0.2, finite(node.height, 2.5));
  var base = node.baseStyle === 'none' ? 0 : clamp(finite(node.baseHeight, 0), 0, height * 0.4);
  var capital = node.capitalStyle === 'none' ? 0 : clamp(finite(node.capitalHeight, 0), 0, height * 0.4);
  var shaftHeight = Math.max(0.1, height - base - capital);
  return { baseHeight: base, capitalHeight: capital, shaftY: base, shaftHeight: shaftHeight };
}
function columnShaftSegments(node) {
  node = node || {};
  var layout = columnShaftLayout(node);
  var count = getShaftSegmentCount(node);
  var result = [];
  for (var i = 0; i < count; i++) {
    var t0 = i / count, t1 = (i + 1) / count;
    result.push({
      y: layout.shaftY + layout.shaftHeight * (t0 + t1) / 2,
      height: layout.shaftHeight / count,
      scale: getShaftScaleAt(node, (t0 + t1) / 2),
      twist: getShaftTwistRadians(node, i)
    });
  }
  return result;
}
var api = { getSegments, getShaftSegmentCount, getShaftTwistRadians, getShaftScaleAt, columnShaftLayout, columnShaftSegments };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.TukangKitColumnParametrics = api;
