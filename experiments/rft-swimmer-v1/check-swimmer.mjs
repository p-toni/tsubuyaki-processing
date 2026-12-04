import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const readableSrc = read('v1.js');
const compactSrc = read('attempt-2.txt');

/**
 * Causal ablation control: sever ONLY hydrodynamic drag anisotropy (ANISOTROPY = 0 / J = 0,
 * setting C_perp = C_par = 0.016 — exact isotropic fluid drag per Purcell / Gray & Hancock RFT).
 * Keeps the exact same coupled Kuramoto CPG traveling wave, elastic muscle relaxation, sensory
 * steering curvature bias, initial position/heading, 2D water-surface wave PDE, floating petals,
 * and optical rendering fixed.
 */
export function disableDragAnisotropy(source, kind = 'compact') {
  if (kind === 'readable') {
    const token = 'const ANISOTROPY = 1;';
    assert.equal(source.split(token).length, 2, 'expected ANISOTROPY flag in v1.js');
    return source.replace(token, 'const ANISOTROPY = 0;');
  }
  const token = 'W=400,J=1,NS=18';
  assert.equal(source.split(token).length, 2, 'expected J=1 anisotropy flag in attempt-2.txt');
  return source.replace(token, 'W=400,J=0,NS=18');
}

if (process.argv.includes('--emit-control')) {
  const isReadable = process.argv.includes('--readable');
  process.stdout.write(disableDragAnisotropy(isReadable ? readableSrc : compactSrc, isReadable ? 'readable' : 'compact'));
  process.exit(0);
}

function makePlayer(source, kind) {
  const ctx = vm.createContext(vm.constants?.DONT_CONTEXTIFY);
  const stubs = `
    var CLOSE = 'close', frameCount = 0;
    function createCanvas() {}
    function pixelDensity() {}
    function image() {}
    function noStroke() {}
    function noFill() {}
    function fill() {}
    function stroke() {}
    function strokeWeight() {}
    function line() {}
    function rect() {}
    function circle() {}
    function ellipse() {}
    function beginShape() {}
    function endShape() {}
    function vertex() {}
    function bezier() {}
    function push() {}
    function pop() {}
    function translate() {}
    function rotate() {}
    function createGraphics(w, h) {
      return { pixels: new Uint8ClampedArray(w * h * 4), pixelDensity() {}, loadPixels() {}, updatePixels() {} };
    }
  `;

  const stateExpr = kind === 'readable'
    ? `{
        bx, by, bvx, bvy, theta, omega, turnBias,
        phi, wx, wy, hCur,
        petals: petals.map(p => [p.x, p.y])
      }`
    : `{
        bx, by, bvx: vx, bvy: vy, theta: th, omega: om, turnBias: tb,
        phi: ph, wx, wy, hCur: h1,
        petals: PT.map(p => [p[0], p[1]])
      }`;

  const api = vm.runInContext(
    `${stubs}\n${source}\n;({ setup, step(f) { frameCount = f; draw(); return (${stateExpr}); } });`,
    ctx,
  );
  api.setup();
  return (frame) => api.step(frame);
}

function waveStats(h) {
  let sq = 0;
  let active = 0;
  for (let i = 0; i < h.length; i++) {
    const v = h[i];
    sq += v * v;
    if (Math.abs(v) > 0.01) active++;
  }
  return {
    rms: Math.sqrt(sq / h.length),
    activeFrac: active / h.length,
  };
}

const sampleFrames = [1, 97, 193, 360, 540, 720];
const NS = 18;
const DS = 124 / (NS - 1);
const OMEGA0 = 0.148;
const LAG = 0.31;
// Theoretical CPG traveling wave phase velocity along spine (px/frame)
const WAVE_SPEED_PX_PER_FRAME = (OMEGA0 * DS) / LAG;

const pRead = makePlayer(readableSrc, 'readable');
const pComp = makePlayer(compactSrc, 'compact');
const pCtrl = makePlayer(disableDragAnisotropy(compactSrc, 'compact'), 'compact');

let maxComErrPx = 0;
let maxSpineErrPx = 0;
let maxWaveErr = 0;
let maxPetalErrPx = 0;
let maxPhiDiffVsCtrl = 0;

let prevBx = 112, prevBy = 278;
let prevCtrlX = 112, prevCtrlY = 278;
let prevPetalsIntact = null;
let prevPetalsCtrl = null;
const petalDriftIntact = [0, 0, 0];
const petalDriftCtrl = [0, 0, 0];

let intactPathPx = 0;
let ctrlPathPx = 0;
let peakSpeedIntact = 0;
let minPostWarmupSpeedIntact = Infinity;
let speedSumIntact = 0;
let maxDistFromStartIntact = 0;
let maxDistFromStartCtrl = 0;
let minSpineX = Infinity, maxSpineX = -Infinity, minSpineY = Infinity, maxSpineY = -Infinity;
let minComX = Infinity, maxComX = -Infinity, minComY = Infinity, maxComY = -Infinity;
let prevThetaIntact = -0.68;
let prevThetaCtrl = -0.68;
let netHeadingChangeIntact = 0;
let netHeadingChangeCtrl = 0;
let waveRmsSumIntact = 0;
let waveRmsSumCtrl = 0;
let peakWaveActiveIntact = 0;
let peakWaveActiveCtrl = 0;
let meanPhaseLag = 0;
const samples = [];

for (let f = 1; f <= 720; f++) {
  const sr = pRead(f);
  const sc = pComp(f);
  const sk = pCtrl(f);

  // Verify exact equivalence of compact attempt-2.txt against selected v1.js
  const comErr = Math.hypot(sr.bx - sc.bx, sr.by - sc.by);
  if (comErr > maxComErrPx) maxComErrPx = comErr;
  for (let i = 0; i < NS; i++) {
    const se = Math.hypot(sr.wx[i] - sc.wx[i], sr.wy[i] - sc.wy[i]);
    if (se > maxSpineErrPx) maxSpineErrPx = se;
    const pd = Math.abs(sc.phi[i] - sk.phi[i]);
    if (pd > maxPhiDiffVsCtrl) maxPhiDiffVsCtrl = pd;
  }
  for (let i = 0; i < sr.hCur.length; i++) {
    const he = Math.abs(sr.hCur[i] - sc.hCur[i]);
    if (he > maxWaveErr) maxWaveErr = he;
  }
  for (let p = 0; p < sr.petals.length; p++) {
    const pe = Math.hypot(sr.petals[p][0] - sc.petals[p][0], sr.petals[p][1] - sc.petals[p][1]);
    if (pe > maxPetalErrPx) maxPetalErrPx = pe;
  }

  // Spine bounding box & COM bounding box (intact)
  if (sc.bx < minComX) minComX = sc.bx;
  if (sc.bx > maxComX) maxComX = sc.bx;
  if (sc.by < minComY) minComY = sc.by;
  if (sc.by > maxComY) maxComY = sc.by;
  for (let i = 0; i < NS; i++) {
    if (sc.wx[i] < minSpineX) minSpineX = sc.wx[i];
    if (sc.wx[i] > maxSpineX) maxSpineX = sc.wx[i];
    if (sc.wy[i] < minSpineY) minSpineY = sc.wy[i];
    if (sc.wy[i] > maxSpineY) maxSpineY = sc.wy[i];
  }

  if (f > 1) {
    intactPathPx += Math.hypot(sc.bx - prevBx, sc.by - prevBy);
    ctrlPathPx += Math.hypot(sk.bx - prevCtrlX, sk.by - prevCtrlY);
    netHeadingChangeIntact += sc.theta - prevThetaIntact;
    netHeadingChangeCtrl += sk.theta - prevThetaCtrl;
    for (let p = 0; p < 3; p++) {
      petalDriftIntact[p] += Math.hypot(sc.petals[p][0] - prevPetalsIntact[p][0], sc.petals[p][1] - prevPetalsIntact[p][1]);
      petalDriftCtrl[p] += Math.hypot(sk.petals[p][0] - prevPetalsCtrl[p][0], sk.petals[p][1] - prevPetalsCtrl[p][1]);
    }
  }
  prevBx = sc.bx; prevBy = sc.by;
  prevCtrlX = sk.bx; prevCtrlY = sk.by;
  prevThetaIntact = sc.theta;
  prevThetaCtrl = sk.theta;
  prevPetalsIntact = sc.petals;
  prevPetalsCtrl = sk.petals;

  const spIntact = Math.hypot(sc.bvx, sc.bvy);
  const spCtrl = Math.hypot(sk.bvx, sk.bvy);
  speedSumIntact += spIntact;
  if (spIntact > peakSpeedIntact) peakSpeedIntact = spIntact;
  if (f > 60 && spIntact < minPostWarmupSpeedIntact) minPostWarmupSpeedIntact = spIntact;

  const distIntact = Math.hypot(sc.bx - 112, sc.by - 278);
  const distCtrl = Math.hypot(sk.bx - 112, sk.by - 278);
  if (distIntact > maxDistFromStartIntact) maxDistFromStartIntact = distIntact;
  if (distCtrl > maxDistFromStartCtrl) maxDistFromStartCtrl = distCtrl;

  const wsI = waveStats(sc.hCur);
  const wsK = waveStats(sk.hCur);
  waveRmsSumIntact += wsI.rms;
  waveRmsSumCtrl += wsK.rms;
  if (wsI.activeFrac > peakWaveActiveIntact) peakWaveActiveIntact = wsI.activeFrac;
  if (wsK.activeFrac > peakWaveActiveCtrl) peakWaveActiveCtrl = wsK.activeFrac;

  if (f === 720) {
    let lagSum = 0;
    for (let i = 0; i < NS - 1; i++) lagSum += sc.phi[i] - sc.phi[i + 1];
    meanPhaseLag = lagSum / (NS - 1);
  }

  if (sampleFrames.includes(f)) {
    samples.push({
      frame: f,
      timeSec: +(f / 60).toFixed(2),
      intact: {
        x: +sc.bx.toFixed(2),
        y: +sc.by.toFixed(2),
        speed: +spIntact.toFixed(3),
        headingRad: +sc.theta.toFixed(3),
        waveRms: +wsI.rms.toFixed(4),
        waveActiveFrac: +wsI.activeFrac.toFixed(3),
      },
      control: {
        x: +sk.bx.toFixed(2),
        y: +sk.by.toFixed(2),
        speed: +spCtrl.toFixed(6),
        headingRad: +sk.theta.toFixed(3),
        waveRms: +wsK.rms.toFixed(4),
        waveActiveFrac: +wsK.activeFrac.toFixed(3),
      },
    });
  }
}

const meanSpeedIntact = speedSumIntact / 720;
const totalPetalDriftIntact = petalDriftIntact.reduce((a, b) => a + b, 0);
const totalPetalDriftCtrl = petalDriftCtrl.reduce((a, b) => a + b, 0);

assert.ok(maxComErrPx < 1e-11, `attempt-2 COM trajectory drifted from v1.js: ${maxComErrPx}`);
assert.ok(maxSpineErrPx < 1e-11, `attempt-2 spine drifted from v1.js: ${maxSpineErrPx}`);
assert.ok(maxWaveErr < 1e-6, `attempt-2 wave PDE drifted from v1.js: ${maxWaveErr}`);
assert.ok(maxPetalErrPx < 1e-11, `attempt-2 petals drifted from v1.js: ${maxPetalErrPx}`);
assert.equal(maxPhiDiffVsCtrl, 0, 'CPG phase oscillators must remain identical in isotropic-drag control');
assert.ok(ctrlPathPx < 1e-9, `isotropic-drag control should have near-zero COM propulsion, got ${ctrlPathPx}`);
assert.ok(intactPathPx > 450, `intact swimmer path too short: ${intactPathPx}`);
assert.ok(minSpineX > 15 && maxSpineX < 385 && minSpineY > 15 && maxSpineY < 385,
  `koi spine left safe frame bounds: x=[${minSpineX.toFixed(1)},${maxSpineX.toFixed(1)}] y=[${minSpineY.toFixed(1)},${maxSpineY.toFixed(1)}]`);

console.log(JSON.stringify({
  verifiedFrames: 720,
  maxComErrPx,
  maxSpineErrPx,
  maxWaveErr,
  maxPetalErrPx,
  maxCpgPhaseDiffVsControl: maxPhiDiffVsCtrl,
  cpgLockedPhaseLagRadPerSeg: +meanPhaseLag.toFixed(6),
  cpgWaveSpeedPxPerFrame: +WAVE_SPEED_PX_PER_FRAME.toFixed(3),
  intactSummary: {
    cumulativeSwimPathPx: +intactPathPx.toFixed(2),
    maxDistFromStartPx: +maxDistFromStartIntact.toFixed(2),
    meanSpeedPxPerFrame: +meanSpeedIntact.toFixed(3),
    peakSpeedPxPerFrame: +peakSpeedIntact.toFixed(3),
    minPostWarmupSpeedPxPerFrame: +minPostWarmupSpeedIntact.toFixed(3),
    meanSlipRatio: +(meanSpeedIntact / WAVE_SPEED_PX_PER_FRAME).toFixed(3),
    peakSlipRatio: +(peakSpeedIntact / WAVE_SPEED_PX_PER_FRAME).toFixed(3),
    netHeadingChangeRad: +netHeadingChangeIntact.toFixed(3),
    meanWaveRms: +(waveRmsSumIntact / 720).toFixed(4),
    peakWaveActivePondFrac: +peakWaveActiveIntact.toFixed(3),
    petalCumulativeDriftPx: {
      total: +totalPetalDriftIntact.toFixed(2),
      perPetal: petalDriftIntact.map(d => +d.toFixed(2)),
    },
    comBoundsPx: {
      minX: +minComX.toFixed(1),
      maxX: +maxComX.toFixed(1),
      minY: +minComY.toFixed(1),
      maxY: +maxComY.toFixed(1),
    },
    spineBoundsPx: {
      minX: +minSpineX.toFixed(1),
      maxX: +maxSpineX.toFixed(1),
      minY: +minSpineY.toFixed(1),
      maxY: +maxSpineY.toFixed(1),
    },
  },
  controlSummary: {
    cumulativeSwimPathPx: +ctrlPathPx.toFixed(12),
    maxDistFromStartPx: +maxDistFromStartCtrl.toFixed(12),
    netHeadingChangeRad: +netHeadingChangeCtrl.toFixed(3),
    meanWaveRms: +(waveRmsSumCtrl / 720).toFixed(4),
    peakWaveActivePondFrac: +peakWaveActiveCtrl.toFixed(3),
    petalCumulativeDriftPx: {
      total: +totalPetalDriftCtrl.toFixed(2),
      perPetal: petalDriftCtrl.map(d => +d.toFixed(2)),
    },
  },
  samples,
}, null, 2));
