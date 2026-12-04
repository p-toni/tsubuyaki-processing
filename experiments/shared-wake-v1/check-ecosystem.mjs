import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const readableSrc = read('v2.js');
const compactSrc = read('attempt-1.txt');

/**
 * Causal ablation control: sever ONLY fluid-structure and inter-organism wake coupling
 * (COUPLING = 0 / J = 0), zeroing shed-vortex propulsion impulse, differential-circulation
 * yaw torque, companion-wake advection/vorticity deflection, tentacle wake forces, and
 * 400x400 clamped MacCormack pigment advection — while keeping Frame 1 byte-identical,
 * all 4 organisms' internal muscular bell contraction cycles identical, initial concentric
 * jewel bands identical, circular basin geometry identical, and rendering fixed.
 */
export function disableFluidCoupling(source, kind = 'compact') {
  if (kind === 'readable') {
    const token = 'const COUPLING = 1;';
    assert.equal(source.split(token).length, 2, 'expected COUPLING flag in v2.js');
    return source.replace(token, 'const COUPLING = 0;');
  }
  const token = 'W=400,J=1,IW=1,';
  assert.equal(source.split(token).length, 2, 'expected J=1 coupling flag in attempt-1.txt');
  return source.replace(token, 'W=400,J=0,IW=1,');
}

/**
 * Diagnostic solo-wake toggle: sever ONLY cross-organism wake sensing (IW = 0 / INTER_WAKE = 0)
 * so each organism swims in its own self-wake without companion-wake advection or yaw torque,
 * quantifying pure inter-organism hydrodynamic trajectory deflection.
 */
export function disableInterOrganismWake(source, kind = 'compact') {
  if (kind === 'readable') {
    const token = 'const INTER_WAKE = 1;';
    assert.equal(source.split(token).length, 2, 'expected INTER_WAKE flag in v2.js');
    return source.replace(token, 'const INTER_WAKE = 0;');
  }
  const token = 'W=400,J=1,IW=1,';
  assert.equal(source.split(token).length, 2, 'expected IW=1 inter-wake flag in attempt-1.txt');
  return source.replace(token, 'W=400,J=1,IW=0,');
}

if (process.argv.includes('--emit-control')) {
  const isReadable = process.argv.includes('--readable');
  process.stdout.write(disableFluidCoupling(isReadable ? readableSrc : compactSrc, isReadable ? 'readable' : 'compact'));
  process.exit(0);
}

function makePlayer(source, kind, skipPigment = false) {
  let code = source;
  if (skipPigment) {
    code = kind === 'readable'
      ? code.replace('advectPigment(1.0);', '/* skipped for solo diagnostic */')
      : code.replace('UG();AP();', 'UG();');
  }
  const ctx = vm.createContext(vm.constants?.DONT_CONTEXTIFY);
  const stubs = `
    var frameCount = 0;
    var pixels = new Uint8ClampedArray(400 * 400 * 4);
    function createCanvas() {}
    function pixelDensity() {}
    function loadPixels() {}
    function updatePixels() {}
  `;
  const stateExpr = kind === 'readable'
    ? `{
        orgs: medusae.map(o => ({ x: o.x, y: o.y, th: o.theta, bR: o.bellR, tPts: o.tentacles.map(t => t.pts.map(p => [p.x, p.y])) })),
        vortices: vortices.map(v => [v.x, v.y, v.g, v.d2]),
        uX: uxGrid, uY: uyGrid, rC: rCur, gC: gCur, bC: bCur, inBasin
      }`
    : `{
        orgs: MD.map(o => ({ x: o.x, y: o.y, th: o.th, bR: o.bR, tPts: o.tn.map(t => t.p.map(p => [p.x, p.y])) })),
        vortices: VT.map(v => [v.x, v.y, v.g, v.d]),
        uX, uY, rC, gC, bC, inBasin: iB
      }`;
  const velExpr = kind === 'readable' ? 'velocityAt' : 'VA';
  const stepCall = kind === 'readable' ? 'if (f > 1) stepEcosystem();' : 'if (f > 1) SE();';

  const api = vm.runInContext(
    `${stubs}\n${code}\n;({ setup, velAt: ${velExpr}, step(f) { frameCount = f; ${stepCall} return (${stateExpr}); } });`,
    ctx,
  );
  api.setup();
  return {
    velAt: api.velAt,
    step: (f) => api.step(f),
  };
}

function meanChainTurning(tPtsList) {
  let sum = 0;
  let cnt = 0;
  for (const pts of tPtsList) {
    let turn = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const a1 = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]);
      const a2 = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]);
      let d = a2 - a1;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      turn += Math.abs(d);
    }
    sum += turn;
    cnt++;
  }
  return cnt ? sum / cnt : 0;
}

function measureFluidInvariants(velAt, st) {
  // 4th-order central difference (h = 1e-3; O(h^4) truncation < 1e-20, avoids h=1e-4 float64 cancellation)
  const h = 1e-3;
  let maxDiv = 0;
  for (let i = 0; i < 100; i++) {
    const rad = 18 + (i % 10) * 16;
    const a = (Math.floor(i / 10) + 0.37) * 0.6283;
    const x = rad * Math.cos(a);
    const y = rad * Math.sin(a);
    const ux2p = velAt(x + 2 * h, y, -1, -1, 0)[0];
    const uxp = velAt(x + h, y, -1, -1, 0)[0];
    const uxm = velAt(x - h, y, -1, -1, 0)[0];
    const ux2m = velAt(x - 2 * h, y, -1, -1, 0)[0];
    const vy2p = velAt(x, y + 2 * h, -1, -1, 0)[1];
    const vyp = velAt(x, y + h, -1, -1, 0)[1];
    const vym = velAt(x, y - h, -1, -1, 0)[1];
    const vy2m = velAt(x, y - 2 * h, -1, -1, 0)[1];
    const dux = (-ux2p + 8 * uxp - 8 * uxm + ux2m) / (12 * h);
    const dvy = (-vy2p + 8 * vyp - 8 * vym + vy2m) / (12 * h);
    const div = Math.abs(dux + dvy);
    if (div > maxDiv) maxDiv = div;
  }
  let maxVn = 0;
  for (let i = 0; i < 128; i++) {
    const a = (i / 128) * Math.PI * 2;
    const nx = Math.cos(a);
    const ny = Math.sin(a);
    const uv = velAt(182 * nx, 182 * ny, -1, -1, 0);
    const vn = Math.abs(uv[0] * nx + uv[1] * ny);
    if (vn > maxVn) maxVn = vn;
  }
  let sumSp = 0;
  let maxSp = 0;
  let cnt = 0;
  const GN = 64;
  const GSTEP = 400 / 63;
  for (let gy = 0; gy < GN; gy++) {
    const y = gy * GSTEP - 200;
    for (let gx = 0; gx < GN; gx++) {
      const x = gx * GSTEP - 200;
      if (x * x + y * y <= 178 * 178) {
        const sp = Math.hypot(st.uX[gy * GN + gx], st.uY[gy * GN + gx]);
        sumSp += sp;
        if (sp > maxSp) maxSp = sp;
        cnt++;
      }
    }
  }
  return { maxDiv, maxVn, meanFluidSp: sumSp / cnt, maxFluidSp: maxSp };
}

function pigmentMeanRgbL1(stA, stB) {
  let sum = 0;
  let cnt = 0;
  for (let i = 0; i < stA.inBasin.length; i++) {
    if (!stA.inBasin[i]) continue;
    sum += (Math.abs(stA.rC[i] - stB.rC[i]) + Math.abs(stA.gC[i] - stB.gC[i]) + Math.abs(stA.bC[i] - stB.bC[i])) / 765;
    cnt++;
  }
  return sum / cnt;
}

const sampleFrames = [1, 97, 193, 360, 540, 720];
const pRead = makePlayer(readableSrc, 'readable', false);
const pComp = makePlayer(compactSrc, 'compact', false);
const pCtrl = makePlayer(disableFluidCoupling(compactSrc, 'compact'), 'compact', false);
const pSolo = makePlayer(disableInterOrganismWake(compactSrc, 'compact'), 'compact', true);

let maxOrgErrCompact = 0;
let maxVortexErrCompact = 0;
let maxPigmentErrCompact = 0;
let maxBellDiffCtrl = 0;
let worstDiv = 0;
let worstVn = 0;
let maxVortexRad = 0;
let minPairDist = Infinity;
let maxOrgRad = [0, 0, 0, 0];
let intactPathLen = [0, 0, 0, 0];
let ctrlPathLen = [0, 0, 0, 0];
let intactTurnPeak = [0, 0, 0, 0];
let ctrlTurnPeak = [0, 0, 0, 0];
let crossMaxDist = [0, 0, 0, 0];
let crossFinalDist = [0, 0, 0, 0];
let crossFinalHeadDiff = [0, 0, 0, 0];
let prevIntact = null;
let prevCtrl = null;
let initIntactTheta = null;
let initCtrlTheta = null;
let finalIntactRot = [0, 0, 0, 0];
let finalCtrlRot = [0, 0, 0, 0];
let initPigmentR = null;
let initPigmentG = null;
let initPigmentB = null;
const samples = [];

for (let f = 1; f <= 720; f++) {
  const sr = pRead.step(f);
  const sc = pComp.step(f);
  const sk = pCtrl.step(f);
  const ss = pSolo.step(f);

  // 1. Exact compact equivalence vs v2.js
  assert.equal(sr.vortices.length, sc.vortices.length, `vortex count mismatch at f=${f}`);
  for (let m = 0; m < 4; m++) {
    const eOrg = Math.max(
      Math.hypot(sr.orgs[m].x - sc.orgs[m].x, sr.orgs[m].y - sc.orgs[m].y),
      Math.abs(sr.orgs[m].th - sc.orgs[m].th),
      Math.abs(sr.orgs[m].bR - sc.orgs[m].bR),
    );
    if (eOrg > maxOrgErrCompact) maxOrgErrCompact = eOrg;
    const eBell = Math.abs(sc.orgs[m].bR - sk.orgs[m].bR);
    if (eBell > maxBellDiffCtrl) maxBellDiffCtrl = eBell;

    const rOrg = Math.hypot(sc.orgs[m].x, sc.orgs[m].y);
    if (rOrg > maxOrgRad[m]) maxOrgRad[m] = rOrg;

    if (f > 1) {
      intactPathLen[m] += Math.hypot(sc.orgs[m].x - prevIntact[m].x, sc.orgs[m].y - prevIntact[m].y);
      ctrlPathLen[m] += Math.hypot(sk.orgs[m].x - prevCtrl[m].x, sk.orgs[m].y - prevCtrl[m].y);
    }

    const tI = meanChainTurning(sc.orgs[m].tPts);
    const tK = meanChainTurning(sk.orgs[m].tPts);
    if (tI > intactTurnPeak[m]) intactTurnPeak[m] = tI;
    if (tK > ctrlTurnPeak[m]) ctrlTurnPeak[m] = tK;

    const dCross = Math.hypot(sc.orgs[m].x - ss.orgs[m].x, sc.orgs[m].y - ss.orgs[m].y);
    if (dCross > crossMaxDist[m]) crossMaxDist[m] = dCross;
    if (f === 720) {
      crossFinalDist[m] = dCross;
      crossFinalHeadDiff[m] = Math.abs(sc.orgs[m].th - ss.orgs[m].th);
      finalIntactRot[m] = Math.abs(sc.orgs[m].th - initIntactTheta[m]);
      finalCtrlRot[m] = Math.abs(sk.orgs[m].th - initCtrlTheta[m]);
    }
  }
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const d = Math.hypot(sc.orgs[i].x - sc.orgs[j].x, sc.orgs[i].y - sc.orgs[j].y);
      if (d < minPairDist) minPairDist = d;
    }
  }
  for (let k = 0; k < sr.vortices.length; k++) {
    const ev = Math.max(
      Math.hypot(sr.vortices[k][0] - sc.vortices[k][0], sr.vortices[k][1] - sc.vortices[k][1]),
      Math.abs(sr.vortices[k][2] - sc.vortices[k][2]),
      Math.abs(sr.vortices[k][3] - sc.vortices[k][3]),
    );
    if (ev > maxVortexErrCompact) maxVortexErrCompact = ev;
    const vr = Math.hypot(sc.vortices[k][0], sc.vortices[k][1]);
    if (vr > maxVortexRad) maxVortexRad = vr;
  }

  if (f === 1) {
    initIntactTheta = sc.orgs.map((o) => o.th);
    initCtrlTheta = sk.orgs.map((o) => o.th);
    initPigmentR = new Float32Array(sc.rC);
    initPigmentG = new Float32Array(sc.gC);
    initPigmentB = new Float32Array(sc.bC);
    assert.equal(pigmentMeanRgbL1(sc, sk), 0, 'frame 1 pigment must match control exactly');
  }

  prevIntact = sc.orgs.map((o) => ({ x: o.x, y: o.y }));
  prevCtrl = sk.orgs.map((o) => ({ x: o.x, y: o.y }));

  if (sampleFrames.includes(f)) {
    for (let i = 0; i < sr.rC.length; i++) {
      const ep = Math.max(Math.abs(sr.rC[i] - sc.rC[i]), Math.abs(sr.gC[i] - sc.gC[i]), Math.abs(sr.bC[i] - sc.bC[i]));
      if (ep > maxPigmentErrCompact) maxPigmentErrCompact = ep;
    }
    const inv = measureFluidInvariants(pComp.velAt, sc);
    if (inv.maxDiv > worstDiv) worstDiv = inv.maxDiv;
    if (inv.maxVn > worstVn) worstVn = inv.maxVn;
    const pigL1VsCtrl = pigmentMeanRgbL1(sc, sk);
    const pigCtrlDrift = pigmentMeanRgbL1(sk, { rC: initPigmentR, gC: initPigmentG, bC: initPigmentB, inBasin: sk.inBasin });
    assert.equal(pigCtrlDrift, 0, `control pigment should stay static at f=${f}`);
    samples.push({
      frame: f,
      timeSec: +(f / 60).toFixed(2),
      vorticesIntact: sc.vortices.length,
      vorticesCtrl: sk.vortices.length,
      meanFluidSp: +inv.meanFluidSp.toFixed(3),
      maxFluidSp: +inv.maxFluidSp.toFixed(3),
      pigmentBasinL1IntactVsCtrl: +pigL1VsCtrl.toFixed(5),
      maxDiv: +inv.maxDiv.toExponential(3),
      maxWallNormalVel: +inv.maxVn.toExponential(3),
    });
  }
}

assert.ok(maxOrgErrCompact < 1e-11, `compact organism drift too large: ${maxOrgErrCompact}`);
assert.ok(maxVortexErrCompact < 1e-11, `compact vortex drift too large: ${maxVortexErrCompact}`);
assert.ok(maxPigmentErrCompact < 1e-5, `compact pigment drift too large: ${maxPigmentErrCompact}`);
assert.equal(maxBellDiffCtrl, 0, `control bell cycles diverged: ${maxBellDiffCtrl}`);
assert.ok(worstDiv < 1e-11, `incompressibility exceeded 1e-11: ${worstDiv}`);
assert.ok(worstVn < 1e-12, `wall normal velocity exceeded 1e-12: ${worstVn}`);
assert.ok(maxVortexRad < 182, `vortex escaped circular basin: ${maxVortexRad}`);
assert.ok(minPairDist > 40, `organisms overlapped: ${minPairDist}`);
assert.ok(intactPathLen.every((d) => d > 400), `intact swim path too short: ${intactPathLen}`);
assert.ok(ctrlPathLen.every((d) => d === 0), `severed control moved: ${ctrlPathLen}`);
assert.ok(crossMaxDist.every((d) => d > 45), `cross-organism wake deflection too small: ${crossMaxDist}`);

console.log(JSON.stringify({
  verifiedFrames: 720,
  basinRadiusPx: 182,
  organismCount: 4,
  compactEquivalence: {
    maxOrgErrCompact,
    maxVortexErrCompact,
    maxPigmentErrCompact,
  },
  fluidInvariants: {
    maxDivergence: +worstDiv.toExponential(3),
    maxWallNormalVel: +worstVn.toExponential(3),
    maxVortexRadiusPx: +maxVortexRad.toFixed(3),
    minInterOrganismDistPx: +minPairDist.toFixed(2),
    maxOrganismRadiusPx: maxOrgRad.map((v) => +v.toFixed(2)),
  },
  intactSwim: {
    pathLenPx: intactPathLen.map((v) => +v.toFixed(2)),
    totalPathLenPx: +intactPathLen.reduce((a, b) => a + b, 0).toFixed(2),
    finalNetRotRad: finalIntactRot.map((v) => +v.toFixed(3)),
    peakMeanTentacleTurnRad: intactTurnPeak.map((v) => +v.toFixed(3)),
  },
  crossOrganismWakeDeflection: {
    finalDistPx: crossFinalDist.map((v) => +v.toFixed(2)),
    maxDistPx: crossMaxDist.map((v) => +v.toFixed(2)),
    meanMaxDeflectPx: +(crossMaxDist.reduce((a, b) => a + b, 0) / 4).toFixed(2),
    finalHeadingDiffRad: crossFinalHeadDiff.map((v) => +v.toFixed(3)),
  },
  severedControl: {
    maxBellRadiusDiffVsIntact: maxBellDiffCtrl,
    pathLenPx: ctrlPathLen.map((v) => +v.toFixed(2)),
    finalNetRotRad: finalCtrlRot.map((v) => +v.toFixed(3)),
    peakMeanTentacleTurnRad: ctrlTurnPeak.map((v) => +v.toFixed(3)),
  },
  samples,
}, null, 2));
