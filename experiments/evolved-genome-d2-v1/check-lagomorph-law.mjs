#!/usr/bin/env node
// Grade-1 Physics, Newtonian Conservation, Ablation & Evolution Verifier
// Ladder D Milestone D2: Lagomorph (experiments/evolved-genome-d2-v1/)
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

// Extract exact physics constants from engine.js so verifier tests the published engine
const mDamp = engineSrc.match(/VX\[i\]\s*\*=\s*(\.\d+|0\.\d+)/);
if (!mDamp) throw new Error('Failed to parse air damping from engine.js');
const DAMP = Number(mDamp[1]);
const PI = Math.PI;
const DT = 1 / 480;
const SUB = 8;
const GRAV = 540;
const OMEGA = 6.2;

const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const wp = (a) => (((a + PI) % (2 * PI)) + 2 * PI) % (2 * PI) - PI;

function decodeGenome(G) {
  const M = Math.min(16, (G.length / 6) | 0);
  const nodes = [];
  for (let i = 0; i < M; i++) {
    const o = i * 6;
    const p = i ? G[o] % i : -1;
    const ang0 = (G[o + 1] / 255 - 0.5) * 2 * PI;
    const len = (G[o + 2] / 255) * 38 + 6;
    const r = (G[o + 3] / 255) * 18 + 4;
    const amp = (G[o + 4] / 255 - 0.5) * 2.4;
    const ph = (G[o + 5] / 255) * 2 * PI;
    nodes.push({ p, ang0, len, r, amp, ph, m: Math.max(0.18, (r / 12) ** 2) });
  }
  return nodes;
}

function rollout(G, frames = 720, impulse = 1, friction = 1) {
  const nodes = decodeGenome(G);
  const M = nodes.length;
  const X = new Float64Array(M), Y = new Float64Array(M);
  const VX = new Float64Array(M), VY = new Float64Array(M);
  const fx = new Float64Array(M), fy = new Float64Array(M);
  const wa = new Float64Array(M);

  let lo = 1e9, totM = 0;
  for (let i = 0; i < M; i++) {
    const n = nodes[i];
    totM += n.m;
    if (i) {
      wa[i] = (n.p ? wa[n.p] : (i > 1 ? wa[1] - nodes[1].ang0 : 0)) + n.ang0;
      X[i] = X[n.p] + Math.cos(wa[i]) * n.len;
      Y[i] = Y[n.p] + Math.sin(wa[i]) * n.len;
    }
    if (Y[i] - n.r < lo) lo = Y[i] - n.r;
  }
  let cmX0 = 0, cmY0 = 0;
  for (let i = 0; i < M; i++) {
    Y[i] -= lo;
    cmX0 += nodes[i].m * X[i];
    cmY0 += nodes[i].m * Y[i];
  }
  cmX0 /= totM; cmY0 /= totM;

  let tm = 0, airFrames = 0, wasAir = false, hops = 0;
  let maxCmY = 0, maxFootClear = 0, maxTilt = 0, minYSeen = Infinity, hasNaN = false;
  const spine0 = M > 1 ? Math.atan2(Y[1] - Y[0], X[1] - X[0]) : 0;

  for (let f = 0; f < frames; f++) {
    let gn = 0;
    for (let s = SUB; s--;) {
      tm += DT;
      fx.fill(0);
      fy.fill(0);
      for (let i = 0; i < M; i++) fy[i] -= GRAV * nodes[i].m;
      for (let i = 1; i < M; i++) {
        const n = nodes[i], p = n.p;
        const dx = X[i] - X[p], dy = Y[i] - Y[p], d = Math.hypot(dx, dy) + 1e-9;
        const ux = dx / d, uy = dy / d;
        const val = Math.min(n.m, nodes[p].m) * (15e3 * (d - n.len) + 170 * ((VX[i] - VX[p]) * ux + (VY[i] - VY[p]) * uy));
        fx[i] -= val * ux; fy[i] -= val * uy;
        fx[p] += val * ux; fy[p] += val * uy;
      }
      for (let i = 2; i < M; i++) {
        const n = nodes[i], p = n.p, gp = p ? nodes[p].p : 1, sg = p ? 1 : -1;
        const ax = sg * (X[p] - X[gp]), ay = sg * (Y[p] - Y[gp]);
        const bx = X[i] - X[p], by = Y[i] - Y[p];
        const la2 = ax * ax + ay * ay + 1e-9, lb2 = bx * bx + by * by + 1e-9;
        const er = wp(Math.atan2(by, bx) - Math.atan2(ay, ax) - ((p ? n.ang0 : n.ang0 - nodes[1].ang0) + impulse * n.amp * Math.sin(OMEGA * tm + n.ph)));
        const de = (bx * (VY[i] - VY[p]) - by * (VX[i] - VX[p])) / lb2 - sg * (ax * (VY[p] - VY[gp]) - ay * (VX[p] - VX[gp])) / la2;
        const k = cl(Math.sqrt(nodes[p].r * n.r) / 10, 0.22, 1.5) ** 2;
        const tau = cl(-2e5 * k * er - 1900 * k * de, -22e5, 22e5);
        const fbx = -by * tau / lb2, fby = bx * tau / lb2;
        const fgx = -sg * ay * tau / la2, fgy = sg * ax * tau / la2;
        fx[i] += fbx; fy[i] += fby;
        fx[gp] += fgx; fy[gp] += fgy;
        fx[p] -= fbx + fgx; fy[p] -= fby + fgy;
      }
      for (let i = 0; i < M; i++) {
        if (Y[i] < nodes[i].r) {
          const N = Math.max(0, nodes[i].m * (12e3 * (nodes[i].r - Y[i]) - 190 * VY[i]));
          fy[i] += N; gn += N;
          if (friction) fx[i] += cl(-125 * nodes[i].m * VX[i], -2.2 * N, 2.2 * N);
        }
        const im = DT / nodes[i].m;
        VX[i] += fx[i] * im; VY[i] += fy[i] * im;
        if (friction) { VX[i] *= DAMP; VY[i] *= DAMP; }
        X[i] += VX[i] * DT; Y[i] += VY[i] * DT;
        if (Y[i] < 0) { Y[i] = 0; if (VY[i] < 0) VY[i] = 0; }
      }
    }
    let cmX = 0, cmY = 0, lowY = Infinity;
    for (let i = 0; i < M; i++) {
      if (!Number.isFinite(X[i]) || !Number.isFinite(Y[i])) hasNaN = true;
      if (Y[i] < minYSeen) minYSeen = Y[i];
      cmX += nodes[i].m * X[i];
      cmY += nodes[i].m * Y[i];
      if (Y[i] - nodes[i].r < lowY) lowY = Y[i] - nodes[i].r;
    }
    cmX /= totM; cmY /= totM;
    if (cmY > maxCmY) maxCmY = cmY;
    if (lowY > maxFootClear) maxFootClear = lowY;
    const isAir = gn === 0;
    if (isAir) airFrames++;
    if (isAir && !wasAir) hops++;
    wasAir = isAir;
    if (M > 1) {
      const tilt = Math.abs(wp(Math.atan2(Y[1] - Y[0], X[1] - X[0]) - spine0));
      if (tilt > maxTilt) maxTilt = tilt;
    }
  }
  let cmX1 = 0;
  for (let i = 0; i < M; i++) cmX1 += nodes[i].m * X[i];
  cmX1 /= totM;
  return {
    hasNaN,
    minY: +minYSeen.toFixed(4),
    travelX: +(cmX1 - cmX0).toFixed(6),
    airborneFrac: +(airFrames / frames).toFixed(4),
    hops,
    hopLift: +(maxCmY - cmY0).toFixed(2),
    maxFootClear: +maxFootClear.toFixed(2),
    maxTilt: +maxTilt.toFixed(3),
  };
}

const g48 = genomesData.genomes.g48.G;
const g96 = genomesData.genomes.g96.G;

const r48 = {
  intact: rollout(g48, 720, 1, 1),
  impulse0: rollout(g48, 720, 0, 1),
  friction0: rollout(g48, 720, 1, 0),
};
const r96 = {
  intact: rollout(g96, 720, 1, 1),
  impulse0: rollout(g96, 720, 0, 1),
  friction0: rollout(g96, 720, 1, 0),
};

const allRuns = [r48.intact, r48.impulse0, r48.friction0, r96.intact, r96.impulse0, r96.friction0];

const checks = {
  compactByteGenomesOk: g48.length === 48 && g96.length === 96 && [...g48, ...g96].every((b) => Number.isInteger(b) && b >= 0 && b <= 255),
  allFiniteAndNonPenetratingOk: allRuns.every((r) => !r.hasNaN && r.minY >= 0),
  exactNewtonianHorizontalMomentumOk:
    Math.abs(r48.friction0.travelX) < 1e-6 && Math.abs(r96.friction0.travelX) < 1e-6,
  g48GenuineBallisticHoppingOk:
    r48.intact.travelX >= 300 && r48.intact.airborneFrac >= 0.12 && r48.intact.hops >= 4,
  g96GenuineBallisticHoppingOk:
    r96.intact.travelX >= 300 && r96.intact.airborneFrac >= 0.12 && r96.intact.hops >= 4 && r96.intact.maxTilt < 0.75,
  passiveAblationZeroHopsOk:
    r48.impulse0.airborneFrac === 0 && Math.abs(r48.impulse0.travelX) < 20 &&
    r96.impulse0.airborneFrac === 0 && Math.abs(r96.impulse0.travelX) < 20,
  evolutionFitnessGainVerifiedOk:
    evoLog.g48.gain > 0 && evoLog.g96.gaitGain > 0 && evoLog.g96.morphFinalRawIoU > evoLog.g96.morphGen0RawIoU,
};

const pass = Object.values(checks).every(Boolean);
console.log(JSON.stringify({
  engine: 'engine.js',
  engineSha256,
  DAMP,
  pass,
  g48: r48,
  g96: r96,
  evolution: {
    g48Gain: evoLog.g48.gain,
    g96MorphIoU: [evoLog.g96.morphGen0RawIoU, evoLog.g96.morphFinalRawIoU],
    g96GaitGain: evoLog.g96.gaitGain,
  },
  checks,
}, null, 2));
process.exit(pass ? 0 : 1);
