#!/usr/bin/env node
// Grade-1 3D Biot-Savart Vorticity Closure, Incompressibility, Impulse & Ablation Verifier for C1: Vortica
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const dir = path.dirname(new URL(import.meta.url).pathname);
const sketchName = process.argv[2] || 'v3.js';
const sketchPath = fs.existsSync(sketchName) ? path.resolve(sketchName) : path.resolve(dir, sketchName);
const src = fs.readFileSync(sketchPath, 'utf8');

function runSim(couplingOverride, interRingOverride = 1) {
  let patched = src.replace(/\bCOUPLING\s*=\s*1\b/, `COUPLING = ${couplingOverride}`);
  patched = patched.replace(/\bINTER_RING\s*=\s*1\b/, `INTER_RING = ${interRingOverride}`);
  const ctx = vm.createContext({ Math, Float32Array, Float64Array });
  vm.runInContext(
    patched +
      '; this.H = { N, M, G, initState, stepPhysics, evalVel3D, getXYZ: () => (typeof P !== "undefined" ? { P } : { X, Y, Z }) };',
    ctx,
  );
  ctx.H.initState();
  const N = ctx.H.N;
  const M = ctx.H.M;
  const G = ctx.H.G;
  function coords() {
    const s = ctx.H.getXYZ();
    if (s.P) {
      const X = new Float64Array(M), Y = new Float64Array(M), Z = new Float64Array(M);
      for (let i = 0; i < M; i++) { X[i] = s.P[i * 3]; Y[i] = s.P[i * 3 + 1]; Z[i] = s.P[i * 3 + 2]; }
      return [X, Y, Z];
    }
    return [s.X, s.Y, s.Z];
  }

  function calcCentroid() {
    const [X, Y, Z] = coords();
    let cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < M; i++) { cx += X[i]; cy += Y[i]; cz += Z[i]; }
    return [cx / M, cy / M, cz / M];
  }

  function calcImpulse() {
    const [X, Y, Z] = coords();
    let ix = 0, iy = 0, iz = 0;
    for (let r = 0; r < 2; r++) {
      const off = r * N;
      const g = G[r];
      for (let k = 0; k < N; k++) {
        const i = off + k, j = off + ((k + 1) % N);
        const rx = 0.5 * (X[i] + X[j]), ry = 0.5 * (Y[i] + Y[j]), rz = 0.5 * (Z[i] + Z[j]);
        const sx = X[j] - X[i], sy = Y[j] - Y[i], sz = Z[j] - Z[i];
        ix += 0.5 * g * (ry * sz - rz * sy);
        iy += 0.5 * g * (rz * sx - rx * sz);
        iz += 0.5 * g * (rx * sy - ry * sx);
      }
    }
    return [ix, iy, iz];
  }

  function calcLoopClosure() {
    const [X, Y, Z] = coords();
    let maxErr = 0;
    for (let r = 0; r < 2; r++) {
      const off = r * N;
      let sx = 0, sy = 0, sz = 0;
      for (let k = 0; k < N; k++) {
        const i = off + k, j = off + ((k + 1) % N);
        sx += X[j] - X[i]; sy += Y[j] - Y[i]; sz += Z[j] - Z[i];
      }
      const err = Math.hypot(sx, sy, sz);
      if (err > maxErr) maxErr = err;
    }
    return maxErr;
  }

  const c0 = calcCentroid();
  const imp0 = calcImpulse();
  const imp0Mag = Math.hypot(...imp0);
  const [X0, Y0, Z0] = coords();
  const initPos = Array.from({ length: M }, (_, i) => [X0[i], Y0[i], Z0[i]]);

  let maxLoopClosureErr = calcLoopClosure();
  let maxDiv3D = 0;
  let maxImpulseDriftPct = 0;
  let hasNaN = false;
  let maxCoordSpread = 0;
  let minInterRingDist = Infinity;
  let maxInterRingDist = 0;
  const snapshots = [];

  for (let f = 1; f <= 720; f++) {
    ctx.H.stepPhysics();
    const [X, Y, Z] = coords();
    const c = calcCentroid();
    for (let i = 0; i < M; i++) {
      if (!Number.isFinite(X[i]) || !Number.isFinite(Y[i]) || !Number.isFinite(Z[i])) hasNaN = true;
      const d = Math.hypot(X[i] - c[0], Y[i] - c[1], Z[i] - c[2]);
      if (d > maxCoordSpread) maxCoordSpread = d;
    }
    if (f % 60 === 0) {
      const lc = calcLoopClosure();
      if (lc > maxLoopClosureErr) maxLoopClosureErr = lc;
      const imp = calcImpulse();
      const drift = imp0Mag > 1e-12 ? (Math.hypot(imp[0] - imp0[0], imp[1] - imp0[1], imp[2] - imp0[2]) / imp0Mag) * 100 : 0;
      if (drift > maxImpulseDriftPct) maxImpulseDriftPct = drift;

      // 4th-order central-difference 3D divergence probe (O(h^4) truncation < 1e-12, roundoff ~1e-13)
      const h = 1e-3;
      const d4 = (fn) => (-fn(2 * h) + 8 * fn(h) - 8 * fn(-h) + fn(-2 * h)) / (12 * h);
      for (let p = 0; p < 12; p++) {
        const px = c[0] + 0.65 * Math.cos(p * 1.3);
        const py = c[1] + 0.65 * Math.sin(p * 1.7);
        const pz = c[2] + 0.55 * Math.cos(p * 2.1);
        const div = Math.abs(
          d4((d) => ctx.H.evalVel3D(px + d, py, pz, -1)[0]) +
          d4((d) => ctx.H.evalVel3D(px, py + d, pz, -1)[1]) +
          d4((d) => ctx.H.evalVel3D(px, py, pz + d, -1)[2]),
        );
        if (div > maxDiv3D) maxDiv3D = div;
      }

      // Track inter-ring distance & snapshot relative poses
      for (let a = 0; a < N; a++) {
        for (let b = N; b < M; b++) {
          const dd = Math.hypot(X[a] - X[b], Y[a] - Y[b], Z[a] - Z[b]);
          if (dd < minInterRingDist) minInterRingDist = dd;
          if (dd > maxInterRingDist) maxInterRingDist = dd;
        }
      }
      snapshots.push(Array.from({ length: M }, (_, i) => [X[i], Y[i], Z[i]]));
    }
  }

  const cEnd = calcCentroid();
  const centroidTravel = Math.hypot(cEnd[0] - c0[0], cEnd[1] - c0[1], cEnd[2] - c0[2]);
  let maxNodeDisp = 0;
  const [X, Y, Z] = coords();
  for (let i = 0; i < M; i++) {
    const d = Math.hypot(X[i] - initPos[i][0], Y[i] - initPos[i][1], Z[i] - initPos[i][2]);
    if (d > maxNodeDisp) maxNodeDisp = d;
  }

  return {
    maxLoopClosureErr,
    maxDiv3D,
    maxImpulseDriftPct: +maxImpulseDriftPct.toFixed(4),
    centroidTravel: +centroidTravel.toFixed(4),
    maxNodeDisp: +maxNodeDisp.toFixed(4),
    maxCoordSpread: +maxCoordSpread.toFixed(4),
    minInterRingDist: +minInterRingDist.toFixed(4),
    maxInterRingDist: +maxInterRingDist.toFixed(4),
    hasNaN,
    snapshots,
  };
}

const intact = runSim(1, 1);
const solo = runSim(1, 0);
const control = runSim(0, 1);

let interRingDeflection = 0;
for (let s = 0; s < intact.snapshots.length; s++) {
  for (let i = 0; i < intact.snapshots[s].length; i++) {
    const a = intact.snapshots[s][i], b = solo.snapshots[s][i];
    const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    if (d > interRingDeflection) interRingDeflection = d;
  }
}

const stripSnaps = ({ snapshots, ...rest }) => rest;
const checks = {
  loopClosureOk: intact.maxLoopClosureErr < 1e-13,
  incompressible3DOk: intact.maxDiv3D < 1e-11,
  impulseConservedOk: intact.maxImpulseDriftPct < 3.0,
  finiteBoundedOk: !intact.hasNaN && !solo.hasNaN && !control.hasNaN && intact.maxCoordSpread < 6.0,
  active3DTravelOk: intact.centroidTravel >= 1.5,
  mutualInteractionOk: interRingDeflection >= 0.35,
  controlZeroTravelOk: control.centroidTravel === 0 && control.maxNodeDisp === 0,
  controlZeroDivOk: control.maxDiv3D === 0,
};
const pass = Object.values(checks).every(Boolean);
console.log(
  JSON.stringify(
    {
      sketch: sketchName,
      pass,
      interRingDeflection: +interRingDeflection.toFixed(4),
      intact: stripSnaps(intact),
      solo: stripSnaps(solo),
      control: stripSnaps(control),
      checks,
    },
    null,
    2,
  ),
);
process.exit(pass ? 0 : 1);
