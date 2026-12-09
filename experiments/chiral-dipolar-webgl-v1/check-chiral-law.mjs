#!/usr/bin/env node
// Grade-1 Symmetry, Conservation & Counterfactual Verifier for World 2: Chiralis (Bipolar Chiral Active-Dipole Swarm)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const dir = path.dirname(new URL(import.meta.url).pathname);
const sketchName = process.argv[2] || 'v3.js';
const sketchPath = fs.existsSync(sketchName) ? path.resolve(sketchName) : path.resolve(dir, sketchName);
const src = fs.readFileSync(sketchPath, 'utf8');

function runSim(couplingOverride) {
  const patched = src.replace(/COUPLING\s*=\s*1/, `COUPLING = ${couplingOverride}`);
  const ctx = vm.createContext({ Math, Float32Array, Float64Array });
  vm.runInContext(
    patched +
      '; this.H = { N, W, initState, stepPhysics, getD: () => D, getForceSum: () => lastForceSum, getMaxTorqueDelta: () => lastMaxTorqueDelta };',
    ctx
  );
  ctx.H.initState();
  const N = ctx.H.N;

  let maxForceSum = 0;
  let maxRadius = 0;
  let minPairDist = Infinity;
  let hasNaN = false;
  let maxTorqueDelta = 0;
  let chainSum = 0;
  let chainSamples = 0;
  let chiralCurlSum = 0;

  const snap = [];
  for (let f = 1; f <= 720; f++) {
    ctx.H.stepPhysics();
    const D = ctx.H.getD();
    const fsVal = ctx.H.getForceSum();
    if (fsVal > maxForceSum) maxForceSum = fsVal;
    const td = ctx.H.getMaxTorqueDelta();
    if (td > maxTorqueDelta) maxTorqueDelta = td;

    for (let i = 0; i < N; i++) {
      const o = i * 4;
      const x = D[o], y = D[o + 1], th = D[o + 2];
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(th)) hasNaN = true;
      const r = Math.hypot(x, y);
      if (r > maxRadius) maxRadius = r;
    }

    if (f % 15 === 0) {
      let localAlign = 0, pairCnt = 0;
      for (let i = 0; i < N; i++) {
        const oi = i * 4, xi = D[oi], yi = D[oi + 1], ti = D[oi + 2], si = D[oi + 3];
        for (let j = i + 1; j < N; j++) {
          const oj = j * 4, dx = D[oj] - xi, dy = D[oj + 1] - yi;
          const d = Math.hypot(dx, dy);
          if (d < minPairDist) minPairDist = d;
          if (d < 34) {
            const c = Math.cos(ti - D[oj + 2]);
            localAlign += c;
            pairCnt++;
          }
        }
        // Chiral tangential velocity alignment around origin
        const r = Math.hypot(xi, yi) + 1e-6;
        chiralCurlSum += si * ((-yi / r) * Math.cos(ti) + (xi / r) * Math.sin(ti));
      }
      if (pairCnt > 0) {
        chainSum += localAlign / pairCnt;
        chainSamples++;
      }
      snap.push(Float32Array.from(D));
    }
  }

  return {
    maxForceSum,
    maxRadius: +maxRadius.toFixed(2),
    minPairDist: +minPairDist.toFixed(2),
    meanLocalAlign: +(chainSamples ? chainSum / chainSamples : 0).toFixed(4),
    meanChiralOrder: +(chiralCurlSum / (48 * N)).toFixed(4),
    maxTorqueDelta: +maxTorqueDelta.toFixed(8),
    hasNaN,
    snap,
  };
}

const intact = runSim(1);
const control = runSim(0);

let divSum = 0, divCnt = 0;
for (let k = 0; k < intact.snap.length; k++) {
  const A = intact.snap[k], B = control.snap[k];
  for (let o = 0; o < A.length; o += 4) {
    divSum += Math.hypot(A[o] - B[o], A[o + 1] - B[o + 1]);
    divCnt++;
  }
}
const meanPairwiseDivergence = +(divSum / divCnt).toFixed(2);
const chainOrderGain = +(intact.meanLocalAlign - control.meanLocalAlign).toFixed(4);

const checks = {
  forceAntisymmetryOk: intact.maxForceSum < 1e-12 && control.maxForceSum === 0,
  finiteNoNaNOk: !intact.hasNaN && !control.hasNaN,
  trapContainedOk: intact.maxRadius < 192 && control.maxRadius < 192,
  stericNonOverlapOk: intact.minPairDist >= 3.5,
  chainOrderGainOk: chainOrderGain >= 0.25,
  divergenceOk: meanPairwiseDivergence >= 40,
  controlZeroInteractionOk: control.maxForceSum === 0 && control.maxTorqueDelta === 0,
};
const pass = Object.values(checks).every(Boolean);

const summary = {
  sketch: sketchName,
  pass,
  intact: {
    maxForceSum: intact.maxForceSum,
    maxRadius: intact.maxRadius,
    minPairDist: intact.minPairDist,
    meanLocalAlign: intact.meanLocalAlign,
    meanChiralOrder: intact.meanChiralOrder,
  },
  control: {
    maxForceSum: control.maxForceSum,
    maxRadius: control.maxRadius,
    meanLocalAlign: control.meanLocalAlign,
    maxTorqueDelta: control.maxTorqueDelta,
  },
  counterfactuals: {
    chainOrderGain,
    meanPairwiseDivergence,
  },
  checks,
};
console.log(JSON.stringify(summary, null, 2));
process.exit(pass ? 0 : 1);
