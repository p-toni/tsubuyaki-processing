#!/usr/bin/env node
// Locked Live-Execution Grade-1 Verifier for Ladder H1 (3D Viscous RFT Sea-Serpent).
// Executes the ACTUAL candidate law.js inside node:vm across 720 frames x 3 physical regimes
// and checks every Gray & Hancock RFT invariant directly on the live uniforms passed to the GPU shader.
// Note: Because under isotropic overdamped drag (ANISO=0) v_i = F_i / C_0, exact zero COM drift
// (netDisp3D_px < 1e-4) while undulating (maxNodeMotion_px > 20) directly proves Newton's 3rd Law
// (sum F_i = 0) on the candidate's actual code without hardcoding equations.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const FRAMES = 720;
const PX_PER_UNIT = (400 * 1.3) / Math.hypot(0, 2.62 - 0.58, 2.72); // 152.94 px/unit at serpent depth y=0.58

function runLiveLaw(lawSrc, { IMPULSE = 1, ANISO = 1, frames = FRAMES } = {}) {
  let lastP = null;
  let lastC = null;
  let lastT = null;
  let lastFrag = null;

  const mockShader = {
    setUniform(name, val) {
      if (name === 'P') lastP = Array.isArray(val) ? val.slice() : Array.from(val);
      else if (name === 'C') lastC = Array.isArray(val) ? val.slice() : Array.from(val);
      else if (name === 'T') lastT = Number(val);
    },
  };

  const sandbox = {
    Math,
    Array,
    Float32Array,
    Float64Array,
    Int32Array,
    Number,
    Object,
    String,
    Boolean,
    console,
    WEBGL: 'webgl',
    createCanvas() {},
    noStroke() {},
    createFilterShader(frag) {
      lastFrag = String(frag || '');
      return mockShader;
    },
    shader() {},
    plane() {},
  };
  sandbox.globalThis = sandbox;
  sandbox.IMPULSE = IMPULSE;
  sandbox.ANISO = ANISO;

  vm.createContext(sandbox);
  vm.runInContext(lawSrc, sandbox, { timeout: 5000 });
  if (typeof sandbox.setup !== 'function' || typeof sandbox.draw !== 'function') {
    throw new Error('Candidate must define setup() and draw()');
  }
  sandbox.setup();

  let N = 0;
  let P0 = null;
  let restLens = null;
  let bodyLen = 0;
  let cm0 = null;
  let prevCmx = 0;
  let prevCmz = 0;
  let totalPathUnits = 0;
  let nanCount = 0;
  let maxLenErr = 0;
  let maxNodeMotion = 0;
  let minY = Infinity;
  let maxY = -Infinity;
  let lastWorld = null;
  let lastCam = [0, 0];

  // Capture pre-step reference state by reading frozen frame 0 when possible;
  // for rest lengths, run one probe or use frame 0 of frozen regime externally.
  // Here we record frame-by-frame world coordinates W[i] = [P_rel[3i]+C[0], P_rel[3i+1], P_rel[3i+2]+C[1]].
  for (let f = 0; f < frames; f++) {
    lastP = null;
    lastC = null;
    sandbox.draw();
    if (!lastP || lastP.length < 6 || lastP.length % 3 !== 0) {
      throw new Error(`Invalid P uniform at frame ${f}: length=${lastP ? lastP.length : 'null'}`);
    }
    const cam = lastC && lastC.length >= 2 ? [Number(lastC[0]), Number(lastC[1])] : [0, 0];
    if (!Number.isFinite(cam[0]) || !Number.isFinite(cam[1]) || (lastT != null && !Number.isFinite(lastT))) {
      nanCount++;
    }
    const nCur = lastP.length / 3;
    if (f === 0) N = nCur;
    else if (nCur !== N) throw new Error(`Node count changed from ${N} to ${nCur} at frame ${f}`);

    const W = new Array(N);
    let cmx = 0, cmy = 0, cmz = 0;
    for (let i = 0; i < N; i++) {
      const x = Number(lastP[3 * i]) + cam[0];
      const y = Number(lastP[3 * i + 1]);
      const z = Number(lastP[3 * i + 2]) + cam[1];
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) nanCount++;
      W[i] = [x, y, z];
      cmx += x; cmy += y; cmz += z;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    cmx /= N; cmy /= N; cmz /= N;

    if (f === 0) {
      P0 = W.map((p) => p.slice());
      cm0 = [cmx, cmy, cmz];
      prevCmx = cmx;
      prevCmz = cmz;
      restLens = [];
      for (let i = 0; i < N - 1; i++) {
        const l = Math.hypot(W[i + 1][0] - W[i][0], W[i + 1][1] - W[i][1], W[i + 1][2] - W[i][2]);
        restLens.push(l);
        bodyLen += l;
      }
    } else {
      totalPathUnits += Math.hypot(cmx - prevCmx, cmz - prevCmz);
      prevCmx = cmx;
      prevCmz = cmz;
    }

    for (let i = 0; i < N - 1; i++) {
      const l = Math.hypot(W[i + 1][0] - W[i][0], W[i + 1][1] - W[i][1], W[i + 1][2] - W[i][2]);
      const l0 = restLens[i] || 1;
      const err = Math.abs(l - l0) / l0;
      if (err > maxLenErr) maxLenErr = err;
    }
    for (let i = 0; i < N; i++) {
      const dm = Math.hypot(W[i][0] - P0[i][0], W[i][1] - P0[i][1], W[i][2] - P0[i][2]);
      if (dm > maxNodeMotion) maxNodeMotion = dm;
    }
    lastWorld = W;
    lastCam = cam;
  }

  let cmx = 0, cmy = 0, cmz = 0;
  for (let i = 0; i < N; i++) {
    cmx += lastWorld[i][0]; cmy += lastWorld[i][1]; cmz += lastWorld[i][2];
  }
  cmx /= N; cmy /= N; cmz /= N;

  const netDispXZ = Math.hypot(cmx - cm0[0], cmz - cm0[2]);
  const netDisp3D = Math.hypot(cmx - cm0[0], cmy - cm0[1], cmz - cm0[2]);
  const camTrackErr = Math.hypot(lastCam[0] - cmx, lastCam[1] - cmz);
  const camDist = Math.hypot(lastCam[0], lastCam[1]);

  return {
    IMPULSE,
    ANISO,
    N,
    frames,
    nanCount,
    bodyLen: +bodyLen.toFixed(4),
    fragChars: lastFrag ? lastFrag.length : 0,
    pxPerUnit: +PX_PER_UNIT.toFixed(2),
    netDispUnits: +netDisp3D.toFixed(6),
    netDispXZ_px: +(netDispXZ * PX_PER_UNIT).toFixed(6),
    netDisp3D_px: +(netDisp3D * PX_PER_UNIT).toFixed(6),
    totalPath_px: +(totalPathUnits * PX_PER_UNIT).toFixed(4),
    maxNodeMotion_px: +(maxNodeMotion * PX_PER_UNIT).toFixed(6),
    maxLenErr: +maxLenErr.toFixed(5),
    yRange: [+minY.toFixed(4), +maxY.toFixed(4)],
    camTrackErr: +camTrackErr.toFixed(4),
    camDist: +camDist.toFixed(4),
    finalT: lastT != null ? +lastT.toFixed(4) : null,
  };
}

const candidatePath = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(path.dirname(new URL(import.meta.url).pathname), 'law.js');
const lawSrc = fs.readFileSync(candidatePath, 'utf8');

const hasImpulseSwitch = /globalThis\.IMPULSE/.test(lawSrc);
const hasAnisoSwitch = /globalThis\.ANISO/.test(lawSrc);

const intact = runLiveLaw(lawSrc, { IMPULSE: 1, ANISO: 1 });
const iso = runLiveLaw(lawSrc, { IMPULSE: 1, ANISO: 0 });
const frozen = runLiveLaw(lawSrc, { IMPULSE: 0, ANISO: 1 });

const checks = {
  switchesPresent: hasImpulseSwitch && hasAnisoSwitch,
  sufficientNodesAndLength: intact.N >= 16 && intact.bodyLen >= 1.8,
  zeroNaN: intact.nanCount === 0 && iso.nanCount === 0 && frozen.nanCount === 0,
  inextensibleIntact: intact.maxLenErr < 0.05,
  inextensibleIso: iso.maxLenErr < 0.05,
  aboveFloorIntact: intact.yRange[0] > 0.2,
  substantialForwardSwimming: intact.netDispXZ_px >= 200 && intact.totalPath_px >= 250,
  anisoZeroNoPropulsion: iso.netDisp3D_px < 1e-4 && iso.netDisp3D_px < 0.01 * intact.netDispXZ_px,
  anisoZeroStillUndulates: iso.maxNodeMotion_px > 20,
  impulseZeroFrozen: frozen.netDisp3D_px === 0 && frozen.maxNodeMotion_px === 0,
  cameraTracksBody: intact.camTrackErr < 0.5 && intact.camDist >= 1.2,
};

const pass = Object.values(checks).every(Boolean);
console.log(JSON.stringify({ pass, checks, intact, isotropicAniso0: iso, frozenImpulse0: frozen }, null, 2));
if (!pass) process.exit(1);
