#!/usr/bin/env node
// Grade-1 CFL, Energy Dissipation & Bidirectional Reciprocity Verifier for World 3: Caustica
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const dir = path.dirname(new URL(import.meta.url).pathname);
const sketchName = process.argv[2] || 'v3.js';
const sketchPath = fs.existsSync(sketchName) ? path.resolve(sketchName) : path.resolve(dir, sketchName);
const src = fs.readFileSync(sketchPath, 'utf8');

function runSim(couplingOverride, waveForceOverride = 1) {
  let patched = src.replace(/COUPLING\s*=\s*1/, `COUPLING = ${couplingOverride}`);
  patched = patched.replace(/WAVE_FORCE\s*=\s*1/, `WAVE_FORCE = ${waveForceOverride}`);
  const ctx = vm.createContext({ Math, Float32Array, Uint8Array });
  vm.runInContext(
    patched +
      '; this.H = { G, M, C2, initState, stepPhysics, getH: () => H1, getB: () => B, stepWaveOnly: () => stepWave(0) };',
    ctx
  );
  ctx.H.initState();
  const M = ctx.H.M;
  const B = ctx.H.getB();
  const prevX = new Float64Array(M);
  const prevY = new Float64Array(M);
  const pathLen = new Float64Array(M);
  for (let i = 0; i < M; i++) { prevX[i] = B[i * 5]; prevY[i] = B[i * 5 + 1]; }

  let maxAbsH = 0;
  let energySum = 0;
  let hasNaN = false;
  let maxRadius = 0;

  for (let f = 1; f <= 720; f++) {
    ctx.H.stepPhysics();
    const hArr = ctx.H.getH();
    let e = 0;
    for (let k = 0; k < hArr.length; k++) {
      const v = hArr[k];
      if (!Number.isFinite(v)) hasNaN = true;
      const a = Math.abs(v);
      if (a > maxAbsH) maxAbsH = a;
      e += v * v;
    }
    energySum += e;
    const bArr = ctx.H.getB();
    for (let i = 0; i < M; i++) {
      const x = bArr[i * 5], y = bArr[i * 5 + 1];
      if (!Number.isFinite(x) || !Number.isFinite(y)) hasNaN = true;
      pathLen[i] += Math.hypot(x - prevX[i], y - prevY[i]);
      prevX[i] = x; prevY[i] = y;
      const m = Math.max(Math.abs(x), Math.abs(y));
      if (m > maxRadius) maxRadius = m;
    }
  }

  // Test free dissipation after frame 720 (turn off sources for 120 wave steps)
  const hEnd = ctx.H.getH();
  let eBefore = 0;
  for (let k = 0; k < hEnd.length; k++) eBefore += hEnd[k] * hEnd[k];
  for (let s = 0; s < 120; s++) ctx.H.stepWaveOnly();
  const hAfter = ctx.H.getH();
  let eAfter = 0;
  for (let k = 0; k < hAfter.length; k++) eAfter += hAfter[k] * hAfter[k];

  let meanPath = 0;
  for (let i = 0; i < M; i++) meanPath += pathLen[i];
  meanPath /= M;

  return {
    C2: ctx.H.C2,
    maxAbsH: +maxAbsH.toFixed(4),
    meanWaveEnergy: +(energySum / 720).toFixed(4),
    meanWalkerPath: +meanPath.toFixed(2),
    maxCoord: +maxRadius.toFixed(2),
    freeDecayRatio: eBefore > 1e-9 ? +(eAfter / eBefore).toFixed(4) : 0,
    hasNaN,
  };
}

const intact = runSim(1, 1);
const noWaveForce = runSim(1, 0);
const control = runSim(0, 1);

const checks = {
  cflStableOk: intact.C2 > 0 && intact.C2 <= 0.45,
  finiteNoNaNOk: !intact.hasNaN && !noWaveForce.hasNaN && !control.hasNaN,
  boundedAmplitudeOk: intact.maxAbsH > 0.05 && intact.maxAbsH < 5.0,
  dissipationOk: intact.freeDecayRatio < 0.5,
  waveEnergyOk: intact.meanWaveEnergy >= 0.5,
  walkerMotionOk: intact.meanWalkerPath >= 120,
  reciprocalForceOk: noWaveForce.meanWalkerPath < 5 && noWaveForce.meanWaveEnergy >= 0.5,
  controlZeroEnergyOk: control.meanWaveEnergy === 0,
  controlZeroMotionOk: control.meanWalkerPath === 0,
};
const pass = Object.values(checks).every(Boolean);
console.log(JSON.stringify({ sketch: sketchName, pass, intact, noWaveForce, control, checks }, null, 2));
process.exit(pass ? 0 : 1);
