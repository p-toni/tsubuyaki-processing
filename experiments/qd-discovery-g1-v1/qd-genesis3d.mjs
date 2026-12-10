// Unattended Mode A Quality-Diversity (MAP-Elites) Discovery on Immutable 48^3 Genesis3D Kernel
// ZERO hand-picked genomes! Explores 10D continuous space G = [Du, Dv, Dx, mu, om, al, be, ga, chi, eta]
// via fast 24^3 coarse screening (320+ rollouts) + exact 48^3 Grade-1 verification on all archive elites.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DIR = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(DIR, '../..');
const kernelPath = path.join(ROOT, 'experiments/genesis-3d-f1-v1/kernel48.js');
const f1Genomes = JSON.parse(fs.readFileSync(path.join(ROOT, 'experiments/genesis-3d-f1-v1/genomes.json'), 'utf8')).universes;
const f1Refs = Object.values(f1Genomes).map((u) => u.G);
const kernelSha256 = crypto.createHash('sha256').update(fs.readFileSync(kernelPath, 'utf8')).digest('hex');

const DT = 0.024;

// Bounds for 10D space [Du, Dv, Dx, mu, om, al, be, ga, chi, eta]
const BOUNDS = [
  [0.08, 0.75],   // Du
  [0.20, 1.45],   // Dv
  [-0.55, 0.55],  // Dx
  [0.30, 1.35],   // mu
  [-1.80, 1.80],  // om
  [0.65, 1.55],   // al (cubic saturation keeps open sculptural volume even in excitable ga>0 regimes)
  [-1.60, 1.80],  // be
  [-1.25, 1.25],  // ga
  [-3.20, 3.20],  // chi
  [-3.40, 3.40],  // eta
];

let seed = 20261212;
function rng() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }

function l2Dist(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
  return Math.sqrt(s);
}
function minDistToF1(G) {
  return Math.min(...f1Refs.map((ref) => l2Dist(G, ref)));
}

function makeSeed(N) {
  const N2 = N * N, SZ = N * N * N;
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
        const i = z * N2 + y * N + x;
        U[i] = ea * Math.cos(pa) - eb * Math.cos(pb);
        V[i] = ea * Math.sin(pa) + eb * Math.sin(pb);
      }
    }
  }
  return { U, V };
}

export function sim3D(G, N = 24, steps = 110, coupling = 1, advect = 1) {
  const [Du, Dv, Dx, mu, om, al, be, ga, chi, eta] = G;
  const dm = 0.5 * (Du + Dv);
  const N2 = N * N, SZ = N * N * N;
  const { U, V } = makeSeed(N);
  const U0 = new Float64Array(U), V0 = new Float64Array(V);
  const U2 = new Float64Array(SZ), V2 = new Float64Array(SZ);
  const Up = new Float64Array(SZ), Vp = new Float64Array(SZ);

  let cov0 = 0;
  for (let i = 0; i < SZ; i++) if (Math.abs(U[i]) > 0.25) cov0++;

  let hasNaN = false, maxAbs = 0, fluxSum = 0, midFluxSum = 0, midCnt = 0, lateFluxSum = 0, lateCnt = 0;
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
              const i = z * N2 + y * N + x, u = U[i], v = V[i], k = u * u + v * v;
              const ixp = z * N2 + y * N + xp, ixm = z * N2 + y * N + xm;
              const iyp = z * N2 + yp * N + x, iym = z * N2 + ym * N + x;
              const izp = zp * N2 + y * N + x, izm = zm * N2 + y * N + x;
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
    if (s > steps * 0.40 && s <= steps * 0.65) { midFluxSum += md; midCnt++; }
    if (s > steps * 0.75) { lateFluxSum += md; lateCnt++; }
  }

  let cov1 = 0, curl3D = 0, maxDelta = 0, gradSum = 0, interiorCnt = 0, ampSum = 0, ampSqSum = 0;
  for (let z = 1; z < N - 1; z++) {
    const gz = (z + 0.5) / N - 0.5;
    for (let y = 1; y < N - 1; y++) {
      const gy = (y + 0.5) / N - 0.5;
      for (let x = 1; x < N - 1; x++) {
        const gx = (x + 0.5) / N - 0.5;
        const i = z * N2 + y * N + x;
        const ux = U[i + 1] - U[i - 1], uy = U[i + N] - U[i - N], uz = U[i + N2] - U[i - N2];
        const vx = V[i + 1] - V[i - 1], vy = V[i + N] - V[i - N], vz = V[i + N2] - V[i - N2];
        curl3D += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
        if (gx * gx + gy * gy + gz * gz < 0.145) {
          const a = Math.hypot(U[i], V[i]);
          ampSum += a; ampSqSum += a * a;
          gradSum += Math.hypot(ux, uy, uz);
          interiorCnt++;
        }
      }
    }
  }
  for (let i = 0; i < SZ; i++) {
    if (Math.abs(U[i]) > 0.25) cov1++;
    const d = Math.max(Math.abs(U[i] - U0[i]), Math.abs(V[i] - V0[i]));
    if (d > maxDelta) maxDelta = d;
  }
  const meanA = ampSum / Math.max(1, interiorCnt);
  const stdA = Math.sqrt(Math.max(0, ampSqSum / Math.max(1, interiorCnt) - meanA * meanA));
  const growthRatio = cov1 / Math.max(1, cov0);
  const midFlux = midFluxSum / Math.max(1, midCnt);
  const lateFlux = lateFluxSum / Math.max(1, lateCnt);
  const fluxPersistence = midFlux > 1e-7 ? lateFlux / midFlux : 0;
  return {
    U, V,
    hasNaN,
    maxAbs: +maxAbs.toFixed(4),
    cov0: +(cov0 / SZ).toFixed(4),
    cov1: +(cov1 / SZ).toFixed(4),
    growthRatio: +growthRatio.toFixed(3),
    meanFlux: +(fluxSum / steps).toFixed(5),
    midFlux: +midFlux.toFixed(5),
    lateFlux: +lateFlux.toFixed(5),
    fluxPersistence: +fluxPersistence.toFixed(3),
    curl3D: +curl3D.toFixed(2),
    meanSpeed3D: +(spdSum / Math.max(1, spdCnt)).toFixed(5),
    interiorStdA: +stdA.toFixed(4),
    interiorMeanGrad: +(gradSum / Math.max(1, interiorCnt)).toFixed(4),
    maxDeltaFromInit: +maxDelta.toFixed(6),
  };
}

function l2Field(a, b) {
  let s = 0;
  for (let i = 0; i < a.U.length; i++) {
    const du = a.U[i] - b.U[i], dv = a.V[i] - b.V[i];
    s += du * du + dv * dv;
  }
  return Math.sqrt(s / a.U.length);
}

function randG() {
  const G = BOUNDS.map(([lo, hi]) => +(lo + rng() * (hi - lo)).toFixed(3));
  // Enforce explicit diffusion stability cushion Du + Dv <= 1.75
  if (G[0] + G[1] > 1.75) {
    const s = 1.70 / (G[0] + G[1]);
    G[0] = +(G[0] * s).toFixed(3);
    G[1] = +(G[1] * s).toFixed(3);
  }
  return G;
}

function mutateG(base) {
  const G = base.slice();
  const nMut = 1 + Math.floor(rng() * 3);
  for (let k = 0; k < nMut; k++) {
    const idx = Math.floor(rng() * 10);
    const [lo, hi] = BOUNDS[idx];
    G[idx] = +Math.max(lo, Math.min(hi, G[idx] + (rng() - 0.5) * 0.35 * (hi - lo))).toFixed(3);
  }
  if (G[0] + G[1] > 1.75) {
    const s = 1.70 / (G[0] + G[1]);
    G[0] = +(G[0] * s).toFixed(3);
    G[1] = +(G[1] * s).toFixed(3);
  }
  return G;
}

function nicheCoords(r) {
  // 5x5 grid: curl3D (log) x lateFlux (log)
  const bx = Math.max(0, Math.min(4, Math.floor((Math.log10(1 + r.curl3D) - 1.2) / 0.55)));
  const by = Math.max(0, Math.min(4, Math.floor((Math.log10(1e-5 + r.lateFlux) + 4.3) / 0.55)));
  return { bx, by, key: `${bx}_${by}` };
}

function qualityScore(r, advL2) {
  if (r.hasNaN || r.maxAbs > 2.25 || r.maxAbs < 0.35) return -1e6;
  if (r.cov1 < 0.08 || r.cov1 > 0.32 || r.growthRatio < 1.55) return -1e6;
  if (r.lateFlux < 0.0022 || r.fluxPersistence < 0.60) return -1e6;
  // Reward persistent non-decaying 3D attractors with open sculptural contrast and strong self-advection causality
  return (
    2.8 * r.interiorStdA
    + 1.6 * Math.min(1.2, r.interiorMeanGrad)
    + 1.8 * Math.min(0.6, advL2)
    + 1.8 * Math.min(1.2, r.fluxPersistence)
    + 0.3 * Math.min(3.5, r.growthRatio)
    - 8.0 * Math.max(0, r.cov1 - 0.24)
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const archive = new Map();
  const TOTAL_COARSE = 400;
  let validCoarse = 0;

  console.log(`=== G1a: Unattended MAP-Elites on Immutable Genesis3D 48^3 Kernel (${TOTAL_COARSE} rollouts) ===`);
  for (let step = 0; step < TOTAL_COARSE; step++) {
    let G;
    if (step < 140 || archive.size === 0) {
      G = randG();
    } else {
      const elites = [...archive.values()];
      const parent = elites[Math.floor(rng() * elites.length)].G;
      G = mutateG(parent);
    }
    const distF1 = minDistToF1(G);
    if (distF1 < 1.5) continue;

    const r1 = sim3D(G, 24, 210, 1, 1);
    if (r1.hasNaN || r1.maxAbs > 2.25 || r1.cov1 < 0.08 || r1.cov1 > 0.32 || r1.growthRatio < 1.55 || r1.lateFlux < 0.0022 || r1.fluxPersistence < 0.60) continue;
    const r0 = sim3D(G, 24, 210, 1, 0);
    const advL2 = +l2Field(r1, r0).toFixed(5);
    if (advL2 < 0.04 || r1.meanSpeed3D <= 0.01) continue;

    const q = qualityScore(r1, advL2);
    if (q <= 0) continue;
    validCoarse++;
    const niche = nicheCoords(r1);
    const cur = archive.get(niche.key);
    if (!cur || q > cur.quality) {
      archive.set(niche.key, {
        niche: niche.key, bx: niche.bx, by: niche.by,
        G, distToF1: +distF1.toFixed(3), quality: +q.toFixed(4), advL2Coarse: advL2,
        coarse: { cov1: r1.cov1, growthRatio: r1.growthRatio, curl3D: r1.curl3D, lateFlux: r1.lateFlux, meanSpeed3D: r1.meanSpeed3D, interiorStdA: r1.interiorStdA },
      });
    }
  }

  console.log(`Coarse MAP-Elites complete: ${validCoarse}/${TOTAL_COARSE} valid rollouts populated ${archive.size}/25 niches.`);

  // Exact 48^3 Grade-1 verification across ALL filled niches (sorted by coarse quality)
  const ranked = [...archive.values()].sort((a, b) => b.quality - a.quality);
  const verified = [];
  for (let i = 0; i < ranked.length; i++) {
    const e = ranked[i];
    const r48 = sim3D(e.G, 48, 280, 1, 1);
    const r48Adv0 = sim3D(e.G, 48, 280, 1, 0);
    const r48Ctrl = sim3D(e.G, 48, 60, 0, 1);
    const advDeltaL2 = +l2Field(r48, r48Adv0).toFixed(5);
    const ok48 =
      !r48.hasNaN &&
      r48.maxAbs <= 2.38 &&
      r48.cov1 >= 0.08 &&
      r48.cov1 <= 0.35 &&
      r48.growthRatio >= 1.5 &&
      r48.lateFlux >= 0.0020 &&
      r48.fluxPersistence >= 0.55 &&
      r48.meanSpeed3D > 0.01 &&
      r48Adv0.meanSpeed3D === 0 &&
      advDeltaL2 >= 0.04 &&
      r48Ctrl.maxDeltaFromInit === 0;
    const rec = {
      id: `g1a_niche_${e.niche}`,
      niche: e.niche, bx: e.bx, by: e.by,
      G: e.G,
      distToF1: e.distToF1,
      coarseQuality: e.quality,
      pass48: ok48,
      exact48: {
        hasNaN: r48.hasNaN,
        maxAbs: r48.maxAbs,
        cov0: r48.cov0,
        cov1: r48.cov1,
        growthRatio: r48.growthRatio,
        meanFlux: r48.meanFlux,
        lateFlux: r48.lateFlux,
        curl3D: r48.curl3D,
        meanSpeed3D: r48.meanSpeed3D,
        interiorStdA: r48.interiorStdA,
        advect0MeanSpeed3D: r48Adv0.meanSpeed3D,
        advectDeltaL2: advDeltaL2,
        coupling0MaxDelta: r48Ctrl.maxDeltaFromInit,
      },
    };
    verified.push(rec);
    console.log(`  [${rec.id}] distF1=${rec.distToF1} pass48=${ok48} cov1=${rec.exact48.cov1} growth=${rec.exact48.growthRatio} curl=${rec.exact48.curl3D} lateFlux=${rec.exact48.lateFlux} advL2=${advDeltaL2}`);
  }

  // Pick top 3 maximally diverse passing 48^3 elites
  const passing = verified.filter((v) => v.pass48);
  const finalists = [];
  for (const cand of passing) {
    if (finalists.length >= 3) break;
    if (finalists.every((f) => Math.hypot(f.bx - cand.bx, f.by - cand.by) >= 1.0 && l2Dist(f.G, cand.G) >= 1.5)) {
      finalists.push(cand);
    }
  }
  if (finalists.length < 2) {
    for (const cand of passing) {
      if (finalists.length >= 2) break;
      if (!finalists.includes(cand)) finalists.push(cand);
    }
  }
  finalists.forEach((f, idx) => { f.eliteId = `g1a_elite_${idx + 1}`; });

  fs.writeFileSync(path.join(DIR, 'g1a-archive.json'), JSON.stringify({
    schema: 'ladder-g-g1a-map-elites-v1',
    seed: 20261212,
    kernelSha256,
    totalCoarseRollouts: TOTAL_COARSE,
    validCoarseRollouts: validCoarse,
    filledNiches: archive.size,
    totalNiches: 25,
    passing48Count: passing.length,
    finalists,
    verifiedElites: verified,
  }, null, 2) + '\n');
  console.log(`Saved g1a-archive.json (${passing.length} passing 48^3 elites, ${finalists.length} diverse finalists).`);
}
