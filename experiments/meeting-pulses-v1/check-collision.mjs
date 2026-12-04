import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const colour = read('attempt-1.txt');
const ink = read('attempt-2.txt');

function makeControl(source, kind) {
  if (kind === 'left') {
    const t = 'u[95]=T(46)';
    assert.equal(source.split(t).length, 2);
    return source.replace(t, 'u[95]=0');
  }
  if (kind === 'right') {
    const t = 'u[0]=T(24)';
    assert.equal(source.split(t).length, 2);
    return source.replace(t, 'u[0]=0');
  }
  if (kind === 'linear') {
    const t = '+.0024*d*(d*(3-d)-1)';
    assert.equal(source.split(t).length, 2);
    return source.replace(t, '-.0024*d');
  }
  throw new Error(`unknown control kind: ${kind}`);
}

const emitArg = process.argv.find(a => a.startsWith('--emit-control='));
if (emitArg) {
  const kind = emitArg.split('=')[1];
  const base = process.argv.includes('--ink') ? ink : colour;
  process.stdout.write(makeControl(base, kind));
  process.exit(0);
}

function player(source) {
  let curves, strokes, curStroke;
  const page = vm.createContext({
    PI: Math.PI, sin: Math.sin, cos: Math.cos, abs: Math.abs, min: Math.min, max: Math.max,
    createCanvas() {}, noFill() {}, background() {}, strokeWeight() {}, point() {}, circle() {},
    stroke(...rgba) { curStroke = rgba; },
    bezier(...coords) { curves.push(coords); strokes.push(curStroke); },
  });
  vm.runInContext(`${source}\nthis.__u = () => [...u];`, page);
  if (typeof page.setup === 'function') page.setup();
  return frame => {
    curves = []; strokes = [];
    page.frameCount = frame;
    page.draw();
    assert.equal(curves.length, 192);
    return { curves, strokes, u: page.__u() };
  };
}

const readable = player(read('v2.js'));
const compact1 = player(colour);
const compact2 = player(ink);
const leftOnly = player(makeControl(colour, 'left'));
const rightOnly = player(makeControl(colour, 'right'));
const linearBoth = player(makeControl(colour, 'linear'));

const sampleFrames = [48, 70, 140, 165, 230, 350, 720];
let maxCurveErrC1 = 0, maxCurveErrC2 = 0, maxStrokeErrOtherFrames = 0;
const strokeDiffFramesC1 = [];
let maxSuperpositionErr = 0, maxSuperpositionErrFrame = 0;
let igniteFrame = null, igniteIndex = null;
const peaks = { combined: 0, left: 0, right: 0, linearSum: 0, linearBoth: 0 };
const samples = [];
let finalMeans = null;

for (let frame = 1; frame <= 720; frame++) {
  const r = readable(frame), c1 = compact1(frame), c2 = compact2(frame);
  const L = leftOnly(frame), R = rightOnly(frame), Lin = linearBoth(frame);

  let frameStrokeErr = 0;
  for (let k = 0; k < 192; k++) {
    for (let m = 0; m < 8; m++) {
      maxCurveErrC1 = Math.max(maxCurveErrC1, Math.abs(r.curves[k][m] - c1.curves[k][m]));
      maxCurveErrC2 = Math.max(maxCurveErrC2, Math.abs(r.curves[k][m] - c2.curves[k][m]));
    }
    for (let m = 0; m < 4; m++) {
      frameStrokeErr = Math.max(frameStrokeErr, Math.abs(r.strokes[k][m] - c1.strokes[k][m]));
    }
  }
  if (frameStrokeErr > 1e-11) strokeDiffFramesC1.push(frame);
  else maxStrokeErrOtherFrames = Math.max(maxStrokeErrOtherFrames, frameStrokeErr);

  if (frame < 24) {
    for (let i = 0; i < 96; i++) assert.equal(c1.u[i], 0, 'form must start at rest');
  }

  let meanC = 0, meanL = 0, meanR = 0, meanSum = 0, meanLin = 0;
  let maxC = 0, maxL = 0, maxR = 0, maxSum = 0, maxLin = 0, maxDep = 0;
  for (let i = 0; i < 96; i++) {
    const uC = c1.u[i], uL = L.u[i], uR = R.u[i], uS = uL + uR, uN = Lin.u[i];
    meanC += uC; meanL += uL; meanR += uR; meanSum += uS; meanLin += uN;
    if (i > 4 && i < 91) {
      peaks.combined = Math.max(peaks.combined, uC);
      peaks.left = Math.max(peaks.left, uL);
      peaks.right = Math.max(peaks.right, uR);
      peaks.linearSum = Math.max(peaks.linearSum, uS);
      peaks.linearBoth = Math.max(peaks.linearBoth, uN);
      if (igniteFrame === null && uC > 1.2) { igniteFrame = frame; igniteIndex = i; }
    }
    maxC = Math.max(maxC, uC); maxL = Math.max(maxL, uL); maxR = Math.max(maxR, uR);
    maxSum = Math.max(maxSum, uS); maxLin = Math.max(maxLin, uN);
    const dep = Math.abs(uC - uS);
    maxDep = Math.max(maxDep, dep);
    if (dep > maxSuperpositionErr) { maxSuperpositionErr = dep; maxSuperpositionErrFrame = frame; }
  }
  meanC /= 96; meanL /= 96; meanR /= 96; meanSum /= 96; meanLin /= 96;

  if (sampleFrames.includes(frame)) {
    samples.push({
      frame,
      combinedMean: meanC, combinedMax: maxC,
      leftOnlyMean: meanL, leftOnlyMax: maxL,
      rightOnlyMean: meanR, rightOnlyMax: maxR,
      linearSumMean: meanSum, linearSumMax: maxSum,
      linearizedBothMean: meanLin, linearizedBothMax: maxLin,
      maxDepartureFromSuperposition: maxDep,
    });
  }
  if (frame === 720) {
    finalMeans = { combined: meanC, leftOnly: meanL, rightOnly: meanR, linearSum: meanSum, linearizedBoth: meanLin };
  }
}

assert.ok(maxCurveErrC1 < 1e-11, `attempt-1 curve error ${maxCurveErrC1}`);
assert.ok(maxCurveErrC2 < 1e-11, `attempt-2 curve error ${maxCurveErrC2}`);
assert.deepEqual(strokeDiffFramesC1, [72, 94]);
assert.ok(igniteFrame !== null && igniteIndex !== null, 'combined run must ignite');
assert.ok(peaks.combined > 2.5, 'combined run must reach open bloom');
assert.ok(peaks.left < 0.8 && peaks.right < 0.8, 'single touches must remain sub-threshold');
assert.ok(peaks.linearBoth < 0.8, 'linearized two-touch run must remain sub-threshold');
assert.ok(finalMeans.combined > 2.0, 'combined bloom must persist');
assert.ok(Math.abs(finalMeans.leftOnly) < 0.02 && Math.abs(finalMeans.rightOnly) < 0.02, 'single touches must settle to rest');
assert.ok(Math.abs(finalMeans.linearizedBoth) < 0.02, 'linearized run must settle to rest');

console.log(JSON.stringify({
  frames: 720,
  curvesPerFrame: 192,
  matchedCurveCountPerCompactVersion: 720 * 192,
  maxCurveErrorAttempt1: maxCurveErrC1,
  maxCurveErrorAttempt2: maxCurveErrC2,
  attempt1StrokeDiffFrames: strokeDiffFramesC1,
  attempt1MaxStrokeErrorOther718Frames: maxStrokeErrOtherFrames,
  restFramesBeforeFirstTouch: 23,
  ignitionFrame: igniteFrame,
  ignitionIndex: igniteIndex,
  interiorPeakState: peaks,
  finalMeanStateAtFrame720: finalMeans,
  maxDepartureFromLinearSuperposition: maxSuperpositionErr,
  maxDepartureFrame: maxSuperpositionErrFrame,
  selectedFrames: samples,
}, null, 2));
