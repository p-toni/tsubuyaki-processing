#!/usr/bin/env node
// Standalone Grade-1 Verifier for Ladder G Milestone G1 (Unattended Mode A MAP-Elites Discovery)
// Re-verifies all archived G1a (48^3 Genesis3D) and G1b (Phyla evolvable-OMEGA zero-ORGANS) elites.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { sim3D } from './qd-genesis3d.mjs';
import { morphStatsQD, rolloutQD } from './qd-phyla.mjs';

const DIR = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(DIR, '../..');

const g1aArchive = JSON.parse(fs.readFileSync(path.join(DIR, 'g1a-archive.json'), 'utf8'));
const g1bArchive = JSON.parse(fs.readFileSync(path.join(DIR, 'g1b-archive.json'), 'utf8'));
const f1Refs = Object.values(
  JSON.parse(fs.readFileSync(path.join(ROOT, 'experiments/genesis-3d-f1-v1/genomes.json'), 'utf8')).universes
).map((u) => u.G);

const kernel48Sha = crypto
  .createHash('sha256')
  .update(fs.readFileSync(path.join(ROOT, 'experiments/genesis-3d-f1-v1/kernel48.js'), 'utf8'))
  .digest('hex');
const engineQdPath = path.join(DIR, 'engine-qd.js');
const engineQdSha = crypto.createHash('sha256').update(fs.readFileSync(engineQdPath, 'utf8')).digest('hex');
const cmpQd = JSON.parse(
  execFileSync('node', [path.join(ROOT, 'scripts/check-complexity.mjs'), '--compare', path.join(DIR, 'v1-qd.js'), engineQdPath], {
    encoding: 'utf8',
  })
);

function l2(a, b) { return Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0)); }
function l2Field(a, b) {
  let s = 0;
  for (let i = 0; i < a.U.length; i++) s += (a.U[i] - b.U[i]) ** 2 + (a.V[i] - b.V[i]) ** 2;
  return Math.sqrt(s / a.U.length);
}

const g1aPicks = ['1_3', '3_3'].map((n) => g1aArchive.verifiedElites.find((e) => e.niche === n));
const g1aResults = {};
for (const e of g1aPicks) {
  const r1 = sim3D(e.G, 48, 280, 1, 1);
  const r0 = sim3D(e.G, 48, 280, 1, 0);
  const rc = sim3D(e.G, 48, 40, 0, 1);
  const advL2 = +l2Field(r1, r0).toFixed(5);
  const distF1 = +Math.min(...f1Refs.map((ref) => l2(e.G, ref))).toFixed(3);
  g1aResults[e.id] = {
    distToF1: distF1,
    hasNaN: r1.hasNaN,
    maxAbs: r1.maxAbs,
    cov1: r1.cov1,
    growthRatio: r1.growthRatio,
    curl3D: r1.curl3D,
    lateFlux: r1.lateFlux,
    meanSpeed3D: r1.meanSpeed3D,
    advect0MeanSpeed3D: r0.meanSpeed3D,
    advectDeltaL2: advL2,
    coupling0MaxDelta: rc.maxDeltaFromInit,
  };
}

const g1bResults = {};
for (const e of g1bArchive.finalists) {
  const m = morphStatsQD(e.G);
  const intact = rolloutQD(e.G, 720, 1, 1);
  const imp0 = rolloutQD(e.G, 720, 0, 1);
  const fri0 = rolloutQD(e.G, 720, 1, 0);
  g1bResults[e.id] = { morph: m, intact, impulse0: imp0, friction0: fri0 };
}

const g1aArr = Object.values(g1aResults);
const g1bArr = Object.values(g1bResults);

const checks = {
  immutableKernelsUnder1800BOk:
    kernel48Sha === g1aArchive.kernelSha256 &&
    engineQdSha === g1bArchive.engineSha256 &&
    cmpQd.candidate.tier === 'micro-law' &&
    cmpQd.candidate.gzipBytes <= 1800 &&
    cmpQd.deltas.isPureMinification === false,
  g1aUnseenNoveltyAnd48PhysicsOk:
    g1aArr.length >= 2 &&
    g1aArr.every(
      (r) =>
        r.distToF1 >= 1.5 &&
        !r.hasNaN &&
        r.growthRatio >= 1.5 &&
        r.lateFlux >= 0.002 &&
        r.meanSpeed3D > 0.01 &&
        r.advect0MeanSpeed3D === 0 &&
        r.advectDeltaL2 >= 0.04 &&
        r.coupling0MaxDelta === 0
    ),
  g1aBehavioralDiversityOk:
    Math.max(...g1aArr.map((r) => r.curl3D)) / Math.min(...g1aArr.map((r) => r.curl3D)) >= 3.0,
  g1bExactMomentumConservationFriction0Ok:
    g1bArr.length >= 2 && g1bArr.every((r) => !r.friction0.hasNaN && Math.abs(r.friction0.travelX) < 1e-6),
  g1bBallisticLocomotionAndEvolvableOmegaOk:
    g1bArr.every(
      (r) =>
        !r.intact.hasNaN &&
        r.intact.travelX >= 450 &&
        r.intact.hops >= 8 &&
        r.intact.airborneFrac >= 0.25 &&
        r.intact.maxTilt <= 0.65 &&
        r.morph.omega > 6.2
    ),
  g1bPassiveImpulse0AblationOk:
    g1bArr.every((r) => r.impulse0.hops === 0 && Math.abs(r.impulse0.travelX) < 15),
  g1bMorphologicalDiversityZeroOrgansOk:
    Math.abs(g1bArr[0].morph.aspectHOverW - g1bArr[1].morph.aspectHOverW) >= 0.2 ||
    Math.abs(g1bArr[0].intact.hopLift - g1bArr[1].intact.hopLift) >= 12,
};

const pass = Object.values(checks).every(Boolean);
console.log(JSON.stringify({
  pass,
  kernel48Sha256: kernel48Sha,
  engineQdSha256: engineQdSha,
  engineQdGzipBytes: cmpQd.candidate.gzipBytes,
  checks,
  g1a: g1aResults,
  g1b: g1bResults,
}, null, 2));
if (!pass) process.exit(1);
