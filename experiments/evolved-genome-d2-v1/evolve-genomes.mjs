#!/usr/bin/env node
// Offline Evolutionary Discovery for Ladder D Milestone D2: Lagomorph
// Discovers two compact byte genomes on ONE identical immutable Newtonian physics law:
//   - G48 (48 B, 8 nodes): Open-ended locomotion fitness only (ZERO anatomical target)
//   - G96 (96 B, 16 nodes): Ontogenetic Evo-Devo morphology + full 12s cyclic Newtonian bounding gait
// Every gene byte starts from deterministic PRNG random noise; zero anatomy exists in engine.js.
import fs from 'node:fs';
import path from 'node:path';

const PI = Math.PI;
const DT = 1 / 480;
const SUB = 8;
const GRAV = 540;
const OMEGA = 6.2;

export function decodeGenome(G) {
  const M = Math.min(16, Math.floor(G.length / 6));
  const nodes = [];
  for (let i = 0; i < M; i++) {
    const o = i * 6;
    const p = i === 0 ? -1 : G[o] % i;
    const ang0 = (G[o + 1] / 255 - 0.5) * 2 * PI;
    const len = (G[o + 2] / 255) * 38 + 6;
    const r = (G[o + 3] / 255) * 18 + 4;
    const amp = (G[o + 4] / 255 - 0.5) * 2.4;
    const ph = (G[o + 5] / 255) * 2 * PI;
    nodes.push({ p, ang0, len, r, amp, ph, m: Math.max(0.18, (r / 12) ** 2) });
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
    if (i === 0) {
      x[i] = 0; y[i] = 0; wa[i] = 0;
    } else {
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

function wrap(a) {
  while (a > PI) a -= 2 * PI;
  while (a < -PI) a += 2 * PI;
  return a;
}

export function stepPhysics(nodes, st, impulse = 1, friction = 1) {
  const M = nodes.length;
  const { x, y, vx, vy } = st;
  const fx = new Float64Array(M), fy = new Float64Array(M);
  let totalGroundN = 0;

  for (let sub = 0; sub < SUB; sub++) {
    st.t += DT;
    fx.fill(0);
    fy.fill(0);

    for (let i = 0; i < M; i++) fy[i] -= GRAV * nodes[i].m;

    for (let i = 1; i < M; i++) {
      const n = nodes[i], p = n.p;
      const dx = x[i] - x[p], dy = y[i] - y[p];
      const d = Math.hypot(dx, dy) + 1e-9;
      const ux = dx / d, uy = dy / d;
      const rv = (vx[i] - vx[p]) * ux + (vy[i] - vy[p]) * uy;
      const mm = Math.min(nodes[i].m, nodes[p].m);
      const f = 15000 * mm * (d - n.len) + 170 * mm * rv;
      fx[i] -= f * ux; fy[i] -= f * uy;
      fx[p] += f * ux; fy[p] += f * uy;
    }

    const phT = OMEGA * st.t;
    for (let i = 2; i < M; i++) {
      const n = nodes[i], p = n.p;
      const gp = p > 0 ? nodes[p].p : 1;
      const targetRel = p > 0 ? n.ang0 : n.ang0 - nodes[1].ang0;
      const ax = p > 0 ? x[p] - x[gp] : x[gp] - x[p];
      const ay = p > 0 ? y[p] - y[gp] : y[gp] - y[p];
      const bx = x[i] - x[p], by = y[i] - y[p];
      const la = Math.hypot(ax, ay) + 1e-9;
      const lb = Math.hypot(bx, by) + 1e-9;
      const err = wrap(Math.atan2(by, bx) - Math.atan2(ay, ax) - (targetRel + impulse * n.amp * Math.sin(phT + n.ph)));
      const vbx = vx[i] - vx[p], vby = vy[i] - vy[p];
      const vax = p > 0 ? vx[p] - vx[gp] : vx[gp] - vx[p];
      const vay = p > 0 ? vy[p] - vy[gp] : vy[gp] - vy[p];
      const dErr = (bx * vby - by * vbx) / (lb * lb) - (ax * vay - ay * vax) / (la * la);

      const rEff = Math.sqrt(nodes[p].r * n.r);
      const sc = Math.max(0.22, Math.min(1.5, rEff / 10));
      const kA = 200000 * sc * sc;
      const cA = 1900 * sc * sc;
      const tau = Math.max(-2200000, Math.min(2200000, -kA * err - cA * dErr));

      const fbx = (-by / lb) * (tau / lb);
      const fby = (bx / lb) * (tau / lb);
      const rx = x[gp] - x[p], ry = y[gp] - y[p];
      const lr = Math.hypot(rx, ry) + 1e-9;
      const fgx = (ry / lr) * (tau / lr);
      const fgy = (-rx / lr) * (tau / lr);

      fx[i] += fbx; fy[i] += fby;
      fx[gp] += fgx; fy[gp] += fgy;
      fx[p] -= fbx + fgx; fy[p] -= fby + fgy;
    }

    let stepN = 0;
    for (let i = 0; i < M; i++) {
      const r = nodes[i].r;
      if (y[i] < r) {
        const pen = r - y[i];
        const N = Math.max(0, 12000 * nodes[i].m * pen - 190 * nodes[i].m * vy[i]);
        fy[i] += N;
        stepN += N;
        if (friction) {
          const mu = 2.2;
          const fRaw = -125 * nodes[i].m * vx[i];
          const lim = mu * N;
          fx[i] += Math.max(-lim, Math.min(lim, fRaw));
        }
      }
    }
    totalGroundN += stepN;

    for (let i = 0; i < M; i++) {
      const invM = 1 / nodes[i].m;
      vx[i] += fx[i] * invM * DT;
      vy[i] += fy[i] * invM * DT;
      if (friction) { vx[i] *= 0.9993; vy[i] *= 0.9993; }
      x[i] += vx[i] * DT;
      y[i] += vy[i] * DT;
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
      const ang = Math.atan2(st.y[1] - st.y[0], st.x[1] - st.x[0]);
      const tilt = Math.abs(wrap(ang - spineAng0));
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
// OFFLINE LAGOMORPH ANATOMICAL TARGET (strictly offline fitness — NEVER in engine.js!)
// Plush sculptural rabbit proportions: fuller ears, warm rounded cheek/skull,
// fluffy round cotton tail, balanced crouching stance (so IMPULSE=0 sits still!).
// =========================================================================
function sdCap(px, py, ax, ay, ar, bx, by, br) {
  const pax = px - ax, pay = py - ay;
  const bax = bx - ax, bay = by - ay;
  const h = Math.max(0, Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay + 1e-6)));
  return Math.hypot(pax - bax * h, pay - bay * h) - (ar + (br - ar) * h);
}

const CORE_CAPS = [
  [0, 31, 21.0, 26, 40, 17.0],    // plush rounded haunch -> arched back/chest
  [26, 40, 17.0, 44, 52, 13.0],   // chest -> sturdy neck
  [44, 52, 13.0, 58, 64, 15.0],   // neck -> full round rabbit head/cheek
  [58, 64, 15.0, 74, 58, 9.5],    // head -> soft blunt bunny snout
  [-23, 30, 10.5, -26, 33, 9.5],  // fluffy round cotton-tail pom-pom!
];
const LIMB_CAPS = [
  [-2, 27, 16.0, -16, 15, 11.0],  // muscular hind thigh
  [-16, 15, 10.5, -23, 7, 7.0],   // hind shin / hock
  [-23, 7, 7.0, 9, 6.5, 6.5],     // flat grounded snowshoe hind foot
  [41, 41, 9.0, 52, 21, 7.0],     // upper foreleg
  [52, 21, 7.0, 62, 6.5, 6.0],    // lower foreleg -> flat grounded front paw
];
const EAR_CAPS = [
  [49, 75, 6.8, 32, 100, 6.0],    // plush swept-back rear ear base -> mid
  [32, 100, 6.0, 16, 122, 5.0],   // rear ear mid -> rounded tip
  [60, 76, 6.6, 56, 105, 5.8],    // plush upright front ear base -> mid (clear V-gap!)
  [56, 105, 5.8, 50, 128, 4.8],   // front ear mid -> rounded tip
];

const GRID = 52;
const XMIN = -44, XMAX = 90, YMIN = -2, YMAX = 142;

function buildMask(caps) {
  const mask = new Uint8Array(GRID * GRID);
  const sdf = new Float32Array(GRID * GRID);
  const wArr = new Float32Array(GRID * GRID);
  let posW = 0;
  for (let gy = 0; gy < GRID; gy++) {
    const py = YMIN + (gy + 0.5) / GRID * (YMAX - YMIN);
    for (let gx = 0; gx < GRID; gx++) {
      const px = XMIN + (gx + 0.5) / GRID * (XMAX - XMIN);
      let d = 1e9;
      for (const c of caps) {
        const cd = sdCap(px, py, c[0], c[1], c[2], c[3], c[4], c[5]);
        if (cd < d) d = cd;
      }
      const idx = gy * GRID + gx;
      sdf[idx] = Math.max(-16, Math.min(28, d));
      let w = 1.0;
      if (py > 74) w = 4.0;
      else if (px < -15 && py > 18 && py < 48) w = 3.2;
      else if (py < 24) w = 2.0;
      wArr[idx] = w;
      if (d <= 0) { mask[idx] = 1; posW += w; }
    }
  }
  return { mask, sdf, wArr, posW };
}

const MASK_CORE = buildMask(CORE_CAPS);
const MASK_BODY = buildMask([...CORE_CAPS, ...LIMB_CAPS]);
const MASK_FULL = buildMask([...CORE_CAPS, ...LIMB_CAPS, ...EAR_CAPS]);

function evalMorph(G, target, activeCount) {
  const nodes = decodeGenome(G).slice(0, activeCount);
  const st = initState(nodes);
  const rx = st.x[0];
  const yOff = activeCount <= 6 ? (31 - st.y[0]) : 0;
  let interW = 0, fpW = 0, rawInter = 0, rawUnion = 0;
  let sdfErr = 0, wSum = 0;
  for (let gy = 0; gy < GRID; gy++) {
    const py = YMIN + (gy + 0.5) / GRID * (YMAX - YMIN);
    for (let gx = 0; gx < GRID; gx++) {
      const px = XMIN + (gx + 0.5) / GRID * (XMAX - XMIN);
      let d = 1e9;
      for (let i = 0; i < nodes.length; i++) {
        const p = nodes[i].p;
        const cd = p < 0
          ? Math.hypot(px - (st.x[i] - rx), py - (st.y[i] + yOff)) - nodes[i].r
          : sdCap(px, py, st.x[p] - rx, st.y[p] + yOff, nodes[p].r, st.x[i] - rx, st.y[i] + yOff, nodes[i].r);
        if (cd < d) d = cd;
      }
      const idx = gy * GRID + gx;
      const w = target.wArr[idx];
      const dc = Math.max(-16, Math.min(28, d));
      sdfErr += w * Math.abs(dc - target.sdf[idx]);
      wSum += w;
      const hit = d <= 0 ? 1 : 0;
      const tgt = target.mask[idx];
      if (hit && tgt) { interW += w; rawInter++; rawUnion++; }
      else if (hit && !tgt) { fpW += w * 2.2; rawUnion++; }
      else if (!hit && tgt) { rawUnion++; }
    }
  }
  const wIoU = interW / Math.max(1, target.posW + fpW);
  const iou = rawInter / Math.max(1, rawUnion);
  const chamfer = sdfErr / wSum;
  return { score: wIoU - 0.03 * chamfer, wIoU, iou, chamfer };
}

function printAscii(G) {
  const nodes = decodeGenome(G);
  const st = initState(nodes);
  const rx = st.x[0];
  for (let gy = GRID - 1; gy >= 0; gy -= 2) {
    const py = YMIN + (gy + 0.5) / GRID * (YMAX - YMIN);
    let line = '';
    for (let gx = 0; gx < GRID; gx++) {
      const px = XMIN + (gx + 0.5) / GRID * (XMAX - XMIN);
      let d = 1e9;
      for (let i = 0; i < nodes.length; i++) {
        const p = nodes[i].p;
        const cd = p < 0
          ? Math.hypot(px - (st.x[i] - rx), py - st.y[i]) - nodes[i].r
          : sdCap(px, py, st.x[p] - rx, st.y[p], nodes[p].r, st.x[i] - rx, st.y[i], nodes[i].r);
        if (cd < d) d = cd;
      }
      line += d <= 0 ? '#' : (MASK_FULL.mask[gy * GRID + gx] ? '.' : ' ');
    }
    console.log(line);
  }
}

let seed = 20261209;
function rng() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function randomGenome(M) {
  return Array.from({ length: M * 6 }, () => Math.floor(rng() * 256));
}

function evolveMorphStage(baseG, target, activeCount, loNode, hiNode, gens, popSize) {
  let pop = Array.from({ length: popSize }, (_, idx) => {
    const g = baseG.slice();
    if (idx > 0) {
      for (let ni = loNode; ni <= hiNode; ni++) {
        g[ni * 6] = Math.floor(rng() * 256);
        g[ni * 6 + 1] = Math.floor(rng() * 256);
        g[ni * 6 + 2] = Math.floor(rng() * 256);
        g[ni * 6 + 3] = Math.floor(rng() * 256);
      }
    }
    return g;
  });
  let best = baseG.slice(), bestS = -1e9;
  for (let gen = 0; gen < gens; gen++) {
    const scored = pop.map((G) => ({ G, ...evalMorph(G, target, activeCount) })).sort((a, b) => b.score - a.score);
    if (scored[0].score > bestS) { bestS = scored[0].score; best = scored[0].G.slice(); }
    const elites = scored.slice(0, 6).map((s) => s.G);
    for (let i = 0; i < popSize; i++) {
      const child = elites[i % elites.length].slice();
      if (i >= elites.length) {
        if (rng() < 0.22 && gen < gens * 0.72) {
          const ni = loNode + Math.floor(rng() * (hiNode - loNode + 1));
          child[ni * 6] = Math.floor(rng() * 256);
          child[ni * 6 + 1] = Math.floor(rng() * 256);
          child[ni * 6 + 2] = Math.floor(rng() * 256);
          child[ni * 6 + 3] = Math.floor(rng() * 256);
        } else {
          const nMut = 1 + Math.floor(rng() * (gen < gens * 0.5 ? 3 : 2));
          for (let m = 0; m < nMut; m++) {
            const ni = rng() < 0.85
              ? (loNode + Math.floor(rng() * (hiNode - loNode + 1)))
              : Math.floor(rng() * activeCount);
            const field = (rng() < 0.14 && ni >= loNode && gen < gens * 0.65) ? 0 : (1 + Math.floor(rng() * 3));
            const idx = ni * 6 + field;
            if (field === 0) child[idx] = Math.floor(rng() * 256);
            else {
              const step = gen < gens * 0.45 ? 64 : gen < gens * 0.8 ? 22 : 8;
              child[idx] = Math.max(0, Math.min(255, child[idx] + Math.round((rng() - 0.5) * step)));
            }
          }
        }
      }
      pop[i] = child;
    }
  }
  return { best, final: evalMorph(best, target, activeCount) };
}

// =========================================================================
// 1) EVOLVE G48 (48 B open-ended hopper, ZERO silhouette target)
// =========================================================================
function fitnessG48(G) {
  const r = rollout(G, 540, 1, 1);
  if (r.hasNaN || r.maxCmY > 360) return -1e6;
  const passive = rollout(G, 240, 0, 1);
  if (passive.hasNaN) return -1e6;
  return (
    1.2 * r.travelX
    + 1.6 * r.lateTravelX
    + 650 * Math.min(0.45, r.airborneFrac)
    + 450 * Math.min(0.45, r.lateAirFrac)
    + 28 * Math.min(12, r.hops)
    + 18 * Math.min(45, Math.max(0, r.hopLift))
    - 1800 * Math.max(0, r.maxTilt - 0.85)
    - 25 * Math.max(0, Math.abs(passive.travelX) - 4)
    - 1200 * Math.max(0, passive.maxTilt - 0.25)
    - 700 * (passive.hops > 0 ? 1 : 0)
  );
}

console.log('=== [1/2] Evolving G48 (48 B open-ended hopper, ZERO silhouette target) ===');
let pop48 = Array.from({ length: 32 }, () => randomGenome(8));
let best48 = null, best48F = -Infinity, gen0_48 = -Infinity;
const log48 = [];
for (let gen = 0; gen < 85; gen++) {
  const scored = pop48.map((G) => ({ G, f: fitnessG48(G) })).sort((a, b) => b.f - a.f);
  if (gen === 0) gen0_48 = scored[0].f;
  if (scored[0].f > best48F) { best48F = scored[0].f; best48 = scored[0].G.slice(); }
  if (gen % 17 === 0 || gen === 84) log48.push({ gen, bestFitness: +best48F.toFixed(2) });
  const elites = scored.slice(0, 6).map((s) => s.G);
  for (let i = 0; i < pop48.length; i++) {
    const child = elites[i % elites.length].slice();
    if (i >= elites.length) {
      const nMut = 1 + Math.floor(rng() * 4);
      for (let m = 0; m < nMut; m++) {
        const idx = Math.floor(rng() * child.length);
        const step = gen < 35 ? 72 : gen < 65 ? 26 : 10;
        child[idx] = Math.max(0, Math.min(255, child[idx] + Math.round((rng() - 0.5) * step)));
      }
    }
    pop48[i] = child;
  }
}
const r48Intact = rollout(best48, 720, 1, 1);
const r48Imp0 = rollout(best48, 720, 0, 1);
const r48Fri0 = rollout(best48, 720, 1, 0);
console.log(`G48 Gen0=${gen0_48.toFixed(1)} -> Final=${best48F.toFixed(1)}`);
console.log('  intact:', r48Intact);
console.log('  IMP=0 :', r48Imp0);
console.log('  FRI=0 :', r48Fri0);

// =========================================================================
// 2) EVOLVE G96 (96 B lagomorph: Ontogenetic Evo-Devo -> Full 720f Cyclic Gait)
// =========================================================================
console.log('\n=== [2/2] Evolving G96 (96 B lagomorph from 100% random bytes) ===');
const initRand96 = randomGenome(16);
const gen0Morph = evalMorph(initRand96, MASK_FULL, 16);

const s1 = evolveMorphStage(initRand96, MASK_CORE, 6, 0, 5, 220, 36);
console.log('  Stage 1 (Core 0..5):   wIoU=', s1.final.wIoU.toFixed(3), 'rawIoU=', s1.final.iou.toFixed(3));
const s2 = evolveMorphStage(s1.best, MASK_BODY, 12, 6, 11, 280, 40);
console.log('  Stage 2 (Limbs 6..11): wIoU=', s2.final.wIoU.toFixed(3), 'rawIoU=', s2.final.iou.toFixed(3));
const s3 = evolveMorphStage(s2.best, MASK_FULL, 16, 12, 15, 280, 44);
console.log('  Stage 3 (Ears 12..15): wIoU=', s3.final.wIoU.toFixed(3), 'rawIoU=', s3.final.iou.toFixed(3));
const s4 = evolveMorphStage(s3.best, MASK_FULL, 16, 1, 15, 160, 32);
console.log(`  Stage 4 (Polish):      Gen0 rawIoU=${gen0Morph.iou.toFixed(3)} -> Final wIoU=${s4.final.wIoU.toFixed(3)} rawIoU=${s4.final.iou.toFixed(3)}`);
console.log('\nASCII Evolved G96 Rest Silhouette:');
printAscii(s4.best);

// Stage 5: FULL 720-frame cyclic upright bounding gait (sustained second-half hops + static balance!)
const morphFloor = s4.final.wIoU - 0.05;
function fitnessG96(G) {
  const m = evalMorph(G, MASK_FULL, 16);
  if (m.wIoU < morphFloor) return -1e5 + m.wIoU * 1000;
  const r = rollout(G, 720, 1, 1);
  if (r.hasNaN || r.maxCmY > 360) return -1e6;
  const passive = rollout(G, 360, 0, 1);
  if (passive.hasNaN) return -1e6;
  return (
    2600 * m.wIoU
    + 1.6 * r.travelX
    + 2.8 * r.lateTravelX
    + 800 * Math.min(0.45, r.airborneFrac)
    + 1100 * Math.min(0.45, r.lateAirFrac)
    + 35 * Math.min(14, r.hops)
    + 55 * Math.min(8, r.lateHops)
    + 24 * Math.min(45, Math.max(0, r.hopLift))
    + 26 * Math.min(35, Math.max(0, r.lateFootClear))
    - 5500 * Math.max(0, r.maxTilt - 0.58)
    - 28 * r.ampSqSum
    - 40 * Math.max(0, Math.abs(passive.travelX) - 3)
    - 2400 * Math.max(0, passive.maxTilt - 0.22)
    - 900 * (passive.hops > 0 ? 1 : 0)
  );
}

let pop96 = Array.from({ length: 32 }, (_, idx) => {
  const g = s4.best.slice();
  for (let n = 0; n < 16; n++) {
    const spread = n >= 12 ? 28 : 155;
    g[n * 6 + 4] = idx === 0 ? 128 : Math.max(0, Math.min(255, 128 + Math.round((rng() - 0.5) * spread)));
    g[n * 6 + 5] = Math.floor(rng() * 256);
  }
  return g;
});

let best96 = s4.best.slice(), best96F = -Infinity, gen0_96F = -Infinity;
const log96 = [];
for (let gen = 0; gen < 130; gen++) {
  const scored = pop96.map((G) => ({ G, f: fitnessG96(G) })).sort((a, b) => b.f - a.f);
  if (gen === 0) gen0_96F = scored[0].f;
  if (scored[0].f > best96F) { best96F = scored[0].f; best96 = scored[0].G.slice(); }
  if (gen % 20 === 0 || gen === 129) log96.push({ gen, bestFitness: +best96F.toFixed(2) });
  const elites = scored.slice(0, 6).map((s) => s.G);
  for (let i = 0; i < pop96.length; i++) {
    const child = elites[i % elites.length].slice();
    if (i >= elites.length) {
      const nMut = 1 + Math.floor(rng() * 4);
      for (let m = 0; m < nMut; m++) {
        const ni = Math.floor(rng() * 16);
        const field = rng() < 0.88 ? (4 + Math.floor(rng() * 2)) : (1 + Math.floor(rng() * 3));
        const idx = ni * 6 + field;
        const step = field >= 4 ? (gen < 65 ? 80 : 22) : 5;
        child[idx] = Math.max(0, Math.min(255, child[idx] + Math.round((rng() - 0.5) * step)));
      }
    }
    pop96[i] = child;
  }
}

const m96Final = evalMorph(best96, MASK_FULL, 16);
const r96Intact = rollout(best96, 720, 1, 1);
const r96Imp0 = rollout(best96, 720, 0, 1);
const r96Fri0 = rollout(best96, 720, 1, 0);
console.log(`\nG96 Stage 5 (Full 720f Cyclic Gait): Gen0=${gen0_96F.toFixed(1)} -> Final=${best96F.toFixed(1)} wIoU=${m96Final.wIoU.toFixed(3)} rawIoU=${m96Final.iou.toFixed(3)}`);
console.log('  intact:', r96Intact);
console.log('  IMP=0 :', r96Imp0);
console.log('  FRI=0 :', r96Fri0);

const outDir = path.dirname(new URL(import.meta.url).pathname);
fs.writeFileSync(path.join(outDir, 'genomes.json'), JSON.stringify({
  schema: 'lagomorph-d2-genomes-v1',
  description: 'Two offline-evolved developmental uint8 genomes (6 bytes/node: [parent, restAngle, restLen, radius, muscleAmp, musclePhase]) driving one identical immutable Newtonian physics engine.',
  seed: 20261209,
  genomes: {
    g48: {
      label: 'Open-Ended Evolved Hopper (ZERO anatomical target)',
      bytes: best48.length,
      nodes: best48.length / 6,
      G: best48,
    },
    g96: {
      label: 'Co-Evolved Newtonian Lagomorph (Evo-Devo + Full-Horizon Cyclic Gait)',
      bytes: best96.length,
      nodes: best96.length / 6,
      G: best96,
    },
  },
}, null, 2));

fs.writeFileSync(path.join(outDir, 'evolution-log.json'), JSON.stringify({
  seed: 20261209,
  g48: {
    gen0BestFitness: +gen0_48.toFixed(2),
    finalBestFitness: +best48F.toFixed(2),
    gain: +(best48F - gen0_48).toFixed(2),
    generations: 85,
    trace: log48,
    rollout720: { intact: r48Intact, impulse0: r48Imp0, friction0: r48Fri0 },
  },
  g96: {
    morphGen0RawIoU: +gen0Morph.iou.toFixed(4),
    morphFinalRawIoU: +m96Final.iou.toFixed(4),
    morphFinalWeightedIoU: +m96Final.wIoU.toFixed(4),
    gaitGen0BestFitness: +gen0_96F.toFixed(2),
    gaitFinalBestFitness: +best96F.toFixed(2),
    gaitGain: +(best96F - gen0_96F).toFixed(2),
    morphStagesGenerations: [220, 280, 280, 160],
    gaitGenerations: 130,
    trace: log96,
    rollout720: { intact: r96Intact, impulse0: r96Imp0, friction0: r96Fri0 },
  },
}, null, 2));
console.log('\nSaved upgraded genomes.json and evolution-log.json.');
