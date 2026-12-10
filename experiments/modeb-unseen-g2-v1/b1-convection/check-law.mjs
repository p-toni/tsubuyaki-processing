#!/usr/bin/env node
// Honest Grade-1 CPU Mirror Verifier for B1 — Boussinesq Thermal-Buoyancy Convection Plumes
// Extracts exact physical parameters from law.js (or v1.js), verifies CFL/finite stability,
// exact streamfunction incompressibility (max |div u| < 1e-12), baroclinic buoyancy causality
// (BUOY = 0 yields exact 0 vorticity/velocity/convective flux), upward thermal plume rise
// & Nusselt convective heat transport (<v*T> > 0), and exact COUPLING = 0 zero evolution.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const dir = path.dirname(new URL(import.meta.url).pathname);
const sketchArg = process.argv[2] || 'law.js';
const sketchPath = fs.existsSync(sketchArg) ? path.resolve(sketchArg) : path.resolve(dir, sketchArg);
const src = fs.readFileSync(sketchPath, 'utf8');

function extractParams(source) {
  const header = source.split(/const\s+(?:FRAG|INIT_FRAG)\s*=/)[0];
  const ctx = vm.createContext({ Math, globalThis: {} });
  vm.runInContext(
    header +
      '; this.P = { G, R_VESSEL, DT, BUOY, NU, KAPPA, DRAG, COOL_BG, HEAT_RATE, COOL_RATE, JACOBI: typeof JACOBI !== "undefined" ? JACOBI : JACOBI_ITERS };',
    ctx
  );
  return ctx.P;
}

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function runBoussinesq(params, { coupling = 1, buoyScale = 1, steps = 420 } = {}) {
  const { G, R_VESSEL: R, DT, BUOY, NU, KAPPA, DRAG, COOL_BG, HEAT_RATE, COOL_RATE, JACOBI } = params;
  const B = BUOY * buoyScale;
  const sz = G * G;
  const T = new Float64Array(sz);
  const W = new Float64Array(sz);
  const P = new Float64Array(sz);
  const T2 = new Float64Array(sz);
  const W2 = new Float64Array(sz);
  const P2 = new Float64Array(sz);
  const inside = new Uint8Array(sz);
  const heatMask = new Float64Array(sz);
  const coolMask = new Float64Array(sz);
  const hProf = new Float64Array(sz);
  const cProf = new Float64Array(sz);

  for (let y = 0; y < G; y++) {
    for (let x = 0; x < G; x++) {
      const i = y * G + x;
      const gx = (x + 0.5) / G - 0.5;
      const gy = (y + 0.5) / G - 0.5;
      const r = Math.hypot(gx, gy);
      if (r < R) inside[i] = 1;
      const hp = clamp(0.65 + 0.28 * Math.cos(15.0 * gx + 0.5) + 0.17 * Math.sin(23.0 * gx - 0.8), 0.25, 1.05);
      const cp = -clamp(0.58 + 0.22 * Math.cos(13.0 * gx - 0.7) + 0.14 * Math.sin(19.0 * gx + 0.4), 0.20, 0.88);
      hProf[i] = hp;
      cProf[i] = cp;
      const rim = smoothstep(R - 0.055, R - 0.005, r) * (r < R ? 1 : 0);
      heatMask[i] = rim * smoothstep(-0.23, -0.37, gy);
      coolMask[i] = rim * smoothstep(0.24, 0.38, gy);
      if (inside[i]) {
        const s0 =
          smoothstep(R - 0.105, R - 0.012, r) * smoothstep(-0.23, -0.37, gy) * hp * 0.92 +
          smoothstep(R - 0.085, R - 0.012, r) * smoothstep(0.24, 0.38, gy) * cp * 0.72;
        T[i] = clamp(s0, -1.0, 1.0);
      }
    }
  }

  const Tinit = new Float64Array(T);
  const sampleBilin = (arr, fx, fy) => {
    const x = clamp(fx, 0.5, G - 1.5) - 0.5;
    const y = clamp(fy, 0.5, G - 1.5) - 0.5;
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const tx = x - x0, ty = y - y0;
    const x1 = Math.min(G - 1, x0 + 1), y1 = Math.min(G - 1, y0 + 1);
    const i00 = y0 * G + x0, i10 = y0 * G + x1, i01 = y1 * G + x0, i11 = y1 * G + x1;
    return (arr[i00] * (1 - tx) + arr[i10] * tx) * (1 - ty) + (arr[i01] * (1 - tx) + arr[i11] * tx) * ty;
  };
  const velAt = (fx, fy) => {
    const u = 0.5 * (sampleBilin(P, fx, fy + 1) - sampleBilin(P, fx, fy - 1));
    const v = -0.5 * (sampleBilin(P, fx + 1, fy) - sampleBilin(P, fx - 1, fy));
    const sp = Math.hypot(u, v);
    const sc = sp > 2.6 ? 2.6 / sp : 1;
    return [u * sc, v * sc];
  };

  let hasNaN = false;
  let maxAbsT = 0, maxAbsW = 0, maxDiv = 0;
  let heatFluxSum = 0, speedSum = 0, omegaSum = 0;
  let lateStepDeltaSum = 0, lateSteps = 0;
  let maxHotY = -0.5, initHotY = -0.5;
  let upperHotPeakFrac = 0;

  let insideCount = 0;
  for (let y = 0; y < G; y++) {
    const gy = (y + 0.5) / G - 0.5;
    for (let x = 0; x < G; x++) {
      const i = y * G + x;
      if (inside[i]) {
        insideCount++;
        if (T[i] > 0.25 && gy > initHotY) initHotY = gy;
      }
    }
  }
  maxHotY = initHotY;

  for (let s = 1; s <= steps; s++) {
    if (coupling) {
      for (let y = 1; y < G - 1; y++) {
        for (let x = 1; x < G - 1; x++) {
          const i = y * G + x;
          if (!inside[i]) { T2[i] = 0; W2[i] = 0; continue; }
          const fx = x + 0.5, fy = y + 0.5;
          const [u0, v0] = velAt(fx, fy);
          const [um, vm] = velAt(fx - 0.5 * DT * u0, fy - 0.5 * DT * v0);
          const tAdv = sampleBilin(T, fx - DT * um, fy - DT * vm);
          const wAdv = sampleBilin(W, fx - DT * um, fy - DT * vm);
          const lapT = T[i + 1] + T[i - 1] + T[i + G] + T[i - G] - 4 * T[i];
          const lapW = W[i + 1] + W[i - 1] + W[i + G] + W[i - G] - 4 * W[i];
          const dTdx = 0.5 * (T[i + 1] - T[i - 1]);
          let tN = tAdv + DT * (KAPPA * lapT - COOL_BG * tAdv);
          if (heatMask[i] > 0) tN += heatMask[i] * HEAT_RATE * (hProf[i] - tN);
          if (coolMask[i] > 0) tN += coolMask[i] * COOL_RATE * (cProf[i] - tN);
          const wN = wAdv * (1 - DRAG * DT) + DT * (NU * lapW + B * dTdx);
          T2[i] = clamp(tN, -1.1, 1.1);
          W2[i] = clamp(wN, -4.0, 4.0);
        }
      }
      let stepDelta = 0;
      for (let i = 0; i < sz; i++) {
        if (!Number.isFinite(T2[i]) || !Number.isFinite(W2[i])) hasNaN = true;
        if (inside[i]) stepDelta += Math.abs(T2[i] - T[i]);
      }
      T.set(T2);
      W.set(W2);
      if (s > steps * 0.65) {
        lateStepDeltaSum += stepDelta / insideCount;
        lateSteps++;
      }

      for (let it = 0; it < JACOBI; it++) {
        for (let y = 1; y < G - 1; y++) {
          const row = y * G;
          for (let x = 1; x < G - 1; x++) {
            const i = row + x;
            P2[i] = inside[i] ? 0.25 * (P[i + 1] + P[i - 1] + P[i + G] + P[i - G] + W[i]) : 0;
          }
        }
        P.set(P2);
      }
    }

    let stepVT = 0, stepSp = 0, stepW = 0, upperHot = 0;
    for (let y = 2; y < G - 2; y++) {
      const gy = (y + 0.5) / G - 0.5;
      for (let x = 2; x < G - 2; x++) {
        const i = y * G + x;
        if (!inside[i]) continue;
        const tVal = T[i], wVal = W[i];
        if (!Number.isFinite(tVal) || !Number.isFinite(wVal) || !Number.isFinite(P[i])) hasNaN = true;
        if (Math.abs(tVal) > maxAbsT) maxAbsT = Math.abs(tVal);
        if (Math.abs(wVal) > maxAbsW) maxAbsW = Math.abs(wVal);
        const u = 0.5 * (P[i + G] - P[i - G]);
        const v = -0.5 * (P[i + 1] - P[i - 1]);
        stepSp += Math.hypot(u, v);
        stepVT += v * tVal;
        stepW += Math.abs(wVal);
        if (tVal > 0.25) {
          if (gy > maxHotY) maxHotY = gy;
          if (gy > 0) upperHot++;
        }
        if (s % 60 === 0) {
          const uR = 0.5 * (P[i + 1 + G] - P[i + 1 - G]);
          const uL = 0.5 * (P[i - 1 + G] - P[i - 1 - G]);
          const vU = -0.5 * (P[i + G + 1] - P[i + G - 1]);
          const vD = -0.5 * (P[i - G + 1] - P[i - G - 1]);
          const div = Math.abs(0.5 * (uR - uL) + 0.5 * (vU - vD));
          if (div > maxDiv) maxDiv = div;
        }
      }
    }
    heatFluxSum += stepVT / insideCount;
    speedSum += stepSp / insideCount;
    omegaSum += stepW / insideCount;
    if (upperHot / insideCount > upperHotPeakFrac) upperHotPeakFrac = upperHot / insideCount;
  }

  let maxDeltaFromInit = 0;
  for (let i = 0; i < sz; i++) {
    const d = Math.abs(T[i] - Tinit[i]);
    if (d > maxDeltaFromInit) maxDeltaFromInit = d;
  }

  return {
    cflThermal: +(DT * KAPPA).toFixed(5),
    cflViscous: +(DT * NU).toFixed(5),
    hasNaN,
    maxAbsT: +maxAbsT.toFixed(4),
    maxAbsW: +maxAbsW.toFixed(4),
    maxDiv: +maxDiv.toExponential(3),
    meanSpeed: +(speedSum / steps).toFixed(5),
    meanAbsOmega: +(omegaSum / steps).toFixed(5),
    meanHeatFluxVT: +(heatFluxSum / steps).toFixed(5),
    initHotY: +initHotY.toFixed(4),
    maxHotY: +maxHotY.toFixed(4),
    plumeRiseY: +(maxHotY - initHotY).toFixed(4),
    upperHotPeakFrac: +upperHotPeakFrac.toFixed(4),
    lateMeanDelta: +(lateStepDeltaSum / Math.max(1, lateSteps)).toFixed(5),
    maxDeltaFromInit: +maxDeltaFromInit.toFixed(6),
  };
}

const params = extractParams(src);
const intact = runBoussinesq(params, { coupling: 1, buoyScale: 1, steps: 420 });
const zeroBuoy = runBoussinesq(params, { coupling: 1, buoyScale: 0, steps: 180 });
const control = runBoussinesq(params, { coupling: 0, buoyScale: 1, steps: 180 });

const checks = {
  cflStableOk: intact.cflThermal > 0 && intact.cflThermal <= 0.25 && intact.cflViscous > 0 && intact.cflViscous <= 0.25,
  finiteBoundedOk: !intact.hasNaN && !zeroBuoy.hasNaN && !control.hasNaN && intact.maxAbsT <= 1.15 && intact.maxAbsW <= 4.05,
  incompressibleOk: Number(intact.maxDiv) < 1e-12,
  baroclinicBuoyancyCausalityOk: zeroBuoy.meanAbsOmega === 0 && zeroBuoy.meanSpeed === 0 && zeroBuoy.meanHeatFluxVT === 0 && intact.meanAbsOmega > 0.02,
  plumeRiseAndHeatTransportOk: intact.meanHeatFluxVT > 0.015 && intact.plumeRiseY > 0.35 && intact.maxHotY > 0.15,
  sustainedLateConvectionOk: intact.lateMeanDelta > 0.001,
  controlZeroEvolutionOk: control.maxDeltaFromInit === 0 && control.meanSpeed === 0 && control.meanHeatFluxVT === 0 && control.meanAbsOmega === 0,
};

const pass = Object.values(checks).every(Boolean);
console.log(JSON.stringify({ sketch: sketchArg, pass, params, intact, zeroBuoy, control, checks }, null, 2));
process.exit(pass ? 0 : 1);
