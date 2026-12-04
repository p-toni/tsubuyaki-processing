import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const readableSrc = read('v2.js');
const compactSrc = read('attempt-1.txt');
const compact2Src = read('attempt-2.txt');

/**
 * Causal ablation control: sever ONLY nonlinear mutual vortex self-advection
 * (holding all 16 vortices fixed at their exact t=0 positions while keeping
 * the exact t=0 divergence-free circular-basin velocity field, clamped
 * MacCormack pigment advection, initial concentric rings, and rendering fixed).
 */
export function disableVortexSelfAdvection(source, kind = 'compact') {
  if (kind === 'readable') {
    const token = '    stepVortices(0.5);\n    stepVortices(0.5);';
    assert.equal(source.split(token).length, 2, 'expected vortex step call in v2.js');
    return source.replace(token, '    // causal ablation: vortices frozen at t=0');
  }
  const token = 'frameCount>1&&(A(),K(.5),K(.5))';
  assert.equal(source.split(token).length, 2, 'expected vortex step call in attempt-1.txt');
  return source.replace(token, 'frameCount>1&&(A())');
}

if (process.argv.includes('--emit-control')) {
  const isReadable = process.argv.includes('--readable');
  process.stdout.write(disableVortexSelfAdvection(isReadable ? readableSrc : compactSrc, isReadable ? 'readable' : 'compact'));
  process.exit(0);
}

/**
 * Pure-JS vortex & velocity verifier matching v2.js / attempt-1.txt exact equations
 * inside an isolated vm context so implicit globals never collide across sketches.
 */
function makeVortexPlayer(source, kind) {
  const ctx = vm.createContext({
    sin: Math.sin,
    cos: Math.cos,
    sqrt: Math.sqrt,
    exp: Math.exp,
    min: Math.min,
    max: Math.max,
    mag: Math.hypot,
    Float32Array,
    Float64Array,
    Uint8Array,
    Int32Array,
    Uint8ClampedArray,
    Math,
    parseInt,
    frameCount: 0,
    createCanvas() {},
    pixelDensity() {},
    loadPixels() {},
    updatePixels() {},
    pixels: new Uint8ClampedArray(400 * 400 * 4),
  });
  const stateExpr = kind === 'readable'
    ? 'vortices.map(v => [v.x, v.y, v.g])'
    : 'Q.map(q => [q[0], q[1], q[2]])';
  const velExpr = kind === 'readable' ? 'velocityAt' : 'E';
  const stepExpr = kind === 'readable'
    ? '() => { stepVortices(0.5); stepVortices(0.5); }'
    : '() => { K(0.5); K(0.5); }';

  const api = vm.runInContext(
    `${source}\n;({ setup, getVortices: () => ${stateExpr}, velAt: ${velExpr}, stepOnly: ${stepExpr} });`,
    ctx,
  );
  api.setup();
  return {
    getVortices: api.getVortices,
    velAt: api.velAt,
    stepFrame(frame) {
      ctx.frameCount = frame;
      if (frame > 1) api.stepOnly();
      return api.getVortices();
    },
  };
}

function measureFlowInvariants(velAt, vortices, R = 182) {
  // 1. Total circulation
  const totalCirculation = vortices.reduce((acc, v) => acc + v[2], 0);
  // 2. Max vortex radius inside basin
  const maxVortexRadius = Math.max(...vortices.map((v) => Math.hypot(v[0], v[1])));
  // 3. Exact circular-wall normal velocity u·n on |z| = R (128 boundary points)
  let maxWallNormalVel = 0;
  for (let i = 0; i < 128; i++) {
    const a = (i / 128) * Math.PI * 2;
    const nx = Math.cos(a);
    const ny = Math.sin(a);
    const [u, v] = velAt(R * nx, R * ny, -1);
    const vn = Math.abs(u * nx + v * ny);
    if (vn > maxWallNormalVel) maxWallNormalVel = vn;
  }
  // 4. Exact incompressibility |∂u/∂x + ∂v/∂y| at 100 interior points via central difference h = 1e-4
  const h = 1e-4;
  let maxDivergence = 0;
  for (let i = 0; i < 100; i++) {
    const rad = 18 + (i % 10) * 16;
    const a = (Math.floor(i / 10) + 0.37) * 0.6283;
    const x = rad * Math.cos(a);
    const y = rad * Math.sin(a);
    const [uxp] = velAt(x + h, y, -1);
    const [uxm] = velAt(x - h, y, -1);
    const [, vyp] = velAt(x, y + h, -1);
    const [, vym] = velAt(x, y - h, -1);
    const div = Math.abs((uxp - uxm) / (2 * h) + (vyp - vym) / (2 * h));
    if (div > maxDivergence) maxDivergence = div;
  }
  // 5. Coarse interior velocity snapshot for L2 field evolution comparison
  const field = [];
  for (let gy = -150; gy <= 150; gy += 30) {
    for (let gx = -150; gx <= 150; gx += 30) {
      if (gx * gx + gy * gy <= 165 * 165) {
        const [u, v] = velAt(gx, gy, -1);
        field.push(u, v);
      }
    }
  }
  return { totalCirculation, maxVortexRadius, maxWallNormalVel, maxDivergence, field };
}

function l2RelDiff(a, b) {
  let num = 0;
  let den = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    num += d * d;
    den += b[i] * b[i];
  }
  return Math.sqrt(num / den);
}

const sampleFrames = [1, 49, 97, 193, 289, 360, 480, 600, 720];

const pRead = makeVortexPlayer(readableSrc, 'readable');
const pC1 = makeVortexPlayer(compactSrc, 'compact');
const pC2 = makeVortexPlayer(compact2Src, 'compact');

let maxVortexErrC1 = 0;
let maxVortexErrC2 = 0;
let worstWallNormalVel = 0;
let worstDivergence = 0;
let worstRadius = 0;
let initVortices = null;
let initField = null;
const samples = [];

for (let f = 1; f <= 720; f++) {
  const vr = pRead.stepFrame(f);
  const v1 = pC1.stepFrame(f);
  const v2 = pC2.stepFrame(f);

  assert.equal(vr.length, 16);
  assert.equal(v1.length, 16);
  assert.equal(v2.length, 16);

  for (let k = 0; k < 16; k++) {
    const e1 = Math.hypot(vr[k][0] - v1[k][0], vr[k][1] - v1[k][1]);
    const e2 = Math.hypot(vr[k][0] - v2[k][0], vr[k][1] - v2[k][1]);
    if (e1 > maxVortexErrC1) maxVortexErrC1 = e1;
    if (e2 > maxVortexErrC2) maxVortexErrC2 = e2;
  }

  if (f === 1) {
    initVortices = v1.map((q) => [...q]);
  }

  if (sampleFrames.includes(f)) {
    const inv = measureFlowInvariants(pC1.velAt, v1);
    if (f === 1) initField = inv.field;
    if (inv.maxWallNormalVel > worstWallNormalVel) worstWallNormalVel = inv.maxWallNormalVel;
    if (inv.maxDivergence > worstDivergence) worstDivergence = inv.maxDivergence;
    if (inv.maxVortexRadius > worstRadius) worstRadius = inv.maxVortexRadius;

    let dispSq = 0;
    let maxDisp = 0;
    for (let k = 0; k < 16; k++) {
      const d = Math.hypot(v1[k][0] - initVortices[k][0], v1[k][1] - initVortices[k][1]);
      dispSq += d * d;
      if (d > maxDisp) maxDisp = d;
    }
    const rmsVortexDispPx = Math.sqrt(dispSq / 16);
    const relVelocityFieldShift = l2RelDiff(inv.field, initField);
    samples.push({
      frame: f,
      timeSec: +(f / 60).toFixed(2),
      totalCirculation: +inv.totalCirculation.toFixed(6),
      maxVortexRadiusPx: +inv.maxVortexRadius.toFixed(3),
      rmsVortexDispPx: +rmsVortexDispPx.toFixed(2),
      maxVortexDispPx: +maxDisp.toFixed(2),
      relVelocityFieldShift: +relVelocityFieldShift.toFixed(4),
      maxWallNormalVel: +inv.maxWallNormalVel.toExponential(2),
      maxDivergence: +inv.maxDivergence.toExponential(2),
    });
  }
}

assert.ok(maxVortexErrC1 < 1e-11, `attempt-1 vortex drift too large: ${maxVortexErrC1}`);
assert.ok(maxVortexErrC2 < 1e-11, `attempt-2 vortex drift too large: ${maxVortexErrC2}`);
assert.ok(worstWallNormalVel < 1e-12, `wall normal velocity violated: ${worstWallNormalVel}`);
assert.ok(worstDivergence < 1e-9, `incompressibility violated: ${worstDivergence}`);
assert.ok(worstRadius < 182, `vortex escaped circular basin: ${worstRadius}`);

console.log(JSON.stringify({
  verifiedFrames: 720,
  vortexCount: 16,
  maxVortexTrajectoryErrC1Px: maxVortexErrC1,
  maxVortexTrajectoryErrC2Px: maxVortexErrC2,
  maxWallNormalVel: worstWallNormalVel,
  maxDivergence: worstDivergence,
  maxVortexRadiusPx: +worstRadius.toFixed(3),
  basinRadiusPx: 182,
  controlBaseline: {
    rmsVortexDispPx: 0,
    maxVortexDispPx: 0,
    relVelocityFieldShift: 0,
  },
  samples,
}, null, 2));
