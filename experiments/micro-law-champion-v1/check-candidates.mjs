#!/usr/bin/env node
/**
 * Grade-1 Physics & Severed-Control Invariant Verifier for Rung 7 candidates:
 *   - cand-a/nematis.js (discrete div(u) = 0, defect dynamics, ACTIVITY = 0 control)
 *   - cand-b/cestum.js  (4th-order div(u) = 0, u·n = 0, zero escapes, COUPLING = 0 control)
 *   - cand-c/veliger.js (mass conservation < 1e-5, biomass transport, COUPLING = 0 control)
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const files = {
  a: 'cand-a/nematis.js',
  b: 'cand-b/cestum.js',
  c: 'cand-c/veliger.js',
};

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');

export function emitControl(kind, source) {
  if (kind === 'a') {
    const tok = 'const ACTIVITY = 1,';
    assert.equal(source.split(tok).length, 2, 'expected ACTIVITY flag in nematis.js');
    return source.replace(tok, 'const ACTIVITY = 0,');
  }
  const tok = 'const COUPLING = 1;';
  assert.equal(source.split(tok).length, 2, `expected COUPLING flag in ${kind}`);
  return source.replace(tok, 'const COUPLING = 0;');
}

for (const flag of ['--emit-control']) {
  if (process.argv.includes(flag)) {
    const k = process.argv.includes('a') ? 'a' : process.argv.includes('b') ? 'b' : 'c';
    process.stdout.write(emitControl(k, read(files[k])));
    process.exit(0);
  }
}

function makeRunner(source, extraGetter) {
  const code = source.replace('renderScene();', '');
  const ctx = vm.createContext(vm.constants?.DONT_CONTEXTIFY);
  const stubs = `
    var frameCount = 0;
    var drawingContext = { save(){}, restore(){}, translate(){}, beginPath(){}, moveTo(){}, lineTo(){}, quadraticCurveTo(){}, bezierCurveTo(){}, arc(){}, closePath(){}, fill(){}, stroke(){}, clip(){}, fillRect(){} };
    function createCanvas(){}
    function background(){}
    function pixelDensity(){}
    function image(){}
    function createImage(w, h){ return { pixels: new Uint8ClampedArray(w * h * 4), loadPixels(){}, updatePixels(){} }; }
    function createGraphics(w, h){ return { pixelDensity(){}, drawingContext: { ...drawingContext, fillStyle:'', strokeStyle:'', lineWidth:1, lineCap:'' } }; }
  `;
  vm.runInContext(`${stubs}\n${code}\nsetup();\nvar __st = () => (${extraGetter});`, ctx);
  return {
    step(f) { ctx.frameCount = f; ctx.draw(); return ctx.__st(); },
    state() { return ctx.__st(); },
  };
}

function verifyNematis() {
  const src = read(files.a);
  const intact = makeRunner(src, '{ qx, qy, ux, uy, mask, N, INV2H }');
  const ctrl = makeRunner(emitControl('a', src), '{ qx, qy, ux, uy, mask, N, INV2H }');
  const i1 = intact.step(1), k1 = ctrl.step(1);
  let f1Diff = 0;
  for (let i = 0; i < i1.qx.length; i++) f1Diff = Math.max(f1Diff, Math.abs(i1.qx[i] - k1.qx[i]), Math.abs(i1.qy[i] - k1.qy[i]));

  let maxDiv = 0, maxSpdIntact = 0, maxSpdCtrl = 0, maxDeltaQ = 0;
  for (let f = 2; f <= 720; f++) {
    const sI = intact.step(f), sK = ctrl.step(f);
    if (f % 60 === 0 || f === 720) {
      const N = sI.N, h2 = sI.INV2H;
      for (let j = 3; j < N - 3; j++) {
        for (let i = 3; i < N - 3; i++) {
          const p = j * N + i;
          if (!sI.mask[p - 1] || !sI.mask[p + 1] || !sI.mask[p - N] || !sI.mask[p + N]) continue;
          const div = ((sI.ux[p + 1] - sI.ux[p - 1]) + (sI.uy[p + N] - sI.uy[p - N])) * h2;
          maxDiv = Math.max(maxDiv, Math.abs(div));
          maxSpdIntact = Math.max(maxSpdIntact, Math.hypot(sI.ux[p], sI.uy[p]));
          maxSpdCtrl = Math.max(maxSpdCtrl, Math.hypot(sK.ux[p], sK.uy[p]));
          maxDeltaQ = Math.max(maxDeltaQ, Math.hypot(sI.qx[p] - sK.qx[p], sI.qy[p] - sK.qy[p]));
        }
      }
    }
  }
  assert.equal(f1Diff, 0, 'nematis Frame 1 must be byte-identical to control');
  assert.ok(maxDiv < 1e-12, `nematis discrete div(u) = ${maxDiv} >= 1e-12`);
  assert.ok(maxSpdIntact > 0.2, `nematis active speed too low (${maxSpdIntact})`);
  assert.equal(maxSpdCtrl, 0, 'nematis ACTIVITY=0 must have 0 velocity');
  assert.ok(maxDeltaQ > 0.3, `nematis active Q divergence too small (${maxDeltaQ})`);
  return { candidate: 'cand-a/nematis', frame1Diff: f1Diff, maxDiscreteDiv: +maxDiv.toExponential(3), maxActiveSpeed: +maxSpdIntact.toFixed(4), controlMaxSpeed: maxSpdCtrl, maxQFieldDivergence: +maxDeltaQ.toFixed(4), pass: true };
}

function verifyCestum() {
  const src = read(files.b);
  const intact = makeRunner(src, '{ vx, vy, vg, vc: vCount, evalFluid, swimmers: swimmers.map(s=>({x:s.x,y:s.y,ph:s.phase,pathLen:s.pathLen})), silk: silk.map(s=>({x:s.x,y:s.y})) }');
  const ctrl = makeRunner(emitControl('b', src), '{ vx, vy, vg, vc: vCount, evalFluid, swimmers: swimmers.map(s=>({x:s.x,y:s.y,ph:s.phase,pathLen:s.pathLen})), silk: silk.map(s=>({x:s.x,y:s.y})) }');
  const i1 = intact.step(1), k1 = ctrl.step(1);
  let f1Diff = 0;
  for (let h = 0; h < 3; h++) f1Diff = Math.max(f1Diff, Math.abs(i1.swimmers[h].x - k1.swimmers[h].x));

  const R = 182, eps = 1e-3;
  let maxDiv = 0, maxUn = 0, maxVortexR = 0, minPairDist = Infinity, maxPhaseDiff = 0, maxSilkShift = 0, maxSilkCtrlShift = 0;
  for (let f = 2; f <= 720; f++) {
    const sI = intact.step(f), sK = ctrl.step(f);
    for (let a = 0; a < 3; a++) {
      maxPhaseDiff = Math.max(maxPhaseDiff, Math.abs(sI.swimmers[a].ph - sK.swimmers[a].ph));
      for (let b = a + 1; b < 3; b++) minPairDist = Math.min(minPairDist, Math.hypot(sI.swimmers[a].x - sI.swimmers[b].x, sI.swimmers[a].y - sI.swimmers[b].y));
    }
    if (f % 45 === 0 || f === 720) {
      for (let k = 0; k < sI.vc; k++) maxVortexR = Math.max(maxVortexR, Math.hypot(sI.vx[k], sI.vy[k]));
      for (let gx = -120; gx <= 120; gx += 60) for (let gy = -120; gy <= 120; gy += 60) {
        if (Math.hypot(gx, gy) > 155) continue;
        const xp1 = sI.evalFluid(gx + eps, gy, -1), xm1 = sI.evalFluid(gx - eps, gy, -1);
        const xp2 = sI.evalFluid(gx + 2 * eps, gy, -1), xm2 = sI.evalFluid(gx - 2 * eps, gy, -1);
        const yp1 = sI.evalFluid(gx, gy + eps, -1), ym1 = sI.evalFluid(gx, gy - eps, -1);
        const yp2 = sI.evalFluid(gx, gy + 2 * eps, -1), ym2 = sI.evalFluid(gx, gy - 2 * eps, -1);
        maxDiv = Math.max(maxDiv, Math.abs(((-xp2[0] + 8 * xp1[0] - 8 * xm1[0] + xm2[0]) + (-yp2[1] + 8 * yp1[1] - 8 * ym1[1] + ym2[1])) / (12 * eps)));
      }
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2, fl = sI.evalFluid(R * Math.cos(a), R * Math.sin(a), -1);
        maxUn = Math.max(maxUn, Math.abs(fl[0] * Math.cos(a) + fl[1] * Math.sin(a)));
      }
    }
  }
  const fI = intact.state(), fK = ctrl.state();
  for (let i = 0; i < fI.silk.length; i++) {
    maxSilkShift = Math.max(maxSilkShift, Math.hypot(fI.silk[i].x - i1.silk[i].x, fI.silk[i].y - i1.silk[i].y));
    maxSilkCtrlShift = Math.max(maxSilkCtrlShift, Math.hypot(fK.silk[i].x - k1.silk[i].x, fK.silk[i].y - k1.silk[i].y));
  }
  assert.equal(f1Diff, 0);
  assert.ok(maxDiv < 1e-11, `cestum div=${maxDiv}`);
  assert.ok(maxUn < 1e-12, `cestum slip=${maxUn}`);
  assert.ok(maxVortexR < 182, `cestum vortex escaped ${maxVortexR}`);
  for (let h = 0; h < 3; h++) {
    assert.ok(fI.swimmers[h].pathLen > 800, `cestum swimmer ${h} stalled`);
    assert.equal(fK.swimmers[h].pathLen, 0, 'cestum control must not swim');
  }
  assert.ok(minPairDist > 30, `cestum swimmer overlap (${minPairDist})`);
  assert.equal(maxPhaseDiff, 0, 'cestum control changed muscular phase');
  assert.equal(fK.vc, 0);
  assert.equal(maxSilkCtrlShift, 0);
  assert.ok(maxSilkShift > 20, 'cestum silk must advect cleanly');
  return { candidate: 'cand-b/cestum', frame1Diff: f1Diff, maxDivergence4thOrder: +maxDiv.toExponential(3), maxWallNormalVel: +maxUn.toExponential(3), maxVortexRadiusPx: +maxVortexR.toFixed(2), swimmerPathLensPx: fI.swimmers.map((s) => +s.pathLen.toFixed(1)), minPairDistPx: +minPairDist.toFixed(2), controlMaxSilkShift: maxSilkCtrlShift, pass: true };
}

function verifyVeliger() {
  const src = read(files.c);
  const intact = makeRunner(src, '{ A }');
  const ctrl = makeRunner(emitControl('c', src), '{ A }');
  const i1 = intact.step(1), k1 = ctrl.step(1);
  const sum = (arr) => arr.reduce((a, b) => a + b, 0);
  const m0 = sum(i1.A);
  for (let f = 2; f <= 720; f++) { intact.step(f); ctrl.step(f); }
  const fI = intact.state(), fK = ctrl.state();
  const relMassErr = Math.abs(sum(fI.A) - m0) / m0;
  let maxTransport = 0, maxCtrlTransport = 0;
  for (let i = 0; i < fI.A.length; i++) {
    maxTransport = Math.max(maxTransport, Math.abs(fI.A[i] - i1.A[i]));
    maxCtrlTransport = Math.max(maxCtrlTransport, Math.abs(fK.A[i] - k1.A[i]));
  }
  assert.ok(relMassErr < 1e-5, `veliger mass conservation error ${relMassErr}`);
  assert.ok(maxTransport > 0.25, `veliger biomass did not move (${maxTransport})`);
  assert.equal(maxCtrlTransport, 0, 'veliger COUPLING=0 must freeze mass');
  return { candidate: 'cand-c/veliger', initialMass: +m0.toFixed(3), relMassError: +relMassErr.toExponential(3), maxBiomassShift: +maxTransport.toFixed(4), controlMaxShift: maxCtrlTransport, pass: true };
}

console.log(JSON.stringify({
  nematis: verifyNematis(),
  cestum: verifyCestum(),
  veliger: verifyVeliger(),
}, null, 2));
