#!/usr/bin/env node
/**
 * Grade-1 Physical & Counterfactual Invariant Verifier for Mobula (compositional-webgl-v1).
 *
 * Extracts the live physics engine from v1.js or v2.js (via vm) and verifies across 720 frames:
 *   1. Exact Kirchhoff-Routh circular-basin incompressibility (max |∇·u| < 1e-11)
 *      and zero wall-normal slip (max |u·n| < 1e-14 on |z| = 182 px).
 *   2. Strict basin bounds (maxVortexRadius < 182, maxSwimmerRadius < 176) and separation (>= 34 px).
 *   3. Zero-scripted-path active motility (combined swimmer displacement >= 1,400 px).
 *   4. Surgical counterfactuals:
 *      - INTER_WAKE = 0: companion wake/orbit coupling shifts trajectories >= 50 px mean peak.
 *      - COUPLING = 0: severed fluid coupling preserves identical muscular phase (0 diff)
 *        while collapsing swimmer displacement to 0.00 px, vortices to 0, and velocity to 0.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const targetArg = process.argv[2] || 'v2.js';
const SKETCH_PATH = path.isAbsolute(targetArg)
  ? targetArg
  : path.resolve(path.dirname(new URL(import.meta.url).pathname), targetArg);

function runSimulation({ COUPLING = 1, INTER_WAKE = 1 } = {}) {
  let src = fs.readFileSync(SKETCH_PATH, 'utf8');
  src = src
    .replace(/\bCOUPLING\s*=\s*1\b/, `COUPLING = ${COUPLING}`)
    .replace(/\bINTER_WAKE\s*=\s*1\b/, `INTER_WAKE = ${INTER_WAKE}`)
    .replace(/function setup\(\)[\s\S]*$/m, '');

  const sandbox = { Math, Float32Array, Float64Array, Array, Object };
  vm.createContext(sandbox);
  vm.runInContext(
    `${src}
    initState();
    this.__api = { MV, R, get vp() { return vp; }, V, sw, evalF, stepPhysics };
    `,
    sandbox,
  );
  const api = sandbox.__api;

  const MV = api.MV;
  const R = api.R;
  let maxDiv = 0;
  let maxSlip = 0;
  let maxVortexR = 0;
  let maxSwimR = 0;
  let minPairDist = Infinity;
  const swimPath = [0, 0];
  const traj = [[], []];
  const phaseLog = [[], []];
  let prevPos = [
    { x: api.sw[0].x, y: api.sw[0].y },
    { x: api.sw[1].x, y: api.sw[1].y },
  ];

  const checkFieldInvariants = () => {
    const eps = 1e-3;
    for (let x = -140; x <= 140; x += 40) {
      for (let y = -140; y <= 140; y += 40) {
        if (x * x + y * y >= (R - 10) ** 2) continue;
        const [xp1] = api.evalF(x + eps, y);
        const [xm1] = api.evalF(x - eps, y);
        const [xp2] = api.evalF(x + 2 * eps, y);
        const [xm2] = api.evalF(x - 2 * eps, y);
        const [, yp1] = api.evalF(x, y + eps);
        const [, ym1] = api.evalF(x, y - eps);
        const [, yp2] = api.evalF(x, y + 2 * eps);
        const [, ym2] = api.evalF(x, y - 2 * eps);
        const div = Math.abs(((-xp2 + 8 * xp1 - 8 * xm1 + xm2) + (-yp2 + 8 * yp1 - 8 * ym1 + ym2)) / (12 * eps));
        if (div > maxDiv) maxDiv = div;
      }
    }
    for (let k = 0; k < 48; k++) {
      const th = (k * Math.PI * 2) / 48;
      const nx = Math.cos(th);
      const ny = Math.sin(th);
      const [u, v] = api.evalF(R * nx, R * ny);
      const slip = Math.abs(u * nx + v * ny);
      if (slip > maxSlip) maxSlip = slip;
    }
  };

  for (let f = 1; f <= 720; f++) {
    if (f > 1) api.stepPhysics();
    for (let i = 0; i < 2; i++) {
      const S = api.sw[i];
      const sr = Math.hypot(S.x, S.y);
      if (sr > maxSwimR) maxSwimR = sr;
      swimPath[i] += Math.hypot(S.x - prevPos[i].x, S.y - prevPos[i].y);
      prevPos[i] = { x: S.x, y: S.y };
      traj[i].push([S.x, S.y]);
      phaseLog[i].push(S.ph);
    }
    const dPair = Math.hypot(api.sw[0].x - api.sw[1].x, api.sw[0].y - api.sw[1].y);
    if (dPair < minPairDist) minPairDist = dPair;

    const vc = Math.min(MV, api.vp);
    for (let k = 0; k < vc; k++) {
      const r = Math.hypot(api.V[k * 4], api.V[k * 4 + 1]);
      if (r > maxVortexR) maxVortexR = r;
    }
    if (f % 120 === 0) checkFieldInvariants();
  }

  return {
    vorticesTotalSpawned: api.vp,
    maxDiv,
    maxSlip,
    maxVortexR,
    maxSwimR,
    minPairDist,
    swimPath,
    combinedPath: swimPath[0] + swimPath[1],
    traj,
    phaseLog,
  };
}

const intact = runSimulation({ COUPLING: 1, INTER_WAKE: 1 });
const noWake = runSimulation({ COUPLING: 1, INTER_WAKE: 0 });
const control = runSimulation({ COUPLING: 0, INTER_WAKE: 0 });

const peakWakeDiv = [0, 1].map((i) => {
  let mx = 0;
  for (let f = 0; f < intact.traj[i].length; f++) {
    const d = Math.hypot(
      intact.traj[i][f][0] - noWake.traj[i][f][0],
      intact.traj[i][f][1] - noWake.traj[i][f][1],
    );
    if (d > mx) mx = d;
  }
  return mx;
});
const meanPeakWakeDiv = (peakWakeDiv[0] + peakWakeDiv[1]) / 2;

let maxPhaseDiff = 0;
for (let i = 0; i < 2; i++) {
  for (let f = 0; f < intact.phaseLog[i].length; f++) {
    const df = Math.abs(intact.phaseLog[i][f] - control.phaseLog[i][f]);
    if (df > maxPhaseDiff) maxPhaseDiff = df;
  }
}

const checks = {
  maxDivOk: intact.maxDiv < 1e-11,
  maxSlipOk: intact.maxSlip < 1e-14,
  vortexRadiusOk: intact.maxVortexR < 182,
  swimmerRadiusOk: intact.maxSwimR < 176,
  minPairDistOk: intact.minPairDist >= 34,
  combinedPathOk: intact.combinedPath >= 1400,
  wakeDeflectionOk: meanPeakWakeDiv >= 50,
  controlZeroSwimOk: control.combinedPath === 0,
  controlZeroVorticesOk: control.vorticesTotalSpawned === 0,
  controlPhaseMatchOk: maxPhaseDiff === 0,
};

const pass = Object.values(checks).every(Boolean);
console.log(
  JSON.stringify(
    {
      sketch: path.basename(SKETCH_PATH),
      pass,
      intact: {
        maxDiv: intact.maxDiv,
        maxSlip: intact.maxSlip,
        maxVortexR: +intact.maxVortexR.toFixed(2),
        maxSwimR: +intact.maxSwimR.toFixed(2),
        minPairDist: +intact.minPairDist.toFixed(2),
        swimPath: intact.swimPath.map((x) => +x.toFixed(2)),
        combinedPath: +intact.combinedPath.toFixed(2),
        vorticesTotalSpawned: intact.vorticesTotalSpawned,
      },
      counterfactuals: {
        peakWakeDiv: peakWakeDiv.map((x) => +x.toFixed(2)),
        meanPeakWakeDiv: +meanPeakWakeDiv.toFixed(2),
        controlCombinedPath: +control.combinedPath.toFixed(2),
        controlVortices: control.vorticesTotalSpawned,
        controlMaxPhaseDiff: maxPhaseDiff,
      },
      checks,
    },
    null,
    2,
  ),
);
if (!pass) process.exit(1);
