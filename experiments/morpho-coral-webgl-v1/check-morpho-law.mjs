#!/usr/bin/env node
// Grade-1 Physical & Counterfactual Verifier for World 1: Lichena (Anisotropic Gray-Scott Morphogenesis)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const dir = path.dirname(new URL(import.meta.url).pathname);
const sketchName = process.argv[2] || 'v2.js';
const sketchPath = fs.existsSync(sketchName) ? path.resolve(sketchName) : path.resolve(dir, sketchName);
const src = fs.readFileSync(sketchPath, 'utf8');

function extractParams(source) {
  const ctx = vm.createContext({ Math });
  const header = source.split(/const\s+(?:VERT|FRAG)\s*=/)[0];
  vm.runInContext(header + '; this.P = { DU, DV, F0, K0, DT, ANI, SUB, COUPLING };', ctx);
  return ctx.P;
}

function runPDE(params, couplingOverride) {
  const { DU, DV, F0, K0, DT, ANI } = params;
  const C = couplingOverride;
  const N = 100;
  const U = new Float64Array(N * N).fill(1);
  const V = new Float64Array(N * N);
  const U2 = new Float64Array(N * N);
  const V2 = new Float64Array(N * N);

  const seeds = [[-0.22, -0.14], [0.24, -0.06], [-0.04, 0.24]];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const gx = (x / (N - 1) - 0.5) * 2;
      const gy = (y / (N - 1) - 0.5) * 2;
      for (const [sx, sy] of seeds) {
        const d = Math.hypot(gx - sx, gy - sy);
        if (d < 0.085) {
          const s = Math.max(0, Math.min(1, (0.085 - d) / 0.045));
          const vv = 0.55 * s * s * (3 - 2 * s);
          if (vv > V[y * N + x]) {
            V[y * N + x] = vv;
            U[y * N + x] = Math.max(0.45, 1 - 0.85 * vv);
          }
        }
      }
    }
  }

  const countActive = (arr) => {
    let n = 0;
    for (let i = 0; i < arr.length; i++) if (arr[i] > 0.12) n++;
    return n / arr.length;
  };

  const initCov = countActive(V);
  const initU = Float64Array.from(U);
  const initV = Float64Array.from(V);

  let minU = 1, maxU = 0, minV = 1, maxV = 0, hasNaN = false;
  const steps = 2200;
  for (let s = 0; s < steps; s++) {
    for (let y = 1; y < N - 1; y++) {
      const py = (y / (N - 1) - 0.5) * 2;
      for (let x = 1; x < N - 1; x++) {
        const px = (x / (N - 1) - 0.5) * 2;
        const i = y * N + x;
        const u = U[i], v = V[i];
        const r = Math.hypot(px, py);
        const ang = Math.atan2(py, px) + 1.2 * r;
        const ex = Math.cos(ang), ey = Math.sin(ang);
        const wE = 0.2 * (1 + ANI * (ex * ex - 0.5));
        const wN = 0.2 * (1 + ANI * (ey * ey - 0.5));
        const wD1 = 0.05 * (1 + ANI * ex * ey);
        const wD2 = 0.05 * (1 - ANI * ex * ey);

        const lap = (A) =>
          wE * (A[i + 1] + A[i - 1]) +
          wN * (A[i + N] + A[i - N]) +
          wD1 * (A[i + N + 1] + A[i - N - 1]) +
          wD2 * (A[i + N - 1] + A[i - N + 1]) -
          A[i];

        const F = F0 - 0.006 * r * r;
        const K = K0 + 0.0015 * Math.sin(px * 3.1) * Math.cos(py * 3.1);
        const uvv = u * v * v;
        const nu = u + C * DT * (DU * lap(U) - uvv + F * (1 - u));
        const nv = v + C * DT * (DV * lap(V) + uvv - (F + K) * v);
        if (!Number.isFinite(nu) || !Number.isFinite(nv)) hasNaN = true;
        const cu = nu < 0 ? 0 : nu > 1 ? 1 : nu;
        const cv = nv < 0 ? 0 : nv > 1 ? 1 : nv;
        U2[i] = cu; V2[i] = cv;
        if (cu < minU) minU = cu;
        if (cu > maxU) maxU = cu;
        if (cv < minV) minV = cv;
        if (cv > maxV) maxV = cv;
      }
    }
    for (let k = 0; k < N; k++) {
      U2[k] = U2[N + k]; V2[k] = V2[N + k];
      U2[(N - 1) * N + k] = U2[(N - 2) * N + k]; V2[(N - 1) * N + k] = V2[(N - 2) * N + k];
      U2[k * N] = U2[k * N + 1]; V2[k * N] = V2[k * N + 1];
      U2[k * N + N - 1] = U2[k * N + N - 2]; V2[k * N + N - 1] = V2[k * N + N - 2];
    }
    U.set(U2); V.set(V2);
  }

  let gradSum = 0, gradN = 0, maxDelta = 0;
  for (let y = 1; y < N - 1; y++) {
    for (let x = 1; x < N - 1; x++) {
      const i = y * N + x;
      gradSum += Math.hypot(V[i + 1] - V[i - 1], V[i + N] - V[i - N]) * 0.5;
      gradN++;
      const d = Math.max(Math.abs(U[i] - initU[i]), Math.abs(V[i] - initV[i]));
      if (d > maxDelta) maxDelta = d;
    }
  }
  const finalCov = countActive(V);
  return {
    initCov: +initCov.toFixed(4),
    finalCov: +finalCov.toFixed(4),
    growthRatio: +(finalCov / Math.max(initCov, 1e-6)).toFixed(2),
    meanGradV: +(gradSum / gradN).toFixed(5),
    minU: +minU.toFixed(5),
    maxU: +maxU.toFixed(5),
    minV: +minV.toFixed(5),
    maxV: +maxV.toFixed(5),
    maxDelta: +maxDelta.toFixed(6),
    hasNaN,
  };
}

const params = extractParams(src);
const shaderCouplesFlag = /uC/.test(src) && /COUPLING/.test(src);
// Normalized 9-point anisotropic stencil effective CFL coefficient (<= 0.25 guarantees monotone non-oscillatory diffusion)
const maxLambda = +(0.2 * Math.max(params.DU, params.DV) * params.DT * (1 + 0.5 * params.ANI)).toFixed(5);
const intact = runPDE(params, params.COUPLING);
const control = runPDE(params, 0);

const checks = {
  shaderCouplesFlagOk: shaderCouplesFlag,
  cflStableOk: maxLambda <= 0.25,
  finiteNoNaNOk: !intact.hasNaN && !control.hasNaN,
  boundsOk: intact.minU >= 0 && intact.maxU <= 1 && intact.minV >= 0 && intact.maxV <= 1,
  growthExpansionOk: intact.growthRatio >= 4.0,
  negativeSpacePreservedOk: intact.finalCov >= 0.10 && intact.finalCov <= 0.78,
  ridgeStructureOk: intact.meanGradV >= 0.012,
  controlZeroDeltaOk: control.maxDelta === 0,
};
const pass = Object.values(checks).every(Boolean);
console.log(JSON.stringify({ sketch: sketchName, pass, params, maxLambda, intact, control, checks }, null, 2));
process.exit(pass ? 0 : 1);
