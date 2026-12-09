#!/usr/bin/env node
// Grade-1 Excitable Spiral-Wave PDE Verifier for P1: Nacre (Barkley Belousov-Zhabotinsky)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const dir = path.dirname(new URL(import.meta.url).pathname);
const sketchName = process.argv[2] || 'v2.js';
const sketchPath = fs.existsSync(sketchName) ? path.resolve(sketchName) : path.resolve(dir, sketchName);
const src = fs.readFileSync(sketchPath, 'utf8');

function extractParams(source) {
  const ctx = vm.createContext({ Math });
  const header = source.split(/const\s+FRAG\s*=/)[0];
  vm.runInContext(header + '; this.P = { A, B, EPS, DU, DT, SUB, COUPLING };', ctx);
  return ctx.P;
}

function runBZ(params, couplingOverride) {
  const { A, B, EPS, DU, DT } = params;
  const C = couplingOverride;
  const N = 84;
  const sz = N * N;
  const U = new Float64Array(sz);
  const V = new Float64Array(sz);
  const U2 = new Float64Array(sz);
  const V2 = new Float64Array(sz);

  // Asymmetric double broken-wavefront seed matching shader
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const gx = x / N - 0.5, gy = y / N - 0.5;
      const u0 = (Math.abs(gx) < 0.22 && gy > 0.0 && gy < 0.09) ? 1 : 0;
      const v0 = (Math.abs(gx) < 0.24 && gy <= 0.0 && gy > -0.10) ? 0.55 : 0;
      U[y * N + x] = u0;
      V[y * N + x] = v0;
    }
  }
  const Uinit = new Float64Array(U);
  const clampIdx = (v) => (v < 0 ? 0 : v >= N ? N - 1 : v);

  let hasNaN = false, minU = 1, maxU = 0, minV = 1, maxV = 0;
  let fluxSum = 0, lateFluxSum = 0, lateSteps = 0;
  const STEPS = 600;

  for (let s = 1; s <= STEPS; s++) {
    let stepDelta = 0;
    for (let y = 0; y < N; y++) {
      const ym = clampIdx(y - 1) * N, y0 = y * N, yp = clampIdx(y + 1) * N;
      for (let x = 0; x < N; x++) {
        const xm = clampIdx(x - 1), xp = clampIdx(x + 1);
        const idx = y0 + x;
        const u = U[idx], v = V[idx];
        const lap = U[y0 + xm] + U[y0 + xp] + U[ym + x] + U[yp + x] - 4 * u;
        const reac = (u * (1 - u) * (u - (v + B) / A)) / EPS;
        const nu = Math.max(0, Math.min(1, u + C * DT * (DU * lap + reac)));
        const nv = Math.max(0, Math.min(1, v + C * DT * (u - v)));
        if (!Number.isFinite(nu) || !Number.isFinite(nv)) hasNaN = true;
        U2[idx] = nu;
        V2[idx] = nv;
        stepDelta += Math.abs(nu - u);
      }
    }
    U.set(U2);
    V.set(V2);
    const meanD = stepDelta / sz;
    fluxSum += meanD;
    if (s > STEPS * 0.65) { lateFluxSum += meanD; lateSteps++; }
  }

  let cov = 0, maxDeltaFromInit = 0, spiralCross = 0;
  for (let y = 1; y < N - 1; y++) {
    for (let x = 1; x < N - 1; x++) {
      const i = y * N + x;
      const ux = U[i + 1] - U[i - 1], uy = U[i + N] - U[i - N];
      const vx = V[i + 1] - V[i - 1], vy = V[i + N] - V[i - N];
      spiralCross += Math.abs(ux * vy - uy * vx);
    }
  }
  for (let k = 0; k < sz; k++) {
    if (U[k] < minU) minU = U[k];
    if (U[k] > maxU) maxU = U[k];
    if (V[k] < minV) minV = V[k];
    if (V[k] > maxV) maxV = V[k];
    if (U[k] > 0.25) cov++;
    const d = Math.abs(U[k] - Uinit[k]);
    if (d > maxDeltaFromInit) maxDeltaFromInit = d;
  }

  return {
    cflLambda: +(DT * DU).toFixed(5),
    minU: +minU.toFixed(5),
    maxU: +maxU.toFixed(5),
    minV: +minV.toFixed(5),
    maxV: +maxV.toFixed(5),
    meanFlux: +(fluxSum / STEPS).toFixed(5),
    lateFlux: +(lateFluxSum / Math.max(1, lateSteps)).toFixed(5),
    coverage: +(cov / sz).toFixed(4),
    spiralCrossProduct: +spiralCross.toFixed(3),
    maxDeltaFromInit: +maxDeltaFromInit.toFixed(6),
    hasNaN,
  };
}

const params = extractParams(src);
const intact = runBZ(params, 1);
const control = runBZ(params, 0);

const checks = {
  cflStableOk: intact.cflLambda > 0 && intact.cflLambda <= 0.25,
  finiteBoundedOk:
    !intact.hasNaN && !control.hasNaN &&
    intact.minU >= 0 && intact.maxU <= 1 &&
    intact.minV >= 0 && intact.maxV <= 1,
  spiralPropagationOk: intact.meanFlux >= 0.01 && intact.lateFlux >= 0.008,
  spiralTopologyOk: intact.spiralCrossProduct >= 1.5 && intact.coverage >= 0.1 && intact.coverage <= 0.8,
  controlZeroPropagationOk: control.maxDeltaFromInit === 0 && control.meanFlux === 0,
};
const pass = Object.values(checks).every(Boolean);
console.log(JSON.stringify({ sketch: sketchName, pass, intact, control, checks }, null, 2));
process.exit(pass ? 0 : 1);
