import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { decodePNG } from '../../scripts/png.mjs';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const readableSrc = read('v2.js');
const compactSrc = read('attempt-2.txt');

/**
 * Primary causal ablation control: sever ONLY hydrodynamic & cross-species ecological coupling
 * (COUPLING = 0 / J = 0), zeroing reverse-von-Kármán vortex shedding, hunter propulsion/yaw/pursuit,
 * predator evasion, fluid wake advection, and clamped MacCormack mineral-silk + mechanoluminescence
 * advection/excitation — while keeping Frame 1 byte-identical, both hunters' internal muscular waves
 * identical (0 diff), initial organic ocean strata identical, and 400x400 rendering fixed.
 */
export function disableCoupling(source, kind = 'compact') {
  if (kind === 'readable') {
    const token = 'const COUPLING = 1;';
    assert.equal(source.split(token).length, 2, 'expected COUPLING flag in v2.js');
    return source.replace(token, 'const COUPLING = 0;');
  }
  const token = 'W=400,J=1,SN=1,';
  assert.equal(source.split(token).length, 2, 'expected J=1 coupling flag in compact sketch');
  return source.replace(token, 'W=400,J=0,SN=1,');
}

/**
 * Diagnostic sensory counterfactual: sever ONLY cross-species sensory pursuit & prey evasion
 * (SENSORY = 0 / SN = 0) while keeping Kirchhoff-Routh hydrodynamics active, quantifying pure
 * asymmetric predator-prey ecological coupling (hunter pursuit divergence & baitball vacuole clearance).
 */
export function disableSensory(source, kind = 'compact') {
  if (kind === 'readable') {
    const token = 'const SENSORY = 1;';
    assert.equal(source.split(token).length, 2, 'expected SENSORY flag in v2.js');
    return source.replace(token, 'const SENSORY = 0;');
  }
  const token = 'W=400,J=1,SN=1,';
  assert.equal(source.split(token).length, 2, 'expected SN=1 sensory flag in compact sketch');
  return source.replace(token, 'W=400,J=1,SN=0,');
}

if (process.argv.includes('--emit-control')) {
  const isReadable = process.argv.includes('--readable');
  process.stdout.write(disableCoupling(isReadable ? readableSrc : compactSrc, isReadable ? 'readable' : 'compact'));
  process.exit(0);
}
if (process.argv.includes('--emit-no-sensory')) {
  const isReadable = process.argv.includes('--readable');
  process.stdout.write(disableSensory(isReadable ? readableSrc : compactSrc, isReadable ? 'readable' : 'compact'));
  process.exit(0);
}

function makeRunner(source, kind, skipAdvect = false) {
  let code = source;
  if (kind === 'readable') {
    code = code.replace('renderFluidToPixels();', '');
    if (skipAdvect) code = code.replace('advectFields();', '');
  } else {
    code = code.replace('RF(),DR()', 'DR()');
    if (skipAdvect) code = code.replace(',AF()', '');
  }
  const ctx = vm.createContext(vm.constants?.DONT_CONTEXTIFY);
  const stubs = `
    var frameCount = 0;
    var drawingContext = {
      save(){}, restore(){}, translate(){}, beginPath(){}, moveTo(){}, lineTo(){},
      quadraticCurveTo(){}, arc(){}, closePath(){}, fill(){}, stroke(){}, clip(){}
    };
    function createCanvas(){}
    function pixelDensity(){}
    function image(){}
    function createImage(w, h) {
      return { pixels: new Uint8ClampedArray(w * h * 4), loadPixels(){}, updatePixels(){} };
    }
  `;
  const getter = kind === 'readable'
    ? `var __st = () => ({
        M0, L0, vx, vy, vg, vd, vc: vCount, evalFluid,
        hunters: hunters.map(h => ({ x: h.x, y: h.y, ang: h.ang, ph: h.phase, sx: h.sx, sy: h.sy })),
        prey: prey.map(p => ({ x: p.x, y: p.y, vx: p.vx, vy: p.vy, panic: p.panic }))
      });`
    : `var __st = () => ({
        M0, L0, vx, vy, vg, vd, vc, evalFluid: EF,
        hunters: hs.map(h => ({ x: h.x, y: h.y, ang: h.a, ph: h.p, sx: h.X, sy: h.Y })),
        prey: pr.map(p => ({ x: p.x, y: p.y, vx: p.u, vy: p.v, panic: p.k }))
      });`;
  vm.runInContext(`${stubs}\n${code}\nsetup();\n${getter}`, ctx);
  const pathLens = [0, 0];
  let prev = null;
  return {
    step(f) {
      ctx.frameCount = f;
      ctx.draw();
      const st = ctx.__st();
      if (prev) {
        for (let i = 0; i < 2; i++) {
          pathLens[i] += Math.hypot(st.hunters[i].x - prev[i][0], st.hunters[i].y - prev[i][1]);
        }
      }
      prev = st.hunters.map((h) => [h.x, h.y]);
      for (let i = 0; i < 2; i++) st.hunters[i].pathLen = pathLens[i];
      return st;
    },
    state() {
      const st = ctx.__st();
      for (let i = 0; i < 2; i++) st.hunters[i].pathLen = pathLens[i];
      return st;
    },
  };
}

function measureFluidInvariants(st) {
  const h = 1e-3;
  let maxDiv = 0;
  let maxUn = 0;
  const pts = [[0, 0], [60, -40], [-75, 55], [30, 110], [-110, -60], [95, 85], [-40, -120]];
  for (const [px, py] of pts) {
    const up = st.evalFluid(px + h, py, -1);
    const um = st.evalFluid(px - h, py, -1);
    const up2 = st.evalFluid(px + 2 * h, py, -1);
    const um2 = st.evalFluid(px - 2 * h, py, -1);
    const vp = st.evalFluid(px, py + h, -1);
    const vm2 = st.evalFluid(px, py - h, -1);
    const vp2 = st.evalFluid(px, py + 2 * h, -1);
    const vm22 = st.evalFluid(px, py - 2 * h, -1);
    const dudx = (-up2[0] + 8 * up[0] - 8 * um[0] + um2[0]) / (12 * h);
    const dvdy = (-vp2[1] + 8 * vp[1] - 8 * vm2[1] + vm22[1]) / (12 * h);
    const div = Math.abs(dudx + dvdy);
    if (div > maxDiv) maxDiv = div;
  }
  for (let a = 0; a < 16; a++) {
    const th = (a * Math.PI) / 8;
    const bx = 182 * Math.cos(th);
    const by = 182 * Math.sin(th);
    const fl = st.evalFluid(bx, by, -1);
    const un = Math.abs(fl[0] * Math.cos(th) + fl[1] * Math.sin(th));
    if (un > maxUn) maxUn = un;
  }
  return { maxDiv, maxUn };
}

function runCheck() {
  const rRead = makeRunner(readableSrc, 'readable');
  const rComp = makeRunner(compactSrc, 'compact');
  const rCtrl = makeRunner(disableCoupling(compactSrc, 'compact'), 'compact');
  const rNoSn = makeRunner(disableSensory(compactSrc, 'compact'), 'compact', true);

  let maxHunterErr = 0, maxPreyErr = 0, maxVortexErr = 0, maxMErr = 0, maxLErr = 0;
  let maxDiv = 0, maxUn = 0, maxVortexR = 0, minHunterDist = 999;
  let maxHunterR = [0, 0];
  let maxPhaseDiffCtrl = 0;
  let intactMinP2H = 999, noSnMinP2H = 999;
  let intactClose45 = 0, noSnClose45 = 0, ctrlClose45 = 0;
  let intactPanicSum = 0;
  let maxSensoryHunterDeflect = [0, 0];
  let maxSensoryPreyMeanDeflect = 0;
  let M_frame1 = null;
  let maxMineralDriftIntact = 0, maxMineralDriftCtrl = 0;
  let maxLIntact = 0, maxLCtrl = 0;
  let vorticesMaxIntact = 0, vorticesMaxCtrl = 0;
  let frame1ControlDiff = 0;

  for (let f = 1; f <= 720; f++) {
    const sR = rRead.step(f);
    const sC = rComp.step(f);
    const sK = rCtrl.step(f);
    const sN = rNoSn.step(f);

    if (f === 1) {
      M_frame1 = Float32Array.from(sC.M0);
      for (let i = 0; i < sC.M0.length; i++) {
        frame1ControlDiff = Math.max(frame1ControlDiff, Math.abs(sC.M0[i] - sK.M0[i]), Math.abs(sC.L0[i] - sK.L0[i]));
      }
      for (let hi = 0; hi < 2; hi++) {
        frame1ControlDiff = Math.max(
          frame1ControlDiff,
          Math.abs(sC.hunters[hi].x - sK.hunters[hi].x),
          Math.abs(sC.hunters[hi].y - sK.hunters[hi].y),
          Math.abs(sC.hunters[hi].ang - sK.hunters[hi].ang),
        );
      }
    }

    // Exact readable vs compact equivalence
    assert.equal(sR.vc, sC.vc, `vortex count mismatch at f=${f}`);
    for (let k = 0; k < sC.vc; k++) {
      maxVortexErr = Math.max(
        maxVortexErr,
        Math.abs(sR.vx[k] - sC.vx[k]),
        Math.abs(sR.vy[k] - sC.vy[k]),
        Math.abs(sR.vg[k] - sC.vg[k]),
        Math.abs(sR.vd[k] - sC.vd[k]),
      );
      maxVortexR = Math.max(maxVortexR, Math.hypot(sC.vx[k], sC.vy[k]));
    }
    vorticesMaxIntact = Math.max(vorticesMaxIntact, sC.vc);
    vorticesMaxCtrl = Math.max(vorticesMaxCtrl, sK.vc);

    for (let hi = 0; hi < 2; hi++) {
      maxHunterErr = Math.max(
        maxHunterErr,
        Math.abs(sR.hunters[hi].x - sC.hunters[hi].x),
        Math.abs(sR.hunters[hi].y - sC.hunters[hi].y),
        Math.abs(sR.hunters[hi].ang - sC.hunters[hi].ang),
        Math.abs(sR.hunters[hi].pathLen - sC.hunters[hi].pathLen),
      );
      maxPhaseDiffCtrl = Math.max(maxPhaseDiffCtrl, Math.abs(sC.hunters[hi].ph - sK.hunters[hi].ph));
      maxHunterR[hi] = Math.max(maxHunterR[hi], Math.hypot(sC.hunters[hi].x, sC.hunters[hi].y));
      const sd = Math.hypot(sC.hunters[hi].x - sN.hunters[hi].x, sC.hunters[hi].y - sN.hunters[hi].y);
      if (sd > maxSensoryHunterDeflect[hi]) maxSensoryHunterDeflect[hi] = sd;
    }
    minHunterDist = Math.min(minHunterDist, Math.hypot(sC.hunters[0].x - sC.hunters[1].x, sC.hunters[0].y - sC.hunters[1].y));

    let preyDeflectSum = 0;
    let framePanic = 0;
    for (let i = 0; i < sC.prey.length; i++) {
      maxPreyErr = Math.max(
        maxPreyErr,
        Math.abs(sR.prey[i].x - sC.prey[i].x),
        Math.abs(sR.prey[i].y - sC.prey[i].y),
        Math.abs(sR.prey[i].vx - sC.prey[i].vx),
        Math.abs(sR.prey[i].vy - sC.prey[i].vy),
        Math.abs(sR.prey[i].panic - sC.prey[i].panic),
      );
      framePanic += sC.prey[i].panic;
      preyDeflectSum += Math.hypot(sC.prey[i].x - sN.prey[i].x, sC.prey[i].y - sN.prey[i].y);
      for (let hi = 0; hi < 2; hi++) {
        const dI = Math.hypot(sC.prey[i].x - sC.hunters[hi].x, sC.prey[i].y - sC.hunters[hi].y);
        const dN = Math.hypot(sN.prey[i].x - sN.hunters[hi].x, sN.prey[i].y - sN.hunters[hi].y);
        const dK = Math.hypot(sK.prey[i].x - sK.hunters[hi].x, sK.prey[i].y - sK.hunters[hi].y);
        if (dI < intactMinP2H) intactMinP2H = dI;
        if (dN < noSnMinP2H) noSnMinP2H = dN;
        if (dI < 45) intactClose45++;
        if (dN < 45) noSnClose45++;
        if (dK < 45) ctrlClose45++;
      }
    }
    intactPanicSum += framePanic / sC.prey.length;
    maxSensoryPreyMeanDeflect = Math.max(maxSensoryPreyMeanDeflect, preyDeflectSum / sC.prey.length);

    if (f % 60 === 0 || f === 720) {
      const { maxDiv: d, maxUn: u } = measureFluidInvariants(sC);
      if (d > maxDiv) maxDiv = d;
      if (u > maxUn) maxUn = u;
      let mDriftI = 0, mDriftK = 0;
      for (let i = 0; i < sC.M0.length; i++) {
        maxMErr = Math.max(maxMErr, Math.abs(sR.M0[i] - sC.M0[i]));
        maxLErr = Math.max(maxLErr, Math.abs(sR.L0[i] - sC.L0[i]));
        mDriftI += Math.abs(sC.M0[i] - M_frame1[i]);
        mDriftK += Math.abs(sK.M0[i] - M_frame1[i]);
        if (sC.L0[i] > maxLIntact) maxLIntact = sC.L0[i];
        if (sK.L0[i] > maxLCtrl) maxLCtrl = sK.L0[i];
      }
      maxMineralDriftIntact = Math.max(maxMineralDriftIntact, mDriftI / sC.M0.length);
      maxMineralDriftCtrl = Math.max(maxMineralDriftCtrl, mDriftK / sK.M0.length);
    }
  }

  const finalC = rComp.state();
  const finalK = rCtrl.state();
  const finalN = rNoSn.state();

  const finalSensoryHunterDist = [0, 1].map((hi) =>
    +Math.hypot(finalC.hunters[hi].x - finalN.hunters[hi].x, finalC.hunters[hi].y - finalN.hunters[hi].y).toFixed(2),
  );

  // Strict invariant assertions
  assert.equal(maxHunterErr, 0, 'compact vs readable hunter error must be 0');
  assert.equal(maxPreyErr, 0, 'compact vs readable prey error must be 0');
  assert.equal(maxVortexErr, 0, 'compact vs readable vortex error must be 0');
  assert.equal(maxMErr, 0, 'compact vs readable mineral field M error must be 0');
  assert.equal(maxLErr, 0, 'compact vs readable mechanoluminescence field L error must be 0');
  assert.equal(frame1ControlDiff, 0, 'Frame 1 must be identical between intact and severed control');
  assert.equal(maxPhaseDiffCtrl, 0, 'muscular wave phase must be identical between intact and severed control');
  assert.ok(maxDiv < 1e-11, `incompressibility violated: ${maxDiv}`);
  assert.ok(maxUn < 1e-12, `circular wall-normal slip violated: ${maxUn}`);
  assert.ok(maxVortexR < 182, `vortex escaped basin: ${maxVortexR}`);
  assert.ok(minHunterDist > 40, `hunters overlapped: minDist=${minHunterDist}`);
  assert.equal(finalK.hunters[0].pathLen, 0, 'severed control hunter 0 must have 0 pathLen');
  assert.equal(finalK.hunters[1].pathLen, 0, 'severed control hunter 1 must have 0 pathLen');
  assert.equal(vorticesMaxCtrl, 0, 'severed control must shed 0 vortices');
  assert.equal(maxLCtrl, 0, 'severed control must have 0 mechanoluminescence');
  assert.equal(maxMineralDriftCtrl, 0, 'severed control must have 0 mineral drift');
  assert.ok(finalC.hunters[0].pathLen > 800 && finalC.hunters[1].pathLen > 800, 'hunters must swim actively');
  assert.ok(intactMinP2H > noSnMinP2H * 10, 'intact sensory vacuole clearance must vastly exceed no-sensory counterfactual');

  // Optional PNG verification against scratch renders if present
  const scratchBase = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/897664b7-f290-48d2-bb60-26653f870ddb/scratch';
  const v2Dir = `${scratchBase}/ppw_v2`;
  const c1Dir = `${scratchBase}/ppw_c2`;
  const ctrlDir = `${scratchBase}/ppw_ctrl`;
  let pngCheck = null;
  if (existsSync(`${v2Dir}/0720.png`) && existsSync(`${c1Dir}/0720.png`)) {
    let identical = 0;
    const seqHash = createHash('sha256');
    for (let f = 1; f <= 720; f++) {
      const name = `${String(f).padStart(4, '0')}.png`;
      const b1 = readFileSync(`${v2Dir}/${name}`);
      const b2 = readFileSync(`${c1Dir}/${name}`);
      if (b1.equals(b2)) identical++;
      seqHash.update(createHash('sha256').update(b2).digest());
    }
    assert.equal(identical, 720, `expected 720/720 byte-identical PNGs, got ${identical}`);
    const matchedRgbL1 = [];
    if (existsSync(`${ctrlDir}/0720.png`)) {
      for (const f of [1, 97, 193, 360, 540, 720]) {
        const name = `${String(f).padStart(4, '0')}.png`;
        const p1 = `${c1Dir}/${name}`;
        const p2 = `${ctrlDir}/${name}`;
        if (f === 1) {
          assert.ok(readFileSync(p1).equals(readFileSync(p2)), 'Frame 1 PNG must be byte-identical to severed control');
        }
        const a = decodePNG(p1);
        const b = decodePNG(p2);
        let sum = 0;
        const nPx = a.w * a.h;
        for (let i = 0; i < nPx * 4; i += 4) {
          sum += Math.abs(a.rgba[i] - b.rgba[i]) + Math.abs(a.rgba[i + 1] - b.rgba[i + 1]) + Math.abs(a.rgba[i + 2] - b.rgba[i + 2]);
        }
        matchedRgbL1.push({ frame: f, meanRgbL1: +(sum / (nPx * 3 * 255)).toFixed(5) });
      }
    }
    pngCheck = {
      byteIdenticalToV2Frames: identical,
      sequenceSha256: seqHash.digest('hex'),
      frame1ControlPngByteIdentical: matchedRgbL1.length > 0 && matchedRgbL1[0].meanRgbL1 === 0,
      matchedRgbL1IntactVsControl: matchedRgbL1,
    };
  }

  const out = {
    compactEquivalence: { maxHunterErr, maxPreyErr, maxVortexErr, maxMErr, maxLErr },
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
      hunterPathLenPx: [+finalC.hunters[0].pathLen.toFixed(2), +finalC.hunters[1].pathLen.toFixed(2)],
      totalHunterPathLenPx: +(finalC.hunters[0].pathLen + finalC.hunters[1].pathLen).toFixed(2),
      maxHunterRadiusPx: [+maxHunterR[0].toFixed(2), +maxHunterR[1].toFixed(2)],
      minHunterDistPx: +minHunterDist.toFixed(2),
      minPreyToHunterPx: +intactMinP2H.toFixed(2),
      closeEncountersUnder45Px: intactClose45,
      meanPreyPanic: +(intactPanicSum / 720).toFixed(4),
    },
    sensoryCounterfactual: {
      diagnostic: 'SENSORY=1 vs SENSORY=0 (hydrodynamics active)',
      finalHunterDivergencePx: finalSensoryHunterDist,
      maxHunterDivergencePx: [+maxSensoryHunterDeflect[0].toFixed(2), +maxSensoryHunterDeflect[1].toFixed(2)],
      meanMaxHunterDivergencePx: +((maxSensoryHunterDeflect[0] + maxSensoryHunterDeflect[1]) / 2).toFixed(2),
      maxPreyMeanDisplacementPx: +maxSensoryPreyMeanDeflect.toFixed(2),
      noSensoryMinPreyToHunterPx: +noSnMinP2H.toFixed(2),
      vacuoleClearanceRatio: +(intactMinP2H / noSnMinP2H).toFixed(2),
      noSensoryCloseEncountersUnder45Px: noSnClose45,
      closeEncounterSuppressionRatio: +(noSnClose45 / intactClose45).toFixed(2),
    },
    severedCouplingControl: {
      frame1StateDiff: frame1ControlDiff,
      maxMuscularPhaseDiffVsIntact: maxPhaseDiffCtrl,
      hunterPathLenPx: [finalK.hunters[0].pathLen, finalK.hunters[1].pathLen],
      vorticesMax: vorticesMaxCtrl,
      maxMineralDrift: maxMineralDriftCtrl,
      maxMechanoluminescence: maxLCtrl,
      closeEncountersUnder45Px: ctrlClose45,
    },
    pngCheck,
    pass: true,
  };
  console.log(JSON.stringify(out, null, 2));
}

runCheck();
