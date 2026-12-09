#!/usr/bin/env node
/**
 * Grade-1 Physical, Ecological & Counterfactual Invariant Verifier for Rung 9 (Glaucus).
 *
 * Verifies across 720 frames:
 *   1. Exact Kirchhoff-Routh incompressibility (max |∇·u| < 1e-11) & zero wall slip (< 1e-14).
 *   2. Basin containment (maxVortexR < 182, maxSwimR < 176), pair separation (>= 34 px).
 *   3. Zero-scripted-path active motility (combinedPath >= 1,400 px).
 *   4. Cross-wake coupling (INTER_WAKE = 1 vs 0 mean peak deflection >= 50 px).
 *   5. Ecological bow-wake sensory vacuole clearance (SENSORY = 1 vs 0 ratio >= 3.0x).
 *   6. Severed control (COUPLING = 0): 0.00 px swim, 0 vortices, 0 prey drift, 0 phase diff.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const targetArg = process.argv[2] || 'v2.js';
const SKETCH_PATH = fs.existsSync(targetArg)
  ? path.resolve(targetArg)
  : path.resolve(path.dirname(new URL(import.meta.url).pathname), targetArg);

function runSim({ COUPLING = 1, INTER_WAKE = 1, SENSORY = 1 } = {}) {
  let src = fs.readFileSync(SKETCH_PATH, 'utf8');
  src = src
    .replace(/\bCOUPLING\s*=\s*1\b/, `COUPLING = ${COUPLING}`)
    .replace(/\bINTER_WAKE\s*=\s*1\b/, `INTER_WAKE = ${INTER_WAKE}`)
    .replace(/\bSENSORY\s*=\s*1\b/, `SENSORY = ${SENSORY}`)
    .replace(/function setup\(\)[\s\S]*$/m, '');

  const sandbox = { Math, Float32Array, Float64Array, Array, Object };
  vm.createContext(sandbox);
  vm.runInContext(
    `${src}
    initState();
    this.__api = { MV, NP, R, get vp() { return vp; }, V, P, sw, evalF, stepPhysics };
    `,
    sandbox,
  );
  const api = sandbox.__api;
  const { MV, NP, R } = api;
  let maxDiv = 0, maxSlip = 0, maxVortexR = 0, maxSwimR = 0, minPairDist = Infinity;
  let minPreyRayDist = Infinity, closePreyCount = 0, preyDrift = 0;
  const swimPath = [0, 0], traj = [[], []], phaseLog = [[], []];
  let prevPos = api.sw.map((s) => ({ x: s.x, y: s.y }));
  const initP = new Float32Array(api.P);

  const checkField = () => {
    const eps = 1e-3;
    for (let x = -140; x <= 140; x += 40) {
      for (let y = -140; y <= 140; y += 40) {
        if (x * x + y * y >= (R - 10) ** 2) continue;
        const [xp1] = api.evalF(x + eps, y), [xm1] = api.evalF(x - eps, y);
        const [xp2] = api.evalF(x + 2 * eps, y), [xm2] = api.evalF(x - 2 * eps, y);
        const [, yp1] = api.evalF(x, y + eps), [, ym1] = api.evalF(x, y - eps);
        const [, yp2] = api.evalF(x, y + 2 * eps), [, ym2] = api.evalF(x, y - 2 * eps);
        const div = Math.abs(((-xp2 + 8 * xp1 - 8 * xm1 + xm2) + (-yp2 + 8 * yp1 - 8 * ym1 + ym2)) / (12 * eps));
        if (div > maxDiv) maxDiv = div;
      }
    }
    for (let k = 0; k < 48; k++) {
      const th = (k * Math.PI * 2) / 48, nx = Math.cos(th), ny = Math.sin(th);
      const [u, v] = api.evalF(R * nx, R * ny);
      const slip = Math.abs(u * nx + v * ny);
      if (slip > maxSlip) maxSlip = slip;
    }
  };

  for (let f = 1; f <= 720; f++) {
    if (f > 1) api.stepPhysics();
    for (let i = 0; i < 2; i++) {
      const S = api.sw[i], sr = Math.hypot(S.x, S.y);
      if (sr > maxSwimR) maxSwimR = sr;
      swimPath[i] += Math.hypot(S.x - prevPos[i].x, S.y - prevPos[i].y);
      prevPos[i] = { x: S.x, y: S.y };
      traj[i].push([S.x, S.y]);
      phaseLog[i].push(S.ph);
    }
    const dPair = Math.hypot(api.sw[0].x - api.sw[1].x, api.sw[0].y - api.sw[1].y);
    if (dPair < minPairDist) minPairDist = dPair;

    if (f >= 60) {
      for (let j = 0; j < NP; j++) {
        const px = api.P[j * 4], py = api.P[j * 4 + 1];
        for (let i = 0; i < 2; i++) {
          const d = Math.hypot(px - api.sw[i].x, py - api.sw[i].y);
          if (d < minPreyRayDist) minPreyRayDist = d;
          if (d < 30) closePreyCount++;
        }
      }
    }

    const vc = Math.min(MV, api.vp);
    for (let k = 0; k < vc; k++) {
      const r = Math.hypot(api.V[k * 4], api.V[k * 4 + 1]);
      if (r > maxVortexR) maxVortexR = r;
    }
    if (f % 120 === 0) checkField();
  }

  for (let j = 0; j < NP; j++) {
    preyDrift += Math.hypot(api.P[j * 4] - initP[j * 4], api.P[j * 4 + 1] - initP[j * 4 + 1]);
  }
  return {
    vorticesTotalSpawned: api.vp,
    maxDiv, maxSlip, maxVortexR, maxSwimR, minPairDist,
    swimPath, combinedPath: swimPath[0] + swimPath[1],
    minPreyRayDist, closePreyCount, meanPreyDrift: preyDrift / NP,
    traj, phaseLog,
  };
}

const intact = runSim({ COUPLING: 1, INTER_WAKE: 1, SENSORY: 1 });
const noWake = runSim({ COUPLING: 1, INTER_WAKE: 0, SENSORY: 1 });
const noSensory = runSim({ COUPLING: 1, INTER_WAKE: 1, SENSORY: 0 });
const control = runSim({ COUPLING: 0, INTER_WAKE: 0, SENSORY: 0 });

const peakWakeDiv = [0, 1].map((i) => {
  let mx = 0;
  for (let f = 0; f < intact.traj[i].length; f++) {
    const d = Math.hypot(intact.traj[i][f][0] - noWake.traj[i][f][0], intact.traj[i][f][1] - noWake.traj[i][f][1]);
    if (d > mx) mx = d;
  }
  return mx;
});
const meanPeakWakeDiv = (peakWakeDiv[0] + peakWakeDiv[1]) / 2;
const vacuoleRatio = intact.minPreyRayDist / Math.max(1e-6, noSensory.minPreyRayDist);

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
  sensoryVacuoleOk: vacuoleRatio >= 3.0,
  controlZeroSwimOk: control.combinedPath === 0,
  controlZeroVorticesOk: control.vorticesTotalSpawned === 0,
  controlZeroPreyOk: control.meanPreyDrift === 0,
  controlPhaseMatchOk: maxPhaseDiff === 0,
};

const pass = Object.values(checks).every(Boolean);
console.log(JSON.stringify({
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
    minPreyRayDist: +intact.minPreyRayDist.toFixed(2),
    closePreyCount: intact.closePreyCount,
    meanPreyDrift: +intact.meanPreyDrift.toFixed(2),
  },
  counterfactuals: {
    peakWakeDiv: peakWakeDiv.map((x) => +x.toFixed(2)),
    meanPeakWakeDiv: +meanPeakWakeDiv.toFixed(2),
    noSensoryMinPreyRayDist: +noSensory.minPreyRayDist.toFixed(2),
    noSensoryClosePreyCount: noSensory.closePreyCount,
    vacuoleRatio: +vacuoleRatio.toFixed(2),
    controlCombinedPath: +control.combinedPath.toFixed(2),
    controlVortices: control.vorticesTotalSpawned,
    controlMeanPreyDrift: +control.meanPreyDrift.toFixed(2),
    controlMaxPhaseDiff: maxPhaseDiff,
  },
  checks,
}, null, 2));
if (!pass) process.exit(1);
