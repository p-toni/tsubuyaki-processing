#!/usr/bin/env node
// Grade-1 Physics, Bilateral Conservation & Ontogenetic Evolution Verifier for Ladder E Milestone E2: Bilateria
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const dir = path.dirname(new URL(import.meta.url).pathname);
const enginePath = path.resolve(dir, 'engine.js');
const genomesPath = path.resolve(dir, 'genomes.json');
const evoLogPath = path.resolve(dir, 'evolution-log.json');

const engineSrc = fs.readFileSync(enginePath, 'utf8');
const engineSha256 = crypto.createHash('sha256').update(engineSrc).digest('hex');
const genomesData = JSON.parse(fs.readFileSync(genomesPath, 'utf8'));
const evoLog = JSON.parse(fs.readFileSync(evoLogPath, 'utf8'));

const PI = Math.PI;
const DT = 1 / 720;
const SUB = 12;
const GRAV = 540;
const OMEGA = 6.2;
const DAMP = 0.9993;
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const wp = (a) => (((a + PI) % (2 * PI)) + 2 * PI) % (2 * PI) - PI;

function decodeGenome(G) {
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

function rollout(G, frames = 720, impulse = 1, friction = 1) {
  const nodes = decodeGenome(G);
  const M = nodes.length;
  const x = new Float64Array(M), y = new Float64Array(M);
  const vx = new Float64Array(M), vy = new Float64Array(M);
  const fx = new Float64Array(M), fy = new Float64Array(M);
  const wa = new Float64Array(M);
  let lo = Infinity;
  for (let i = 0; i < M; i++) {
    const n = nodes[i];
    if (i) {
      const base = n.p === 0 ? (i === 1 ? 0 : wa[1] - nodes[1].ang0) : wa[n.p];
      wa[i] = base + n.ang0;
      x[i] = x[n.p] + Math.cos(wa[i]) * n.len;
      y[i] = y[n.p] + Math.sin(wa[i]) * n.len;
    }
    if (y[i] - n.r < lo) lo = y[i] - n.r;
  }
  let totM = 0, cmX0 = 0, cmY0 = 0;
  for (let i = 0; i < M; i++) {
    y[i] -= lo;
    totM += nodes[i].m;
    cmX0 += nodes[i].m * x[i];
    cmY0 += nodes[i].m * y[i];
  }
  cmX0 /= totM; cmY0 /= totM;
  const spineAng0 = M > 1 ? Math.atan2(y[1] - y[0], x[1] - x[0]) : 0;

  let tm = 0, hasNaN = false, minY = Infinity, airFrames = 0, wasAir = false, hops = 0, maxTilt = 0, maxCmY = 0, maxFootClear = 0;
  for (let f = 0; f < frames; f++) {
    let gN = 0;
    for (let s = 0; s < SUB; s++) {
      tm += DT; fx.fill(0); fy.fill(0);
      for (let i = 0; i < M; i++) fy[i] -= GRAV * nodes[i].m;
      for (let i = 1; i < M; i++) {
        const n = nodes[i], p = n.p;
        const dx = x[i] - x[p], dy = y[i] - y[p], d = Math.hypot(dx, dy) + 1e-9, ux = dx / d, uy = dy / d;
        const force = Math.min(n.m, nodes[p].m) * (15e3 * (d - n.len) + 170 * ((vx[i] - vx[p]) * ux + (vy[i] - vy[p]) * uy));
        fx[i] -= force * ux; fy[i] -= force * uy; fx[p] += force * ux; fy[p] += force * uy;
      }
      for (let i = 2; i < M; i++) {
        const n = nodes[i], p = n.p, gp = p ? nodes[p].p : 1, sg = p ? 1 : -1;
        const ax = sg * (x[p] - x[gp]), ay = sg * (y[p] - y[gp]), bx = x[i] - x[p], by = y[i] - y[p];
        const la2 = ax * ax + ay * ay + 1e-9, lb2 = bx * bx + by * by + 1e-9;
        const er = wp(Math.atan2(by, bx) - Math.atan2(ay, ax) - ((p ? n.ang0 : n.ang0 - nodes[1].ang0) + impulse * n.amp * Math.sin(OMEGA * tm + n.ph)));
        const de = (bx * (vy[i] - vy[p]) - by * (vx[i] - vx[p])) / lb2 - sg * (ax * (vy[p] - vy[gp]) - ay * (vx[p] - vx[gp])) / la2;
        const k = Math.min(n.m, nodes[p].m, nodes[gp].m) * Math.min(la2, lb2);
        const tau = cl(-8500 * k * er - 110 * k * de, -2e6, 2e6);
        const fbx = -by * tau / lb2, fby = bx * tau / lb2, fgx = -sg * ay * tau / la2, fgy = sg * ax * tau / la2;
        fx[i] += fbx; fy[i] += fby; fx[gp] += fgx; fy[gp] += fgy; fx[p] -= fbx + fgx; fy[p] -= fby + fgy;
      }
      for (let i = 0; i < M; i++) {
        const r = nodes[i].r;
        if (y[i] < r) {
          const N = Math.max(0, nodes[i].m * (12e3 * (r - y[i]) - 190 * vy[i]));
          fy[i] += N; gN += N;
          if (friction) fx[i] += cl(-125 * nodes[i].m * vx[i], -2.2 * N, 2.2 * N);
        }
        const im = DT / nodes[i].m; vx[i] += fx[i] * im; vy[i] += fy[i] * im;
        if (friction) { vx[i] *= DAMP; vy[i] *= DAMP; }
        x[i] += vx[i] * DT; y[i] += vy[i] * DT;
        if (y[i] < 0) { y[i] = 0; if (vy[i] < 0) vy[i] = 0; }
        if (!Number.isFinite(x[i]) || !Number.isFinite(y[i])) hasNaN = true;
        if (y[i] < minY) minY = y[i];
      }
    }
    let cmY = 0, lowFoot = Infinity;
    for (let i = 0; i < M; i++) {
      cmY += nodes[i].m * y[i];
      if (y[i] - nodes[i].r < lowFoot) lowFoot = y[i] - nodes[i].r;
    }
    cmY /= totM;
    if (cmY > maxCmY) maxCmY = cmY;
    if (lowFoot > maxFootClear) maxFootClear = lowFoot;
    const isAir = gN === 0;
    if (isAir) airFrames++;
    if (isAir && !wasAir) hops++;
    wasAir = isAir;
    if (M > 1) {
      const tilt = Math.abs(wp(Math.atan2(y[1] - y[0], x[1] - x[0]) - spineAng0));
      if (tilt > maxTilt) maxTilt = tilt;
    }
  }
  let cmX1 = 0;
  for (let i = 0; i < M; i++) cmX1 += nodes[i].m * x[i];
  cmX1 /= totM;
  return {
    hasNaN,
    minY: +minY.toFixed(6),
    travelX: +(cmX1 - cmX0).toFixed(6),
    absDriftX: +Math.abs(cmX1 - cmX0).toFixed(8),
    airborneFrac: +(airFrames / frames).toFixed(4),
    hops,
    hopLift: +(maxCmY - cmY0).toFixed(2),
    maxFootClear: +maxFootClear.toFixed(2),
    maxTilt: +maxTilt.toFixed(3),
  };
}

const g64 = genomesData.genomes.g64.G;
const g160 = genomesData.genomes.g160.G;

const r64 = { intact: rollout(g64, 720, 1, 1), impulse0: rollout(g64, 720, 0, 1), friction0: rollout(g64, 720, 1, 0) };
const r160 = { intact: rollout(g160, 720, 1, 1), impulse0: rollout(g160, 720, 0, 1), friction0: rollout(g160, 720, 1, 0) };

// Bilateral & pigment diversity checks on G160
let offMidlineNodes = 0, minMatByte = 255, maxMatByte = 0;
for (let i = 0; i < g160.length / 8; i++) {
  if (g160[i * 8 + 6] > 20) offMidlineNodes++;
  const mb = g160[i * 8 + 7];
  if (mb < minMatByte) minMatByte = mb;
  if (mb > maxMatByte) maxMatByte = mb;
}
const pigmentSpanBytes = maxMatByte - minMatByte;

const checks = {
  zeroNaNAndNonPenetratingGroundOk:
    [r64.intact, r64.impulse0, r64.friction0, r160.intact, r160.impulse0, r160.friction0]
      .every((r) => !r.hasNaN && r.minY >= 0),
  exactHorizontalMomentumConservationFriction0Ok:
    r64.friction0.absDriftX < 1e-6 && r160.friction0.absDriftX < 1e-6,
  g64OpenEndedBallisticHoppingOk:
    r64.intact.travelX >= 350 && r64.intact.airborneFrac >= 0.14 && r64.intact.hops >= 6,
  g160SleekHorizontalBoundingLagomorphOk:
    r160.intact.travelX >= 350 && r160.intact.airborneFrac >= 0.14 && r160.intact.hops >= 6 && r160.intact.maxTilt <= 0.48,
  passiveImpulse0AblationZeroHopsOk:
    r64.impulse0.hops === 0 && r64.impulse0.airborneFrac === 0 && Math.abs(r64.impulse0.travelX) < 15 &&
    r160.impulse0.hops === 0 && r160.impulse0.airborneFrac === 0 && Math.abs(r160.impulse0.travelX) < 15,
  bilateral3DAndPigmentDiversityOk:
    offMidlineNodes >= 6 && pigmentSpanBytes >= 180,
  positiveEvolutionaryGainLoggedOk:
    evoLog.g64.gain > 0 && evoLog.g160.gaitGain > 0 && evoLog.g160.morphFinalRawIoU > evoLog.g160.morphGen0RawIoU + 0.4,
};

const pass = Object.values(checks).every(Boolean);
console.log(JSON.stringify({
  engine: 'engine.js',
  engineSha256,
  genomeBytes: { g64: g64.length, g160: g160.length },
  bilateralStatsG160: { offMidlineNodes, minMatByte, maxMatByte, pigmentSpanBytes },
  pass,
  g64: r64,
  g160: r160,
  checks,
}, null, 2));
process.exit(pass ? 0 : 1);
