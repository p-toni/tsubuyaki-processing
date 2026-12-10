#!/usr/bin/env node
// Honest Grade-1 CPU Mirror Verifier for Brief B3 (3D Viscous Resistive Force Theory Sea-Serpent).
// Mirrors the exact overdamped Gray & Hancock RFT equations in law.js (N=18 nodes, 17 segments) and verifies:
//   1. Both globalThis.IMPULSE and globalThis.ANISO switches exist in law.js
//   2. Zero NaN / Inf across 720 frames (12s @ 60fps) in all regimes
//   3. Exact Newton's 3rd Law on all internal elastic + muscular forces (< 1e-12)
//   4. Link inextensibility (< 5% max relative stretch error)
//   5. Substantial net forward swimming displacement (>= 200 px at serpent depth) when ANISO=1, IMPULSE=1
//   6. Exact zero propulsion (< 1e-4 px AND < 1% of intact) under isotropic drag (ANISO=0, IMPULSE=1)
//   7. Exact zero motion (0.00 px) when muscular wave is frozen (IMPULSE=0, ANISO=1)

import fs from 'node:fs';
import path from 'node:path';

const N = 18;
const L0 = 0.14;
const SUBSTEPS = 36;
const DT = 1 / (60 * SUBSTEPS);
const S = Math.sin;

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lin = (a, b, k = 1, l = -1) => [a[0] * k + b[0] * l, a[1] * k + b[1] * l, a[2] * k + b[2] * l];
const nrm = (a) => lin(a, a, 1 / Math.sqrt(dot(a, a)), 0);
const add = (a, b, s) => { for (let j = 0; j < 3; j++) a[j] += b[j] * s; };

// Exact camera projection scale (pixels per world unit at serpent depth y=0.58) matching law.js:
// ro = (0, 2.62, 2.72), fw = (0, -0.6, -0.8), focal = 1.3, canvas = 400x400 -> dist = 3.40.
function computePxPerUnit() {
  const dist = Math.hypot(0, 2.62 - 0.58, 2.72);
  return (400 * 1.3) / dist;
}

function runMirror({ IMPULSE = 1, ANISO = 1, frames = 720 } = {}) {
  const CN = 1 + ANISO * 2.2;
  const P = Array.from({ length: N }, (_, i) => [(8.5 - i) * 0.112, 0.58, (8.5 - i) * -0.084]);
  const P0 = P.map((p) => [...p]);

  let T = 0;
  let nanCount = 0;
  let maxLenErr = 0;
  let maxInternalForceSum = 0;
  let maxNodeMotion = 0;
  let minY = Infinity, maxY = -Infinity;
  let totalPathUnits = 0;
  let prevCmx = 0, prevCmz = 0;

  for (let f = 0; f < frames; f++) {
    for (let sub = 0; sub < SUBSTEPS; sub++) {
      T += IMPULSE * DT;
      const F = P.map(() => [0, 0, 0]);
      const rm = IMPULSE * (1 - Math.exp(-T));
      const st = 0.065 * S(0.5 * T - 0.5);
      const pair = (i, j, v, s) => { add(F[i], v, s); add(F[j], v, -s); };

      let e1, d1, u1;
      for (let i = 0; i < N - 1; i++) {
        const e2 = lin(P[i + 1], P[i]);
        const d2 = dot(e2, e2);
        const l2 = Math.sqrt(d2);
        const err = Math.abs(l2 - L0) / L0;
        if (err > maxLenErr) maxLenErr = err;
        const u2 = nrm(e2);
        pair(i, i + 1, e2, 900 * (l2 - L0) / l2);
        if (i) {
          const t = nrm(lin(u1, u2, 1, 1));
          const b = nrm([t[2], 0, -t[0]]);
          const u = cr(t, b);
          const k = cr(u1, u2);
          const s = i / 17;
          const w = 1 - 0.5 * s * s;
          const M = lin(
            u,
            b,
            4.8 * w * (rm * ((0.3 + 0.48 * S(2.6 * s)) * w * S(7.6 * s - 6.6 * T) + st * w) - dot(k, u)),
            4.8 * w * (rm * 0.14 * S(3.14 * s) * S(7.6 * s - 3.3 * T + 1) - dot(k, b)),
          );
          pair(i + 1, i, cr(M, e2), 1 / d2);
          pair(i - 1, i, cr(M, e1), 1 / d1);
        }
        e1 = e2; d1 = d2; u1 = u2;
      }

      let fx = 0, fy = 0, fz = 0;
      for (let i = 0; i < N; i++) { fx += F[i][0]; fy += F[i][1]; fz += F[i][2]; }
      const fSum = Math.hypot(fx, fy, fz);
      if (fSum > maxInternalForceSum) maxInternalForceSum = fSum;

      for (let i = 0; i < N; i++) {
        const t = nrm(lin(P[i < 17 ? i + 1 : 17], P[i ? i - 1 : 0]));
        add(P[i], t, DT * dot(F[i], t) * (1 - 1 / CN));
        add(P[i], F[i], DT / CN);
      }
    }

    let cmx = 0, cmy = 0, cmz = 0;
    for (let i = 0; i < N; i++) {
      const p = P[i];
      if (!Number.isFinite(p[0]) || !Number.isFinite(p[1]) || !Number.isFinite(p[2])) nanCount++;
      cmx += p[0]; cmy += p[1]; cmz += p[2];
      if (p[1] < minY) minY = p[1];
      if (p[1] > maxY) maxY = p[1];
      const dm = Math.hypot(p[0] - P0[i][0], p[1] - P0[i][1], p[2] - P0[i][2]);
      if (dm > maxNodeMotion) maxNodeMotion = dm;
    }
    cmx /= N; cmy /= N; cmz /= N;
    totalPathUnits += Math.hypot(cmx - prevCmx, cmz - prevCmz);
    prevCmx = cmx; prevCmz = cmz;
  }

  let cmx = 0, cmy = 0, cmz = 0;
  for (let i = 0; i < N; i++) { cmx += P[i][0]; cmy += P[i][1]; cmz += P[i][2]; }
  cmx /= N; cmy /= N; cmz /= N;

  const pxPerUnit = computePxPerUnit();
  const netDispXZ = Math.hypot(cmx, cmz);
  const netDisp3D = Math.hypot(cmx, cmy - 0.58, cmz);

  return {
    IMPULSE,
    ANISO,
    frames,
    nanCount,
    pxPerUnit: +pxPerUnit.toFixed(2),
    netDispUnits: +netDisp3D.toFixed(6),
    netDispXZ_px: +(netDispXZ * pxPerUnit).toFixed(6),
    netDisp3D_px: +(netDisp3D * pxPerUnit).toFixed(6),
    totalPath_px: +(totalPathUnits * pxPerUnit).toFixed(4),
    maxNodeMotion_px: +(maxNodeMotion * pxPerUnit).toFixed(6),
    maxLenErr: +maxLenErr.toFixed(5),
    maxInternalForceSum: Number(maxInternalForceSum.toExponential(3)),
    yRange: [+minY.toFixed(4), +maxY.toFixed(4)],
  };
}

const lawPath = path.join(path.dirname(new URL(import.meta.url).pathname), 'law.js');
const lawSrc = fs.readFileSync(lawPath, 'utf8');
const hasImpulseSwitch = /globalThis\.IMPULSE/.test(lawSrc);
const hasAnisoSwitch = /globalThis\.ANISO/.test(lawSrc);

const intact = runMirror({ IMPULSE: 1, ANISO: 1 });
const iso = runMirror({ IMPULSE: 1, ANISO: 0 });
const frozen = runMirror({ IMPULSE: 0, ANISO: 1 });

const checks = {
  switchesPresent: hasImpulseSwitch && hasAnisoSwitch,
  zeroNaN: intact.nanCount === 0 && iso.nanCount === 0 && frozen.nanCount === 0,
  internalForceConserved: intact.maxInternalForceSum < 1e-12 && iso.maxInternalForceSum < 1e-12,
  inextensibleIntact: intact.maxLenErr < 0.05,
  inextensibleIso: iso.maxLenErr < 0.05,
  aboveFloorIntact: intact.yRange[0] > 0.2,
  substantialForwardSwimming: intact.netDispXZ_px >= 200,
  anisoZeroNoPropulsion: iso.netDisp3D_px < 1e-4 && iso.netDisp3D_px < 0.01 * intact.netDispXZ_px,
  anisoZeroStillUndulates: iso.maxNodeMotion_px > 20,
  impulseZeroFrozen: frozen.netDisp3D_px === 0 && frozen.maxNodeMotion_px === 0,
};

const pass = Object.values(checks).every(Boolean);
console.log(JSON.stringify({ pass, checks, intact, isotropicAniso0: iso, frozenImpulse0: frozen }, null, 2));
if (!pass) process.exit(1);
