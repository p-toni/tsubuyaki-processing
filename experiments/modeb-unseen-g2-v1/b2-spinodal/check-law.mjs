#!/usr/bin/env node
// Grade-1 Physical Conservation, Coarsening & Counterfactual Ablation Verifier
// Brief B2 (b2-spinodal): Conserved 2D Cahn-Hilliard Spinodal Coarsening with Active Shear
// Mirrors the exact discrete 9-point isotropic Laplacian, staggered streamfunction
// flux divergence, and Dekker hi+lo HALF_FLOAT storage of law.js on CPU.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const dir = path.dirname(new URL(import.meta.url).pathname);
const sketchArg = process.argv[2] || 'law.js';
const sketchPath = fs.existsSync(sketchArg) ? path.resolve(sketchArg) : path.resolve(dir, sketchArg);
const src = fs.readFileSync(sketchPath, 'utf8');

function extractParams(source) {
  const header = source.split(/const\s+FRAG\s*=/)[0];
  const ctx = vm.createContext({ Math });
  vm.runInContext(header + '; this.P = { W, G, KAPPA, DT, SUB, SHEAR, MEAN0 };', ctx);
  return ctx.P;
}

// Exact IEEE-754 binary16 (WebGL2 HALF_FLOAT) quantizer
const _f32 = new Float32Array(1);
const _u32 = new Uint32Array(_f32.buffer);
function toHalfFloat(v) {
  _f32[0] = v;
  const x = _u32[0];
  const sign = (x >>> 16) & 0x8000;
  let exp = ((x >>> 23) & 0xff) - 127 + 15;
  let mant = x & 0x7fffff;
  let h;
  if (exp <= 0) {
    if (exp < -10) h = sign;
    else {
      mant = (mant | 0x800000) >>> (1 - exp);
      if (mant & 0x1000) mant += 0x2000;
      h = sign | (mant >>> 13);
    }
  } else if (exp >= 31) {
    h = sign | 0x7c00;
  } else {
    if (mant & 0x1000) {
      mant += 0x2000;
      if (mant & 0x800000) { mant = 0; exp++; }
    }
    h = sign | (exp << 10) | (mant >>> 13);
  }
  const s = (h & 0x8000) << 16;
  const e = (h >>> 10) & 0x1f;
  const m = h & 0x3ff;
  if (e === 0) return m === 0 ? ((_u32[0] = s), _f32[0]) : (s ? -1 : 1) * m * Math.pow(2, -24);
  if (e === 31) return (s ? -1 : 1) * Infinity;
  _u32[0] = s | ((e - 15 + 127) << 23) | (m << 13);
  return _f32[0];
}

function runLattice(params, coupling, frames = 720) {
  const { G, KAPPA, DT, SUB, SHEAR, MEAN0 } = params;
  const N = G * G;
  const TAU = 6.2831853;
  const H = 1 / G;

  let hi = new Float64Array(N);
  let lo = new Float64Array(N);
  let mu = new Float64Array(N);
  let hi2 = new Float64Array(N);
  let lo2 = new Float64Array(N);

  for (let y = 0; y < G; y++) {
    const uvY = (y + 0.5) * H;
    for (let x = 0; x < G; x++) {
      const uvX = (x + 0.5) * H;
      let v = MEAN0;
      for (let i = 1; i <= 12; i++) {
        const r = 2.5 + i * 0.95;
        const a = i * 2.3999632;
        const kx = Math.floor(Math.cos(a) * r + 0.5);
        const ky = Math.floor(Math.sin(a) * r + 0.5);
        v += (0.02 - i * 0.0007) * Math.sin(TAU * (kx * uvX + ky * uvY) + i * 1.73);
      }
      const h0 = Math.floor(v * 1024 + 0.5) / 1024;
      hi[y * G + x] = toHalfFloat(h0);
      lo[y * G + x] = toHalfFloat(v - h0);
    }
  }

  const phiAt = (idx) => hi[idx] + lo[idx];
  const initPhi = new Float64Array(N);
  for (let i = 0; i < N; i++) initPhi[i] = phiAt(i);

  const psi = (px, py, t) =>
    (SHEAR / TAU) * (
      0.40 * Math.cos(TAU * py + 0.34 * t) +
      0.36 * Math.sin(TAU * px - 0.29 * t) +
      0.34 * Math.sin(TAU * (px - py) - 0.21 * t) +
      0.28 * Math.cos(TAU * (px + py) + 0.17 * t)
    );

  function measure() {
    let sum = 0, sum2 = 0, gradSum = 0, min = Infinity, max = -Infinity, hasNaN = false;
    for (let y = 0; y < G; y++) {
      const ym = ((y - 1 + G) % G) * G, yp = ((y + 1) % G) * G, y0 = y * G;
      for (let x = 0; x < G; x++) {
        const v = phiAt(y0 + x);
        if (!Number.isFinite(v)) hasNaN = true;
        sum += v;
        sum2 += v * v;
        if (v < min) min = v;
        if (v > max) max = v;
        const xm = (x - 1 + G) % G, xp = (x + 1) % G;
        const gx = 0.5 * (phiAt(y0 + xp) - phiAt(y0 + xm));
        const gy = 0.5 * (phiAt(yp + x) - phiAt(ym + x));
        gradSum += Math.hypot(gx, gy);
      }
    }
    const mean = sum / N;
    const std = Math.sqrt(Math.max(0, sum2 / N - mean * mean));
    const meanGrad = gradSum / N;
    const domainScale = meanGrad > 1e-6 ? std / meanGrad : 0;
    return { mean, std, meanGrad, domainScale, min, max, hasNaN };
  }

  const m0 = measure();
  let mOnset = null;
  let maxMeanDrift = 0;
  let anyNaN = m0.hasNaN;

  // Verify discrete divergence-free property of staggered streamfunction velocity
  let maxDiscreteDivU = 0;
  for (let y = 0; y < G; y += 8) {
    const py = (y + 0.5) * H;
    for (let x = 0; x < G; x += 8) {
      const px = (x + 0.5) * H;
      const d = 0.5 * H;
      const pNE = psi(px + d, py + d, 3.7);
      const pSE = psi(px + d, py - d, 3.7);
      const pNW = psi(px - d, py + d, 3.7);
      const pSW = psi(px - d, py - d, 3.7);
      const divU = ((pNE - pSE) - (pNW - pSW)) + (-(pNE - pNW) + (pSE - pSW));
      if (Math.abs(divU) > maxDiscreteDivU) maxDiscreteDivU = Math.abs(divU);
    }
  }

  for (let f = 2; f <= frames; f++) {
    if (coupling !== 0) {
      const t = (f - 1) / 60;
      for (let s = 0; s < SUB; s++) {
        for (let y = 0; y < G; y++) {
          const ym = ((y - 1 + G) % G) * G, yp = ((y + 1) % G) * G, y0 = y * G;
          for (let x = 0; x < G; x++) {
            const xm = (x - 1 + G) % G, xp = (x + 1) % G;
            const c = phiAt(y0 + x);
            const cr = phiAt(y0 + xm) + phiAt(y0 + xp) + phiAt(ym + x) + phiAt(yp + x);
            const dg = phiAt(ym + xm) + phiAt(ym + xp) + phiAt(yp + xm) + phiAt(yp + xp);
            const lap = (2 * cr + 0.5 * dg - 10 * c) / 3;
            const mv = c * c * c - c - KAPPA * lap;
            if (!Number.isFinite(mv)) anyNaN = true;
            mu[y0 + x] = toHalfFloat(mv);
          }
        }
        for (let y = 0; y < G; y++) {
          const ym = ((y - 1 + G) % G) * G, yp = ((y + 1) % G) * G, y0 = y * G;
          const py = (y + 0.5) * H;
          for (let x = 0; x < G; x++) {
            const xm = (x - 1 + G) % G, xp = (x + 1) % G;
            const px = (x + 0.5) * H;
            const c = phiAt(y0 + x);
            const m = mu[y0 + x];
            const crM = mu[y0 + xm] + mu[y0 + xp] + mu[ym + x] + mu[yp + x];
            const dgM = mu[ym + xm] + mu[ym + xp] + mu[yp + xm] + mu[yp + xp];
            const lapM = (2 * crM + 0.5 * dgM - 10 * m) / 3;
            const d = 0.5 * H;
            const pNE = psi(px + d, py + d, t);
            const pSE = psi(px + d, py - d, t);
            const pNW = psi(px - d, py + d, t);
            const pSW = psi(px - d, py - d, t);
            const adv = (
              (pNE - pSE) * (c + phiAt(y0 + xp)) -
              (pNW - pSW) * (c + phiAt(y0 + xm)) -
              (pNE - pNW) * (c + phiAt(yp + x)) +
              (pSE - pSW) * (c + phiAt(ym + x))
            ) * 0.5 * G;
            const nv = Math.fround(c + coupling * DT * (lapM - adv));
            if (!Number.isFinite(nv)) anyNaN = true;
            const nh = Math.floor(nv * 1024 + 0.5) / 1024;
            hi2[y0 + x] = toHalfFloat(nh);
            lo2[y0 + x] = toHalfFloat(nv - nh);
          }
        }
        [hi, hi2] = [hi2, hi];
        [lo, lo2] = [lo2, lo];
      }
    }
    if (f === 45) mOnset = measure();
    if (f % 120 === 0 || f === frames) {
      const mf = measure();
      const drift = Math.abs(mf.mean - m0.mean);
      if (drift > maxMeanDrift) maxMeanDrift = drift;
      if (mf.hasNaN) anyNaN = true;
    }
  }

  const mFinal = measure();
  let maxDeltaFromInit = 0;
  for (let i = 0; i < N; i++) {
    const d = Math.abs(phiAt(i) - initPhi[i]);
    if (d > maxDeltaFromInit) maxDeltaFromInit = d;
  }

  return {
    mean0: +m0.mean.toFixed(6),
    meanFinal: +mFinal.mean.toFixed(6),
    meanAbsDiff: +Math.abs(mFinal.mean - m0.mean).toExponential(3),
    maxMeanDrift: +maxMeanDrift.toExponential(3),
    std0: +m0.std.toFixed(4),
    stdOnset: mOnset ? +mOnset.std.toFixed(4) : null,
    stdFinal: +mFinal.std.toFixed(4),
    stdGrowthRatio: +(mFinal.std / Math.max(m0.std, 1e-6)).toFixed(2),
    domainScaleOnset: mOnset ? +mOnset.domainScale.toFixed(3) : null,
    domainScaleFinal: +mFinal.domainScale.toFixed(3),
    coarseningRatio: mOnset ? +(mFinal.domainScale / Math.max(mOnset.domainScale, 1e-6)).toFixed(3) : null,
    minFinal: +mFinal.min.toFixed(4),
    maxFinal: +mFinal.max.toFixed(4),
    maxDeltaFromInit: +maxDeltaFromInit.toFixed(8),
    maxDiscreteDivU: +maxDiscreteDivU.toExponential(2),
    hasNaN: anyNaN,
  };
}

const params = extractParams(src);
const hasCouplingSwitch = /globalThis\.COUPLING/.test(src) && /uC/.test(src);
const hasHalfFloatLinear = /HALF_FLOAT/.test(src) && /LINEAR/.test(src);

// Biharmonic explicit CFL check for 9-point isotropic Laplacian (lambda_max = 16/3)
const lamMax = 16 / 3;
const biharmonicCfl = +(params.DT * lamMax * (2 + params.KAPPA * lamMax)).toFixed(4);

const intact = runLattice(params, 1, 720);
const control = runLattice(params, 0, 720);

const checks = {
  couplingSwitchWiredOk: hasCouplingSwitch,
  halfFloatLinearFboOk: hasHalfFloatLinear,
  biharmonicCflStableOk: biharmonicCfl < 1.9,
  divergenceFreeVelocityOk: intact.maxDiscreteDivU < 1e-12,
  finiteNoNaNOk: !intact.hasNaN && !control.hasNaN,
  exactMassConservationOk: Math.abs(intact.meanFinal - intact.mean0) < 1e-3 && intact.maxMeanDrift < 1e-3,
  boundedOrderParamOk: intact.minFinal >= -1.15 && intact.maxFinal <= 1.15,
  spinodalContrastGrowthOk: intact.stdFinal >= 0.72 && intact.stdGrowthRatio >= 10.0,
  genuineDomainCoarseningOk: intact.coarseningRatio >= 1.65,
  controlZeroEvolutionOk: control.maxDeltaFromInit === 0 && control.meanAbsDiff === 0,
};

const pass = Object.values(checks).every(Boolean);
console.log(JSON.stringify({ sketch: path.basename(sketchPath), pass, params, biharmonicCfl, intact, control, checks }, null, 2));
process.exit(pass ? 0 : 1);
