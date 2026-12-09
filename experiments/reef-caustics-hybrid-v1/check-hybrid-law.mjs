#!/usr/bin/env node
// Grade-1 Bidirectional Multi-Physics Hybrid Verifier for C2: Atoll (Gray-Scott Coral + 2D Shallow-Water Wave Caustics)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const dir = path.dirname(new URL(import.meta.url).pathname);
const sketchName = process.argv[2] || 'v1.js';
const sketchPath = fs.existsSync(sketchName) ? path.resolve(sketchName) : path.resolve(dir, sketchName);
const src = fs.readFileSync(sketchPath, 'utf8');

function extractParams(source) {
  const ctx = vm.createContext({ Math });
  const header = source.split(/const\s+(?:FRAG|SH_RD|RD_FRAG)\s*=/)[0];
  vm.runInContext(
    header + '; this.P = { DU, DV, F0, K0, DT, C2, GAMMA, BETA_F, DRAG, RESTORE, COUPLING, REEF_WAVE };',
    ctx,
  );
  return ctx.P;
}

function runHybrid(params, couplingOverride, reefWaveOverride) {
  const { DU, DV, F0, K0, DT, C2, GAMMA, BETA_F, DRAG, RESTORE } = params;
  const C = couplingOverride;
  const RW = reefWaveOverride;
  const N = 80;
  const sz = N * N;
  const U = new Float64Array(sz).fill(1);
  const V = new Float64Array(sz);
  const U2 = new Float64Array(sz);
  const V2 = new Float64Array(sz);
  const H1 = new Float64Array(sz);
  const H0 = new Float64Array(sz);
  const H2 = new Float64Array(sz);

  // Seed 3 reef nuclei matching shader
  const seeds = [[-0.18, -0.10], [0.22, -0.05], [-0.02, 0.20]];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const gx = x / N - 0.5, gy = y / N - 0.5;
      let s = 0;
      for (const [sx, sy] of seeds) {
        const d = Math.hypot(gx - sx, gy - sy);
        if (d < 0.042) s = Math.max(s, 1 - d / 0.042);
      }
      if (s > 0) {
        U[y * N + x] = 1 - 0.5 * s;
        V[y * N + x] = 0.25 + 0.35 * s;
      }
    }
  }

  const initCov = Array.from(V).filter((v) => v > 0.15).length / sz;
  const Vinit = new Float64Array(V);

  const clampIdx = (v) => (v < 0 ? 0 : v >= N ? N - 1 : v);
  const smoothstep = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  let minU = 1, maxU = 0, minV = 1, maxV = 0, maxAbsH = 0, energySum = 0, hasNaN = false;

  const emitters = [[-0.36, -0.34, 0.0], [0.36, -0.28, 2.1], [0.05, 0.38, 4.2]];

  function stepWave(frame, forced) {
    for (let y = 0; y < N; y++) {
      const ym = clampIdx(y - 1) * N, y0 = y * N, yp = clampIdx(y + 1) * N;
      for (let x = 0; x < N; x++) {
        const xm = clampIdx(x - 1), xp = clampIdx(x + 1);
        const idx = y0 + x;
        const c = H1[idx];
        const lap =
          0.2 * (H1[y0 + xm] + H1[y0 + xp] + H1[ym + x] + H1[yp + x]) +
          0.05 * (H1[ym + xm] + H1[ym + xp] + H1[yp + xm] + H1[yp + xp]) -
          c;
        const reef = smoothstep(0.15, 0.55, V[idx]);
        const c2eff = C2 * (1 - RW * 0.62 * reef);
        const gEff = GAMMA + RW * DRAG * reef;
        let src = 0;
        if (forced && C > 0) {
          const gx = x / N - 0.5, gy = y / N - 0.5;
          const ramp = Math.min(1, frame / 60);
          for (const [ex, ey, ph] of emitters) {
            const d2 = (gx - ex) ** 2 + (gy - ey) ** 2;
            if (d2 < 0.012) {
              src += 0.055 * ramp * Math.sin(frame * 0.16 + ph) * Math.exp(-d2 / 0.0014);
            }
          }
        }
        const hn = (2 - gEff) * c - (1 - gEff) * H0[idx] + c2eff * lap - RESTORE * c + src;
        if (!Number.isFinite(hn)) hasNaN = true;
        H2[idx] = hn;
      }
    }
    H0.set(H1);
    H1.set(H2);
  }

  // Simulate 360 coupled macro-frames (3 RD substeps + 1 wave step per frame) for fast, exact Grade-1 verification
  const FRAMES = 360;
  for (let f = 1; f <= FRAMES; f++) {
    stepWave(f, true);
    let e = 0;
    for (let k = 0; k < sz; k++) {
      const a = Math.abs(H1[k]);
      if (a > maxAbsH) maxAbsH = a;
      e += H1[k] * H1[k];
    }
    energySum += e;

    for (let sub = 0; sub < 3; sub++) {
      for (let y = 0; y < N; y++) {
        const ym = clampIdx(y - 1) * N, y0 = y * N, yp = clampIdx(y + 1) * N;
        for (let x = 0; x < N; x++) {
          const xm = clampIdx(x - 1), xp = clampIdx(x + 1);
          const idx = y0 + x;
          const u = U[idx], v = V[idx];
          const lapU =
            0.2 * (U[y0 + xm] + U[y0 + xp] + U[ym + x] + U[yp + x]) +
            0.05 * (U[ym + xm] + U[ym + xp] + U[yp + xm] + U[yp + xp]) -
            u;
          const lapV =
            0.2 * (V[y0 + xm] + V[y0 + xp] + V[ym + x] + V[yp + x]) +
            0.05 * (V[ym + xm] + V[ym + xp] + V[yp + xm] + V[yp + xp]) -
            v;
          const hx = 0.5 * (H1[y0 + xp] - H1[y0 + xm]);
          const hy = 0.5 * (H1[yp + x] - H1[ym + x]);
          const slope = Math.hypot(hx, hy);
          const feff = F0 + RW * BETA_F * Math.min(slope * 4.0, 0.25);
          const uvv = u * v * v;
          const nu = u + C * DT * (DU * lapU - uvv + feff * (1 - u));
          const nv = v + C * DT * (DV * lapV + uvv - (feff + K0) * v);
          if (!Number.isFinite(nu) || !Number.isFinite(nv)) hasNaN = true;
          U2[idx] = Math.max(0, Math.min(1, nu));
          V2[idx] = Math.max(0, Math.min(1, nv));
        }
      }
      U.set(U2);
      V.set(V2);
    }
  }

  for (let k = 0; k < sz; k++) {
    if (U[k] < minU) minU = U[k];
    if (U[k] > maxU) maxU = U[k];
    if (V[k] < minV) minV = V[k];
    if (V[k] > maxV) maxV = V[k];
  }
  const finalCov = Array.from(V).filter((v) => v > 0.15).length / sz;
  let maxCoralDeltaFromInit = 0;
  for (let k = 0; k < sz; k++) {
    const d = Math.abs(V[k] - Vinit[k]);
    if (d > maxCoralDeltaFromInit) maxCoralDeltaFromInit = d;
  }

  const Vsnap = new Float64Array(V);
  const Hsnap = new Float64Array(H1);

  // Free wave dissipation check (120 unforced wave steps)
  let eBefore = 0;
  for (let k = 0; k < sz; k++) eBefore += H1[k] * H1[k];
  for (let s = 0; s < 120; s++) stepWave(FRAMES + s, false);
  let eAfter = 0;
  for (let k = 0; k < sz; k++) eAfter += H1[k] * H1[k];

  return {
    maxLambda: +(0.2 * DT * Math.max(DU, DV)).toFixed(5),
    C2,
    initCov: +initCov.toFixed(4),
    finalCov: +finalCov.toFixed(4),
    growthRatio: +(finalCov / Math.max(initCov, 1e-6)).toFixed(2),
    maxCoralDeltaFromInit: +maxCoralDeltaFromInit.toFixed(6),
    minU: +minU.toFixed(5),
    maxU: +maxU.toFixed(5),
    minV: +minV.toFixed(5),
    maxV: +maxV.toFixed(5),
    maxAbsH: +maxAbsH.toFixed(4),
    meanWaveEnergy: +(energySum / FRAMES).toFixed(4),
    freeDecayRatio: eBefore > 1e-9 ? +(eAfter / eBefore).toFixed(4) : 0,
    hasNaN,
    Vsnap,
    Hsnap,
  };
}

const params = extractParams(src);
const intact = runHybrid(params, 1, 1);
const decoupled = runHybrid(params, 1, 0);
const control = runHybrid(params, 0, 1);

let coralDiffSum = 0, waveDiffSum = 0;
for (let k = 0; k < intact.Vsnap.length; k++) {
  coralDiffSum += Math.abs(intact.Vsnap[k] - decoupled.Vsnap[k]);
  waveDiffSum += Math.abs(intact.Hsnap[k] - decoupled.Hsnap[k]);
}
const coralCouplingDelta = +(coralDiffSum / intact.Vsnap.length).toFixed(5);
const waveCouplingDelta = +(waveDiffSum / intact.Hsnap.length).toFixed(5);
const strip = ({ Vsnap, Hsnap, ...rest }) => rest;

const checks = {
  diffusionStableOk: intact.maxLambda <= 0.25,
  waveCflStableOk: intact.C2 > 0 && intact.C2 <= 0.45,
  finiteBoundedOk:
    !intact.hasNaN &&
    !decoupled.hasNaN &&
    !control.hasNaN &&
    intact.minU >= 0 && intact.maxU <= 1 &&
    intact.minV >= 0 && intact.maxV <= 1 &&
    intact.maxAbsH > 0.05 && intact.maxAbsH < 3.0,
  coralGrowthOk: intact.growthRatio >= 6.0 && intact.finalCov >= 0.15 && intact.finalCov <= 0.72,
  waveEnergyAndDecayOk: intact.meanWaveEnergy >= 0.5 && intact.freeDecayRatio < 0.5,
  coralCouplingCausalOk: coralCouplingDelta >= 0.015,
  waveCouplingCausalOk: waveCouplingDelta >= 0.025,
  controlZeroGrowthOk: control.maxCoralDeltaFromInit === 0,
  controlZeroWaveOk: control.meanWaveEnergy === 0,
};
const pass = Object.values(checks).every(Boolean);
console.log(
  JSON.stringify(
    {
      sketch: sketchName,
      pass,
      coralCouplingDelta,
      waveCouplingDelta,
      intact: strip(intact),
      decoupled: strip(decoupled),
      control: strip(control),
      checks,
    },
    null,
    2,
  ),
);
process.exit(pass ? 0 : 1);
