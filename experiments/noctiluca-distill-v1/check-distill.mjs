#!/usr/bin/env node
/**
 * Distillation physics, ecological causality, and counterfactual verifier for noctiluca-distill-v1.
 *
 * Usage:
 *   node experiments/noctiluca-distill-v1/check-distill.mjs
 *   node experiments/noctiluca-distill-v1/check-distill.mjs --emit-control <d1|d2>
 *   node experiments/noctiluca-distill-v1/check-distill.mjs --emit-no-sensory <d1|d2>
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');

export function patchFlag(source, flag, value) {
  const token = `const COUPLING = 1, SENSORY = 1;`;
  assert.equal(source.split(token).length, 2, 'expected COUPLING/SENSORY flags');
  if (flag === 'COUPLING') return source.replace(token, `const COUPLING = ${value}, SENSORY = 1;`);
  return source.replace(token, `const COUPLING = 1, SENSORY = ${value};`);
}

if (process.argv.includes('--emit-control')) {
  const target = process.argv.includes('d1') ? 'd1.js' : 'd2.js';
  process.stdout.write(patchFlag(read(target), 'COUPLING', 0));
  process.exit(0);
}
if (process.argv.includes('--emit-no-sensory')) {
  const target = process.argv.includes('d1') ? 'd1.js' : 'd2.js';
  process.stdout.write(patchFlag(read(target), 'SENSORY', 0));
  process.exit(0);
}

function makeRunner(source, kind) {
  const code = source.replace('renderScene();', '');
  const ctx = vm.createContext(vm.constants?.DONT_CONTEXTIFY);
  const stubs = `
    var frameCount = 0;
    var drawingContext = { save(){}, restore(){}, translate(){}, beginPath(){}, moveTo(){}, lineTo(){}, quadraticCurveTo(){}, bezierCurveTo(){}, arc(){}, closePath(){}, fill(){}, stroke(){}, clip(){}, fillRect(){}, createRadialGradient(){return {addColorStop(){}}} };
    function createCanvas(){}
    function background(){}
    function pixelDensity(){}
    function image(){}
    function createImage(w, h) { return { pixels: new Uint8ClampedArray(w * h * 4), loadPixels(){}, updatePixels(){} }; }
  `;
  const lumExpr = kind === 'd1' ? 'L0' : 'W0';
  const getter = `var __st = () => ({
    M0, lum: ${lumExpr}, vx, vy, vg, vd, vc: vCount, evalFluid,
    hunters: hunters.map(h => ({ x: h.x, y: h.y, ang: h.ang, ph: h.phase, sx: h.sx, sy: h.sy, pathLen: h.pathLen })),
    prey: prey.map(p => ({ x: p.x, y: p.y, vx: p.vx, vy: p.vy, panic: p.panic }))
  });`;
  vm.runInContext(`${stubs}\n${code}\nsetup();\n${getter}`, ctx);
  return {
    step(f) {
      ctx.frameCount = f;
      ctx.draw();
      return ctx.__st();
    },
    state() {
      return ctx.__st();
    },
  };
}

function measureFluidInvariants(st) {
  const R = 182;
  const eps = 1e-3;
  let maxDiv = 0;
  for (let gx = -120; gx <= 120; gx += 60) {
    for (let gy = -120; gy <= 120; gy += 60) {
      if (Math.hypot(gx, gy) > 155) continue;
      const xp1 = st.evalFluid(gx + eps, gy, -1), xm1 = st.evalFluid(gx - eps, gy, -1);
      const xp2 = st.evalFluid(gx + 2 * eps, gy, -1), xm2 = st.evalFluid(gx - 2 * eps, gy, -1);
      const yp1 = st.evalFluid(gx, gy + eps, -1), ym1 = st.evalFluid(gx, gy - eps, -1);
      const yp2 = st.evalFluid(gx, gy + 2 * eps, -1), ym2 = st.evalFluid(gx, gy - 2 * eps, -1);
      const dudx = (-xp2[0] + 8 * xp1[0] - 8 * xm1[0] + xm2[0]) / (12 * eps);
      const dvdy = (-yp2[1] + 8 * yp1[1] - 8 * ym1[1] + ym2[1]) / (12 * eps);
      maxDiv = Math.max(maxDiv, Math.abs(dudx + dvdy));
    }
  }
  let maxUn = 0;
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    const f = st.evalFluid(R * Math.cos(a), R * Math.sin(a), -1);
    maxUn = Math.max(maxUn, Math.abs(f[0] * Math.cos(a) + f[1] * Math.sin(a)));
  }
  let maxVortexR = 0;
  for (let k = 0; k < st.vc; k++) maxVortexR = Math.max(maxVortexR, Math.hypot(st.vx[k], st.vy[k]));
  return { maxDiv, maxUn, maxVortexR };
}

function verifyCandidate(kind) {
  const file = `${kind}.js`;
  const src = read(file);
  const intact = makeRunner(src, kind);
  const ctrl = makeRunner(patchFlag(src, 'COUPLING', 0), kind);
  const noSens = makeRunner(patchFlag(src, 'SENSORY', 0), kind);

  const st1I = intact.step(1);
  const st1K = ctrl.step(1);
  noSens.step(1);

  let frame1Diff = 0;
  for (let i = 0; i < st1I.M0.length; i++) frame1Diff = Math.max(frame1Diff, Math.abs(st1I.M0[i] - st1K.M0[i]));
  for (let i = 0; i < st1I.lum.length; i++) frame1Diff = Math.max(frame1Diff, Math.abs(st1I.lum[i] - st1K.lum[i]));
  for (let h = 0; h < 2; h++) {
    frame1Diff = Math.max(frame1Diff, Math.abs(st1I.hunters[h].x - st1K.hunters[h].x), Math.abs(st1I.hunters[h].y - st1K.hunters[h].y));
  }
  const initM = Float32Array.from(st1I.M0);

  let maxDiv = 0, maxUn = 0, maxVortexR = 0, maxLIntact = 0, maxLCtrl = 0;
  let maxHunterR = [0, 0], minHunterDist = Infinity, intactMinP2H = Infinity, noSnMinP2H = Infinity;
  let intactClose45 = 0, noSnClose45 = 0, maxPhaseDiffCtrl = 0;
  let maxSensoryHunterDeflect = [0, 0], maxSensoryPreyMeanDeflect = 0;
  let vorticesMaxIntact = 0, vorticesMaxCtrl = 0;

  for (let f = 2; f <= 720; f++) {
    const sI = intact.step(f);
    const sK = ctrl.step(f);
    const sN = noSens.step(f);

    vorticesMaxIntact = Math.max(vorticesMaxIntact, sI.vc);
    vorticesMaxCtrl = Math.max(vorticesMaxCtrl, sK.vc);

    for (let h = 0; h < 2; h++) {
      maxHunterR[h] = Math.max(maxHunterR[h], Math.hypot(sI.hunters[h].x, sI.hunters[h].y));
      maxPhaseDiffCtrl = Math.max(maxPhaseDiffCtrl, Math.abs(sI.hunters[h].ph - sK.hunters[h].ph));
      maxSensoryHunterDeflect[h] = Math.max(maxSensoryHunterDeflect[h], Math.hypot(sI.hunters[h].x - sN.hunters[h].x, sI.hunters[h].y - sN.hunters[h].y));
    }
    minHunterDist = Math.min(minHunterDist, Math.hypot(sI.hunters[0].x - sI.hunters[1].x, sI.hunters[0].y - sI.hunters[1].y));

    let preyShiftSum = 0;
    for (let p = 0; p < sI.prey.length; p++) {
      preyShiftSum += Math.hypot(sI.prey[p].x - sN.prey[p].x, sI.prey[p].y - sN.prey[p].y);
      for (let h = 0; h < 2; h++) {
        const dI = Math.hypot(sI.prey[p].x - sI.hunters[h].x, sI.prey[p].y - sI.hunters[h].y);
        const dN = Math.hypot(sN.prey[p].x - sN.hunters[h].x, sN.prey[p].y - sN.hunters[h].y);
        intactMinP2H = Math.min(intactMinP2H, dI);
        noSnMinP2H = Math.min(noSnMinP2H, dN);
        if (dI < 45) intactClose45++;
        if (dN < 45) noSnClose45++;
      }
    }
    maxSensoryPreyMeanDeflect = Math.max(maxSensoryPreyMeanDeflect, preyShiftSum / sI.prey.length);

    if (f % 30 === 0) {
      const inv = measureFluidInvariants(sI);
      maxDiv = Math.max(maxDiv, inv.maxDiv);
      maxUn = Math.max(maxUn, inv.maxUn);
      maxVortexR = Math.max(maxVortexR, inv.maxVortexR);
      for (let i = 0; i < sI.lum.length; i++) {
        maxLIntact = Math.max(maxLIntact, sI.lum[i]);
        maxLCtrl = Math.max(maxLCtrl, sK.lum[i]);
      }
    }
  }

  const finalI = intact.state();
  const finalK = ctrl.state();
  let maxMineralDriftIntact = 0, maxMineralDriftCtrl = 0;
  for (let i = 0; i < initM.length; i++) {
    maxMineralDriftIntact = Math.max(maxMineralDriftIntact, Math.abs(finalI.M0[i] - initM[i]));
    maxMineralDriftCtrl = Math.max(maxMineralDriftCtrl, Math.abs(finalK.M0[i] - initM[i]));
  }

  const invFinal = measureFluidInvariants(finalI);
  maxDiv = Math.max(maxDiv, invFinal.maxDiv);
  maxUn = Math.max(maxUn, invFinal.maxUn);
  maxVortexR = Math.max(maxVortexR, invFinal.maxVortexR);

  assert.ok(frame1Diff === 0, `${kind}: Frame 1 state mismatch (${frame1Diff})`);
  assert.ok(maxDiv < 1e-11, `${kind}: divergence ${maxDiv} >= 1e-11`);
  assert.ok(maxUn < 1e-12, `${kind}: wall slip ${maxUn} >= 1e-12`);
  assert.ok(maxVortexR < 182, `${kind}: vortex escaped (${maxVortexR})`);
  assert.ok(finalI.hunters[0].pathLen > 800 && finalI.hunters[1].pathLen > 800, `${kind}: hunters under-swam`);
  assert.ok(minHunterDist > 30, `${kind}: hunters overlapped (${minHunterDist})`);
  assert.ok(intactMinP2H > noSnMinP2H * 5, `${kind}: sensory vacuole clearance ratio too small (${intactMinP2H} vs ${noSnMinP2H})`);
  assert.equal(finalK.hunters[0].pathLen, 0, `${kind}: severed control hunter 0 moved`);
  assert.equal(finalK.hunters[1].pathLen, 0, `${kind}: severed control hunter 1 moved`);
  assert.equal(vorticesMaxCtrl, 0, `${kind}: severed control shed vortices`);
  assert.equal(maxLCtrl, 0, `${kind}: severed control luminescence > 0`);
  assert.equal(maxMineralDriftCtrl, 0, `${kind}: severed control mineral drift > 0`);
  assert.equal(maxPhaseDiffCtrl, 0, `${kind}: severed control changed muscular wave`);

  return {
    candidate: kind,
    fluidInvariants: {
      basinRadiusPx: 182,
      vorticesMax: vorticesMaxIntact,
      maxDivergence4thOrder: +maxDiv.toExponential(3),
      maxWallNormalVel: +maxUn.toExponential(3),
      maxVortexRadiusPx: +maxVortexR.toFixed(3),
      maxMineralDrift: +maxMineralDriftIntact.toFixed(5),
      maxMechanoluminescence: +maxLIntact.toFixed(4),
    },
    intactEcology: {
      hunterPathLenPx: [+finalI.hunters[0].pathLen.toFixed(2), +finalI.hunters[1].pathLen.toFixed(2)],
      totalHunterPathLenPx: +(finalI.hunters[0].pathLen + finalI.hunters[1].pathLen).toFixed(2),
      maxHunterRadiusPx: [+maxHunterR[0].toFixed(2), +maxHunterR[1].toFixed(2)],
      minHunterDistPx: +minHunterDist.toFixed(2),
      minPreyToHunterPx: +intactMinP2H.toFixed(2),
      closeEncountersUnder45Px: intactClose45,
    },
    sensoryCounterfactual: {
      maxHunterDivergencePx: [+maxSensoryHunterDeflect[0].toFixed(2), +maxSensoryHunterDeflect[1].toFixed(2)],
      meanMaxHunterDivergencePx: +((maxSensoryHunterDeflect[0] + maxSensoryHunterDeflect[1]) / 2).toFixed(2),
      maxPreyMeanDisplacementPx: +maxSensoryPreyMeanDeflect.toFixed(2),
      noSensoryMinPreyToHunterPx: +noSnMinP2H.toFixed(2),
      vacuoleClearanceRatio: +(intactMinP2H / noSnMinP2H).toFixed(2),
      noSensoryCloseEncountersUnder45Px: noSnClose45,
      closeEncounterSuppressionRatio: +(noSnClose45 / intactClose45).toFixed(2),
    },
    severedCouplingControl: {
      frame1StateDiff: frame1Diff,
      maxMuscularPhaseDiffVsIntact: maxPhaseDiffCtrl,
      hunterPathLenPx: [finalK.hunters[0].pathLen, finalK.hunters[1].pathLen],
      vorticesMax: vorticesMaxCtrl,
      maxMineralDrift: maxMineralDriftCtrl,
      maxMechanoluminescence: maxLCtrl,
    },
    pass: true,
  };
}

console.log(JSON.stringify({
  d1: verifyCandidate('d1'),
  d2: verifyCandidate('d2'),
}, null, 2));
