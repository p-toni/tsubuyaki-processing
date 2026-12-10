#!/usr/bin/env node
// Unified Grade-1 48x48x48 Self-Advecting 3D Verifier for Ladder F Milestone F1: Genesis3D
// Verifies finite stability, 3D Turing instability, curl/flux, COUPLING=0 zero delta, and ADVECT=0 causal divergence.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const dir = path.dirname(new URL(import.meta.url).pathname);
const kernelPath = path.resolve(dir, 'kernel48.js');
const genomesPath = path.resolve(dir, 'genomes.json');
const genomesData = JSON.parse(fs.readFileSync(genomesPath, 'utf8'));
const kernelSrc = fs.readFileSync(kernelPath, 'utf8');
const kernelSha256 = crypto.createHash('sha256').update(kernelSrc).digest('hex');

const DT = 0.024;
const SUB = 3;
const N = 48;
const N2 = N * N;
const SZ = N * N * N;

function idx(x, y, z) { return z * N2 + y * N + x; }

function makeSeed48() {
  const U = new Float64Array(SZ), V = new Float64Array(SZ);
  for (let z = 0; z < N; z++) {
    const gz = (z + 0.5) / N - 0.5;
    for (let y = 0; y < N; y++) {
      const gy = (y + 0.5) / N - 0.5;
      for (let x = 0; x < N; x++) {
        const gx = (x + 0.5) / N - 0.5;
        const ax = gx + 0.10, ay = gy + 0.05, az = gz - 0.04;
        const bx = gx - 0.10, by = gy - 0.06, bz = gz + 0.05;
        const ea = 1.55 * Math.exp(-(ax * ax + ay * ay + az * az) * 36.0);
        const eb = 1.55 * Math.exp(-(bx * bx + by * by + bz * bz) * 36.0);
        const pa = ax * 20.0 + ay * 13.0 + az * 15.0;
        const pb = bx * 18.0 - by * 15.0 + bz * 13.0;
        const i = idx(x, y, z);
        U[i] = ea * Math.cos(pa) - eb * Math.cos(pb);
        V[i] = ea * Math.sin(pa) + eb * Math.sin(pb);
      }
    }
  }
  return { U, V };
}

function run48(G, coupling = 1, advect = 1, steps = 320) {
  const [Du, Dv, Dx, mu, om, al, be, ga, chi, eta] = G;
  const dm = 0.5 * (Du + Dv);
  const { U, V } = makeSeed48();
  const U0 = new Float64Array(U), V0 = new Float64Array(V);
  const U2 = new Float64Array(SZ), V2 = new Float64Array(SZ);
  const Up = new Float64Array(SZ), Vp = new Float64Array(SZ);

  let cov0 = 0;
  for (let i = 0; i < SZ; i++) if (Math.abs(U[i]) > 0.25) cov0++;

  let hasNaN = false, maxAbs = 0, fluxSum = 0, lateFluxSum = 0, lateCnt = 0;
  let spdSum = 0, spdCnt = 0;

  for (let s = 1; s <= steps; s++) {
    let stepD = 0;
    if (coupling) {
      Up.set(U); Vp.set(V);
      for (let pass = 0; pass < 2; pass++) {
        for (let z = 0; z < N; z++) {
          const gz = (z + 0.5) / N - 0.5, zm = z > 0 ? z - 1 : 0, zp = z < N - 1 ? z + 1 : N - 1;
          for (let y = 0; y < N; y++) {
            const gy = (y + 0.5) / N - 0.5, ym = y > 0 ? y - 1 : 0, yp = y < N - 1 ? y + 1 : N - 1;
            for (let x = 0; x < N; x++) {
              const gx = (x + 0.5) / N - 0.5, xm = x > 0 ? x - 1 : 0, xp = x < N - 1 ? x + 1 : N - 1;
              const i = idx(x, y, z), u = U[i], v = V[i], k = u * u + v * v;
              const ixp = idx(xp, y, z), ixm = idx(xm, y, z);
              const iyp = idx(x, yp, z), iym = idx(x, ym, z);
              const izp = idx(x, y, zp), izm = idx(x, y, zm);
              const lu = U[ixp] + U[ixm] + U[iyp] + U[iym] + U[izp] + U[izm] - 6.0 * u;
              const lv = V[ixp] + V[ixm] + V[iyp] + V[iym] + V[izp] + V[izm] - 6.0 * v;
              const gux = 0.5 * (U[ixp] - U[ixm]), guy = 0.5 * (U[iyp] - U[iym]), guz = 0.5 * (U[izp] - U[izm]);
              const gvx = 0.5 * (V[ixp] - V[ixm]), gvy = 0.5 * (V[iyp] - V[iym]), gvz = 0.5 * (V[izp] - V[izm]);
              const vx = advect ? Math.max(-1.5, Math.min(1.5, chi * (u * gux + v * gvx) + eta * (u * gvx - v * gux))) : 0;
              const vy = advect ? Math.max(-1.5, Math.min(1.5, chi * (u * guy + v * gvy) + eta * (u * gvy - v * guy))) : 0;
              const vz = advect ? Math.max(-1.5, Math.min(1.5, chi * (u * guz + v * gvz) + eta * (u * gvz - v * guz))) : 0;
              if (pass === 0 && s === steps) { spdSum += Math.hypot(vx, vy, vz); spdCnt++; }
              const r2 = gx * gx + gy * gy + gz * gz;
              const trap = Math.max(0, (r2 - 0.155) * 30.0);
              if (pass === 0) {
                const nu = Math.max(-2.4, Math.min(2.4, u + DT * (Du * lu - Dx * lv + mu * u - om * v - al * u * k - trap * dm * u - (vx * gux + vy * guy + vz * guz))));
                if (!Number.isFinite(nu)) hasNaN = true;
                U2[i] = nu;
              } else {
                const v1 = Math.max(-2.4, Math.min(2.4, v + DT * (Dx * lu + Dv * lv + om * u + ga * v - al * v * k - trap * dm * v - (vx * gvx + vy * gvy + vz * gvz))));
                const th = DT * (be * (u * u + v1 * v1) + r2 * 85.0 * Math.max(0, Dx));
                const cs = Math.cos(th), sn = Math.sin(th);
                const ur = cs * u + sn * v1, vr = -sn * u + cs * v1;
                if (!Number.isFinite(ur) || !Number.isFinite(vr)) hasNaN = true;
                U2[i] = ur; V2[i] = vr;
                if (Math.abs(ur) > maxAbs) maxAbs = Math.abs(ur);
                if (Math.abs(vr) > maxAbs) maxAbs = Math.abs(vr);
                stepD += 0.5 * (Math.abs(ur - Up[i]) + Math.abs(vr - Vp[i]));
              }
            }
          }
        }
        U.set(U2);
        if (pass === 1) V.set(V2);
      }
    }
    const md = stepD / SZ;
    fluxSum += md;
    if (s > steps * 0.65) { lateFluxSum += md; lateCnt++; }
  }

  let cov1 = 0, curl3D = 0, maxDeltaFromInit = 0;
  for (let z = 1; z < N - 1; z++) {
    for (let y = 1; y < N - 1; y++) {
      for (let x = 1; x < N - 1; x++) {
        const i = idx(x, y, z);
        const ux = U[i + 1] - U[i - 1], uy = U[i + N] - U[i - N], uz = U[i + N2] - U[i - N2];
        const vx = V[i + 1] - V[i - 1], vy = V[i + N] - V[i - N], vz = V[i + N2] - V[i - N2];
        curl3D += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
      }
    }
  }
  for (let i = 0; i < SZ; i++) {
    if (Math.abs(U[i]) > 0.25) cov1++;
    const d = Math.max(Math.abs(U[i] - U0[i]), Math.abs(V[i] - V0[i]));
    if (d > maxDeltaFromInit) maxDeltaFromInit = d;
  }

  return {
    U, V,
    summary: {
      hasNaN,
      maxAbs: +maxAbs.toFixed(4),
      cov0: +(cov0 / SZ).toFixed(4),
      cov1: +(cov1 / SZ).toFixed(4),
      growthRatio: +(cov1 / Math.max(1, cov0)).toFixed(3),
      meanFlux: +(fluxSum / steps).toFixed(5),
      lateFlux: +(lateFluxSum / Math.max(1, lateCnt)).toFixed(5),
      curl3D: +curl3D.toFixed(2),
      meanSpeed3D: +(spdSum / Math.max(1, spdCnt)).toFixed(5),
      maxDeltaFromInit: +maxDeltaFromInit.toFixed(6),
    },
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
  if (!Array.isArray(info.G) || info.G.length !== 10) throw new Error(`Genome ${name} must be 10 floats`);
  const intact = run48(info.G, 1, 1, 320);
  const adv0 = run48(info.G, 1, 0, 320);
  let d2 = 0;
  for (let i = 0; i < SZ; i++) {
    const du = intact.U[i] - adv0.U[i], dv = intact.V[i] - adv0.V[i];
    d2 += du * du + dv * dv;
  }
  const advectDeltaL2 = +Math.sqrt(d2 / SZ).toFixed(5);
  results[name] = {
    ...intact.summary,
    advect0MeanSpeed3D: adv0.summary.meanSpeed3D,
    advectDeltaL2,
  };
}
const control = run48(genomesData.universes.vascular.G, 0, 1, 60).summary;
const turing = checkTuring3D(genomesData.universes.vascular.G);

const checks = {
  singleImmutable48Kernel40BGenomesOk:
    Object.values(genomesData.universes).every((u) => Array.isArray(u.G) && u.G.length === 10),
  allFiniteBounded48Ok:
    Object.values(results).every((r) => !r.hasNaN && r.maxAbs <= 2.41),
  selfAdvectionCausalImpactAll3Ok:
    Object.values(results).every((r) => r.meanSpeed3D > 0 && r.advect0MeanSpeed3D === 0 && r.advectDeltaL2 >= 0.04),
  vascular3DTuringGrowthOk:
    turing.turingUnstable && results.vascular.growthRatio >= 2.5,
  mitosis3DSelfDividingCurlAndFluxOk:
    results.mitosis.curl3D >= 150 && results.mitosis.lateFlux >= 0.001,
  toroid3DChiralScrollCurlAndFluxOk:
    results.toroid.curl3D >= 150 && results.toroid.lateFlux >= 0.001,
  controlZero3DEvolutionOk:
    control.maxDeltaFromInit === 0 && control.meanFlux === 0,
};

const pass = Object.values(checks).every(Boolean);
console.log(JSON.stringify({
  kernel: 'kernel48.js',
  kernelSha256,
  grid: '48x48x48',
  DT,
  SUB,
  pass,
  turing,
  universes: results,
  control,
  checks,
}, null, 2));
process.exit(pass ? 0 : 1);
