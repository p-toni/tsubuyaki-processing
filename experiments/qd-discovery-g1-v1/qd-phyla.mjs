#!/usr/bin/env node
// Unattended Mode A Pure-Physics Biomechanical MAP-Elites Discovery on Phyla (Evolvable OMEGA)
// ZERO hand-authored ORGANS coordinate table! ZERO VLM in the loop!
// Evolves 96-byte (12-node bilateral) genomes from 100% random bytes across a 4x4 niche grid:
//   axis 1: morphological aspect ratio H/W (low-slung sleek crawler vs tall upright hopper/strider)
//   axis 2: ballistic hopLift (skimming runner vs soaring high-jumper)
// with node-0 phase byte PH[0] encoding evolvable gait cadence OMEGA = 3.5 + PH[0] * 0.9 in [3.50, 9.15] rad/s!
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DIR = path.dirname(new URL(import.meta.url).pathname);
const enginePath = path.join(DIR, 'engine-qd.js');
const engineSha256 = crypto.createHash('sha256').update(fs.readFileSync(enginePath, 'utf8')).digest('hex');

const PI = Math.PI;
const DT = 1 / 720;
const SUB = 12;
const GRAV = 540;
const DAMP = 0.9993;
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const wp = (a) => (((a + PI) % (2 * PI)) + 2 * PI) % (2 * PI) - PI;

export function decodeGenomeQD(G) {
  const M = Math.min(20, (G.length / 8) | 0);
  const nodes = [];
  for (let i = 0; i < M; i++) {
    const o = i * 8;
    const p = i ? G[o] % i : 0;
    const ang0 = (G[o + 1] / 255 - 0.5) * 2 * PI;
    const len = (G[o + 2] / 255) * 34 + 5;
    const r = (G[o + 3] / 255) * 17 + 3.2;
    const amp = (G[o + 4] / 255 - 0.5) * 2.2;
    const ph = (G[o + 5] / 255) * 2 * PI;
    const zLat = (G[o + 6] / 255) * 16;
    const mat = G[o + 7] / 255;
    nodes.push({ p, ang0, len, r, amp, ph, zLat, mat, m: Math.max(0.08, (r / 13) ** 2) });
  }
  const omega = 3.5 + nodes[0].ph * 0.9;
  return { nodes, omega };
}

export function initStateQD(nodes) {
  const M = nodes.length;
  const x = new Float64Array(M), y = new Float64Array(M);
  const vx = new Float64Array(M), vy = new Float64Array(M);
  const wa = new Float64Array(M);
  let minY = Infinity;
  for (let i = 0; i < M; i++) {
    const n = nodes[i];
    if (i) {
      const base = n.p === 0 ? (i === 1 ? 0 : wa[1] - nodes[1].ang0) : wa[n.p];
      wa[i] = base + n.ang0;
      x[i] = x[n.p] + Math.cos(wa[i]) * n.len;
      y[i] = y[n.p] + Math.sin(wa[i]) * n.len;
    }
    if (y[i] - n.r < minY) minY = y[i] - n.r;
  }
  for (let i = 0; i < M; i++) y[i] -= minY;
  return { x, y, vx, vy, t: 0 };
}

export function morphStatsQD(G) {
  const { nodes, omega } = decodeGenomeQD(G);
  const st = initStateQD(nodes);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, maxZ = 0;
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (st.x[i] - n.r < minX) minX = st.x[i] - n.r;
    if (st.x[i] + n.r > maxX) maxX = st.x[i] + n.r;
    if (st.y[i] - n.r < minY) minY = st.y[i] - n.r;
    if (st.y[i] + n.r > maxY) maxY = st.y[i] + n.r;
    if (n.zLat > maxZ) maxZ = n.zLat;
  }
  const width = maxX - minX, height = maxY - minY;
  return {
    omega: +omega.toFixed(3),
    width: +width.toFixed(2),
    height: +height.toFixed(2),
    aspectHOverW: +(height / Math.max(1e-6, width)).toFixed(3),
    maxZLat: +maxZ.toFixed(2),
  };
}

export function rolloutQD(G, frames = 720, impulse = 1, friction = 1) {
  const { nodes, omega } = decodeGenomeQD(G);
  const st = initStateQD(nodes);
  const M = nodes.length;
  const fx = new Float64Array(M), fy = new Float64Array(M);
  let totM = 0, cmX0 = 0, cmY0 = 0;
  for (let i = 0; i < M; i++) {
    totM += nodes[i].m;
    cmX0 += nodes[i].m * st.x[i];
    cmY0 += nodes[i].m * st.y[i];
  }
  cmX0 /= totM; cmY0 /= totM;

  let airFrames = 0, lateAirFrames = 0, wasAir = false, hops = 0, lateHops = 0;
  let maxCmY = 0, hasNaN = false, maxTilt = 0, maxFootClear = 0;
  let cmXMid = cmX0, ampSqSum = 0;
  const halfF = Math.floor(frames / 2);
  for (let i = 2; i < M; i++) ampSqSum += nodes[i].amp * nodes[i].amp;
  const spineAng0 = M > 1 ? Math.atan2(st.y[1] - st.y[0], st.x[1] - st.x[0]) : 0;

  for (let f = 0; f < frames; f++) {
    let gN = 0;
    for (let sub = 0; sub < SUB; sub++) {
      st.t += DT;
      fx.fill(0); fy.fill(0);
      for (let i = 0; i < M; i++) fy[i] -= GRAV * nodes[i].m;
      for (let i = 1; i < M; i++) {
        const n = nodes[i], p = n.p;
        const dx = st.x[i] - st.x[p], dy = st.y[i] - st.y[p], d = Math.hypot(dx, dy) + 1e-9;
        const ux = dx / d, uy = dy / d;
        const fL = Math.min(n.m, nodes[p].m) * (15e3 * (d - n.len) + 170 * ((st.vx[i] - st.vx[p]) * ux + (st.vy[i] - st.vy[p]) * uy));
        fx[i] -= fL * ux; fy[i] -= fL * uy;
        fx[p] += fL * ux; fy[p] += fL * uy;
      }
      const phT = omega * st.t;
      for (let i = 2; i < M; i++) {
        const n = nodes[i], p = n.p, gp = p ? nodes[p].p : 1, sg = p ? 1 : -1;
        const ax = sg * (st.x[p] - st.x[gp]), ay = sg * (st.y[p] - st.y[gp]);
        const bx = st.x[i] - st.x[p], by = st.y[i] - st.y[p];
        const la2 = ax * ax + ay * ay + 1e-9, lb2 = bx * bx + by * by + 1e-9;
        const er = wp(Math.atan2(by, bx) - Math.atan2(ay, ax) - ((p ? n.ang0 : n.ang0 - nodes[1].ang0) + impulse * n.amp * Math.sin(phT + n.ph)));
        const de = (bx * (st.vy[i] - st.vy[p]) - by * (st.vx[i] - st.vx[p])) / lb2 - sg * (ax * (st.vy[p] - st.vy[gp]) - ay * (st.vx[p] - st.vx[gp])) / la2;
        const k = Math.min(n.m, nodes[p].m, nodes[gp].m) * Math.min(la2, lb2);
        const tau = cl(-8500 * k * er - 110 * k * de, -2e6, 2e6);
        const fbx = -by * tau / lb2, fby = bx * tau / lb2;
        const fgx = -sg * ay * tau / la2, fgy = sg * ax * tau / la2;
        fx[i] += fbx; fy[i] += fby;
        fx[gp] += fgx; fy[gp] += fgy;
        fx[p] -= fbx + fgx; fy[p] -= fby + fgy;
      }
      for (let i = 0; i < M; i++) {
        const r = nodes[i].r;
        if (st.y[i] < r) {
          const N = Math.max(0, nodes[i].m * (12e3 * (r - st.y[i]) - 190 * st.vy[i]));
          fy[i] += N; gN += N;
          if (friction) fx[i] += cl(-125 * nodes[i].m * st.vx[i], -2.2 * N, 2.2 * N);
        }
        const im = DT / nodes[i].m;
        st.vx[i] += fx[i] * im; st.vy[i] += fy[i] * im;
        if (friction) { st.vx[i] *= DAMP; st.vy[i] *= DAMP; }
        st.x[i] += st.vx[i] * DT; st.y[i] += st.vy[i] * DT;
        if (st.y[i] < 0) { st.y[i] = 0; if (st.vy[i] < 0) st.vy[i] = 0; }
      }
    }
    let cmX = 0, cmY = 0, lowY = Infinity;
    for (let i = 0; i < M; i++) {
      if (!Number.isFinite(st.x[i]) || !Number.isFinite(st.y[i])) hasNaN = true;
      cmX += nodes[i].m * st.x[i];
      cmY += nodes[i].m * st.y[i];
      if (st.y[i] - nodes[i].r < lowY) lowY = st.y[i] - nodes[i].r;
    }
    cmX /= totM; cmY /= totM;
    if (f === halfF) cmXMid = cmX;
    if (cmY > maxCmY) maxCmY = cmY;
    if (lowY > maxFootClear) maxFootClear = lowY;
    const isAir = gN === 0;
    if (isAir) { airFrames++; if (f >= halfF) lateAirFrames++; }
    if (isAir && !wasAir) { hops++; if (f >= halfF) lateHops++; }
    wasAir = isAir;
    if (M > 1) {
      const tilt = Math.abs(wp(Math.atan2(st.y[1] - st.y[0], st.x[1] - st.x[0]) - spineAng0));
      if (tilt > maxTilt) maxTilt = tilt;
    }
  }
  let cmX1 = 0;
  for (let i = 0; i < M; i++) cmX1 += nodes[i].m * st.x[i];
  cmX1 /= totM;
  return {
    omega: +omega.toFixed(3),
    hasNaN,
    travelX: +(cmX1 - cmX0).toFixed(4),
    lateTravelX: +(cmX1 - cmXMid).toFixed(4),
    airborneFrac: +(airFrames / frames).toFixed(4),
    lateAirFrac: +(lateAirFrames / Math.max(1, frames - halfF)).toFixed(4),
    hops,
    lateHops,
    cmY0: +cmY0.toFixed(2),
    maxCmY: +maxCmY.toFixed(2),
    hopLift: +(maxCmY - cmY0).toFixed(2),
    maxFootClear: +maxFootClear.toFixed(2),
    maxTilt: +maxTilt.toFixed(3),
    ampSqSum: +ampSqSum.toFixed(2),
  };
}

let seed = 20261213;
function rng() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function randomGenome(M = 12) { return Array.from({ length: M * 8 }, () => Math.floor(rng() * 256)); }

function nicheQD(m, r) {
  // 4x4 grid: aspect H/W [0.40..1.35] x hopLift [12..56 px]
  const bx = cl(Math.floor((m.aspectHOverW - 0.42) / 0.23), 0, 3);
  const by = cl(Math.floor((r.hopLift - 12) / 11), 0, 3);
  return { bx, by, key: `${bx}_${by}` };
}

function fitnessQD(m, r, passive) {
  if (r.hasNaN || r.maxCmY > 340 || passive.hasNaN) return -1e6;
  // Pure Newtonian athleticism + balance + passive stillness (ZERO ORGANS target!)
  return (
    2.6 * r.travelX + 3.4 * r.lateTravelX
    + 650 * Math.min(0.55, r.airborneFrac) + 750 * Math.min(0.55, r.lateAirFrac)
    + 36 * Math.min(18, r.hops) + 42 * Math.min(10, r.lateHops)
    + 32 * Math.min(55, Math.max(0, r.hopLift))
    + 32 * Math.min(45, Math.max(0, r.maxFootClear))
    - 3600 * Math.max(0, r.maxTilt - 0.58)
    - 60 * Math.max(0, Math.abs(passive.travelX) - 6)
    - 1500 * Math.max(0, passive.maxTilt - 0.30)
    - 1000 * (passive.hops > 0 ? 1 : 0)
    - 12 * r.ampSqSum
    - 30 * Math.max(0, m.width - 135)
    - 30 * Math.max(0, m.height - 135)
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const archive = new Map();
  const TOTAL_EVALS = 1800;
  let validEvals = 0;

  console.log(`=== G1b: Unattended Zero-ORGANS Phyla MAP-Elites (${TOTAL_EVALS} rollouts, 96 B, evolvable OMEGA) ===`);
  for (let step = 0; step < TOTAL_EVALS; step++) {
    let G;
    if (step < 320 || archive.size === 0) {
      G = randomGenome(12);
    } else {
      const elites = [...archive.values()];
      const p1 = elites[Math.floor(rng() * elites.length)].G;
      G = p1.slice();
      // Occasional crossover between two archive elites
      if (elites.length >= 2 && rng() < 0.25) {
        const p2 = elites[Math.floor(rng() * elites.length)].G;
        const cut = (1 + Math.floor(rng() * 11)) * 8;
        for (let i = cut; i < G.length; i++) G[i] = p2[i];
      }
      const nMut = 1 + Math.floor(rng() * 5);
      const stepSize = step < 900 ? 78 : step < 1400 ? 34 : 14;
      for (let m = 0; m < nMut; m++) {
        const idx = Math.floor(rng() * G.length);
        G[idx] = cl(G[idx] + Math.round((rng() - 0.5) * stepSize), 0, 255);
      }
    }

    const m = morphStatsQD(G);
    if (m.width < 30 || m.height < 20 || m.width > 165 || m.height > 165) continue;
    const r = rolloutQD(G, 420, 1, 1);
    if (r.hasNaN || r.travelX < 60 || r.hops < 2) continue;
    const passive = rolloutQD(G, 180, 0, 1);
    const f = fitnessQD(m, r, passive);
    if (f <= 0) continue;

    validEvals++;
    const niche = nicheQD(m, r);
    const cur = archive.get(niche.key);
    if (!cur || f > cur.fitness) {
      archive.set(niche.key, {
        niche: niche.key, bx: niche.bx, by: niche.by,
        G, fitness: +f.toFixed(2), morph: m, screen420: r,
      });
    }
  }

  console.log(`MAP-Elites complete: ${validEvals}/${TOTAL_EVALS} valid rollouts populated ${archive.size}/16 niches.`);

  // Full 720-frame Grade-1 verification (intact, IMPULSE=0, FRICTION=0) on top elites
  const ranked = [...archive.values()].sort((a, b) => b.fitness - a.fitness);
  const verified = [];
  for (const e of ranked) {
    const intact = rolloutQD(e.G, 720, 1, 1);
    const imp0 = rolloutQD(e.G, 720, 0, 1);
    const fri0 = rolloutQD(e.G, 720, 1, 0);
    const pass =
      !intact.hasNaN && !imp0.hasNaN && !fri0.hasNaN &&
      Math.abs(fri0.travelX) < 1e-6 &&
      intact.travelX >= 450 &&
      intact.hops >= 8 &&
      intact.airborneFrac >= 0.25 &&
      intact.maxTilt <= 0.65 &&
      imp0.hops === 0 &&
      Math.abs(imp0.travelX) < 15;
    if (!pass) continue;
    verified.push({
      niche: e.niche, bx: e.bx, by: e.by,
      fitness: e.fitness,
      bytes: e.G.length,
      nodes: e.G.length / 8,
      morph: e.morph,
      G: e.G,
      rollout720: { intact, impulse0: imp0, friction0: fri0 },
    });
  }

  // Pick top 3 maximally morphologically diverse verified elites
  const finalists = [];
  for (const v of verified) {
    if (finalists.length === 0) { finalists.push(v); continue; }
    if (finalists.length >= 3) break;
    if (finalists.every((f) => Math.abs(f.morph.aspectHOverW - v.morph.aspectHOverW) >= 0.25 || Math.abs(f.rollout720.intact.hopLift - v.rollout720.intact.hopLift) >= 12)) {
      finalists.push(v);
    }
  }
  finalists.forEach((f, idx) => {
    f.id = `g1b_elite_${idx + 1}`;
    console.log(`  [${f.id}] niche=${f.niche} omega=${f.morph.omega} H/W=${f.morph.aspectHOverW} travelX=${f.rollout720.intact.travelX} hops=${f.rollout720.intact.hops} lift=${f.rollout720.intact.hopLift} tilt=${f.rollout720.intact.maxTilt} fri0=${f.rollout720.friction0.travelX}`);
  });

  fs.writeFileSync(path.join(DIR, 'g1b-archive.json'), JSON.stringify({
    schema: 'ladder-g-g1b-map-elites-v1',
    seed: 20261213,
    engineSha256,
    totalRollouts: TOTAL_EVALS,
    validRollouts: validEvals,
    filledNiches: archive.size,
    totalNiches: 16,
    passingVerifiedElites: verified.length,
    finalists,
  }, null, 2) + '\n');
  console.log(`Saved g1b-archive.json (${verified.length} Grade-1 passing elites, ${finalists.length} diverse finalists).`);
}
