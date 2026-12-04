import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const readableSrc = read('v2.js');
const compactSrc = read('attempt-1.txt');

/**
 * Causal ablation control: sever ONLY two-way Hagen-Poiseuille flux-conductivity feedback
 * and chemotactic nutrient guidance (FEEDBACK = 0 / J = 0). Keeps the exact same irregular
 * planar triangulation, initial inoculum, five diffusing oat droplets, circular agar dish,
 * peristaltic shuttle-streaming oscillation clock, isotropic protoplasmic spreading, and
 * optical rendering fixed.
 */
export function disableFeedback(source, kind = 'compact') {
  if (kind === 'readable') {
    const token = 'const FEEDBACK = 1;';
    assert.equal(source.split(token).length, 2, 'expected FEEDBACK flag in v2.js');
    return source.replace(token, 'const FEEDBACK = 0;');
  }
  const token = 'W=400,J=1,DR=183';
  assert.equal(source.split(token).length, 2, 'expected J=1 feedback flag in attempt-1.txt');
  return source.replace(token, 'W=400,J=0,DR=183');
}

if (process.argv.includes('--emit-control')) {
  const isReadable = process.argv.includes('--readable');
  process.stdout.write(disableFeedback(isReadable ? readableSrc : compactSrc, isReadable ? 'readable' : 'compact'));
  process.exit(0);
}

function makePlayer(source, kind) {
  const ctx = vm.createContext(vm.constants?.DONT_CONTEXTIFY);
  const stubs = `
    var CLOSE = 'close', frameCount = 0;
    var drawingContext = {
      lineCap: '', strokeStyle: '', lineWidth: 1,
      save() {}, restore() {}, clip() {}, arc() {}, lineTo() {},
      createLinearGradient() { return { addColorStop() {} }; },
      beginPath() {}, moveTo() {}, quadraticCurveTo() {}, stroke() {},
    };
    function createCanvas() {}
    function pixelDensity() {}
    function image() {}
    function noStroke() {}
    function noFill() {}
    function fill() {}
    function stroke() {}
    function strokeWeight() {}
    function circle() {}
    function beginShape() {}
    function endShape() {}
    function vertex() {}
    function createGraphics(w, h) {
      return { pixels: new Uint8ClampedArray(w * h * 4), pixelDensity() {}, loadPixels() {}, updatePixels() {} };
    }
  `;

  const stateExpr = kind === 'readable'
    ? `{ N, E, anchorNode, eA, eB, eD, eQ, eActive, nM, nC, nS, adjOff, adjEd, reached: FOODS.map(f => f.reachedFrame) }`
    : `{ N, E, anchorNode: AN, eA, eB, eD, eQ, eActive: eV, nM, nC, nS, adjOff: aO, adjEd: aE, reached: FD.map(f => f[6]) }`;

  const stepCall = kind === 'readable' ? 'if (f > 1) stepPhysarum();' : 'if (f > 1) SP();';

  const api = vm.runInContext(
    `${stubs}\n${source}\n;({ setup, step(f) { frameCount = f; ${stepCall} return (${stateExpr}); } });`,
    ctx,
  );
  api.setup();
  return (frame) => api.step(frame);
}

function computeNetworkStats(st) {
  let activeEdges = 0;
  let prunedEdges = 0;
  let thickArteries = 0;
  let maxD = 0;
  let totalFluxAbs = 0;
  const ds = [];
  const qs = [];
  const net = new Float64Array(st.N);

  for (let e = 0; e < st.E; e++) {
    if (!st.eActive[e]) continue;
    activeEdges++;
    const d = st.eD[e];
    if (d < 0.045) prunedEdges++;
    if (d > 0.6) thickArteries++;
    if (d > maxD) maxD = d;
    ds.push(d);
    const aq = Math.abs(st.eQ[e]);
    qs.push(aq);
    totalFluxAbs += aq;
    net[st.eA[e]] += st.eQ[e];
    net[st.eB[e]] -= st.eQ[e];
  }

  ds.sort((a, b) => a - b);
  qs.sort((a, b) => b - a);
  let gNum = 0;
  let dSum = 0;
  for (let i = 0; i < ds.length; i++) {
    dSum += ds[i];
    gNum += (2 * (i + 1) - ds.length - 1) * ds[i];
  }
  const giniConductivity = ds.length && dSum ? gNum / (ds.length * dSum) : 0;
  const topK = Math.max(1, Math.floor(qs.length * 0.1));
  const top10FluxShare = totalFluxAbs > 0
    ? qs.slice(0, topK).reduce((a, b) => a + b, 0) / totalFluxAbs
    : 0;

  let res2 = 0;
  let s2 = 0;
  for (let i = 0; i < st.N; i++) {
    if (i === st.anchorNode) continue;
    let hasE = false;
    for (let k = st.adjOff[i]; k < st.adjOff[i + 1]; k++) {
      if (st.eActive[st.adjEd[k]]) { hasE = true; break; }
    }
    if (hasE) {
      const r = net[i] - st.nS[i];
      res2 += r * r;
      s2 += st.nS[i] * st.nS[i];
    }
  }
  const kirchRel = s2 > 0 ? Math.sqrt(res2 / s2) : 0;

  let colonizedNodes = 0;
  for (let i = 0; i < st.N; i++) if (st.nM[i] > 0.15) colonizedNodes++;

  return {
    colonizedNodes,
    activeEdges,
    prunedEdges,
    prunedFrac: activeEdges ? +(prunedEdges / activeEdges).toFixed(4) : 0,
    thickArteries,
    maxD: +maxD.toFixed(3),
    giniConductivity: +giniConductivity.toFixed(4),
    top10FluxShare: +top10FluxShare.toFixed(4),
    totalFluxAbs: +totalFluxAbs.toFixed(2),
    kirchRel: +kirchRel.toFixed(5),
    reachedFrames: st.reached.slice(),
  };
}

const sampleFrames = [1, 120, 240, 360, 480, 600, 720];
const pRead = makePlayer(readableSrc, 'readable');
const pComp = makePlayer(compactSrc, 'compact');
const pCtrl = makePlayer(disableFeedback(compactSrc, 'compact'), 'compact');

let maxEdgeDErr = 0;
let maxEdgeQErr = 0;
let maxBiomassErr = 0;
let maxChemoErr = 0;
let maxKirchRelIntact = 0;
let maxKirchRelCtrl = 0;
let lastIntact = null;
let lastCtrl = null;
const samples = [];

for (let f = 1; f <= 720; f++) {
  const sr = pRead(f);
  const sc = pComp(f);
  const sk = pCtrl(f);

  assert.equal(sr.N, sc.N, 'node count mismatch');
  assert.equal(sr.E, sc.E, 'edge count mismatch');

  for (let e = 0; e < sr.E; e++) {
    const de = Math.abs(sr.eD[e] - sc.eD[e]);
    if (de > maxEdgeDErr) maxEdgeDErr = de;
    const qe = Math.abs(sr.eQ[e] - sc.eQ[e]);
    if (qe > maxEdgeQErr) maxEdgeQErr = qe;
  }
  for (let i = 0; i < sr.N; i++) {
    const me = Math.abs(sr.nM[i] - sc.nM[i]);
    if (me > maxBiomassErr) maxBiomassErr = me;
    const ce = Math.abs(sr.nC[i] - sc.nC[i]);
    if (ce > maxChemoErr) maxChemoErr = ce;
  }

  if (sampleFrames.includes(f)) {
    const stI = computeNetworkStats(sc);
    const stK = computeNetworkStats(sk);
    if (stI.kirchRel > maxKirchRelIntact) maxKirchRelIntact = stI.kirchRel;
    if (stK.kirchRel > maxKirchRelCtrl) maxKirchRelCtrl = stK.kirchRel;
    lastIntact = stI;
    lastCtrl = stK;
    samples.push({
      frame: f,
      timeSec: +(f / 60).toFixed(2),
      intact: stI,
      control: stK,
    });
  }
}

assert.ok(maxEdgeDErr < 1e-11, `attempt-1 conductivity drifted from v2.js: ${maxEdgeDErr}`);
assert.ok(maxEdgeQErr < 1e-11, `attempt-1 flux drifted from v2.js: ${maxEdgeQErr}`);
assert.ok(maxBiomassErr < 1e-11, `attempt-1 biomass drifted from v2.js: ${maxBiomassErr}`);
assert.ok(maxChemoErr < 1e-11, `attempt-1 chemoattractant drifted from v2.js: ${maxChemoErr}`);
assert.ok(lastIntact.giniConductivity > 0.80, `intact Gini too low: ${lastIntact.giniConductivity}`);
assert.ok(lastCtrl.giniConductivity < 0.05, `control Gini should be flat, got ${lastCtrl.giniConductivity}`);
assert.ok(lastIntact.prunedFrac > 0.70, `intact pruned fraction too low: ${lastIntact.prunedFrac}`);
assert.equal(lastCtrl.prunedEdges, 0, 'severed-feedback control must have zero pruned capillaries');
assert.ok(lastIntact.top10FluxShare > 0.75, `intact top-10% flux concentration too low: ${lastIntact.top10FluxShare}`);
assert.ok(lastIntact.reachedFrames.every((rf) => rf > 0), `not all 5 food hubs reached: ${lastIntact.reachedFrames}`);
assert.ok(maxKirchRelIntact < 0.05, `intact Kirchhoff residual too high: ${maxKirchRelIntact}`);

console.log(JSON.stringify({
  verifiedFrames: 720,
  mesh: { nodes: lastIntact.colonizedNodes, totalNodes: 1950, totalEdges: 5688 },
  compactEquivalence: { maxEdgeDErr, maxEdgeQErr, maxBiomassErr, maxChemoErr },
  maxSampledKirchhoffRel: { intact: maxKirchRelIntact, control: maxKirchRelCtrl },
  finalSummary: {
    intact: lastIntact,
    control: lastCtrl,
  },
  samples,
}, null, 2));
