#!/usr/bin/env node
// Grade-1 Physical, Conservation, Ablation, Complexity & Multi-Phyla Diversity Verifier
// for Ladder F Milestone F2: Phyla (experiments/phyla-evo-f2-v1/)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { decodeGenome, initState, rollout } from './evolve-genomes.mjs';

const DIR = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(DIR, '../..');
const enginePath = path.join(DIR, 'engine.js');
const baselinePath = path.join(DIR, 'v1.js');
const genomesPath = path.join(DIR, 'genomes.json');
const logPath = path.join(DIR, 'evolution-log.json');

const engineSrc = fs.readFileSync(enginePath, 'utf8');
const engineSha256 = crypto.createHash('sha256').update(engineSrc).digest('hex');

const cmpOut = JSON.parse(
  execFileSync('node', [path.join(ROOT, 'scripts/check-complexity.mjs'), '--compare', baselinePath, enginePath], {
    encoding: 'utf8',
  })
);
const genomesData = JSON.parse(fs.readFileSync(genomesPath, 'utf8'));
const evoLog = JSON.parse(fs.readFileSync(logPath, 'utf8'));

function analyzeMorphology(G) {
  const nodes = decodeGenome(G);
  const st = initState(nodes);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, maxZ = 0;
  let fawnFrac = 0, emeraldFrac = 0, ivoryFrac = 0, obsidianFrac = 0, roseFrac = 0;
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (st.x[i] - n.r < minX) minX = st.x[i] - n.r;
    if (st.x[i] + n.r > maxX) maxX = st.x[i] + n.r;
    if (st.y[i] - n.r < minY) minY = st.y[i] - n.r;
    if (st.y[i] + n.r > maxY) maxY = st.y[i] + n.r;
    if (n.zLat > maxZ) maxZ = n.zLat;
    if (n.mat < 0.12) obsidianFrac++;
    else if (n.mat < 0.36) fawnFrac++;
    else if (n.mat < 0.62) emeraldFrac++;
    else if (n.mat < 0.84) roseFrac++;
    else ivoryFrac++;
  }
  const M = nodes.length;
  const width = maxX - minX;
  const height = maxY - minY;
  return {
    nodes: M,
    bytes: G.length,
    width: +width.toFixed(2),
    height: +height.toFixed(2),
    aspectHOverW: +(height / Math.max(1e-6, width)).toFixed(3),
    maxZLat: +maxZ.toFixed(2),
    pigmentFractions: {
      obsidian: +(obsidianFrac / M).toFixed(3),
      fawn: +(fawnFrac / M).toFixed(3),
      emerald: +(emeraldFrac / M).toFixed(3),
      rose: +(roseFrac / M).toFixed(3),
      ivory: +(ivoryFrac / M).toFixed(3),
    },
  };
}

const results = {};
for (const [name, entry] of Object.entries(genomesData.genomes)) {
  const G = entry.G;
  const intact = rollout(G, 720, 1, 1);
  const impulse0 = rollout(G, 720, 0, 1);
  const friction0 = rollout(G, 720, 1, 0);
  const morph = analyzeMorphology(G);
  results[name] = { bytes: G.length, nodes: G.length / 8, morph, intact, impulse0, friction0 };
}

const rab = results.g_rabbit;
const frg = results.g_frog;
const opn = results.g_open;

// Verify zero hardcoded species anatomy in engine.js
const forbiddenSpeciesStrings = /(rabbit|bunny|frog|toad|amphib|ear|tail|snout|thigh)/i;
const zeroSpeciesCodeInEngine = !forbiddenSpeciesStrings.test(engineSrc);

const checks = {
  singleImmutable1800BEngineZeroSpeciesCodeOk:
    cmpOut.candidate.tier === 'micro-law' &&
    cmpOut.candidate.gzipBytes <= 1800 &&
    cmpOut.candidate.tokenCount <= 4500 &&
    cmpOut.deltas.isPureMinification === false &&
    zeroSpeciesCodeInEngine &&
    opn.bytes === 64 &&
    rab.bytes === 160 &&
    frg.bytes === 160,

  allRolloutsFiniteZeroNaNOk: [opn, rab, frg].every(
    (r) => !r.intact.hasNaN && !r.impulse0.hasNaN && !r.friction0.hasNaN
  ),

  exactMomentumConservationFriction0All3Ok: [opn, rab, frg].every(
    (r) => Math.abs(r.friction0.travelX) < 1e-6
  ),

  sustainedBallisticLocomotionAll3Ok: [opn, rab, frg].every(
    (r) => r.intact.travelX >= 350 && r.intact.airborneFrac >= 0.14 && r.intact.hops >= 6
  ),

  postureDisciplineRabbitAndFrogOk:
    rab.intact.maxTilt <= 0.55 && frg.intact.maxTilt <= 0.55,

  passiveAblationImpulse0All3Ok: [opn, rab, frg].every(
    (r) => r.impulse0.hops === 0 && r.impulse0.airborneFrac === 0 && Math.abs(r.impulse0.travelX) < 15
  ),

  multiPhylaDivergenceAndEvolutionGainOk:
    rab.morph.pigmentFractions.fawn >= 0.4 &&
    rab.morph.pigmentFractions.emerald === 0 &&
    frg.morph.pigmentFractions.emerald >= 0.5 &&
    Math.abs(rab.morph.aspectHOverW - frg.morph.aspectHOverW) >= 0.2 &&
    evoLog.g_open.gain > 0 &&
    evoLog.g_rabbit.gain > 0 &&
    evoLog.g_frog.gain > 0 &&
    evoLog.g_rabbit.finalOrganErr < evoLog.g_rabbit.gen0OrganErr * 0.05 &&
    evoLog.g_frog.finalOrganErr < evoLog.g_frog.gen0OrganErr * 0.05,
};

const pass = Object.values(checks).every(Boolean);
const summary = {
  engine: 'engine.js',
  engineSha256,
  complexity: {
    tier: cmpOut.candidate.tier,
    gzipBytes: cmpOut.candidate.gzipBytes,
    tokenCount: cmpOut.candidate.tokenCount,
    baselineGzipBytes: cmpOut.baseline.gzipBytes,
    gzipReductionPct: cmpOut.deltas.gzipReductionPct,
    isPureMinification: cmpOut.deltas.isPureMinification,
    zeroSpeciesCodeInEngine,
  },
  pass,
  checks,
  genomes: results,
};

console.log(JSON.stringify(summary, null, 2));
if (!pass) process.exit(1);
