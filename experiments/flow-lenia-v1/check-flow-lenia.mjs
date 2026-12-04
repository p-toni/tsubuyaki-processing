import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const readableSrc = read('v2.js');
const compactSrc = read('attempt-1.txt');

/**
 * Causal ablation control: sever ONLY nonlocal self-maintaining kernel affinity (AFFINITY = 0 / J = 0),
 * zeroing grad(U_A), grad(U_B), and the organism-generated active force curl(A*grad U_A + B*grad U_B),
 * while keeping the exact same initial mass distributions A(0), B(0), exact mass-conserving 3x3 box
 * reintegration tracking, conservative steric pressure -2.10*alpha*grad(A+B), circular basin containment,
 * passive initial depth bands, and native 400x400 normal-mapped optical rendering fixed.
 */
export function disableAffinity(source, kind = 'compact') {
  if (kind === 'readable') {
    const token = 'const AFFINITY = 1;';
    assert.equal(source.split(token).length, 2, 'expected AFFINITY flag in v2.js');
    return source.replace(token, 'const AFFINITY = 0;');
  }
  const token = 'W=400,J=1,DR=183';
  assert.equal(source.split(token).length, 2, 'expected J=1 affinity flag in attempt-1.txt');
  return source.replace(token, 'W=400,J=0,DR=183');
}

if (process.argv.includes('--emit-control')) {
  const isReadable = process.argv.includes('--readable');
  process.stdout.write(disableAffinity(isReadable ? readableSrc : compactSrc, isReadable ? 'readable' : 'compact'));
  process.exit(0);
}

function makePlayer(source, kind) {
  const ctx = vm.createContext(vm.constants?.DONT_CONTEXTIFY);
  const stubs = `
    var frameCount = 0;
    var pixels = new Uint8ClampedArray(400 * 400 * 4);
    function createCanvas() {}
    function pixelDensity() {}
    function loadPixels() {}
    function updatePixels() {}
  `;

  const stateExpr = kind === 'readable'
    ? `{ N, HALF, BASIN_R, A, B, omg, uFx, uFy, vxA, vyA, vxB, vyB }`
    : `{ N, HALF: HL, BASIN_R: BR, A, B, omg: og, uFx: uX, uFy: uY, vxA: vX, vyA: vY, vxB: wX, vyB: wY }`;

  const stepCall = kind === 'readable'
    ? 'if (f > 1) { stepFlowLeniaSubstep(); stepFlowLeniaSubstep(); }'
    : 'if (f > 1) { ST(); ST(); }';

  const api = vm.runInContext(
    `${stubs}\n${source}\n;({ setup, step(f) { frameCount = f; ${stepCall} return (${stateExpr}); } });`,
    ctx,
  );
  api.setup();
  return (frame) => api.step(frame);
}

function computeStats(st) {
  const { N, HALF, BASIN_R, A, B, omg, uFx, uFy, vxA, vyA, vxB, vyB } = st;
  let mA = 0, mB = 0;
  let maxA = 0, maxB = 0;
  let spA = 0, spB = 0;
  let maxU = 0, oSq = 0;
  let inB = 0, sumSq = 0;
  let maxDivInterior = 0;

  for (let y = 0; y < N; y++) {
    const dy = y - HALF;
    const row = y * N;
    for (let x = 0; x < N; x++) {
      const i = row + x;
      const a = A[i];
      const b = B[i];
      mA += a;
      mB += b;
      if (a > maxA) maxA = a;
      if (b > maxB) maxB = b;
      spA += a * Math.hypot(vxA[i], vyA[i]);
      spB += b * Math.hypot(vxB[i], vyB[i]);

      const dx = x - HALF;
      const r2 = dx * dx + dy * dy;
      if (r2 <= BASIN_R * BASIN_R) {
        inB++;
        const tot = a + b;
        sumSq += tot * tot;
        oSq += omg[i] * omg[i];
        const uu = Math.hypot(uFx[i], uFy[i]);
        if (uu > maxU) maxU = uu;
        // Exact discrete divergence of u_fluid inside unmasked interior (r <= BASIN_R - 9)
        if (r2 <= (BASIN_R - 9) * (BASIN_R - 9)) {
          const div = Math.abs(0.5 * (uFx[i + 1] - uFx[i - 1]) + 0.5 * (uFy[i + N] - uFy[i - N]));
          if (div > maxDivInterior) maxDivInterior = div;
        }
      }
    }
  }

  const meanM = (mA + mB) / inB;
  const concentration = Math.sqrt(sumSq / inB) / (meanM || 1);
  return {
    totalMassA: +mA.toFixed(9),
    totalMassB: +mB.toFixed(9),
    maxA: +maxA.toFixed(4),
    maxB: +maxB.toFixed(4),
    concentration: +concentration.toFixed(4),
    meanSpeedA: +(spA / (mA || 1)).toFixed(4),
    meanSpeedB: +(spB / (mB || 1)).toFixed(4),
    maxFluidSpeed: +maxU.toFixed(4),
    vorticityRms: +Math.sqrt(oSq / inB).toFixed(5),
    maxInteriorFluidDiv: +maxDivInterior.toExponential(3),
  };
}

const sampleFrames = [1, 120, 240, 360, 480, 600, 720];
const pRead = makePlayer(readableSrc, 'readable');
const pComp = makePlayer(compactSrc, 'compact');
const pCtrl = makePlayer(disableAffinity(compactSrc, 'compact'), 'compact');

let maxAErrCompact = 0;
let maxBErrCompact = 0;
let maxOmgErrCompact = 0;
let initMassA = 0;
let initMassB = 0;
let maxRelMassAErrIntact = 0;
let maxRelMassBErrIntact = 0;
let maxRelMassAErrCtrl = 0;
let maxRelMassBErrCtrl = 0;
let maxFluidDivIntact = 0;
let lastIntact = null;
let lastCtrl = null;
const samples = [];

for (let f = 1; f <= 720; f++) {
  const sr = pRead(f);
  const sc = pComp(f);
  const sk = pCtrl(f);

  for (let i = 0; i < sr.A.length; i++) {
    const ea = Math.abs(sr.A[i] - sc.A[i]);
    if (ea > maxAErrCompact) maxAErrCompact = ea;
    const eb = Math.abs(sr.B[i] - sc.B[i]);
    if (eb > maxBErrCompact) maxBErrCompact = eb;
    const eo = Math.abs(sr.omg[i] - sc.omg[i]);
    if (eo > maxOmgErrCompact) maxOmgErrCompact = eo;
  }

  if (f === 1 || sampleFrames.includes(f)) {
    const stI = computeStats(sc);
    const stK = computeStats(sk);
    if (f === 1) {
      initMassA = stI.totalMassA;
      initMassB = stI.totalMassB;
      assert.equal(stI.totalMassA, stK.totalMassA, 'frame 1 mass A must match control');
      assert.equal(stI.totalMassB, stK.totalMassB, 'frame 1 mass B must match control');
    } else {
      const rAI = Math.abs(stI.totalMassA - initMassA) / initMassA;
      const rBI = Math.abs(stI.totalMassB - initMassB) / initMassB;
      const rAK = Math.abs(stK.totalMassA - initMassA) / initMassA;
      const rBK = Math.abs(stK.totalMassB - initMassB) / initMassB;
      if (rAI > maxRelMassAErrIntact) maxRelMassAErrIntact = rAI;
      if (rBI > maxRelMassBErrIntact) maxRelMassBErrIntact = rBI;
      if (rAK > maxRelMassAErrCtrl) maxRelMassAErrCtrl = rAK;
      if (rBK > maxRelMassBErrCtrl) maxRelMassBErrCtrl = rBK;
      if (stI.maxInteriorFluidDiv > maxFluidDivIntact) maxFluidDivIntact = stI.maxInteriorFluidDiv;
    }
    lastIntact = stI;
    lastCtrl = stK;
    samples.push({ frame: f, timeSec: +(f / 60).toFixed(2), intact: stI, control: stK });
  }
}

assert.ok(maxAErrCompact < 1e-11, `attempt-1 A drifted from v2.js: ${maxAErrCompact}`);
assert.ok(maxBErrCompact < 1e-11, `attempt-1 B drifted from v2.js: ${maxBErrCompact}`);
assert.ok(maxOmgErrCompact < 1e-11, `attempt-1 vorticity drifted from v2.js: ${maxOmgErrCompact}`);
assert.ok(maxRelMassAErrIntact < 1e-12, `intact mass A not conserved: ${maxRelMassAErrIntact}`);
assert.ok(maxRelMassBErrIntact < 1e-12, `intact mass B not conserved: ${maxRelMassBErrIntact}`);
assert.ok(maxRelMassAErrCtrl < 1e-12, `control mass A not conserved: ${maxRelMassAErrCtrl}`);
assert.ok(maxRelMassBErrCtrl < 1e-12, `control mass B not conserved: ${maxRelMassBErrCtrl}`);
assert.ok(maxFluidDivIntact < 1e-13, `interior spectral fluid velocity not divergence-free: ${maxFluidDivIntact}`);
assert.ok(lastIntact.maxA > 0.70 && lastIntact.maxB > 0.60, 'intact organisms failed to self-maintain peak density');
assert.ok(lastCtrl.maxA < 0.25 && lastCtrl.maxB < 0.12, 'severed control should dissolve toward dilute soup');
assert.equal(lastCtrl.vorticityRms, 0, 'severed control must have zero organism-generated vorticity');

console.log(JSON.stringify({
  verifiedFrames: 720,
  substepsTotal: 1438,
  grid: [128, 128],
  compactEquivalence: {
    maxAErrCompact,
    maxBErrCompact,
    maxOmgErrCompact,
  },
  massConservation: {
    initMassA,
    initMassB,
    maxRelMassAErrIntact,
    maxRelMassBErrIntact,
    maxRelMassAErrCtrl,
    maxRelMassBErrCtrl,
  },
  maxInteriorFluidDivIntact: maxFluidDivIntact,
  finalSummary: {
    intact: lastIntact,
    control: lastCtrl,
  },
  samples,
}, null, 2));
