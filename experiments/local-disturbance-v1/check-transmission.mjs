import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const colour = read('attempt-1.txt');
const step = 'for(i=N;i--;)u[i]+=v[i]=(v[i]+a[i])*.9942;';
assert.equal(colour.split(step).length, 2, 'expected one state-update loop');

// Interrupt transmission at one interior location (midpoint rib i = 56) while
// keeping the edge touch, coupling law, rib count, and drawing rule unchanged.
const control = colour.replace(step, `${step}u[56]=v[56]=0;`);
if (process.argv.includes('--emit-control')) {
  process.stdout.write(control);
  process.exit(0);
}

function player(source) {
  let ribs, currentRib, strokes, currentStroke, beads, currentFill;
  const page = vm.createContext({
    PI: Math.PI, sin: Math.sin, cos: Math.cos, abs: Math.abs, min: Math.min, max: Math.max,
    createCanvas() {}, noFill() {}, background() {}, strokeWeight() {}, noStroke() { currentStroke = null; },
    fill(...rgba) { currentFill = rgba; },
    stroke(...rgba) { currentStroke = rgba; },
    circle(x, y, d) { beads.push({ x, y, d, fill: currentFill }); },
    point(x, y) { beads.push({ x, y, stroke: currentStroke }); },
    beginShape() { currentRib = []; },
    vertex(x, y) { currentRib.push([x, y]); },
    endShape() { ribs.push(currentRib); strokes.push(currentStroke); },
  });
  vm.runInContext(`${source}\nthis.__state = () => ({ u: [...u], v: [...v] });`, page);
  if (typeof page.setup === 'function') page.setup();
  return frame => {
    ribs = []; strokes = []; beads = [];
    page.frameCount = frame;
    page.draw();
    assert.equal(ribs.length, 112);
    for (const rib of ribs) assert.equal(rib.length, 25);
    return { ribs, strokes, beads, state: page.__state() };
  };
}

const readable = player(read('v2.js'));
const compact1 = player(colour);
const compact2 = player(read('attempt-2.txt'));
const interrupted = player(control);

const sampleFrames = [64, 175, 270, 300, 375, 720];
let maxVertexErrorC1 = 0, maxVertexErrorC2 = 0, maxStrokeErrorC1 = 0;
let nearPeakOrig = 0, farPeakOrig = 0, farPeakFrameOrig = 0, farTipPeakOrig = 0;
let nearPeakCtrl = 0, farPeakCtrl = 0, farVertexMotionCtrl = 0;
let nearSqOrig = 0, farSqOrig = 0, nearSqCtrl = 0, farSqCtrl = 0;
let peakFrameRmsOrig = 0, finalFrameRmsOrig = 0;
let restRibsCtrl = null;
const samples = [];

for (let frame = 1; frame <= 720; frame++) {
  const r = readable(frame), c1 = compact1(frame), c2 = compact2(frame), ctrl = interrupted(frame);
  if (frame === 1) restRibsCtrl = ctrl.ribs;

  for (let i = 0; i < 112; i++) {
    for (let j = 0; j < 25; j++) {
      maxVertexErrorC1 = Math.max(
        maxVertexErrorC1,
        Math.abs(r.ribs[i][j][0] - c1.ribs[i][j][0]),
        Math.abs(r.ribs[i][j][1] - c1.ribs[i][j][1]),
      );
      maxVertexErrorC2 = Math.max(
        maxVertexErrorC2,
        Math.abs(r.ribs[i][j][0] - c2.ribs[i][j][0]),
        Math.abs(r.ribs[i][j][1] - c2.ribs[i][j][1]),
      );
      if (i >= 57) {
        farVertexMotionCtrl = Math.max(
          farVertexMotionCtrl,
          Math.abs(ctrl.ribs[i][j][0] - restRibsCtrl[i][j][0]),
          Math.abs(ctrl.ribs[i][j][1] - restRibsCtrl[i][j][1]),
        );
      }
    }
    for (let k = 0; k < 4; k++) {
      maxStrokeErrorC1 = Math.max(maxStrokeErrorC1, Math.abs(r.strokes[i][k] - c1.strokes[i][k]));
    }
  }

  // Exact rest before first touch (frames 1..41).
  if (frame < 42) {
    for (let i = 0; i < 112; i++) {
      assert.equal(c1.state.u[i], 0, 'form must start at rest');
      assert.equal(ctrl.state.u[i], 0, 'control must start at rest');
    }
  }

  let frameSqOrig = 0, nearMaxF = 0, farMaxF = 0, nearMaxCF = 0, farMaxCF = 0;
  for (let i = 0; i < 112; i++) {
    const du = c1.state.u[i], cu = ctrl.state.u[i];
    frameSqOrig += du * du;
    if (i <= 55) {
      nearPeakOrig = Math.max(nearPeakOrig, Math.abs(du));
      nearPeakCtrl = Math.max(nearPeakCtrl, Math.abs(cu));
      nearMaxF = Math.max(nearMaxF, Math.abs(du));
      nearMaxCF = Math.max(nearMaxCF, Math.abs(cu));
      nearSqOrig += du * du;
      nearSqCtrl += cu * cu;
    } else if (i >= 57) {
      if (Math.abs(du) > farPeakOrig) { farPeakOrig = Math.abs(du); farPeakFrameOrig = frame; }
      farPeakCtrl = Math.max(farPeakCtrl, Math.abs(cu));
      farMaxF = Math.max(farMaxF, Math.abs(du));
      farMaxCF = Math.max(farMaxCF, Math.abs(cu));
      farSqOrig += du * du;
      farSqCtrl += cu * cu;
    }
  }
  farTipPeakOrig = Math.max(farTipPeakOrig, Math.abs(c1.state.u[111]));
  const frameRms = Math.sqrt(frameSqOrig / 112);
  peakFrameRmsOrig = Math.max(peakFrameRmsOrig, frameRms);
  if (frame === 720) finalFrameRmsOrig = frameRms;

  if (sampleFrames.includes(frame)) {
    samples.push({
      frame,
      originalNearMaxPx: nearMaxF,
      originalFarMaxPx: farMaxF,
      interruptedNearMaxPx: nearMaxCF,
      interruptedFarMaxPx: farMaxCF,
    });
  }
}

assert.ok(maxVertexErrorC1 < 1e-11, `attempt-1 vertex error ${maxVertexErrorC1}`);
assert.ok(maxVertexErrorC2 < 1e-11, `attempt-2 vertex error ${maxVertexErrorC2}`);
assert.ok(maxStrokeErrorC1 < 1e-11, `attempt-1 stroke error ${maxStrokeErrorC1}`);
assert.equal(farPeakCtrl, 0, 'far side must remain completely still when interior rib 56 is pinned');
assert.equal(farVertexMotionCtrl, 0, 'far-side rib geometry must remain motionless in control');
assert.ok(farPeakOrig > 25, 'disturbance must clearly reach far side in original');
assert.ok(finalFrameRmsOrig < 0.25 * peakFrameRmsOrig, 'disturbance must clearly fade toward rest');

console.log(JSON.stringify({
  frames: 720,
  ribsPerFrame: 112,
  verticesPerRib: 25,
  matchedVertexCountPerCompactVersion: 720 * 112 * 25,
  maxVertexErrorAttempt1: maxVertexErrorC1,
  maxVertexErrorAttempt2: maxVertexErrorC2,
  maxStrokeErrorAttempt1: maxStrokeErrorC1,
  restFramesBeforeContact: 41,
  interruptedRibIndex: 56,
  nearSideIndicesInclusive: [0, 55],
  farSideIndicesInclusive: [57, 111],
  peakDisplacementPx: {
    originalNear: nearPeakOrig,
    originalFar: farPeakOrig,
    originalFarPeakFrame: farPeakFrameOrig,
    originalFarTip: farTipPeakOrig,
    interruptedNear: nearPeakCtrl,
    interruptedFar: farPeakCtrl,
  },
  rmsDisplacementPx: {
    originalNear: Math.sqrt(nearSqOrig / (720 * 56)),
    originalFar: Math.sqrt(farSqOrig / (720 * 55)),
    interruptedNear: Math.sqrt(nearSqCtrl / (720 * 56)),
    interruptedFar: Math.sqrt(farSqCtrl / (720 * 55)),
  },
  fadingRatioFinalOverPeakRms: finalFrameRmsOrig / peakFrameRmsOrig,
  peakFrameRmsPx: peakFrameRmsOrig,
  finalFrameRmsPx: finalFrameRmsOrig,
  farSideMaxVertexMotionInControlPx: farVertexMotionCtrl,
  selectedFrames: samples,
}, null, 2));
