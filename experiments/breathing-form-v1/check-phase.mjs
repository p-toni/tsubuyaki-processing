import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const paper = read('attempt-2.txt');
const chord = 'line(...P(a=2.4*i+t/3),...P(a+.23/(1+abs(s))))';
assert.equal(paper.split(chord).length, 2);
// Draw the actual chord, translated vertically to the midpoint it would have
// with its dispersed phase offset. Its two endpoints receive the same shift.
const control = paper.replace(chord, `
  const startPhase = 2.4 * i + t / 3;
  const endPhase = startPhase + .23 / (1 + abs(s));
  const start = P(startPhase), end = P(endPhase);
  l += (3.2 - m) * sin(i * 1.7);
  const shift = ((P(startPhase)[1] - start[1]) + (P(endPhase)[1] - end[1])) / 2;
  line(start[0], start[1] + shift, end[0], end[1] + shift);`);
if (process.argv.includes('--emit-control')) {
  process.stdout.write(control);
  process.exit(0);
}

function player(source) {
  let marks;
  const page = vm.createContext({
    PI: Math.PI, sin: Math.sin, cos: Math.cos, abs: Math.abs, max: Math.max,
    createCanvas() {}, background() {}, stroke() {}, strokeWeight() {},
    line(...endpoints) { marks.push(endpoints); },
  });
  vm.runInContext(source, page);
  page.setup();
  return frame => {
    marks = [];
    page.frameCount = frame;
    page.draw();
    assert.equal(marks.length, 333);
    return marks;
  };
}

// Radius of the largest circle centred at (200, 200) that clears all
// segment centrelines. This measure ignores stroke width and colour.
function clearance(marks) {
  let nearest = Infinity;
  for (const [x, y, x2, y2] of marks) {
    const dx = x2 - x, dy = y2 - y;
    const length2 = dx * dx + dy * dy;
    const fraction = length2 ? ((200 - x) * dx + (200 - y) * dy) / length2 : 0;
    const along = Math.min(1, Math.max(0, fraction));
    nearest = Math.min(nearest, Math.hypot(x - 200 + along * dx, y - 200 + along * dy));
  }
  return nearest;
}

const readable = player(read('v2.js')), colour = player(read('attempt-1.txt'));
const ink = player(paper), displaced = player(control);
const samples = [], joined = [], disturbed = [];
let maxVectorError = 0;
for (let frame = 1; frame <= 720; frame++) {
  const marks = ink(frame), altered = displaced(frame);
  assert.deepEqual(marks, readable(frame));
  assert.deepEqual(marks, colour(frame));
  for (const [i, [x, y, x2, y2]] of marks.entries()) {
    const [cx, cy, cx2, cy2] = altered[i];
    assert.equal(cx, x);
    assert.equal(cx2, x2);
    maxVectorError = Math.max(maxVectorError, Math.abs((cy2 - cy) - (y2 - y)));
  }
  if (frame >= 180 && frame <= 540) {
    const original = clearance(marks), shifted = clearance(altered);
    joined.push(original);
    disturbed.push(shifted);
    if ([242, 340, 437].includes(frame)) samples.push({ frame, original, shifted });
  }
  if (frame === 720) assert.deepEqual(altered, marks, 'dispersed endpoint');
}
assert.ok(maxVectorError < 1e-9);
const range = values => [Math.min(...values), Math.max(...values)];
console.log(JSON.stringify({
  frames: 720, marksPerFrame: 333, matchedSegmentCountPerCompactVersion: 720 * 333,
  maxVectorError, comparisonFramesInclusive: [180, 540],
  centreClearanceRangePx: { original: range(joined), shifted: range(disturbed) },
  centreClearanceAtSelectedFramesPx: samples,
}, null, 2));
