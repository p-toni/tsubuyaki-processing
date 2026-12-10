#!/usr/bin/env node
// Offline Multi-Species Evolutionary Discovery for Ladder F Milestone F2: Phyla
// Discovers THREE distinct byte genomes on ONE identical immutable 720 Hz bilateral tapered-capsule
// 3D Newtonian engine (ZERO hardcoded rabbit or frog anatomy in engine.js!):
//   1. g_open   (64 B,  8 nodes × 8 B): Open-ended 3D locomotion ONLY (ZERO anatomical/pigment target)
//   2. g_rabbit (160 B, 20 nodes × 8 B): Graceful tapered-ear velvet-shaded bounding cottontail rabbit
//   3. g_frog   (160 B, 20 nodes × 8 B): Leaping emerald tree frog (zero ears/tail, wide head, bulging top eyes, Z-folded legs)
import fs from 'node:fs';
import path from 'node:path';

const PI = Math.PI;
const DT = 1 / 720;
const SUB = 12;
const GRAV = 540;
const OMEGA = 5.2;
const DAMP = 0.9993;
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const wp = (a) => (((a + PI) % (2 * PI)) + 2 * PI) % (2 * PI) - PI;

export function decodeGenome(G) {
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
  return nodes;
}

export function initState(nodes) {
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

export function stepPhysics(nodes, st, impulse = 1, friction = 1) {
  const M = nodes.length;
  const { x, y, vx, vy } = st;
  const fx = new Float64Array(M), fy = new Float64Array(M);
  let totalGroundN = 0;

  for (let sub = 0; sub < SUB; sub++) {
    st.t += DT;
    fx.fill(0); fy.fill(0);
    for (let i = 0; i < M; i++) fy[i] -= GRAV * nodes[i].m;

    for (let i = 1; i < M; i++) {
      const n = nodes[i], p = n.p;
      const dx = x[i] - x[p], dy = y[i] - y[p], d = Math.hypot(dx, dy) + 1e-9;
      const ux = dx / d, uy = dy / d;
      const f = Math.min(n.m, nodes[p].m) * (15e3 * (d - n.len) + 170 * ((vx[i] - vx[p]) * ux + (vy[i] - vy[p]) * uy));
      fx[i] -= f * ux; fy[i] -= f * uy;
      fx[p] += f * ux; fy[p] += f * uy;
    }

    const phT = OMEGA * st.t;
    for (let i = 2; i < M; i++) {
      const n = nodes[i], p = n.p, gp = p ? nodes[p].p : 1, sg = p ? 1 : -1;
      const ax = sg * (x[p] - x[gp]), ay = sg * (y[p] - y[gp]);
      const bx = x[i] - x[p], by = y[i] - y[p];
      const la2 = ax * ax + ay * ay + 1e-9, lb2 = bx * bx + by * by + 1e-9;
      const er = wp(Math.atan2(by, bx) - Math.atan2(ay, ax) - ((p ? n.ang0 : n.ang0 - nodes[1].ang0) + impulse * n.amp * Math.sin(phT + n.ph)));
      const de = (bx * (vy[i] - vy[p]) - by * (vx[i] - vx[p])) / lb2 - sg * (ax * (vy[p] - vy[gp]) - ay * (vx[p] - vx[gp])) / la2;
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
      if (y[i] < r) {
        const N = Math.max(0, nodes[i].m * (12e3 * (r - y[i]) - 190 * vy[i]));
        fy[i] += N; totalGroundN += N;
        if (friction) fx[i] += cl(-125 * nodes[i].m * vx[i], -2.2 * N, 2.2 * N);
      }
      const im = DT / nodes[i].m;
      vx[i] += fx[i] * im; vy[i] += fy[i] * im;
      if (friction) { vx[i] *= DAMP; vy[i] *= DAMP; }
      x[i] += vx[i] * DT; y[i] += vy[i] * DT;
      if (y[i] < 0) { y[i] = 0; if (vy[i] < 0) vy[i] = 0; }
    }
  }
  return totalGroundN;
}

export function rollout(G, frames = 720, impulse = 1, friction = 1) {
  const nodes = decodeGenome(G);
  const st = initState(nodes);
  let totM = 0, cmX0 = 0, cmY0 = 0;
  for (let i = 0; i < nodes.length; i++) {
    totM += nodes[i].m;
    cmX0 += nodes[i].m * st.x[i];
    cmY0 += nodes[i].m * st.y[i];
  }
  cmX0 /= totM; cmY0 /= totM;

  let airFrames = 0, lateAirFrames = 0, wasAir = false, hops = 0, lateHops = 0;
  let maxCmY = 0, hasNaN = false, maxTilt = 0, maxFootClear = 0, lateFootClear = 0;
  let cmXMid = cmX0, ampSqSum = 0;
  const halfF = Math.floor(frames / 2);
  for (let i = 2; i < nodes.length; i++) ampSqSum += nodes[i].amp * nodes[i].amp;
  const spineAng0 = nodes.length > 1 ? Math.atan2(st.y[1] - st.y[0], st.x[1] - st.x[0]) : 0;

  for (let f = 0; f < frames; f++) {
    const gN = stepPhysics(nodes, st, impulse, friction);
    let cmX = 0, cmY = 0, lowY = Infinity;
    for (let i = 0; i < nodes.length; i++) {
      if (!Number.isFinite(st.x[i]) || !Number.isFinite(st.y[i])) hasNaN = true;
      cmX += nodes[i].m * st.x[i];
      cmY += nodes[i].m * st.y[i];
      if (st.y[i] - nodes[i].r < lowY) lowY = st.y[i] - nodes[i].r;
    }
    cmX /= totM; cmY /= totM;
    if (f === halfF) cmXMid = cmX;
    if (cmY > maxCmY) maxCmY = cmY;
    if (lowY > maxFootClear) maxFootClear = lowY;
    if (f >= halfF && lowY > lateFootClear) lateFootClear = lowY;
    const isAir = gN === 0;
    if (isAir) { airFrames++; if (f >= halfF) lateAirFrames++; }
    if (isAir && !wasAir) { hops++; if (f >= halfF) lateHops++; }
    wasAir = isAir;
    if (nodes.length > 1) {
      const tilt = Math.abs(wp(Math.atan2(st.y[1] - st.y[0], st.x[1] - st.x[0]) - spineAng0));
      if (tilt > maxTilt) maxTilt = tilt;
    }
  }
  let cmX1 = 0;
  for (let i = 0; i < nodes.length; i++) cmX1 += nodes[i].m * st.x[i];
  cmX1 /= totM;
  return {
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
    lateFootClear: +lateFootClear.toFixed(2),
    maxTilt: +maxTilt.toFixed(3),
    ampSqSum: +ampSqSum.toFixed(2),
  };
}

// =========================================================================
// OFFLINE TARGET ARCHETYPES (NEVER IN engine.js!)
// 5-stop universal biological pigment spectrum:
//   0.01 = obsidian gloss | 0.25 = warm golden-fawn | 0.50 = botanical emerald-jade
//   0.72 = soft rose-blush | 0.98 = snowy warm ivory
// =========================================================================
const RABBIT_ORGANS = [
  [0, 29, 0,   0, 29, 0,    16.5, 0.24], // 0: plump fawn haunch (root)
  [0, 29, 0,   23, 33, 0,   13.8, 0.24], // 1: sleek arched fawn torso
  [23, 33, 0,  34, 45, 0,    9.6, 0.24], // 2: soft tapered neck
  [34, 45, 0,  44, 54, 0,   12.6, 0.24], // 3: round soft fawn head
  [44, 54, 0,  56, 50, 0,    7.0, 0.26], // 4: cute rounded bunny muzzle
  [56, 50, 0,  61, 51, 0,    3.2, 0.01], // 5: tiny glossy dark nose tip!
  [0, 29, 0,  -21, 31, 0,    8.8, 0.98], // 6: fluffy snowy-white cotton tail (ZERO false pink ring!)
  [23, 33, 0,  30, 26, 0,    8.0, 0.98], // 7: snowy-white chest/belly puff
  [0, 29, 0,  -12, 16, 9.5,  9.2, 0.24], // 8: bilateral tapered hind thigh
  [-12, 16, 9.5, -18, 6.2, 10.0, 5.8, 0.24], // 9: tapered hind ankle/hock
  [-18, 6.2, 10.0, 6, 5.2, 9.8,  4.8, 0.98], // 10: sleek snowy-white snowshoe hind foot
  [23, 33, 0,  40, 19, 8.2,  5.6, 0.24], // 11: sleek tapered upper foreleg
  [40, 19, 8.2, 50, 5.2, 8.2, 4.4, 0.98], // 12: delicate snowy-white forepaw
  [44, 54, 0,  31, 71, 8.2,  5.0, 0.24], // 13: graceful tapered outer ear lower (swept back!)
  [31, 71, 8.2, 17, 87, 11.2, 4.0, 0.24], // 14: graceful tapered outer ear upper
  [17, 87, 11.2, 10, 93, 12.2, 3.2, 0.24], // 15: soft tapered ear tip
  [31, 71, 8.2, 38, 64, 9.8,  3.5, 0.72], // 16: rose-blush inner ear lower (locked on 13!)
  [17, 87, 11.2, 28, 76, 12.2, 3.2, 0.72], // 17: rose-blush inner ear upper (locked on 14!)
  [44, 54, 0,  48, 56, 11.2, 3.3, 0.01], // 18: crisp round glossy obsidian eye!
  [44, 54, 0,  49, 49, 5.8,  8.0, 0.26], // 19: soft plump bunny cheek
];

const FROG_ORGANS = [
  [0, 19, 0,   0, 19, 0,    12.0, 0.50], // 0: emerald rump/pelvis (root, ZERO tail!)
  [0, 19, 0,   24, 30, 0,   14.2, 0.50], // 1: iconic 25-deg crouching emerald frog back!
  [24, 30, 0,  44, 37, 0,   13.0, 0.50], // 2: broad seamless emerald frog head (NO neck!)
  [44, 37, 0,  60, 34, 0,    8.2, 0.50], // 3: wide flat emerald frog snout
  [44, 37, 0,  50, 33, 10.5, 7.6, 0.50], // 4: bilateral wide frog jaw/cheeks
  [44, 37, 0,  49, 27, 0,    8.6, 0.98], // 5: creamy snowy-ivory frog throat!
  [24, 30, 0,  26, 20, 0,   10.2, 0.98], // 6: creamy snowy-ivory frog belly!
  [44, 37, 0,  46, 50, 9.6,  6.2, 0.25], // 7: HUGE bilateral golden-amber bulging top eye dome!
  [46, 50, 9.6, 50, 51, 13.6, 4.2, 0.01], // 8: HUGE glossy obsidian frog pupil proud on eye dome!
  [0, 19, 0,   9, 23, 8.2,   9.4, 0.50], // 9: emerald lateral hip/flank
  [0, 19, 0,   17, 25, 13.0, 8.4, 0.50], // 10: HUGE Z-folded frog hind thigh reaching forward-up!
  [17, 25, 13.0, -10, 8, 13.0, 6.0, 0.50], // 11: LONG frog shin folded sharply back!
  [-10, 8, 13.0, 15, 5.2, 13.0, 4.4, 0.50], // 12: LONG forward frog foot/metatarsus!
  [15, 5.2, 13.0, 25, 4.4, 9.5, 3.2, 0.25], // 13: amber splayed tree-frog inner toe!
  [15, 5.2, 13.0, 25, 4.4, 15.6, 3.2, 0.25], // 14: amber splayed tree-frog outer toe!
  [24, 30, 0,  38, 18, 11.2, 5.4, 0.50], // 15: emerald upper foreleg
  [38, 18, 11.2, 48, 5.2, 10.4, 4.3, 0.50], // 16: emerald lower forearm
  [48, 5.2, 10.4, 57, 4.4, 8.2, 3.2, 0.25], // 17: amber front tree-frog toe inner
  [48, 5.2, 10.4, 56, 4.4, 13.6, 3.2, 0.25], // 18: amber front tree-frog toe outer
  [24, 30, 0,  11, 28, 0,   12.0, 0.50], // 19: smooth rounded dorsal frog back
];

let seed = 20261211;
function rng() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function randomGenome(M) { return Array.from({ length: M * 8 }, () => Math.floor(rng() * 256)); }

function evolveOpenHopper() {
  function fitness(G) {
    const r = rollout(G, 540, 1, 1);
    if (r.hasNaN || r.maxCmY > 360) return -1e6;
    const passive = rollout(G, 240, 0, 1);
    if (passive.hasNaN) return -1e6;
    return (
      2.8 * r.travelX + 3.6 * r.lateTravelX
      + 500 * Math.min(0.42, r.airborneFrac) + 400 * Math.min(0.42, r.lateAirFrac)
      + 24 * Math.min(12, r.hops) + 18 * Math.min(45, Math.max(0, r.hopLift))
      - 1800 * Math.max(0, r.maxTilt - 0.85)
      - 30 * Math.max(0, Math.abs(passive.travelX) - 4)
      - 1200 * Math.max(0, passive.maxTilt - 0.22)
      - 800 * (passive.hops > 0 ? 1 : 0)
    );
  }
  let pop = Array.from({ length: 32 }, () => randomGenome(8));
  let best = null, bestF = -Infinity, gen0F = -Infinity;
  for (let gen = 0; gen < 85; gen++) {
    const scored = pop.map((G) => ({ G, f: fitness(G) })).sort((a, b) => b.f - a.f);
    if (gen === 0) gen0F = scored[0].f;
    if (scored[0].f > bestF) { bestF = scored[0].f; best = scored[0].G.slice(); }
    const elites = scored.slice(0, 6).map((s) => s.G);
    for (let i = 0; i < pop.length; i++) {
      const ch = elites[i % elites.length].slice();
      if (i >= elites.length) {
        const nMut = 1 + Math.floor(rng() * 4);
        for (let m = 0; m < nMut; m++) {
          const idx = Math.floor(rng() * ch.length);
          const step = gen < 35 ? 72 : gen < 65 ? 26 : 10;
          ch[idx] = cl(ch[idx] + Math.round((rng() - 0.5) * step), 0, 255);
        }
      }
      pop[i] = ch;
    }
  }
  return { best, gen0F: +gen0F.toFixed(2), finalF: +bestF.toFixed(2), gain: +(bestF - gen0F).toFixed(2) };
}

function evolveSpecies(name, organs, rootY0, activeJoints, gentleJoints, maxTiltCap) {
  console.log(`\n=== Evolving ${name} (160 B from random bytes) ===`);
  let gMorph = randomGenome(20);

  function evalOrgan(G, ni) {
    const nodes = decodeGenome(G).slice(0, ni + 1);
    const st = initState(nodes);
    const yOff = rootY0 - st.y[0];
    const n = nodes[ni], p = n.p, t = organs[ni];
    const px = st.x[p] - st.x[0], py = st.y[p] + yOff, pz = nodes[p].zLat;
    const bx = st.x[ni] - st.x[0], by = st.y[ni] + yOff, bz = n.zLat;
    const dStart = Math.hypot(px - t[0], py - t[1], pz - t[2]);
    const dEnd = Math.hypot(bx - t[3], by - t[4], bz - t[5]);
    const dR = Math.abs(n.r - t[6]);
    const dMat = Math.abs(n.mat - t[7]);
    return -(dStart * 3.8 + dEnd * 2.5 + dR * 2.8 + dMat * 45.0);
  }

  let gen0OrganErr = 0;
  for (let ni = 0; ni < 20; ni++) gen0OrganErr += -evalOrgan(gMorph, ni);

  for (let ni = 0; ni < 20; ni++) {
    let pop = Array.from({ length: 36 }, (_, idx) => {
      const g = gMorph.slice();
      g[ni * 8 + 4] = 128; g[ni * 8 + 5] = 0;
      if (idx > 0) for (const f of [0, 1, 2, 3, 6, 7]) g[ni * 8 + f] = Math.floor(rng() * 256);
      return g;
    });
    let best = gMorph.slice(), bestS = -1e9;
    for (let gen = 0; gen < 75; gen++) {
      const scored = pop.map((G) => ({ G, s: evalOrgan(G, ni) })).sort((a, b) => b.s - a.s);
      if (scored[0].s > bestS) { bestS = scored[0].s; best = scored[0].G.slice(); }
      const elites = scored.slice(0, 6).map((e) => e.G);
      for (let i = 0; i < pop.length; i++) {
        const ch = elites[i % elites.length].slice();
        if (i >= elites.length) {
          if (rng() < 0.25 && gen < 42) {
            for (const f of [0, 1, 2, 3, 6, 7]) ch[ni * 8 + f] = Math.floor(rng() * 256);
          } else {
            const fields = [0, 1, 2, 3, 6, 7];
            for (let m = 0; m < 1 + Math.floor(rng() * 2); m++) {
              const f = fields[Math.floor(rng() * fields.length)];
              if (f === 0) ch[ni * 8 + f] = Math.floor(rng() * 256);
              else {
                const step = gen < 30 ? 64 : gen < 56 ? 18 : 6;
                ch[ni * 8 + f] = cl(ch[ni * 8 + f] + Math.round((rng() - 0.5) * step), 0, 255);
              }
            }
          }
        }
        pop[i] = ch;
      }
    }
    gMorph = best;
  }

  let finalOrganErr = 0;
  for (let ni = 0; ni < 20; ni++) finalOrganErr += -evalOrgan(gMorph, ni);
  const passiveBase = rollout(gMorph, 360, 0, 1);
  console.log(`  Ontogenesis err: ${gen0OrganErr.toFixed(1)} -> ${finalOrganErr.toFixed(1)} | Passive 360f:`, { travelX: passiveBase.travelX, hops: passiveBase.hops, maxTilt: passiveBase.maxTilt });

  function fitnessGait(G) {
    const r = rollout(G, 720, 1, 1);
    if (r.hasNaN || r.maxCmY > 340) return -1e6;
    return (
      4.2 * r.travelX + 5.2 * r.lateTravelX
      + 1050 * Math.min(0.45, r.airborneFrac) + 1250 * Math.min(0.45, r.lateAirFrac)
      + 52 * Math.min(16, r.hops) + 70 * Math.min(9, r.lateHops)
      + 48 * Math.min(44, Math.max(0, r.hopLift))
      + 48 * Math.min(34, Math.max(0, r.lateFootClear))
      - 9500 * Math.max(0, r.maxTilt - maxTiltCap)
      - 22 * r.ampSqSum
    );
  }

  let pop = Array.from({ length: 30 }, (_, idx) => {
    const g = gMorph.slice();
    if (idx > 0) {
      for (const ni of activeJoints) {
        const spread = gentleJoints.includes(ni) ? 20 : 210;
        g[ni * 8 + 4] = cl(128 + Math.round((rng() - 0.5) * spread), 0, 255);
        g[ni * 8 + 5] = Math.floor(rng() * 256);
      }
    }
    return g;
  });

  let best = gMorph.slice(), bestF = -Infinity, gen0F = -Infinity;
  for (let gen = 0; gen < 110; gen++) {
    const scored = pop.map((G) => ({ G, f: fitnessGait(G) })).sort((a, b) => b.f - a.f);
    if (gen === 0) gen0F = scored[0].f;
    if (scored[0].f > bestF) { bestF = scored[0].f; best = scored[0].G.slice(); }
    const elites = scored.slice(0, 6).map((s) => s.G);
    for (let i = 0; i < pop.length; i++) {
      const ch = elites[i % elites.length].slice();
      if (i >= elites.length) {
        for (let m = 0; m < 1 + Math.floor(rng() * 3); m++) {
          const ni = activeJoints[Math.floor(rng() * activeJoints.length)];
          const field = 4 + Math.floor(rng() * 2);
          const step = gen < 55 ? 84 : 24;
          let v = cl(ch[ni * 8 + field] + Math.round((rng() - 0.5) * step), 0, 255);
          if (field === 4 && gentleJoints.includes(ni)) v = cl(v, 118, 138);
          ch[ni * 8 + field] = v;
        }
      }
      pop[i] = ch;
    }
  }

  const intact = rollout(best, 720, 1, 1);
  const imp0 = rollout(best, 720, 0, 1);
  const fri0 = rollout(best, 720, 1, 0);
  console.log(`  Gait Gen0=${gen0F.toFixed(1)} -> Final=${bestF.toFixed(1)}`);
  console.log('  intact:', intact);
  console.log('  IMP=0 :', imp0);
  console.log('  FRI=0 :', fri0);
  return {
    best,
    gen0OrganErr: +gen0OrganErr.toFixed(2),
    finalOrganErr: +finalOrganErr.toFixed(2),
    gen0F: +gen0F.toFixed(2),
    finalF: +bestF.toFixed(2),
    gain: +(bestF - gen0F).toFixed(2),
    rollout720: { intact, impulse0: imp0, friction0: fri0 },
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  console.log('=== [1/3] Evolving g_open (64 B open-ended hopper, ZERO target) ===');
  const openRes = evolveOpenHopper();
  const rOpenIntact = rollout(openRes.best, 720, 1, 1);
  const rOpenImp0 = rollout(openRes.best, 720, 0, 1);
  const rOpenFri0 = rollout(openRes.best, 720, 1, 0);
  console.log(`g_open Gen0=${openRes.gen0F} -> Final=${openRes.finalF}`, { travelX: rOpenIntact.travelX, hops: rOpenIntact.hops, imp0Hops: rOpenImp0.hops, fri0X: rOpenFri0.travelX });

  const rabbitRes = evolveSpecies('g_rabbit', RABBIT_ORGANS, 29, [2, 6, 8, 9, 10, 11, 12], [2, 6], 0.40);
  const frogRes = evolveSpecies('g_frog', FROG_ORGANS, 19, [10, 11, 12, 15, 16], [15, 16], 0.42);

  const outDir = path.dirname(new URL(import.meta.url).pathname);
  fs.writeFileSync(path.join(outDir, 'genomes.json'), JSON.stringify({
    schema: 'phyla-f2-genomes-v1',
    description: 'Three offline-evolved bilateral multi-material uint8 genomes (8 B/node) driving ONE immutable tapered-capsule RGB-blended Newtonian 3D engine (engine.js, ZERO species code).',
    seed: 20261211,
    genomes: {
      g_open: { label: 'Open-Ended 3D Bilateral Hopper (64 B, ZERO anatomical/pigment target)', bytes: openRes.best.length, nodes: openRes.best.length / 8, G: openRes.best },
      g_rabbit: { label: 'Graceful Tapered Velvet Cottontail Rabbit (160 B, Mammalia)', bytes: rabbitRes.best.length, nodes: rabbitRes.best.length / 8, G: rabbitRes.best },
      g_frog: { label: 'Leaping Emerald Tree Frog (160 B, Amphibia)', bytes: frogRes.best.length, nodes: frogRes.best.length / 8, G: frogRes.best },
    },
  }, null, 2));

  fs.writeFileSync(path.join(outDir, 'evolution-log.json'), JSON.stringify({
    seed: 20261211,
    g_open: { ...openRes, best: undefined, rollout720: { intact: rOpenIntact, impulse0: rOpenImp0, friction0: rOpenFri0 } },
    g_rabbit: { ...rabbitRes, best: undefined },
    g_frog: { ...frogRes, best: undefined },
  }, null, 2));
  console.log('\nSaved Phyla genomes.json and evolution-log.json.');
}
