import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const dark = read('attempt-1.txt');
const ink = read('attempt-2.txt');

function severVertical(source, kind) {
  if (kind === 'dark') {
    const token = '+(y&&f(-32))+(y<31&&f(32))';
    assert.equal(source.split(token).length, 2, 'expected vertical neighbor terms in attempt-1');
    return source.replace(token, '');
  }
  const token = '[-1,1,-32,32]';
  assert.equal(source.split(token).length, 2, 'expected 4-neighbor list in attempt-2');
  return source.replace(token, '[-1,1]');
}

if (process.argv.includes('--emit-control')) {
  const isDark = process.argv.includes('--dark');
  process.stdout.write(severVertical(isDark ? dark : ink, isDark ? 'dark' : 'ink'));
  process.exit(0);
}

function player(source) {
  let circles;
  const page = vm.createContext({
    sin: Math.sin, cos: Math.cos, max: Math.max, mag: Math.hypot,
    createCanvas() {}, background() {}, noStroke() {}, fill() {},
    circle(x, y, d) { if (d > 0) circles.push([x, y, d]); },
  });
  vm.runInContext(`${source}\nthis.__p = () => [...(typeof p !== 'undefined' ? p : phases)];`, page);
  if (typeof page.setup === 'function') page.setup();
  return frame => {
    circles = [];
    const phasesBefore = page.__p();
    page.frameCount = frame;
    page.draw();
    return { circles, phases: phasesBefore };
  };
}

function metrics(phases) {
  const M = 32;
  let ch = 0, cv = 0, nh = 0, nv = 0, vortices = 0;
  const wrap = d => Math.atan2(Math.sin(d), Math.cos(d));
  for (let y = 0; y < M; y++) {
    for (let x = 0; x < M; x++) {
      const i = y * M + x;
      if (x + 1 < M) { ch += Math.cos(phases[i + 1] - phases[i]); nh++; }
      if (y + 1 < M) { cv += Math.cos(phases[i + M] - phases[i]); nv++; }
      if (x + 1 < M && y + 1 < M) {
        const loop = wrap(phases[i + 1] - phases[i])
          + wrap(phases[i + M + 1] - phases[i + 1])
          + wrap(phases[i + M] - phases[i + M + 1])
          + wrap(phases[i] - phases[i + M]);
        if (Math.abs(loop) > 4) vortices++;
      }
    }
  }
  return { horizontalCoherence: ch / nh, verticalCoherence: cv / nv, vortices };
}

const readable = player(read('v2.js'));
const c1 = player(dark);
const c1Ctrl = player(severVertical(dark, 'dark'));
const c2 = player(ink);
const c2Ctrl = player(severVertical(ink, 'ink'));

const sampleFrames = [1, 60, 210, 360, 450, 540, 650, 720];
let maxCircleErrC1 = 0, matchedCirclesC1 = 0;
const samplesC1 = [], samplesC2 = [];

for (let frame = 1; frame <= 720; frame++) {
  const r = readable(frame), d1 = c1(frame), u1 = c1Ctrl(frame);
  const d2 = c2(frame), u2 = c2Ctrl(frame);

  assert.equal(r.circles.length, d1.circles.length);
  matchedCirclesC1 += r.circles.length;
  for (let k = 0; k < r.circles.length; k++) {
    for (let m = 0; m < 3; m++) {
      maxCircleErrC1 = Math.max(maxCircleErrC1, Math.abs(r.circles[k][m] - d1.circles[k][m]));
    }
  }
  if (frame === 1) {
    assert.deepEqual(d1.circles, u1.circles, 'dark 2D and 1D-severed must match on frame 1');
    assert.deepEqual(d2.circles, u2.circles, 'ink 2D and 1D-severed must match on frame 1');
  }
  if (sampleFrames.includes(frame)) {
    samplesC1.push({ frame, full2D: metrics(d1.phases), verticalSevered: metrics(u1.phases) });
    samplesC2.push({ frame, full2D: metrics(d2.phases), verticalSevered: metrics(u2.phases) });
  }
}

assert.ok(maxCircleErrC1 < 1e-11, `attempt-1 circle error ${maxCircleErrC1}`);
assert.ok(Math.abs(samplesC1[0].full2D.verticalCoherence) < 0.02, 'attempt-1 must start disordered');
assert.ok(Math.abs(samplesC2[0].full2D.verticalCoherence) < 0.02, 'attempt-2 must start disordered');
assert.ok(samplesC1.at(-1).full2D.verticalCoherence > 0.75, 'attempt-1 must form 2D coherence');
assert.ok(samplesC2.at(-1).full2D.verticalCoherence > 0.75, 'attempt-2 must form 2D coherence');
assert.ok(samplesC1.at(-1).verticalSevered.verticalCoherence < 0.15, 'attempt-1 vertical control must lose vertical coherence');
assert.ok(samplesC2.at(-1).verticalSevered.verticalCoherence < 0.15, 'attempt-2 vertical control must lose vertical coherence');
assert.ok(samplesC1.at(-1).verticalSevered.horizontalCoherence > 0.75, 'attempt-1 horizontal axis must stay coupled');
assert.ok(samplesC2.at(-1).verticalSevered.horizontalCoherence > 0.75, 'attempt-2 horizontal axis must stay coupled');

console.log(JSON.stringify({
  frames: 720,
  lattice: [32, 32],
  attempt1: {
    matchedPositiveCirclesVsReadable: matchedCirclesC1,
    maxCircleErrorVsReadablePx: maxCircleErrC1,
    selectedFrames: samplesC1,
  },
  attempt2: {
    selectedFrames: samplesC2,
  },
}, null, 2));
