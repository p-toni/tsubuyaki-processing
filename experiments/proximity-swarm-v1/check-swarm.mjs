import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const faithful = read('attempt-1.txt');
const post = read('attempt-2.txt');

function disableInteraction(source, kind) {
  if (kind === 'faithful') {
    const token = 'B[i]=a+constrain(n?(.085*l+r)/(1+.45*n):0,-.15,.15)';
    assert.equal(source.split(token).length, 2, 'expected proximity turn in attempt-1');
    return source.replace(token, 'B[i]=a');
  }
  const token = 't+=sin(b-a-.1)/45';
  assert.equal(source.split(token).length, 2, 'expected proximity turn in attempt-2');
  return source.replace(token, 't+=0');
}

if (process.argv.includes('--emit-control')) {
  const isFaithful = process.argv.includes('--faithful');
  process.stdout.write(disableInteraction(isFaithful ? faithful : post, isFaithful ? 'faithful' : 'post'));
  process.exit(0);
}

function makePlayer(source, mode) {
  let lines, circles;
  const stubs = {
    sin: Math.sin,
    cos: Math.cos,
    sqrt: Math.sqrt,
    abs: Math.abs,
    min: Math.min,
    max: Math.max,
    mag: Math.hypot,
    constrain: (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v),
    ROUND: 'round',
    createCanvas() {},
    pixelDensity() {},
    background() {},
    stroke() {},
    strokeWeight() {},
    strokeCap() {},
    noStroke() {},
    fill() {},
    line(x1, y1, x2, y2) { lines.push([x1, y1, x2, y2]); },
    circle(x, y, d) { circles.push([x, y, d]); },
  };
  const stateExpr = mode === 'post'
    ? 'p.map(([x, y, a]) => [x, y, a])'
    : '(typeof px !== "undefined" ? px.map((x, k) => [x, py[k], heading[k]]) : X.map((x, k) => [x, Y[k], A[k]]))';
  const factory = new Function(
    ...Object.keys(stubs),
    `${source}\nreturn { setup: typeof setup === 'function' ? setup : null, draw, getState: () => ${stateExpr} };`,
  );
  const api = factory(...Object.values(stubs));
  if (api.setup) api.setup();
  return () => {
    lines = [];
    circles = [];
    const before = api.getState();
    api.draw();
    const after = api.getState();
    return { lines, circles, state: mode === 'post' ? before : after };
  };
}

function swarmMetrics(state, toroidal) {
  const N = state.length;
  let sx = 0, sy = 0;
  for (let i = 0; i < N; i++) {
    sx += Math.cos(state[i][2]);
    sy += Math.sin(state[i][2]);
  }
  const globalPolarization = Math.hypot(sx, sy) / N;

  let alignSum = 0;
  let pairCount = 0;
  let nearestSum = 0;
  for (let i = 0; i < N; i++) {
    const [xi, yi, ai] = state[i];
    let minD2 = Infinity;
    for (let j = 0; j < N; j++) {
      if (j === i) continue;
      let dx = state[j][0] - xi;
      let dy = state[j][1] - yi;
      if (toroidal) {
        if (dx > 200) dx -= 400;
        if (dx < -200) dx += 400;
        if (dy > 200) dy -= 400;
        if (dy < -200) dy += 400;
      }
      const d2 = dx * dx + dy * dy;
      if (d2 < minD2) minD2 = d2;
      if (d2 > 0 && d2 < 2916) {
        alignSum += Math.cos(state[j][2] - ai);
        pairCount++;
      }
    }
    nearestSum += Math.sqrt(minD2);
  }
  return {
    globalPolarization,
    localAlignment: pairCount > 0 ? alignSum / pairCount : 0,
    meanNeighbors: pairCount / N,
    meanNearestPx: nearestSum / N,
  };
}

const sampleFrames = [1, 45, 90, 150, 240, 360, 540, 720];

// 1. Compare v2.js (block-scoped locals) against faithful attempt-1.txt across all 720 frames.
const readable = makePlayer(read('v2.js'), 'faithful');
const c1 = makePlayer(faithful, 'faithful');
let matchedLinesC1 = 0, matchedCirclesC1 = 0;
let maxLineErrC1 = 0, maxCircleErrC1 = 0;
const c1FullSamples = new Map();
for (let frame = 1; frame <= 720; frame++) {
  const r = readable();
  const d1 = c1();
  assert.equal(r.lines.length, d1.lines.length);
  assert.equal(r.circles.length, d1.circles.length);
  matchedLinesC1 += r.lines.length;
  matchedCirclesC1 += r.circles.length;
  for (let k = 0; k < r.lines.length; k++) {
    for (let m = 0; m < 4; m++) {
      maxLineErrC1 = Math.max(maxLineErrC1, Math.abs(r.lines[k][m] - d1.lines[k][m]));
    }
  }
  for (let k = 0; k < r.circles.length; k++) {
    for (let m = 0; m < 3; m++) {
      maxCircleErrC1 = Math.max(maxCircleErrC1, Math.abs(r.circles[k][m] - d1.circles[k][m]));
    }
  }
  if (sampleFrames.includes(frame)) {
    c1FullSamples.set(frame, swarmMetrics(d1.state, true));
  }
}

// 2. Faithful zero-interaction control across all 720 frames.
const c1Ctrl = makePlayer(disableInteraction(faithful, 'faithful'), 'faithful');
let maxCtrlLocalC1 = 0, maxCtrlPolC1 = 0;
const c1CtrlSamples = new Map();
for (let frame = 1; frame <= 720; frame++) {
  const u1 = c1Ctrl();
  const m = swarmMetrics(u1.state, true);
  maxCtrlLocalC1 = Math.max(maxCtrlLocalC1, Math.abs(m.localAlignment));
  maxCtrlPolC1 = Math.max(maxCtrlPolC1, m.globalPolarization);
  if (sampleFrames.includes(frame)) c1CtrlSamples.set(frame, m);
}

// 3. Published 280-char post across all 720 frames.
const c2 = makePlayer(post, 'post');
let c2Frame1Lines;
const c2FullSamples = new Map();
for (let frame = 1; frame <= 720; frame++) {
  const d2 = c2();
  if (frame === 1) c2Frame1Lines = d2.lines;
  if (sampleFrames.includes(frame)) c2FullSamples.set(frame, swarmMetrics(d2.state, false));
}

// 4. Published 280-char zero-interaction control across all 720 frames.
const c2Ctrl = makePlayer(disableInteraction(post, 'post'), 'post');
let maxCtrlLocalC2 = 0, maxCtrlPolC2 = 0;
const c2CtrlSamples = new Map();
for (let frame = 1; frame <= 720; frame++) {
  const u2 = c2Ctrl();
  if (frame === 1) {
    assert.deepEqual(c2Frame1Lines, u2.lines, '280-char full swarm and zero-interaction control must match on frame 1');
  }
  const m = swarmMetrics(u2.state, false);
  maxCtrlLocalC2 = Math.max(maxCtrlLocalC2, Math.abs(m.localAlignment));
  maxCtrlPolC2 = Math.max(maxCtrlPolC2, m.globalPolarization);
  if (sampleFrames.includes(frame)) c2CtrlSamples.set(frame, m);
}

const samplesC1 = sampleFrames.map(frame => ({
  frame,
  fullSwarm: c1FullSamples.get(frame),
  noInteraction: c1CtrlSamples.get(frame),
}));
const samplesC2 = sampleFrames.map(frame => ({
  frame,
  fullSwarm: c2FullSamples.get(frame),
  noInteraction: c2CtrlSamples.get(frame),
}));

assert.ok(maxLineErrC1 < 1e-11, `attempt-1 line error ${maxLineErrC1}`);
assert.ok(maxCircleErrC1 < 1e-11, `attempt-1 circle error ${maxCircleErrC1}`);
assert.ok(Math.abs(samplesC2[0].fullSwarm.localAlignment) < 0.05, 'attempt-2 must start locally disordered');
assert.ok(samplesC2[0].fullSwarm.globalPolarization < 0.05, 'attempt-2 must start globally disordered');
assert.ok(samplesC1.at(-1).fullSwarm.localAlignment > 0.9, 'attempt-1 must achieve strong local alignment');
assert.ok(samplesC1.at(-1).fullSwarm.globalPolarization > 0.9, 'attempt-1 must achieve strong global polarization');
assert.ok(samplesC2.at(-1).fullSwarm.localAlignment > 0.95, 'attempt-2 must achieve >0.95 local spatial alignment');
assert.ok(samplesC2.at(-1).fullSwarm.meanNeighbors > 25, 'attempt-2 must spontaneously cluster in space');
assert.ok(Math.max(...samplesC2.map(s => s.fullSwarm.globalPolarization)) > 0.8, 'attempt-2 must reach >0.80 global polarization');
assert.ok(samplesC2.at(-1).fullSwarm.globalPolarization > 0.5, 'attempt-2 must keep >0.50 global polarization at frame 720');
assert.ok(maxCtrlLocalC1 < 0.12, `attempt-1 control local alignment too high: ${maxCtrlLocalC1}`);
assert.ok(maxCtrlLocalC2 < 0.12, `attempt-2 control local alignment too high: ${maxCtrlLocalC2}`);
assert.ok(maxCtrlPolC1 < 0.12, `attempt-1 control polarization too high: ${maxCtrlPolC1}`);
assert.ok(maxCtrlPolC2 < 0.05, `attempt-2 control polarization too high: ${maxCtrlPolC2}`);

console.log(JSON.stringify({
  frames: 720,
  swimmers: 160,
  senseRadiusPx: 54,
  attempt1: {
    matchedLinesVsReadable: matchedLinesC1,
    matchedCirclesVsReadable: matchedCirclesC1,
    maxLineErrorVsReadablePx: maxLineErrC1,
    maxCircleErrorVsReadablePx: maxCircleErrC1,
    controlMaxAbsLocalAlignment: maxCtrlLocalC1,
    controlMaxGlobalPolarization: maxCtrlPolC1,
    selectedFrames: samplesC1,
  },
  attempt2: {
    controlMaxAbsLocalAlignment: maxCtrlLocalC2,
    controlMaxGlobalPolarization: maxCtrlPolC2,
    selectedFrames: samplesC2,
  },
}, null, 2));
