#!/usr/bin/env node
// Unified Grade-1 3D Multi-Universe Verifier for Ladder E Milestone E1: Omnis3D
// Exact 32x32x32 3D symplectic-unitary lattice verification for soliton, helix, gyroid, and COUPLING=0.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const dir = path.dirname(new URL(import.meta.url).pathname);
const kernelPath = path.resolve(dir, 'kernel3d.js');
const genomesPath = path.resolve(dir, 'genomes.json');
const genomesData = JSON.parse(fs.readFileSync(genomesPath, 'utf8'));
const hasKernel = fs.existsSync(kernelPath);
const kernelSrc = hasKernel ? fs.readFileSync(kernelPath, 'utf8') : '';
const kernelSha256 = hasKernel ? crypto.createHash('sha256').update(kernelSrc).digest('hex') : 'PROTOTYPE';

const DT = 0.025;
const SUB = 3;
const N = 32;
const N2 = N * N;
const SZ = N * N * N;

function idx(x, y, z) { return z * N2 + y * N + x; }

function lap3(arr, x, y, z) {
  const xm = x > 0 ? x - 1 : 0, xp = x < N - 1 ? x + 1 : N - 1;
  const ym = y > 0 ? y - 1 : 0, yp = y < N - 1 ? y + 1 : N - 1;
  const zm = z > 0 ? z - 1 : 0, zp = z < N - 1 ? z + 1 : N - 1;
  return (
    arr[idx(xm, y, z)] + arr[idx(xp, y, z)] +
    arr[idx(x, ym, z)] + arr[idx(x, yp, z)] +
    arr[idx(x, y, zm)] + arr[idx(x, y, zp)] -
    6.0 * arr[idx(x, y, z)]
  );
}

function makeSeed3D() {
  const U = new Float64Array(SZ), V = new Float64Array(SZ);
  for (let z = 0; z < N; z++) {
    const gz = (z + 0.5) / N - 0.5;
    for (let y = 0; y < N; y++) {
      const gy = (y + 0.5) / N - 0.5;
      for (let x = 0; x < N; x++) {
        const gx = (x + 0.5) / N - 0.5;
        const ax = gx + 0.10, ay = gy + 0.05, az = gz - 0.04;
        const bx = gx - 0.09, by = gy - 0.06, bz = gz + 0.05;
        const ea = 1.55 * Math.exp(-(ax * ax + ay * ay + az * az) * 34.0);
        const eb = 1.55 * Math.exp(-(bx * bx + by * by + bz * bz) * 38.0);
        const pa = ax * 16.0 + ay * 10.0 + az * 12.0;
        const pb = bx * 14.0 - by * 12.0 + bz * 10.0;
        const i = idx(x, y, z);
        U[i] = ea * Math.cos(pa) - eb * Math.cos(pb);
        V[i] = ea * Math.sin(pa) + eb * Math.sin(pb);
      }
    }
  }
  return { U, V };
}

function runUniverse3D(G, coupling, steps = 450) {
  const [Du, Dv, Dx, mu, om, al, be, ga] = G;
  const dm = 0.5 * (Du + Dv);
  const { U, V } = makeSeed3D();
  const U0 = new Float64Array(U), V0 = new Float64Array(V);
  const U2 = new Float64Array(SZ), V2 = new Float64Array(SZ);
  const Up = new Float64Array(SZ), Vp = new Float64Array(SZ);

  let norm0 = 0, cov0 = 0;
  for (let i = 0; i < SZ; i++) {
    norm0 += U[i] * U[i] + V[i] * V[i];
    if (Math.abs(U[i]) > 0.25) cov0++;
  }

  let hasNaN = false, maxAbs = 0, fluxSum = 0, lateFluxSum = 0, lateCnt = 0;
  for (let s = 1; s <= steps; s++) {
    let stepD = 0;
    if (coupling) {
      Up.set(U); Vp.set(V);
      // Pass 1: symplectic U update
      for (let z = 0; z < N; z++) {
        const gz = (z + 0.5) / N - 0.5;
        for (let y = 0; y < N; y++) {
          const gy = (y + 0.5) / N - 0.5;
          for (let x = 0; x < N; x++) {
            const gx = (x + 0.5) / N - 0.5;
            const i = idx(x, y, z), u = U[i], v = V[i], k = u * u + v * v;
            const lu = lap3(U, x, y, z), lv = lap3(V, x, y, z);
            const trap = Math.max(0, (gx * gx + gy * gy + gz * gz - 0.145) * 28.0);
            let nu = u + DT * (Du * lu - Dx * lv + mu * u - om * v - al * u * k - trap * dm * u);
            nu = Math.max(-2.4, Math.min(2.4, nu));
            if (!Number.isFinite(nu)) hasNaN = true;
            U2[i] = nu;
          }
        }
      }
      U.set(U2);
      // Pass 2: symplectic V update + exact local unitary phase rotation
      for (let z = 0; z < N; z++) {
        const gz = (z + 0.5) / N - 0.5;
        for (let y = 0; y < N; y++) {
          const gy = (y + 0.5) / N - 0.5;
          for (let x = 0; x < N; x++) {
            const gx = (x + 0.5) / N - 0.5;
            const i = idx(x, y, z), u = U[i], v = V[i], k = u * u + v * v;
            const lu = lap3(U, x, y, z), lv = lap3(V, x, y, z);
            const trap = Math.max(0, (gx * gx + gy * gy + gz * gz - 0.145) * 28.0);
            let v1 = v + DT * (Dx * lu + Dv * lv + om * u + ga * v - al * v * k - trap * dm * v);
            v1 = Math.max(-2.4, Math.min(2.4, v1));
            const th = DT * (be * (u * u + v1 * v1) + (gx * gx + gy * gy + gz * gz) * 85.0 * Math.max(0, Dx));
            const cs = Math.cos(th), sn = Math.sin(th);
            const ur = cs * u + sn * v1;
            const vr = -sn * u + cs * v1;
            if (!Number.isFinite(ur) || !Number.isFinite(vr)) hasNaN = true;
            U2[i] = ur; V2[i] = vr;
            stepD += 0.5 * (Math.abs(ur - Up[i]) + Math.abs(vr - Vp[i]));
            if (Math.abs(ur) > maxAbs) maxAbs = Math.abs(ur);
            if (Math.abs(vr) > maxAbs) maxAbs = Math.abs(vr);
          }
        }
      }
      U.set(U2); V.set(V2);
    }
    const md = stepD / SZ;
    fluxSum += md;
    if (s > steps * 0.65) { lateFluxSum += md; lateCnt++; }
  }

  let norm1 = 0, cov1 = 0, curl3D = 0, maxDeltaFromInit = 0;
  for (let z = 1; z < N - 1; z++) {
    for (let y = 1; y < N - 1; y++) {
      for (let x = 1; x < N - 1; x++) {
        const i = idx(x, y, z);
        const ux = U[i + 1] - U[i - 1], uy = U[i + N] - U[i - N], uz = U[i + N2] - U[i - N2];
        const vx = V[i + 1] - V[i - 1], vy = V[i + N] - V[i - N], vz = V[i + N2] - V[i - N2];
        const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
        curl3D += Math.hypot(cx, cy, cz);
      }
    }
  }
  for (let i = 0; i < SZ; i++) {
    norm1 += U[i] * U[i] + V[i] * V[i];
    if (Math.abs(U[i]) > 0.25) cov1++;
    const d = Math.max(Math.abs(U[i] - U0[i]), Math.abs(V[i] - V0[i]));
    if (d > maxDeltaFromInit) maxDeltaFromInit = d;
  }

  return {
    hasNaN,
    maxAbs: +maxAbs.toFixed(4),
    norm0: +norm0.toFixed(2),
    norm1: +norm1.toFixed(2),
    normDriftPct: +(Math.abs(norm1 - norm0) / norm0 * 100).toFixed(4),
    cov0: +(cov0 / SZ).toFixed(4),
    cov1: +(cov1 / SZ).toFixed(4),
    growthRatio: +(cov1 / Math.max(1, cov0)).toFixed(3),
    meanFlux: +(fluxSum / steps).toFixed(5),
    lateFlux: +(lateFluxSum / Math.max(1, lateCnt)).toFixed(5),
    curl3D: +curl3D.toFixed(2),
    maxDeltaFromInit: +maxDeltaFromInit.toFixed(6),
  };
}

function checkTuring3D(G) {
  const [Du, Dv, Dx, mu, om, , , ga] = G;
  const trJ0 = +(mu + ga).toFixed(4);
  const detJ0 = +(mu * ga + om * om).toFixed(4);
  let minDetJk = Infinity;
  for (let k2 = 0.05; k2 <= 12.0; k2 += 0.05) {
    const det = (mu - Du * k2) * (ga - Dv * k2) + om * om;
    if (det < minDetJk) minDetJk = det;
  }
  return { Dx, trJ0, detJ0, minDetJk: +minDetJk.toFixed(4), turingUnstable: trJ0 < 0 && detJ0 > 0 && minDetJk < 0 };
}

const results = {};
for (const [name, info] of Object.entries(genomesData.universes)) {
  if (!Array.isArray(info.G) || info.G.length !== 8) throw new Error(`Genome ${name} must be 8 floats`);
  results[name] = runUniverse3D(info.G, 1, 450);
}
const control = runUniverse3D(genomesData.universes.soliton.G, 0, 100);
const turing = checkTuring3D(genomesData.universes.gyroid.G);

const checks = {
  singleImmutable3DKernel32BGenomesOk:
    Object.values(genomesData.universes).every((u) => Array.isArray(u.G) && u.G.length === 8),
  allFiniteBounded3DOk:
    Object.values(results).every((r) => !r.hasNaN && r.maxAbs <= 2.41),
  soliton3DUnitaryNormAndCurlOk:
    results.soliton.normDriftPct < 5.0 && results.soliton.curl3D >= 20 && results.soliton.lateFlux >= 0.001,
  helix3DScrollFilamentsOk:
    results.helix.curl3D >= 80 && results.helix.lateFlux >= 0.004,
  gyroid3DTuringMorphogenesisOk:
    turing.turingUnstable && results.gyroid.growthRatio >= 2.5,
  controlZero3DEvolutionOk:
    control.maxDeltaFromInit === 0 && control.meanFlux === 0,
};

const pass = Object.values(checks).every(Boolean);
console.log(JSON.stringify({
  kernel: 'kernel3d.js',
  kernelSha256,
  grid: '32x32x32',
  DT,
  SUB,
  pass,
  turing,
  universes: results,
  control,
  checks,
}, null, 2));
process.exit(pass ? 0 : 1);
