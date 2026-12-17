#!/usr/bin/env node
// Locked Live-Execution 5-Regime Grade-1 Verifier for Ladder H2 (Pelagios: 3D RFT Swimmer <-> 2D Wave PDE).
// Executes the ACTUAL candidate law.js inside node:vm across 720 frames x 5 physical regimes and inspects
// both the live 3D spine uniform P and the live 64x64 wave-PDE texture W passed to the GPU shader.
// Supports `--run0 <physics.json>` for domain-agnostic relative kinematic non-regression locks (H03 fix).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const FRAMES = 720;
const PX_PER_UNIT = (400 * 1.15) / Math.hypot(0, 3.3 - 0.58, 2.9); // ~115.6 px/unit at basin center depth

function runLiveRegime(lawSrc, {
  IMPULSE = 1,
  ANISO = 1,
  BODY_TO_FIELD = 1,
  FIELD_TO_BODY = 1,
  frames = FRAMES,
} = {}) {
  let lastP = null;
  let lastW = null;
  let lastT = null;
  let lastFrag = null;

  const mockShader = {
    setUniform(name, val) {
      if (name === 'P') lastP = Array.isArray(val) ? val.slice() : Array.from(val);
      else if (name === 'W') lastW = val;
      else if (name === 'T') lastT = Number(val);
    },
  };

  const sandbox = {
    Math,
    Array,
    Float32Array,
    Float64Array,
    Uint8Array,
    Uint8ClampedArray,
    Int32Array,
    Number,
    Object,
    String,
    Boolean,
    console,
    WEBGL: 'webgl',
    createCanvas() {},
    noStroke() {},
    createImage(w, h) {
      return {
        width: w,
        height: h,
        pixels: new Uint8ClampedArray(w * h * 4),
        loadPixels() {},
        updatePixels() {},
      };
    },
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
  sandbox.BODY_TO_FIELD = BODY_TO_FIELD;
  sandbox.FIELD_TO_BODY = FIELD_TO_BODY;

  vm.createContext(sandbox);
  vm.runInContext(lawSrc, sandbox, { timeout: 10000 });
  if (typeof sandbox.setup !== 'function' || typeof sandbox.draw !== 'function') {
    throw new Error('Candidate must define setup() and draw()');
  }
  sandbox.setup();

  let N = 0;
  let P0 = null;
  let restLens = null;
  let bodyLen = 0;
  let cm0 = null;
  let prevCmx = 0, prevCmz = 0;
  let totalPathUnits = 0;
  let nanCount = 0;
  let maxLenErr = 0;
  let maxNodeMotion = 0;
  let minY = Infinity, maxY = -Infinity;
  let maxR = 0;
  let maxWaveAmp = 0;
  let lateWaveSqSum = 0, lateWaveSamples = 0;
  let lastWorld = null;
  const traj = [];

  for (let f = 0; f < frames; f++) {
    lastP = null;
    sandbox.draw();
    if (!lastP || lastP.length < 6 || lastP.length % 3 !== 0) {
      throw new Error(`Invalid P uniform at frame ${f}: length=${lastP ? lastP.length : 'null'}`);
    }
    if (lastT != null && !Number.isFinite(lastT)) nanCount++;
    const nCur = lastP.length / 3;
    if (f === 0) N = nCur;
    else if (nCur !== N) throw new Error(`Node count changed from ${N} to ${nCur} at frame ${f}`);

    const W = new Array(N);
    let cmx = 0, cmy = 0, cmz = 0;
    for (let i = 0; i < N; i++) {
      const x = Number(lastP[3 * i]);
      const y = Number(lastP[3 * i + 1]);
      const z = Number(lastP[3 * i + 2]);
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) nanCount++;
      W[i] = [x, y, z];
      cmx += x; cmy += y; cmz += z;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      const r = Math.hypot(x, z);
      if (r > maxR) maxR = r;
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

    // Inspect live wave-PDE texture W (encoded around 128 in R channel: eta_norm = (R - 128) / 127)
    if (lastW && lastW.pixels && lastW.pixels.length >= 4) {
      const px = lastW.pixels;
      const count = px.length / 4;
      let frameSq = 0;
      for (let k = 0; k < count; k++) {
        const h = (px[k * 4] - 128) / 127;
        const ah = Math.abs(h);
        if (ah > maxWaveAmp) maxWaveAmp = ah;
        if (f >= Math.floor(frames * 0.5)) frameSq += h * h;
      }
      if (f >= Math.floor(frames * 0.5)) {
        lateWaveSqSum += frameSq / count;
        lateWaveSamples++;
      }
    }

    if (f % 12 === 0 || f === frames - 1) {
      traj.push([cmx, cmy, cmz, W[0][0], W[0][1], W[0][2]]);
    }
    lastWorld = W;
  }

  let cmx = 0, cmy = 0, cmz = 0;
  for (let i = 0; i < N; i++) {
    cmx += lastWorld[i][0]; cmy += lastWorld[i][1]; cmz += lastWorld[i][2];
  }
  cmx /= N; cmy /= N; cmz /= N;

  const netDisp3D = Math.hypot(cmx - cm0[0], cmy - cm0[1], cmz - cm0[2]);
  const ySpan = maxY - minY;
  const lateWaveRms = lateWaveSamples > 0 ? Math.sqrt(lateWaveSqSum / lateWaveSamples) : 0;

  return {
    flags: { IMPULSE, ANISO, BODY_TO_FIELD, FIELD_TO_BODY },
    N,
    frames,
    nanCount,
    bodyLen: +bodyLen.toFixed(4),
    fragChars: lastFrag ? lastFrag.length : 0,
    waveTexDim: lastW ? [lastW.width, lastW.height] : [0, 0],
    pxPerUnit: +PX_PER_UNIT.toFixed(2),
    netDisp3D_px: +(netDisp3D * PX_PER_UNIT).toFixed(6),
    totalPath_px: +(totalPathUnits * PX_PER_UNIT).toFixed(4),
    maxNodeMotion_px: +(maxNodeMotion * PX_PER_UNIT).toFixed(6),
    maxLenErr: +maxLenErr.toFixed(5),
    yRange: [+minY.toFixed(4), +maxY.toFixed(4)],
    ySpan: +ySpan.toFixed(4),
    maxR: +maxR.toFixed(4),
    maxWaveAmp: +maxWaveAmp.toFixed(5),
    lateWaveRms: +lateWaveRms.toFixed(5),
    finalT: lastT != null ? +lastT.toFixed(4) : null,
    _traj: traj,
  };
}

function compareTrajectories(a, b) {
  let maxDispUnits = 0;
  let maxPitchDelta = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const d = Math.hypot(a[i][0] - b[i][0], a[i][2] - b[i][2]);
    const dy = Math.max(Math.abs(a[i][1] - b[i][1]), Math.abs(a[i][4] - b[i][4]));
    if (d > maxDispUnits) maxDispUnits = d;
    if (dy > maxPitchDelta) maxPitchDelta = dy;
  }
  return {
    fieldFeedbackDisp_px: +(maxDispUnits * PX_PER_UNIT).toFixed(4),
    fieldFeedbackPitchDelta: +maxPitchDelta.toFixed(5),
  };
}

const args = process.argv.slice(2);
let candidatePath = path.join(path.dirname(new URL(import.meta.url).pathname), 'law.js');
let run0Path = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--run0') run0Path = args[++i];
  else if (!args[i].startsWith('--')) candidatePath = path.resolve(args[i]);
}
const run0 = run0Path && fs.existsSync(run0Path) ? JSON.parse(fs.readFileSync(run0Path, 'utf8')) : null;

const lawSrc = fs.readFileSync(candidatePath, 'utf8');
const switchesPresent =
  /globalThis\.IMPULSE/.test(lawSrc) &&
  /globalThis\.ANISO/.test(lawSrc) &&
  /globalThis\.BODY_TO_FIELD/.test(lawSrc) &&
  /globalThis\.FIELD_TO_BODY/.test(lawSrc);

const intact = runLiveRegime(lawSrc, { IMPULSE: 1, ANISO: 1, BODY_TO_FIELD: 1, FIELD_TO_BODY: 1 });
const noB2F = runLiveRegime(lawSrc, { IMPULSE: 1, ANISO: 1, BODY_TO_FIELD: 0, FIELD_TO_BODY: 1 });
const noF2B = runLiveRegime(lawSrc, { IMPULSE: 1, ANISO: 1, BODY_TO_FIELD: 1, FIELD_TO_BODY: 0 });
const iso = runLiveRegime(lawSrc, { IMPULSE: 1, ANISO: 0, BODY_TO_FIELD: 1, FIELD_TO_BODY: 0 });
const frozen = runLiveRegime(lawSrc, { IMPULSE: 0, ANISO: 1, BODY_TO_FIELD: 1, FIELD_TO_BODY: 1 });

const feedback = compareTrajectories(intact._traj, noF2B._traj);
for (const r of [intact, noB2F, noF2B, iso, frozen]) delete r._traj;

const checks = {
  switchesPresent,
  sufficientNodesAndLength: intact.N >= 16 && intact.bodyLen >= 1.8 && intact.waveTexDim[0] >= 48,
  zeroNaN:
    intact.nanCount === 0 && noB2F.nanCount === 0 && noF2B.nanCount === 0 && iso.nanCount === 0 && frozen.nanCount === 0,
  inextensibleIntact: intact.maxLenErr < 0.05,
  inextensibleIso: iso.maxLenErr < 0.05,
  aboveFloorAndInsideBasin: intact.yRange[0] > 0.2 && intact.yRange[1] < 1.15 && intact.maxR < 2.25,
  genuine3DPitchUndulation: intact.ySpan >= 0.10,
  substantialSwimmingPath: intact.totalPath_px >= 350,
  liveWavePdeExcited: intact.maxWaveAmp >= 0.05 && intact.maxWaveAmp < 4.0 && intact.lateWaveRms >= 0.004,
  bodyToFieldZeroFlatField: noB2F.maxWaveAmp === 0 && noB2F.lateWaveRms === 0,
  fieldToBodyReciprocity:
    noF2B.maxWaveAmp >= 0.05 &&
    (feedback.fieldFeedbackDisp_px >= 12 || feedback.fieldFeedbackPitchDelta >= 0.012),
  anisoZeroNewton3rdLaw: iso.netDisp3D_px < 1e-4 && iso.maxNodeMotion_px > 20,
  impulseZeroFrozenBodyAndField:
    frozen.netDisp3D_px === 0 && frozen.maxNodeMotion_px === 0 && frozen.maxWaveAmp === 0,
  run0YSpanRetained: !run0 || intact.ySpan >= 0.75 * run0.intact.ySpan,
  run0PathRetained: !run0 || intact.totalPath_px >= 0.80 * run0.intact.totalPath_px,
  run0FeedbackRetained:
    !run0 ||
    feedback.fieldFeedbackDisp_px >= 0.65 * run0.feedback.fieldFeedbackDisp_px ||
    feedback.fieldFeedbackPitchDelta >= 0.65 * run0.feedback.fieldFeedbackPitchDelta,
};

const pass = Object.values(checks).every(Boolean);
console.log(
  JSON.stringify(
    { pass, checks, feedback, intact, noBodyToField: noB2F, noFieldToBody: noF2B, isotropicAniso0: iso, frozenImpulse0: frozen },
    null,
    2
  )
);
if (!pass) process.exit(1);
