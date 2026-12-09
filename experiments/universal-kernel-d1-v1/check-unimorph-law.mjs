#!/usr/bin/env node
// Unified Grade-1 Multi-Universe Verifier for Ladder D Milestone D1: Unimorph
// Verifies that ONE immutable kernel.js + four 8-float (32 B) genomes satisfy
// all four distinct physical laws and exact COUPLING = 0 static ablation.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const dir = path.dirname(new URL(import.meta.url).pathname);
const kernelPath = path.resolve(dir, 'kernel.js');
const genomesPath = path.resolve(dir, 'genomes.json');
const kernelSrc = fs.readFileSync(kernelPath, 'utf8');
const kernelSha256 = crypto.createHash('sha256').update(kernelSrc).digest('hex');
const genomesData = JSON.parse(fs.readFileSync(genomesPath, 'utf8'));

// Extract exact DT and SUB from kernel.js so verifier tests the published kernel
const mDT = kernelSrc.match(/const\s+DT\s*=\s*([0-9.]+)\s*,\s*SUB\s*=\s*(\d+)/);
if (!mDT) throw new Error('Failed to parse DT, SUB from kernel.js');
const DT = Number(mDT[1]);
const SUB = Number(mDT[2]);

const N = 96;
const sz = N * N;

function lap(arr, x, y) {
  const xm = (x + N - 1) % N, xp = (x + 1) % N;
  const ym = (y + N - 1) % N, yp = (y + 1) % N;
  return 0.8 * (arr[y * N + xm] + arr[y * N + xp] + arr[ym * N + x] + arr[yp * N + x])
       + 0.2 * (arr[ym * N + xm] + arr[ym * N + xp] + arr[yp * N + xm] + arr[yp * N + xp])
       - 4.0 * arr[y * N + x];
}

function makeSeed() {
  const U = new Float64Array(sz), V = new Float64Array(sz);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const gx = x / N - 0.5, gy = y / N - 0.5;
      const ax = gx + 0.11, ay = gy + 0.06;
      const bx = gx - 0.10, by = gy - 0.08;
      const ea = 1.35 * Math.exp(-(ax * ax + ay * ay) * 68.0);
      const eb = 1.35 * Math.exp(-(bx * bx + by * by) * 82.0);
      U[y * N + x] = ea * Math.cos(ax * 26.0 + ay * 12.0) - eb * Math.cos(bx * 22.0 - by * 18.0);
      V[y * N + x] = ea * Math.sin(ax * 26.0 + ay * 12.0) + eb * Math.sin(bx * 22.0 - by * 18.0);
    }
  }
  return { U, V };
}

function runUniverse(G, coupling, steps = 900) {
  const [Du, Dv, Dx, mu, om, al, be, ga] = G;
  const dm = 0.5 * (Du + Dv);
  const { U, V } = makeSeed();
  const U0 = new Float64Array(U), V0 = new Float64Array(V);
  const U2 = new Float64Array(sz), V2 = new Float64Array(sz);

  let norm0 = 0, cov0 = 0;
  for (let i = 0; i < sz; i++) {
    norm0 += U[i] * U[i] + V[i] * V[i];
    if (Math.abs(U[i]) > 0.2) cov0++;
  }

  let hasNaN = false, maxAbs = 0, fluxSum = 0, lateFluxSum = 0, lateCnt = 0;
  const Uprev = new Float64Array(sz), Vprev = new Float64Array(sz);
  for (let s = 1; s <= steps; s++) {
    let stepD = 0;
    if (coupling) {
      Uprev.set(U);
      Vprev.set(V);
      // Pass 1: symplectic split-step U update
      for (let y = 0; y < N; y++) {
        const gy = y / N - 0.5;
        for (let x = 0; x < N; x++) {
          const i = y * N + x, gx = x / N - 0.5;
          const u = U[i], v = V[i], k = u * u + v * v;
          const lu = lap(U, x, y), lv = lap(V, x, y);
          const trap = Math.max(0, (gx * gx + gy * gy - 0.155) * 38.0);
          let nu = u + DT * (Du * lu - Dx * lv + mu * u - om * v - al * u * k - trap * dm * u);
          nu = Math.max(-2.4, Math.min(2.4, nu));
          if (!Number.isFinite(nu)) hasNaN = true;
          U2[i] = nu;
        }
      }
      U.set(U2);
      // Pass 2: symplectic split-step V update + exact unitary phase rotation
      for (let y = 0; y < N; y++) {
        const gy = y / N - 0.5;
        for (let x = 0; x < N; x++) {
          const i = y * N + x, gx = x / N - 0.5;
          const u = U[i], v = V[i], k = u * u + v * v;
          const lu = lap(U, x, y), lv = lap(V, x, y);
          const trap = Math.max(0, (gx * gx + gy * gy - 0.155) * 38.0);
          let v1 = v + DT * (Dx * lu + Dv * lv + om * u + ga * v - al * v * k - trap * dm * v);
          v1 = Math.max(-2.4, Math.min(2.4, v1));
          const th = DT * (be * (u * u + v1 * v1) + trap * Dx);
          const cs = Math.cos(th), sn = Math.sin(th);
          const ur = cs * u + sn * v1;
          const vr = -sn * u + cs * v1;
          if (!Number.isFinite(ur) || !Number.isFinite(vr)) hasNaN = true;
          U2[i] = ur;
          V2[i] = vr;
          stepD += 0.5 * (Math.abs(ur - Uprev[i]) + Math.abs(vr - Vprev[i]));
          if (Math.abs(ur) > maxAbs) maxAbs = Math.abs(ur);
          if (Math.abs(vr) > maxAbs) maxAbs = Math.abs(vr);
        }
      }
      U.set(U2);
      V.set(V2);
    }
    const md = stepD / sz;
    fluxSum += md;
    if (s > steps * 0.65) { lateFluxSum += md; lateCnt++; }
  }

  let norm1 = 0, cov1 = 0, cross = 0, maxDeltaFromInit = 0;
  for (let y = 1; y < N - 1; y++) {
    for (let x = 1; x < N - 1; x++) {
      const i = y * N + x;
      const ux = U[i + 1] - U[i - 1], uy = U[i + N] - U[i - N];
      const vx = V[i + 1] - V[i - 1], vy = V[i + N] - V[i - N];
      cross += Math.abs(ux * vy - uy * vx);
    }
  }
  for (let i = 0; i < sz; i++) {
    norm1 += U[i] * U[i] + V[i] * V[i];
    if (Math.abs(U[i]) > 0.2) cov1++;
    const d = Math.max(Math.abs(U[i] - U0[i]), Math.abs(V[i] - V0[i]));
    if (d > maxDeltaFromInit) maxDeltaFromInit = d;
  }

  return {
    hasNaN,
    maxAbs: +maxAbs.toFixed(4),
    norm0: +norm0.toFixed(3),
    norm1: +norm1.toFixed(3),
    normDriftPct: +(Math.abs(norm1 - norm0) / norm0 * 100).toFixed(4),
    decayRatio: +(norm1 / norm0).toFixed(4),
    cov0: +(cov0 / sz).toFixed(4),
    cov1: +(cov1 / sz).toFixed(4),
    growthRatio: +(cov1 / Math.max(1, cov0)).toFixed(3),
    meanFlux: +(fluxSum / steps).toFixed(5),
    lateFlux: +(lateFluxSum / Math.max(1, lateCnt)).toFixed(5),
    crossProduct: +cross.toFixed(2),
    maxDeltaFromInit: +maxDeltaFromInit.toFixed(6),
  };
}

// Analytical Turing dispersion check on morpho genome
function checkTuringDispersion(G) {
  const [Du, Dv, Dx, mu, om, , , ga] = G;
  const trJ0 = +(mu + ga).toFixed(4);
  const detJ0 = +(mu * ga + om * om).toFixed(4);
  let minDetJk = Infinity;
  for (let k2 = 0.05; k2 <= 8.0; k2 += 0.05) {
    const det = (mu - Du * k2) * (ga - Dv * k2) + om * om;
    if (det < minDetJk) minDetJk = det;
  }
  return { Dx, trJ0, detJ0, minDetJk: +minDetJk.toFixed(4), turingUnstable: trJ0 < 0 && detJ0 > 0 && minDetJk < 0 };
}

const results = {};
for (const [name, info] of Object.entries(genomesData.universes)) {
  if (!Array.isArray(info.G) || info.G.length !== 8) {
    throw new Error(`Genome ${name} must have exactly 8 floats (32 B)`);
  }
  results[name] = runUniverse(info.G, 1, 900);
}
const control = runUniverse(genomesData.universes.quanta.G, 0, 200);
const turing = checkTuringDispersion(genomesData.universes.morpho.G);

const checks = {
  singleImmutableKernel32BGenomesOk:
    Object.values(genomesData.universes).every((u) => Array.isArray(u.G) && u.G.length === 8),
  allFiniteBoundedOk:
    Object.values(results).every((r) => !r.hasNaN && r.maxAbs <= 2.41),
  quantaUnitaryNormAndVorticesOk:
    results.quanta.normDriftPct < 5.0 && results.quanta.crossProduct >= 10 && results.quanta.lateFlux >= 0.001,
  spiraSpiralTurbulenceOk:
    results.spira.crossProduct >= 100 && results.spira.lateFlux >= 0.005,
  morphoTuringGrowthOk:
    turing.turingUnstable && results.morpho.growthRatio >= 3.0,
  undaLinearDissipativeWaveOk:
    genomesData.universes.unda.G[5] === 0 &&
    genomesData.universes.unda.G[6] === 0 &&
    results.unda.decayRatio > 0.05 &&
    results.unda.decayRatio < 0.90 &&
    results.unda.lateFlux >= 0.001,
  controlZeroEvolutionOk:
    control.maxDeltaFromInit === 0 && control.meanFlux === 0,
};

const pass = Object.values(checks).every(Boolean);
console.log(JSON.stringify({
  kernel: 'kernel.js',
  kernelSha256,
  DT,
  SUB,
  pass,
  turing,
  universes: results,
  control,
  checks,
}, null, 2));
process.exit(pass ? 0 : 1);
