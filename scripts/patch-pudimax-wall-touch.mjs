import { readFileSync, writeFileSync } from 'node:fs';

const file = 'src/lib/utils/editor2d/touch.ts';
let source = readFileSync(file, 'utf8');

if (!source.includes('const pendingWallTouch = new WeakSet<Editor2D>();')) {
  source = source.replace(
    "import type { Editor2D } from './context';\n",
    "import type { Editor2D } from './context';\n\n// A wall tap is committed on release, not touchstart, so a second finger can\n// turn the gesture into a pinch without placing or completing a wall point.\nconst pendingWallTouch = new WeakSet<Editor2D>();\n"
  );
}
source = source.replace(
  "    dispatchMouse(ed, 'mousedown', e.touches[0].clientX, e.touches[0].clientY);",
  "    if (ed.currentTool === 'wall') pendingWallTouch.add(ed);\n    else dispatchMouse(ed, 'mousedown', e.touches[0].clientX, e.touches[0].clientY);"
);
source = source.replace(
  "    if (ed.singleTouchActive) {\n      dispatchMouse(ed, 'mouseup', e.touches[0].clientX, e.touches[0].clientY);\n      ed.singleTouchActive = false;\n    }",
  "    if (ed.singleTouchActive) {\n      if (!pendingWallTouch.has(ed)) dispatchMouse(ed, 'mouseup', e.touches[0].clientX, e.touches[0].clientY);\n      pendingWallTouch.delete(ed);\n      ed.singleTouchActive = false;\n    }"
);
source = source.replace(
  "    dispatchMouse(ed, 'mousemove', e.touches[0].clientX, e.touches[0].clientY);",
  "    if (!pendingWallTouch.has(ed)) dispatchMouse(ed, 'mousemove', e.touches[0].clientX, e.touches[0].clientY);"
);
source = source.replace(
  "      ed.singleTouchActive = false;\n      const touch = e.changedTouches[0] ?? ed.singleTouchOrigin;\n      if (touch) dispatchMouse(ed, 'mouseup', touch.clientX, touch.clientY);",
  "      ed.singleTouchActive = false;\n      const touch = e.changedTouches[0] ?? ed.singleTouchOrigin;\n      if (touch && !pendingWallTouch.has(ed)) dispatchMouse(ed, 'mouseup', touch.clientX, touch.clientY);\n      pendingWallTouch.delete(ed);"
);
source = source.replace(
  "    dispatchMouse(ed, 'mouseup', t.clientX, t.clientY);",
  "    if (pendingWallTouch.has(ed)) {\n      dispatchMouse(ed, 'mousedown', t.clientX, t.clientY);\n      pendingWallTouch.delete(ed);\n    }\n    dispatchMouse(ed, 'mouseup', t.clientX, t.clientY);"
);
if (!source.includes('pendingWallTouch.delete(ed);')) throw new Error('Wall touch guard was not applied');
writeFileSync(file, source);

// Regression coverage: a pinch begun while Draw Wall is active must never dispatch a wall press.
const testFile = 'tests/editor2d-touch.test.ts';
let tests = readFileSync(testFile, 'utf8');
const marker = "it('does not place a wall point when a two-finger pinch starts in Draw Wall mode'";
if (!tests.includes(marker)) {
  tests += `

it('does not place a wall point when a two-finger pinch starts in Draw Wall mode', () => {
  const ed = editor();
  (ed as any).currentTool = 'wall';
  onTouchStart(ed, touch('touchstart', [finger(100, 100)]));
  expect(sent).toEqual([]);
  onTouchStart(ed, touch('touchstart', [finger(100, 100), finger(200, 100)]));
  expect(sent).toEqual([]);
  onTouchMove(ed, touch('touchmove', [finger(80, 100), finger(220, 100)]));
  onTouchEnd(ed, touch('touchend', [finger(80, 100)], [finger(220, 100)]));
  onTouchEnd(ed, touch('touchend', [], [finger(80, 100)]));
  expect(sent).toEqual([]);
});

it('commits a normal one-finger tap in Draw Wall mode on release', () => {
  const ed = editor();
  (ed as any).currentTool = 'wall';
  onTouchStart(ed, touch('touchstart', [finger(120, 140)]));
  expect(sent).toEqual([]);
  onTouchEnd(ed, touch('touchend', [], [finger(120, 140)]));
  expect(sent).toEqual(['mousedown 120,140', 'mouseup 120,140', 'click 120,140']);
});
`;
  writeFileSync(testFile, tests);
}
console.log('PUDIMAX ARCH Draw Wall pinch guard patched.');
