import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const readableSrc = read('v2.js');
const compactSrc = read('attempt-1.txt');
const compact2Src = read('attempt-2.txt');

/**
 * Causal ablation control: sever ONLY fluid-structure coupling (COUPLING = 0 / J = 0).
 * Keeps the exact same rhythmic muscular bell contraction waveform, elastic velarium
 * skirt lag, initial position, initial heading, initial tentacles/arms, and optical
 * rendering while disabling shed-vortex hydrodynamic impulse/torque and wake advection.
 */
export function disableFluidCoupling(source, kind = 'compact') {
  if (kind === 'readable') {
    const token = 'const COUPLING = 1;';
    assert.equal(source.split(token).length, 2, 'expected COUPLING flag in v2.js');
    return source.replace(token, 'const COUPLING = 0;');
  }
  const token = 'W=400,J=1,bx=136';
  assert.equal(source.split(token).length, 2, 'expected J=1 coupling flag in attempt-1.txt');
  return source.replace(token, 'W=400,J=0,bx=136');
}

if (process.argv.includes('--emit-control')) {
  const isReadable = process.argv.includes('--readable');
  process.stdout.write(disableFluidCoupling(isReadable ? readableSrc : compactSrc, isReadable ? 'readable' : 'compact'));
  process.exit(0);
}

function makePlayer(source, kind) {
  const ctx = vm.createContext({
    Math,
    Float64Array,
    CLOSE: 'close',
    frameCount: 0,
    createCanvas() {},
    pixelDensity() {},
    noStroke() {},
    noFill() {},
    fill() {},
    stroke() {},
    strokeWeight() {},
    line() {},
    rect() {},
    circle() {},
    ellipse() {},
    beginShape() {},
    endShape() {},
    vertex() {},
    bezier() {},
    push() {},
    pop() {},
    translate() {},
    rotate() {},
  });

  const stateExpr = kind === 'readable'
    ? `{ bx, by, bvx, bvy, theta, bellR, bellH, vortices: vortices.length, wisps: wakeWisps.length, tentacles: tentacles.map(t => t.pts.map(p => [p.x, p.y])) }`
    : kind === 'a2'
      ? `{ bx, by, bvx: vx, bvy: vy, theta: th, bellR: br, bellH: bh, vortices: V.length, wisps: K.length, tentacles: T.map(t => t[4].map(p => [p[0], p[1]])) }`
      : `{ bx, by, bvx, bvy, theta: th, bellR: br, bellH: bh, vortices: V.length, wisps: K.length, tentacles: T.map(t => t.pts.map(p => [p.x, p.y])) }`;

  const api = vm.runInContext(
    `${source}\n;({ setup, draw, getState: () => (${stateExpr}) });`,
    ctx,
  );
  api.setup();
  return (frame) => {
    ctx.frameCount = frame;
    api.draw();
    return api.getState();
  };
}

function meanTentacleTurningRad(tentacles) {
  let sum = 0;
  let count = 0;
  for (const pts of tentacles) {
    let chainTurn = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const ax = pts[i][0] - pts[i - 1][0];
      const ay = pts[i][1] - pts[i - 1][1];
      const bx = pts[i + 1][0] - pts[i][0];
      const by = pts[i + 1][1] - pts[i][1];
      const la = Math.hypot(ax, ay) || 1e-6;
      const lb = Math.hypot(bx, by) || 1e-6;
      const dot = Math.max(-1, Math.min(1, (ax * bx + ay * by) / (la * lb)));
      chainTurn += Math.acos(dot);
    }
    sum += chainTurn;
    count++;
  }
  return count > 0 ? sum / count : 0;
}

const sampleFrames = [1, 49, 145, 289, 432, 576, 720];

const pRead = makePlayer(readableSrc, 'readable');
const pC1 = makePlayer(compactSrc, 'compact');
const pC2 = makePlayer(compact2Src, 'a2');
const pCtrl = makePlayer(disableFluidCoupling(compactSrc, 'compact'), 'compact');

let maxBellErrC1 = 0;
let maxTentErrC1 = 0;
let maxBellErrC2 = 0;

let prevBx = 136, prevBy = 276;
let intactPathPx = 0;
let peakSpeed = 0;
let minPostPulseSpeed = Infinity;
let speedSum = 0;
let maxTurnSumIntact = 0;
let maxTurnSumCtrl = 0;
let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
let ctrlPathPx = 0;
let prevCtrlX = 136, prevCtrlY = 276;
let initTheta = -1.08;
let maxDeltaThetaIntact = 0;
let maxDeltaThetaCtrl = 0;
const samples = [];

for (let f = 1; f <= 720; f++) {
  const sr = pRead(f);
  const s1 = pC1(f);
  const s2 = pC2(f);
  const sc = pCtrl(f);

  const bErr1 = Math.hypot(sr.bx - s1.bx, sr.by - s1.by);
  const bErr2 = Math.hypot(sr.bx - s2.bx, sr.by - s2.by);
  if (bErr1 > maxBellErrC1) maxBellErrC1 = bErr1;
  if (bErr2 > maxBellErrC2) maxBellErrC2 = bErr2;

  for (let t = 0; t < sr.tentacles.length; t++) {
    for (let j = 0; j < sr.tentacles[t].length; j++) {
      const te = Math.hypot(
        sr.tentacles[t][j][0] - s1.tentacles[t][j][0],
        sr.tentacles[t][j][1] - s1.tentacles[t][j][1],
      );
      if (te > maxTentErrC1) maxTentErrC1 = te;
    }
  }

  // Exact same bell contraction waveform in intact vs control
  assert.ok(Math.abs(s1.bellR - sc.bellR) < 1e-12, 'bellR mismatch vs control');
  assert.ok(Math.abs(s1.bellH - sc.bellH) < 1e-12, 'bellH mismatch vs control');

  if (f > 1) {
    intactPathPx += Math.hypot(s1.bx - prevBx, s1.by - prevBy);
    ctrlPathPx += Math.hypot(sc.bx - prevCtrlX, sc.by - prevCtrlY);
  }
  prevBx = s1.bx; prevBy = s1.by;
  prevCtrlX = sc.bx; prevCtrlY = sc.by;

  const sp = Math.hypot(s1.bvx, s1.bvy);
  speedSum += sp;
  if (sp > peakSpeed) peakSpeed = sp;
  if (f > 60 && sp < minPostPulseSpeed) minPostPulseSpeed = sp;

  if (s1.bx < minX) minX = s1.bx;
  if (s1.bx > maxX) maxX = s1.bx;
  if (s1.by < minY) minY = s1.by;
  if (s1.by > maxY) maxY = s1.by;

  const dTh1 = Math.abs(s1.theta - initTheta);
  const dThC = Math.abs(sc.theta - initTheta);
  if (dTh1 > maxDeltaThetaIntact) maxDeltaThetaIntact = dTh1;
  if (dThC > maxDeltaThetaCtrl) maxDeltaThetaCtrl = dThC;

  const turnIntact = meanTentacleTurningRad(s1.tentacles);
  const turnCtrl = meanTentacleTurningRad(sc.tentacles);
  if (turnIntact > maxTurnSumIntact) maxTurnSumIntact = turnIntact;
  if (turnCtrl > maxTurnSumCtrl) maxTurnSumCtrl = turnCtrl;

  if (sampleFrames.includes(f)) {
    samples.push({
      frame: f,
      timeSec: +(f / 60).toFixed(2),
      bellR: +s1.bellR.toFixed(2),
      intact: {
        x: +s1.bx.toFixed(2),
        y: +s1.by.toFixed(2),
        speed: +sp.toFixed(3),
        headingRad: +s1.theta.toFixed(3),
        activeVortices: s1.vortices,
        activeWisps: s1.wisps,
        meanTentacleBendRad: +turnIntact.toFixed(3),
      },
      control: {
        x: +sc.bx.toFixed(2),
        y: +sc.by.toFixed(2),
        speed: +Math.hypot(sc.bvx, sc.bvy).toFixed(3),
        headingRad: +sc.theta.toFixed(3),
        activeVortices: sc.vortices,
        activeWisps: sc.wisps,
        meanTentacleBendRad: +turnCtrl.toFixed(3),
      },
    });
  }
}

assert.equal(maxBellErrC1, 0, 'attempt-1 bell trajectory should match v2.js exactly');
assert.ok(maxTentErrC1 < 1e-6, `attempt-1 tentacle nodes drifted too far: ${maxTentErrC1}`);
assert.ok(maxBellErrC2 < 1e-11, `attempt-2 bell trajectory drifted: ${maxBellErrC2}`);
assert.equal(ctrlPathPx, 0, 'severed-coupling control must have zero swimming displacement');
assert.equal(maxDeltaThetaCtrl, 0, 'severed-coupling control must have zero heading rotation');
assert.ok(minX > 40 && maxX < 360 && minY > 40 && maxY < 360, `medusa left safe frame bounds: x=[${minX},${maxX}] y=[${minY},${maxY}]`);

console.log(JSON.stringify({
  verifiedFrames: 720,
  maxBellTrajectoryErrC1Px: maxBellErrC1,
  maxTentacleNodeErrC1Px: maxTentErrC1,
  maxBellTrajectoryErrC2Px: maxBellErrC2,
  intactSummary: {
    cumulativeSwimPathPx: +intactPathPx.toFixed(2),
    peakSpeedPxPerFrame: +peakSpeed.toFixed(3),
    minPostPulseSpeedPxPerFrame: +minPostPulseSpeed.toFixed(3),
    meanSpeedPxPerFrame: +(speedSum / 720).toFixed(3),
    maxHeadingRotationRad: +maxDeltaThetaIntact.toFixed(3),
    peakMeanTentacleBendRad: +maxTurnSumIntact.toFixed(3),
    bellBoundsPx: {
      minX: +minX.toFixed(1),
      maxX: +maxX.toFixed(1),
      minY: +minY.toFixed(1),
      maxY: +maxY.toFixed(1),
    },
  },
  controlSummary: {
    cumulativeSwimPathPx: +ctrlPathPx.toFixed(2),
    maxHeadingRotationRad: +maxDeltaThetaCtrl.toFixed(3),
    peakMeanTentacleBendRad: +maxTurnSumCtrl.toFixed(3),
  },
  samples,
}, null, 2));
