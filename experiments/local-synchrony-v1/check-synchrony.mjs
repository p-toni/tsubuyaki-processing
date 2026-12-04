import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const dark = read('attempt-1.txt');
const ink = read('attempt-2.txt');

function uncouple(source) {
  const token = '+.12*(';
  assert.equal(source.split(token).length, 2, 'expected one local coupling gain');
  return source.replace(token, '+0*(');
}

if (process.argv.includes('--emit-control')) {
  const base = process.argv.includes('--dark') ? dark : ink;
  process.stdout.write(uncouple(base));
  process.exit(0);
}

function player(source, expectedN) {
  let segs;
  const page = vm.createContext({
    PI: Math.PI, TAU: 2 * Math.PI, sin: Math.sin, cos: Math.cos,
    createCanvas() {}, background() {}, stroke() {},
    line(x1, y1, x2, y2) { segs.push([x1, y1, x2, y2]); },
  });
  vm.runInContext(`${source}\nthis.__p = () => [...(typeof p !== 'undefined' ? p : phases)];`, page);
  if (typeof page.setup === 'function') page.setup();
  return frame => {
    segs = [];
    const phasesBefore = page.__p();
    page.frameCount = frame;
    page.draw();
    assert.equal(segs.length, expectedN);
    return { segs, phases: phasesBefore };
  };
}

function metrics(phases) {
  const n = phases.length;
  let loc = 0, sx = 0, sy = 0, wind = 0;
  for (let i = 0; i < n; i++) {
    const diff = phases[(i + 1) % n] - phases[i];
    const wrapped = Math.atan2(Math.sin(diff), Math.cos(diff));
    loc += Math.cos(wrapped);
    wind += wrapped;
    sx += Math.cos(phases[i]);
    sy += Math.sin(phases[i]);
  }
  return {
    localCoherence: loc / n,
    globalOrderR: Math.hypot(sx, sy) / n,
    winding: Math.round(wind / (2 * Math.PI)),
  };
}

const readable = player(read('v2.js'), 240);
const c1 = player(dark, 240);
const c1Ctrl = player(uncouple(dark), 240);
const c2 = player(ink, 200);
const c2Ctrl = player(uncouple(ink), 200);

const sampleFrames = [1, 45, 80, 170, 230, 300, 540, 720];
let maxSegErrC1 = 0;
let maxCtrlLocC1 = 0, maxCtrlLocC2 = 0;
const samplesC1 = [], samplesC2 = [];

for (let frame = 1; frame <= 720; frame++) {
  const r = readable(frame), d1 = c1(frame), u1 = c1Ctrl(frame);
  const d2 = c2(frame), u2 = c2Ctrl(frame);

  for (let i = 0; i < 240; i++) {
    for (let m = 0; m < 4; m++) {
      maxSegErrC1 = Math.max(maxSegErrC1, Math.abs(r.segs[i][m] - d1.segs[i][m]));
    }
  }
  if (frame === 1) {
    assert.deepEqual(d1.segs, u1.segs, 'dark coupled and uncoupled must match on frame 1');
    assert.deepEqual(d2.segs, u2.segs, 'ink coupled and uncoupled must match on frame 1');
  }

  const mD1 = metrics(d1.phases), mU1 = metrics(u1.phases);
  const mD2 = metrics(d2.phases), mU2 = metrics(u2.phases);
  maxCtrlLocC1 = Math.max(maxCtrlLocC1, Math.abs(mU1.localCoherence));
  maxCtrlLocC2 = Math.max(maxCtrlLocC2, Math.abs(mU2.localCoherence));

  if (sampleFrames.includes(frame)) {
    samplesC1.push({ frame, coupled: mD1, uncoupled: mU1 });
    samplesC2.push({ frame, coupled: mD2, uncoupled: mU2 });
  }
}

assert.ok(maxSegErrC1 < 1e-6, `attempt-1 segment error ${maxSegErrC1}`);
assert.ok(Math.abs(samplesC1[0].coupled.localCoherence) < 0.05, 'must start disordered');
assert.ok(Math.abs(samplesC2[0].coupled.localCoherence) < 0.05, '280-char version must start disordered');
assert.ok(samplesC1.at(-1).coupled.localCoherence > 0.995, 'attempt-1 must self-organize');
assert.ok(samplesC2.at(-1).coupled.localCoherence > 0.995, 'attempt-2 must self-organize');
assert.ok(maxCtrlLocC1 < 0.25 && maxCtrlLocC2 < 0.25, 'uncoupled controls must remain disordered');

console.log(JSON.stringify({
  frames: 720,
  attempt1: {
    chordsPerFrame: 240,
    matchedSegmentCountVsReadable: 720 * 240,
    maxSegmentErrorVsReadablePx: maxSegErrC1,
    uncoupledMaxAbsLocalCoherence: maxCtrlLocC1,
    selectedFrames: samplesC1,
  },
  attempt2: {
    chordsPerFrame: 200,
    uncoupledMaxAbsLocalCoherence: maxCtrlLocC2,
    selectedFrames: samplesC2,
  },
}, null, 2));
