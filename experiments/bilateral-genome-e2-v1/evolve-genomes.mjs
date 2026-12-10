#!/usr/bin/env node
// Offline Evolutionary Discovery for Ladder E Milestone E2: Bilateria
// Discovers two compact bilateral multi-material byte genomes on ONE identical immutable
// Newtonian + 3D bilateral smooth-capsule engine (ZERO hardcoded rabbit code in engine.js):
//   - G64 (64 B, 8 nodes × 8 B): Open-ended 3D locomotion only (ZERO anatomical/pigment target)
//   - G160 (160 B, 20 nodes × 8 B): Ontogenetic 3D bilateral morphology + pigment + dynamic-pose bounding gait
import fs from 'node:fs';
import path from 'node:path';

const PI = Math.PI;
const DT = 1 / 720;
const SUB = 12;
const GRAV = 540;
const OMEGA = 6.2;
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

export function rollout(G, frames = 720, impulse = 1, friction = 1, snapFrames = null) {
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
  const snaps = [];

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
      const tilt = Math.abs(wp(ang - spineAng0));
      if (tilt > maxTilt) maxTilt = tilt;
    }
    if (snapFrames && snapFrames.includes(f)) {
      snaps.push({ x: new Float64Array(st.x), y: new Float64Array(st.y) });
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
    snaps,
  };
}

// =========================================================================
// OFFLINE 3D BILATERAL MULTI-MATERIAL LAGOMORPH TARGET (NEVER IN engine.js!)
// 20 ordered developmental organs [ax, ay, az, bx, by, bz, r, mat]
// =========================================================================
function sdCap3U(px, py, pz, ax, ay, az, bx, by, bz, r) {
  const pax = px - ax, pay = py - ay, paz = pz - az;
  const bax = bx - ax, bay = by - ay, baz = bz - az;
  const h = cl((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz + 1e-6), 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h, paz - baz * h) - r;
}

const TARGET_ORGANS = [
  [0, 29, 0,   0, 29, 0,    16.5, 0.36], // 0: plump rounded fawn haunch (root)
  [0, 29, 0,   23, 33, 0,   14.2, 0.36], // 1: horizontal arched torso/chest (root spine 0->1)
  [23, 33, 0,  34, 45, 0,    9.5, 0.36], // 2: sleek upright neck (balanced over wheelbase!)
  [34, 45, 0,  44, 55, 0,   12.6, 0.36], // 3: full round fawn head
  [44, 55, 0,  57, 51, 0,    7.4, 0.42], // 4: blunt rounded bunny muzzle
  [57, 51, 0,  63, 52, 0,    3.5, 0.03], // 5: cute dark obsidian nose tip!
  [0, 29, 0,  -22, 31, 0,    8.8, 0.99], // 6: fluffy snowy-white cotton-ball tail!
  [23, 33, 0,  30, 26, 0,    8.2, 0.96], // 7: soft snowy-white chest/underbelly puff
  [0, 29, 0,  -12, 16, 10,   9.2, 0.35], // 8: bilateral muscular hind thighs (±z=10)
  [-12, 16, 10, -18, 6, 10.5, 6.4, 0.36], // 9: bilateral hind hocks/ankles
  [-18, 6, 10.5, 6, 5.5, 10,  5.6, 0.97], // 10: bilateral long snowy-white snowshoe hind feet!
  [23, 33, 0,  40, 19, 8.5,  6.0, 0.36], // 11: bilateral slender forelegs reaching forward for balance!
  [40, 19, 8.5, 51, 5.5, 8.5, 5.2, 0.97], // 12: bilateral snowy-white forepaws under head (balanced wheelbase!)
  [44, 55, 0,  31, 71, 8.5,  5.2, 0.36], // 13: bilateral outer ear lower swept BACK 130 deg, wide V-sep!
  [31, 71, 8.5, 16, 87, 11.5, 4.4, 0.36], // 14: bilateral outer ear upper swept BACK 135 deg (NEVER horn!)
  [16, 87, 11.5, 9, 93, 12.8, 3.6, 0.36], // 15: bilateral rounded fawn ear tip!
  [31, 71, 8.5, 39, 64, 10.2, 3.8, 0.72], // 16: bilateral smooth ROSE-PINK inner ear lower (locked on 13!)
  [16, 87, 11.5, 29, 75, 12.6, 3.5, 0.72], // 17: bilateral smooth ROSE-PINK inner ear upper (locked on 14!)
  [44, 55, 0,  49, 57, 11.4, 3.3, 0.01], // 18: bilateral GLOSSY OBSIDIAN EYES proud on cheeks!
  [44, 55, 0,  50, 50, 5.5,  8.2, 0.42], // 19: plump fluffy bunny cheeks!
];

const GX = 28, GY = 26, GZ = 6;
const XMIN = -34, XMAX = 80, YMIN = -2, YMAX = 120, ZMIN = 0, ZMAX = 18;

function buildTarget3D(caps) {
  const n = GX * GY * GZ;
  const mask = new Uint8Array(n);
  const matArr = new Float32Array(n);
  const wArr = new Float32Array(n);
  let posW = 0, k = 0;
  for (let iz = 0; iz < GZ; iz++) {
    const pz = ZMIN + (iz + 0.5) / GZ * (ZMAX - ZMIN);
    for (let iy = 0; iy < GY; iy++) {
      const py = YMIN + (iy + 0.5) / GY * (YMAX - YMIN);
      for (let ix = 0; ix < GX; ix++, k++) {
        const px = XMIN + (ix + 0.5) / GX * (XMAX - XMIN);
        let d = 1e9, ma = 0.36;
        for (const c of caps) {
          const cd = sdCap3U(px, py, pz, c[0], c[1], c[2], c[3], c[4], c[5], c[6]);
          const hk = cl(0.5 + 0.5 * (cd - d) / 1.7, 0, 1);
          d = cd * (1 - hk) + d * hk - 1.7 * hk * (1 - hk);
          ma = c[7] * (1 - hk) + ma * hk;
        }
        matArr[k] = ma;
        let w = 1.0;
        if (Math.hypot(px - 54, py - 58, pz - 11.8) < 8.5) w = 8.0;
        else if (Math.hypot(px - 67, py - 53, pz) < 7.5) w = 6.0;
        else if (py > 64) w = 4.2;
        else if (px < -12 && py > 18 && py < 46) w = 4.5;
        wArr[k] = w;
        if (d <= 0) { mask[k] = 1; posW += w; }
      }
    }
  }
  return { mask, matArr, wArr, posW };
}

const TGT_FULL = buildTarget3D(TARGET_ORGANS);

function evalPose3D(nodes, sx, sy, target, yAlign) {
  const rx = sx[0], yOff = yAlign - sy[0];
  let interW = 0, fpW = 0, rawInter = 0, rawUnion = 0, matErr = 0, hitMatW = 0, k = 0;
  for (let iz = 0; iz < GZ; iz++) {
    const pz = ZMIN + (iz + 0.5) / GZ * (ZMAX - ZMIN);
    for (let iy = 0; iy < GY; iy++) {
      const py = YMIN + (iy + 0.5) / GY * (YMAX - YMIN);
      for (let ix = 0; ix < GX; ix++, k++) {
        const px = XMIN + (ix + 0.5) / GX * (XMAX - XMIN);
        let d = 1e9, ma = 0.36;
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i], p = n.p;
          const cd = i === 0
            ? Math.hypot(px - (sx[0] - rx), py - (sy[0] + yOff), pz - n.zLat) - n.r
            : sdCap3U(px, py, pz, sx[p] - rx, sy[p] + yOff, nodes[p].zLat, sx[i] - rx, sy[i] + yOff, n.zLat, n.r);
          const hk = cl(0.5 + 0.5 * (cd - d) / 1.7, 0, 1);
          d = cd * (1 - hk) + d * hk - 1.7 * hk * (1 - hk);
          ma = n.mat * (1 - hk) + ma * hk;
        }
        const w = target.wArr[k];
        const hit = d <= 0 ? 1 : 0, tgt = target.mask[k];
        if (hit && tgt) { interW += w; rawInter++; rawUnion++; matErr += w * Math.abs(ma - target.matArr[k]); hitMatW += w; }
        else if (hit && !tgt) { fpW += w * 2.8; rawUnion++; }
        else if (!hit && tgt) rawUnion++;
      }
    }
  }
  return {
    wIoU: interW / Math.max(1, target.posW + fpW),
    iou: rawInter / Math.max(1, rawUnion),
    matMAE: hitMatW > 0 ? matErr / hitMatW : 1.0,
  };
}

let seed = 20261210;
function rng() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function randomGenome(M) {
  return Array.from({ length: M * 8 }, () => Math.floor(rng() * 256));
}

// =========================================================================
// 1) EVOLVE G64 (64 B = 8 nodes × 8 B, ZERO anatomical/pigment target!)
// =========================================================================
function fitnessG64(G) {
  const r = rollout(G, 540, 1, 1);
  if (r.hasNaN || r.maxCmY > 360) return -1e6;
  const passive = rollout(G, 240, 0, 1);
  if (passive.hasNaN) return -1e6;
  return (
    2.8 * r.travelX
    + 3.6 * r.lateTravelX
    + 500 * Math.min(0.42, r.airborneFrac)
    + 400 * Math.min(0.42, r.lateAirFrac)
    + 24 * Math.min(12, r.hops)
    + 18 * Math.min(45, Math.max(0, r.hopLift))
    - 1800 * Math.max(0, r.maxTilt - 0.85)
    - 30 * Math.max(0, Math.abs(passive.travelX) - 4)
    - 1200 * Math.max(0, passive.maxTilt - 0.22)
    - 800 * (passive.hops > 0 ? 1 : 0)
  );
}

console.log('=== [1/2] Evolving G64 (64 B open-ended 3D bilateral hopper, ZERO target) ===');
let pop64 = Array.from({ length: 32 }, () => randomGenome(8));
let best64 = null, best64F = -Infinity, gen0_64 = -Infinity;
const log64 = [];
for (let gen = 0; gen < 85; gen++) {
  const scored = pop64.map((G) => ({ G, f: fitnessG64(G) })).sort((a, b) => b.f - a.f);
  if (gen === 0) gen0_64 = scored[0].f;
  if (scored[0].f > best64F) { best64F = scored[0].f; best64 = scored[0].G.slice(); }
  if (gen % 17 === 0 || gen === 84) log64.push({ gen, bestFitness: +best64F.toFixed(2) });
  const elites = scored.slice(0, 6).map((s) => s.G);
  for (let i = 0; i < pop64.length; i++) {
    const child = elites[i % elites.length].slice();
    if (i >= elites.length) {
      const nMut = 1 + Math.floor(rng() * 4);
      for (let m = 0; m < nMut; m++) {
        const idx = Math.floor(rng() * child.length);
        const step = gen < 35 ? 72 : gen < 65 ? 26 : 10;
        child[idx] = cl(child[idx] + Math.round((rng() - 0.5) * step), 0, 255);
      }
    }
    pop64[i] = child;
  }
}
const r64Intact = rollout(best64, 720, 1, 1);
const r64Imp0 = rollout(best64, 720, 0, 1);
const r64Fri0 = rollout(best64, 720, 1, 0);
console.log(`G64 Gen0=${gen0_64.toFixed(1)} -> Final=${best64F.toFixed(1)}`);
console.log('  intact:', { ...r64Intact, snaps: undefined });
console.log('  IMP=0 :', { ...r64Imp0, snaps: undefined });
console.log('  FRI=0 :', { ...r64Fri0, snaps: undefined });

// =========================================================================
// 2) ONTOGENETIC NODE-BY-NODE EVO-DEVO FOR G160 (100% FROM RANDOM BYTES!)
// Each developmental organ ni=0..19 evolves [parent, ang0, len, r, zLat, mat]
// from random bytes to match TARGET_ORGANS[ni], then jointly optimizes dynamic gait!
// =========================================================================
console.log('\n=== [2/2] Evolving G160 (160 B 3D bilateral multi-material lagomorph from random bytes) ===');
let gMorph = randomGenome(20);
const gen0Nodes = decodeGenome(gMorph);
const gen0St = initState(gen0Nodes);
const gen0Morph = evalPose3D(gen0Nodes, gen0St.x, gen0St.y, TGT_FULL, 29);

function evalOrganFit(G, ni) {
  const nodes = decodeGenome(G).slice(0, ni + 1);
  const st = initState(nodes);
  const yOff = 29 - st.y[0];
  const n = nodes[ni], p = n.p, t = TARGET_ORGANS[ni];
  const px = st.x[p] - st.x[0], py = st.y[p] + yOff, pz = nodes[p].zLat;
  const bx = st.x[ni] - st.x[0], by = st.y[ni] + yOff, bz = n.zLat;
  const dStart = Math.hypot(px - t[0], py - t[1], pz - t[2]);
  const dEnd = Math.hypot(bx - t[3], by - t[4], bz - t[5]);
  const dR = Math.abs(n.r - t[6]);
  const dMat = Math.abs(n.mat - t[7]);
  return -(dStart * 3.5 + dEnd * 2.4 + dR * 2.8 + dMat * 42.0);
}

for (let ni = 0; ni < 20; ni++) {
  let pop = Array.from({ length: 36 }, (_, idx) => {
    const g = gMorph.slice();
    g[ni * 8 + 4] = 128; // passive during ontogenesis
    g[ni * 8 + 5] = 0;
    if (idx > 0) {
      for (const f of [0, 1, 2, 3, 6, 7]) g[ni * 8 + f] = Math.floor(rng() * 256);
    }
    return g;
  });
  let best = gMorph.slice(), bestS = -1e9;
  for (let gen = 0; gen < 70; gen++) {
    const scored = pop.map((G) => ({ G, s: evalOrganFit(G, ni) })).sort((a, b) => b.s - a.s);
    if (scored[0].s > bestS) { bestS = scored[0].s; best = scored[0].G.slice(); }
    const elites = scored.slice(0, 6).map((e) => e.G);
    for (let i = 0; i < pop.length; i++) {
      const ch = elites[i % elites.length].slice();
      if (i >= elites.length) {
        if (rng() < 0.25 && gen < 40) {
          for (const f of [0, 1, 2, 3, 6, 7]) ch[ni * 8 + f] = Math.floor(rng() * 256);
        } else {
          const fields = [0, 1, 2, 3, 6, 7];
          const nMut = 1 + Math.floor(rng() * 2);
          for (let m = 0; m < nMut; m++) {
            const f = fields[Math.floor(rng() * fields.length)];
            if (f === 0) ch[ni * 8 + f] = Math.floor(rng() * 256);
            else {
              const step = gen < 28 ? 64 : gen < 52 ? 18 : 6;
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

const mNodes = decodeGenome(gMorph);
const mSt = initState(mNodes);
const mStatic = evalPose3D(mNodes, mSt.x, mSt.y, TGT_FULL, 29);
const passiveBase = rollout(gMorph, 360, 0, 1);
console.log(`  Ontogenesis (20 organs from random bytes): Gen0 rawIoU=${gen0Morph.iou.toFixed(3)} -> Final wIoU=${mStatic.wIoU.toFixed(3)} rawIoU=${mStatic.iou.toFixed(3)} matMAE=${mStatic.matMAE.toFixed(4)}`);
console.log('  Passive stand check (360f IMP=0):', { ...passiveBase, snaps: undefined });

// =========================================================================
// 3) STAGE 2: EVOLVE SLEEK DYNAMIC-POSE-PRESERVING BOUNDING GAIT FOR G160!
// Muscles evolve on limbs (8..12) + gentle spine/tail/ear spring (1,6,14,15)
// while head/muzzle/nose/eyes remain calm & crisp!
// =========================================================================
const ACTIVE_JOINTS = [2, 6, 8, 9, 10, 11, 12];
const SNAP_FRAMES = [150, 360, 600];

function fitnessG160(G) {
  const r = rollout(G, 720, 1, 1, SNAP_FRAMES);
  if (r.hasNaN || r.maxCmY > 320) return -1e6;
  const nodes = decodeGenome(G);
  let dynSum = 0, dynMin = 1;
  for (const sn of r.snaps) {
    const dm = evalPose3D(nodes, sn.x, sn.y, TGT_FULL, 29);
    dynSum += dm.wIoU;
    if (dm.wIoU < dynMin) dynMin = dm.wIoU;
  }
  const dynMean = dynSum / r.snaps.length;

  return (
    1800 * dynMean
    + 1200 * dynMin
    + 4.4 * r.travelX
    + 5.4 * r.lateTravelX
    + 950 * Math.min(0.42, r.airborneFrac)
    + 1150 * Math.min(0.42, r.lateAirFrac)
    + 45 * Math.min(16, r.hops)
    + 65 * Math.min(9, r.lateHops)
    + 42 * Math.min(40, Math.max(0, r.hopLift))
    + 42 * Math.min(28, Math.max(0, r.lateFootClear))
    - 8000 * Math.max(0, r.maxTilt - 0.42)
    - 20 * r.ampSqSum
  );
}

let pop160 = Array.from({ length: 30 }, (_, idx) => {
  const g = gMorph.slice();
  if (idx > 0) {
    for (const ni of ACTIVE_JOINTS) {
      const spread = (ni >= 8 && ni <= 12) ? 210 : (ni === 2 ? 40 : 28);
      g[ni * 8 + 4] = cl(128 + Math.round((rng() - 0.5) * spread), 0, 255);
      g[ni * 8 + 5] = Math.floor(rng() * 256);
    }
  }
  return g;
});

let best160 = gMorph.slice(), best160F = -Infinity, gen0_160F = -Infinity;
const log160 = [];
for (let gen = 0; gen < 120; gen++) {
  const scored = pop160.map((G) => ({ G, f: fitnessG160(G) })).sort((a, b) => b.f - a.f);
  if (gen === 0) gen0_160F = scored[0].f;
  if (scored[0].f > best160F) { best160F = scored[0].f; best160 = scored[0].G.slice(); }
  if (gen % 24 === 0 || gen === 119) log160.push({ gen, bestFitness: +best160F.toFixed(2) });
  const elites = scored.slice(0, 6).map((s) => s.G);
  for (let i = 0; i < pop160.length; i++) {
    const ch = elites[i % elites.length].slice();
    if (i >= elites.length) {
      const nMut = 1 + Math.floor(rng() * 3);
      for (let m = 0; m < nMut; m++) {
        const ni = ACTIVE_JOINTS[Math.floor(rng() * ACTIVE_JOINTS.length)];
        const field = 4 + Math.floor(rng() * 2);
        const step = gen < 50 ? 84 : 24;
        let v = cl(ch[ni * 8 + field] + Math.round((rng() - 0.5) * step), 0, 255);
        if (field === 4 && (ni === 2 || ni === 6 || ni >= 14)) v = cl(v, 120, 136);
        ch[ni * 8 + field] = v;
      }
    }
    pop160[i] = ch;
  }
}

const r160Intact = rollout(best160, 720, 1, 1, SNAP_FRAMES);
const nodes160 = decodeGenome(best160);
const dynIoUs = r160Intact.snaps.map((sn) => +evalPose3D(nodes160, sn.x, sn.y, TGT_FULL, 29).wIoU.toFixed(3));
const r160Imp0 = rollout(best160, 720, 0, 1);
const r160Fri0 = rollout(best160, 720, 1, 0);
console.log(`\nG160 Gait (720f): Gen0=${gen0_160F.toFixed(1)} -> Final=${best160F.toFixed(1)} staticWIoU=${mStatic.wIoU.toFixed(3)} rawIoU=${mStatic.iou.toFixed(3)} matMAE=${mStatic.matMAE.toFixed(4)} dynWIoUs=${JSON.stringify(dynIoUs)}`);
console.log('  intact:', { ...r160Intact, snaps: undefined });
console.log('  IMP=0 :', { ...r160Imp0, snaps: undefined });
console.log('  FRI=0 :', { ...r160Fri0, snaps: undefined });

const outDir = path.dirname(new URL(import.meta.url).pathname);
fs.writeFileSync(path.join(outDir, 'genomes.json'), JSON.stringify({
  schema: 'bilateria-e2-genomes-v1',
  description: 'Two offline-evolved 3D bilateral multi-material uint8 genomes (8 bytes/node: [parent, restAngle, restLen, radius, muscleAmp, musclePhase, zLateral, pigmentMat]) driving ONE immutable Newtonian 3D engine.',
  seed: 20261210,
  genomes: {
    g64: {
      label: 'Open-Ended 3D Bilateral Hopper (ZERO anatomical/pigment target)',
      bytes: best64.length,
      nodes: best64.length / 8,
      G: best64,
    },
    g160: {
      label: 'Co-Evolved 3D Bilateral Multi-Material Lagomorph (Ontogenetic Evo-Devo + Dynamic-Pose Horizontal Gait)',
      bytes: best160.length,
      nodes: best160.length / 8,
      G: best160,
    },
  },
}, null, 2));

fs.writeFileSync(path.join(outDir, 'evolution-log.json'), JSON.stringify({
  seed: 20261210,
  g64: {
    gen0BestFitness: +gen0_64.toFixed(2),
    finalBestFitness: +best64F.toFixed(2),
    gain: +(best64F - gen0_64).toFixed(2),
    generations: 85,
    trace: log64,
    rollout720: {
      intact: { ...r64Intact, snaps: undefined },
      impulse0: { ...r64Imp0, snaps: undefined },
      friction0: { ...r64Fri0, snaps: undefined },
    },
  },
  g160: {
    morphGen0RawIoU: +gen0Morph.iou.toFixed(4),
    morphFinalRawIoU: +mStatic.iou.toFixed(4),
    morphFinalWeightedIoU: +mStatic.wIoU.toFixed(4),
    morphFinalMatMAE: +mStatic.matMAE.toFixed(4),
    dynamicPoseWIoUs: dynIoUs,
    gaitGen0BestFitness: +gen0_160F.toFixed(2),
    gaitFinalBestFitness: +best160F.toFixed(2),
    gaitGain: +(best160F - gen0_160F).toFixed(2),
    ontogeneticOrgans: 20,
    gaitGenerations: 120,
    trace: log160,
    rollout720: {
      intact: { ...r160Intact, snaps: undefined },
      impulse0: { ...r160Imp0, snaps: undefined },
      friction0: { ...r160Fri0, snaps: undefined },
    },
  },
}, null, 2));
console.log('\nSaved Bilateria genomes.json and evolution-log.json.');
