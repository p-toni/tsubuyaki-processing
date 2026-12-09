#!/usr/bin/env node
// Grade-1 Coupled Biot-Savart Vortex Fluid Verifier for P2: Kuroshio (<= 280 X-weighted chars)
import fs from 'node:fs';
import path from 'node:path';

const dir = path.dirname(new URL(import.meta.url).pathname);
const postPath = path.resolve(dir, process.argv[2] || 'post.txt');
const text = fs.readFileSync(postPath, 'utf8').replace(/\r?\n$/u, '');

// Exact X/Twitter weighted length check matching scripts/check-length.mjs
const ONE_WEIGHT_RANGES = [[0, 4351], [8192, 8205], [8208, 8223], [8242, 8247]];
let xWeighted = 0;
for (const ch of text) {
  const cp = ch.codePointAt(0);
  xWeighted += ONE_WEIGHT_RANGES.some(([a, b]) => cp >= a && cp <= b) ? 1 : 2;
}
const rawCodePoints = [...text].length;

// Extract exact parameters from post.txt so verifier tests the published tweet verbatim
const mN = text.match(/i=(\d+)/);
const mX = text.match(/i\*(\d+)%w/);
const mG = text.match(/i%2\?(\d+):-(\d+)/);
const mC = text.match(/\+(\d+),u\+=h\*b/);
if (!mN || !mX || !mG || !mC) {
  throw new Error('Failed to parse Biot-Savart parameters from post.txt');
}
const W = 400;
const N = Number(mN[1]);
const XSTEP = Number(mX[1]);
const GP = Number(mG[1]);
const GN = -Number(mG[2]);
const CORE2 = Number(mC[1]);

function simulate(coupling, frames = 720) {
  const p = Array.from({ length: N }, (_, idx) => {
    const i = idx; // Matches for(i=N;i--;)p[i]=...
    return [(i * XSTEP) % W, (i * i) % W, i % 2 ? GP : GN];
  });
  let hasNaN = false;
  let maxRadius = 0;
  let tangFractionSum = 0;
  let swirlPairAlignSum = 0;
  let sampleCount = 0;
  let maxSpeed = 0;
  let zeroCouplingTangSpeed = 0;

  for (let f = 0; f < frames; f++) {
    const vels = new Array(N);
    for (let idx = 0; idx < N; idx++) {
      const q = p[idx];
      const [x, y] = q;
      let u = 0.5 - x / W;
      let v = 0.5 - y / W;
      if (coupling) {
        for (let j = 0; j < N; j++) {
          let [a, b, h] = p[j];
          a -= x;
          b -= y;
          h /= a * a + b * b + CORE2;
          u += h * b;
          v -= h * a;
        }
      }
      if (!Number.isFinite(u) || !Number.isFinite(v)) hasNaN = true;
      q[0] += u;
      q[1] += v;
      vels[idx] = [u, v];

      const rx = q[0] - W / 2;
      const ry = q[1] - W / 2;
      const r = Math.hypot(rx, ry);
      if (r > maxRadius) maxRadius = r;
      const spd = Math.hypot(u, v);
      if (spd > maxSpeed) maxSpeed = spd;

      // Exact tangential velocity component around dish center
      if (r > 1e-9) {
        const tang = Math.abs((-ry * u + rx * v) / r);
        if (!coupling && tang > zeroCouplingTangSpeed) zeroCouplingTangSpeed = tang;
      }
    }

    if (f >= 120 && f % 10 === 0) {
      // Measure local vortex swirl coherence: tangential fraction + local rotational alignment
      let fTang = 0;
      let fSwirl = 0;
      let fSwirlN = 0;
      for (let i = 0; i < N; i++) {
        const [x, y, g] = p[i];
        const [u, v] = vels[i];
        const spd = Math.hypot(u, v);
        if (spd > 1e-6) {
          // Compare velocity against purely radial dish vector
          const rx = W / 2 - x, ry = W / 2 - y;
          const r = Math.hypot(rx, ry) || 1;
          const cross = Math.abs((rx * v - ry * u) / (r * spd));
          fTang += cross;
        }
        // Check local neighbor induced rotation sense
        let nearC = 0, align = 0;
        for (let j = 0; j < N; j++) {
          if (i === j) continue;
          const dx = p[j][0] - x, dy = p[j][1] - y;
          const d = Math.hypot(dx, dy);
          if (d > 1 && d < 45) {
            const [uj, vj] = vels[j];
            const spj = Math.hypot(uj, vj);
            if (spj > 1e-6) {
              // Cross product of separation with neighbor velocity matches vortex sign g
              const rot = (dx * vj - dy * uj) / (d * spj);
              align += Math.sign(g) * rot;
              nearC++;
            }
          }
        }
        if (nearC > 0) {
          fSwirl += align / nearC;
          fSwirlN++;
        }
      }
      tangFractionSum += fTang / N;
      swirlPairAlignSum += fSwirlN > 0 ? fSwirl / fSwirlN : 0;
      sampleCount++;
    }
  }

  let insideCanvas = 0;
  for (const [x, y] of p) {
    if (x >= 0 && x <= W && y >= 0 && y <= W) insideCanvas++;
  }

  return {
    positions: p,
    hasNaN,
    maxRadius: +maxRadius.toFixed(2),
    maxSpeed: +maxSpeed.toFixed(3),
    insideCanvasFrac: +(insideCanvas / N).toFixed(4),
    meanTangentialFraction: +(tangFractionSum / Math.max(1, sampleCount)).toFixed(4),
    meanLocalSwirlCoherence: +(swirlPairAlignSum / Math.max(1, sampleCount)).toFixed(4),
    zeroCouplingTangSpeed: +zeroCouplingTangSpeed.toFixed(12),
  };
}

const intact = simulate(1, 720);
const control = simulate(0, 720);

let sumDefl = 0;
for (let i = 0; i < N; i++) {
  sumDefl += Math.hypot(intact.positions[i][0] - control.positions[i][0], intact.positions[i][1] - control.positions[i][1]);
}
const meanTrajectoryDeflection = +(sumDefl / N).toFixed(2);
const swirlCoherenceGain = +(intact.meanTangentialFraction - control.meanTangentialFraction).toFixed(4);

const checks = {
  tweetLengthOk: rawCodePoints <= 280 && xWeighted <= 280,
  finiteBoundedOk: !intact.hasNaN && !control.hasNaN && intact.maxRadius < 320 && intact.insideCanvasFrac >= 0.85,
  swirlCoherenceOk: swirlCoherenceGain >= 0.35 && Math.abs(intact.meanLocalSwirlCoherence) >= 0.15,
  trajectoryDeflectionOk: meanTrajectoryDeflection >= 30,
  controlZeroSwirlOk: control.zeroCouplingTangSpeed < 1e-12 && control.meanTangentialFraction < 1e-12,
};

const pass = Object.values(checks).every(Boolean);
console.log(JSON.stringify({
  sketch: path.basename(postPath),
  pass,
  length: { rawCodePoints, xWeightedLength: xWeighted },
  params: { N, XSTEP, GP, GN, CORE2 },
  intact: {
    hasNaN: intact.hasNaN,
    maxRadius: intact.maxRadius,
    maxSpeed: intact.maxSpeed,
    insideCanvasFrac: intact.insideCanvasFrac,
    meanTangentialFraction: intact.meanTangentialFraction,
    meanLocalSwirlCoherence: intact.meanLocalSwirlCoherence,
  },
  control: {
    hasNaN: control.hasNaN,
    maxRadius: control.maxRadius,
    meanTangentialFraction: control.meanTangentialFraction,
    zeroCouplingTangSpeed: control.zeroCouplingTangSpeed,
  },
  swirlCoherenceGain,
  meanTrajectoryDeflection,
  checks,
}, null, 2));
process.exit(pass ? 0 : 1);
