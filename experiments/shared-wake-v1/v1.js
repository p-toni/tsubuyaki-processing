// Shared-Wake Pelagic Ecosystem — V1: Aurelia
// Four free-swimming, soft-bodied pelagic medusae (zero scripted paths) sharing ONE exact
// Kirchhoff-Routh circular-basin Lamb-Oseen Biot-Savart fluid medium (R = 182 px, exact mirror
// images z* = (R^2/|z|^2) z with scaled core (R^2/|z|^2) delta^2, guaranteeing div u = 0 and
// u.n = 0 on |z| = R). Each organism's muscular bell pulse sheds starting & stopping vortex pairs
// into the shared fluid, receiving Newton's 3rd-law thrust, differential-circulation yaw torque,
// and real hydrodynamic advection, vorticity yaw, and trailing-tendril curling from companions'
// wakes — while the exact organism-generated velocity field braids native 400x400 clamped
// 2nd-order MacCormack (BFECC) oceanic mineral fluid bands across all four quadrants.

const W = 400;
const CX = 200;
const CY = 200;
const R = 182;
const R2 = R * R;
const NPIX = W * W;
const COUPLING = 1; // Causal ablation switch: 1 = full shared-wake FSI, 0 = severed fluid/wake coupling
const INTER_WAKE = 1; // Diagnostic switch (kept 1 in artwork): 1 = shared wakes, 0 = solo-wake ablation

// Coarse velocity cache grid (64x64; step 6.35 px << vortex core delta >= 21 px)
const GN = 64;
const GSTEP = W / (GN - 1);
const INV_GSTEP = 1 / GSTEP;
const uxGrid = new Float32Array(GN * GN);
const uyGrid = new Float32Array(GN * GN);

// Native 400x400 clamped MacCormack (BFECC) RGB fluid pigment buffers
let rCur = new Float32Array(NPIX);
let gCur = new Float32Array(NPIX);
let bCur = new Float32Array(NPIX);
let rHat = new Float32Array(NPIX);
let gHat = new Float32Array(NPIX);
let bHat = new Float32Array(NPIX);
let rNxt = new Float32Array(NPIX);
let gNxt = new Float32Array(NPIX);
let bNxt = new Float32Array(NPIX);
const srcCell = new Int32Array(NPIX);
const inBasin = new Uint8Array(NPIX);

// Precomputed static basin frame / meniscus optical look-up
const rimMode = new Uint8Array(NPIX); // 0 = outside, 1 = pure interior, 2 = meniscus blend
const rimBgR = new Float32Array(NPIX);
const rimBgG = new Float32Array(NPIX);
const rimBgB = new Float32Array(NPIX);
const rimMix = new Float32Array(NPIX);
const rimMen = new Float32Array(NPIX);

// Noctiluca / abyssal oceanic mineral marbling bands (innermost -> outermost)
const BANDS = [
  { r: 16,  c: [138, 112, 74]  }, // warm mineral amber-gold core
  { r: 29,  c: [12, 24, 42]    }, // deep abyssal Prussian indigo
  { r: 41,  c: [92, 148, 160]  }, // luminous sea-glass celadon mist
  { r: 55,  c: [16, 36, 58]    }, // nocturnal pelagic sapphire
  { r: 67,  c: [48, 102, 118]  }, // rich ocean teal-slate
  { r: 80,  c: [126, 164, 170] }, // pale moonlit pearl-aqua ribbon
  { r: 94,  c: [11, 22, 38]    }, // deep abyssal ink-indigo
  { r: 108, c: [128, 98, 68]   }, // warm mineral bronze-ochre vein
  { r: 121, c: [18, 42, 62]    }, // deep slate cerulean
  { r: 135, c: [106, 154, 164] }, // cool sea-glass celadon
  { r: 148, c: [12, 26, 44]    }, // deep Prussian ink
  { r: 160, c: [56, 110, 126]  }, // pelagic slate turquoise
  { r: 171, c: [134, 168, 172] }, // crisp pale moon-mist outer ring
  { r: 185, c: [16, 34, 54]    }, // deep outer basin margin water
];

// Shared Kirchhoff-Routh circular-basin Lamb-Oseen vortex wake: {x, y, g, d2, age, owner}
// Coordinates (x, y) are basin-centered (0, 0) at canvas (CX, CY).
let vortices = [];
const MAX_VORTICES = 40;

// Four distinct translucent pelagic medusae sharing the circular basin
let medusae = [];

function velocityAt(x, y, skipIdx, selfOwner, selfMinAge) {
  if (!COUPLING) return [0, 0];
  let vx = 0;
  let vy = 0;
  for (let k = 0; k < vortices.length; k++) {
    const v = vortices[k];
    if (selfOwner >= 0) {
      if (!INTER_WAKE && v.owner !== selfOwner) continue;
      if (v.owner === selfOwner && v.age < selfMinAge) continue;
    }
    const xk = v.x;
    const yk = v.y;
    const g = v.g;
    const d2 = v.d2;

    if (k !== skipIdx) {
      const dx = x - xk;
      const dy = y - yk;
      const s = dx * dx + dy * dy + d2;
      vx -= (g * dy) / s;
      vy += (g * dx) / s;
    }

    // Exact Kirchhoff-Routh circular-basin mirror image preserving psi = const (u.n = 0) on |z| = R
    const rk2 = xk * xk + yk * yk;
    if (rk2 > 1e-14) {
      const scale = R2 / rk2;
      const dx2 = x - xk * scale;
      const dy2 = y - yk * scale;
      const s2 = dx2 * dx2 + dy2 * dy2 + d2 * scale;
      vx += (g * dy2) / s2;
      vy -= (g * dx2) / s2;
    }
  }
  return [vx, vy];
}

// Asymmetric physiological medusa bell contraction profile:
// brisk power stroke (0.00..0.34), elastic mesoglea recoil (0.34..0.84), calm glide (0.84..1.00)
function bellProfile(ph, rRest) {
  const p = ph % 1;
  let contract;
  if (p < 0.34) {
    const u = p / 0.34;
    contract = 0.5 - 0.5 * Math.cos(Math.PI * Math.pow(u, 0.84));
  } else if (p < 0.84) {
    const u = (p - 0.34) / 0.50;
    contract = 0.5 + 0.5 * Math.cos(Math.PI * Math.pow(u, 1.16));
  } else {
    contract = 0;
  }
  const r = rRest * (1 - 0.37 * contract);
  const h = rRest * (0.68 + 0.32 * contract);
  return { r, h, contract };
}

function makeChain(ax, ay, segs, segLen, heading, curveBias) {
  const pts = [];
  const bx = -Math.cos(heading);
  const by = -Math.sin(heading);
  const px = -by;
  const py = bx;
  for (let i = 0; i < segs; i++) {
    const s = i / (segs - 1);
    const wave = Math.sin(s * 2.5 + curveBias) * (2.6 * s);
    let x = ax + bx * segLen * i + px * wave;
    let y = ay + by * segLen * i + py * wave;
    const rad = Math.hypot(x, y);
    if (rad > R - 3) {
      const sc = (R - 3) / rad;
      x *= sc;
      y *= sc;
    }
    pts.push({ x, y, ox: x, oy: y });
  }
  return pts;
}

function sampleGridVel(bx, by) {
  let fx = (bx + CX) * INV_GSTEP;
  let fy = (by + CY) * INV_GSTEP;
  if (fx < 0) fx = 0; else if (fx > GN - 1.0001) fx = GN - 1.0001;
  if (fy < 0) fy = 0; else if (fy > GN - 1.0001) fy = GN - 1.0001;
  const x0 = fx | 0;
  const y0 = fy | 0;
  const tx = fx - x0;
  const ty = fy - y0;
  const i00 = y0 * GN + x0;
  const i10 = i00 + 1;
  const i01 = i00 + GN;
  const i11 = i01 + 1;
  const w00 = (1 - tx) * (1 - ty);
  const w10 = tx * (1 - ty);
  const w01 = (1 - tx) * ty;
  const w11 = tx * ty;
  return [
    uxGrid[i00] * w00 + uxGrid[i10] * w10 + uxGrid[i01] * w01 + uxGrid[i11] * w11,
    uyGrid[i00] * w00 + uyGrid[i10] * w10 + uyGrid[i01] * w01 + uyGrid[i11] * w11,
  ];
}

function stepChain(pts, ax, ay, segLen, drag, bendStiff, wakeGain) {
  pts[0].x = ax;
  pts[0].y = ay;
  pts[0].ox = ax;
  pts[0].oy = ay;

  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    const vx = p.x - p.ox;
    const vy = p.y - p.oy;
    p.ox = p.x;
    p.oy = p.y;

    let ux = 0;
    let uy = 0;
    if (COUPLING) {
      const uv = sampleGridVel(p.x, p.y);
      ux = uv[0];
      uy = uv[1];
    }
    p.x += vx + (ux * wakeGain - vx) * drag;
    p.y += vy + (uy * wakeGain - vy) * drag;

    // Gentle circular basin confinement so trailing tips glide smoothly along the curved wall
    const rad = Math.hypot(p.x, p.y);
    if (rad > R - 2.5) {
      const sc = (R - 2.5) / rad;
      p.x *= sc;
      p.y *= sc;
    }
  }

  for (let iter = 0; iter < 5; iter++) {
    pts[0].x = ax;
    pts[0].y = ay;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1e-6;
      const diff = (d - segLen) / d;
      if (i === 1) {
        b.x -= dx * diff;
        b.y -= dy * diff;
      } else {
        a.x += dx * diff * 0.45;
        a.y += dy * diff * 0.45;
        b.x -= dx * diff * 0.55;
        b.y -= dy * diff * 0.55;
      }
    }
    if (bendStiff > 0) {
      for (let i = 1; i < pts.length - 1; i++) {
        const prev = pts[i - 1];
        const cur = pts[i];
        const next = pts[i + 1];
        const mx = 0.5 * (prev.x + next.x);
        const my = 0.5 * (prev.y + next.y);
        const k = bendStiff * (1 - i / pts.length);
        cur.x += (mx - cur.x) * k;
        cur.y += (my - cur.y) * k;
      }
    }
  }
}

function stepVortices(dt, decayStep) {
  if (!COUPLING || vortices.length === 0) return;
  const n = vortices.length;
  const x0 = new Float64Array(n);
  const y0 = new Float64Array(n);
  const k1x = new Float64Array(n);
  const k1y = new Float64Array(n);

  for (let i = 0; i < n; i++) {
    x0[i] = vortices[i].x;
    y0[i] = vortices[i].y;
    const uv = velocityAt(x0[i], y0[i], i, -1, 0);
    k1x[i] = uv[0];
    k1y[i] = uv[1];
  }
  for (let i = 0; i < n; i++) {
    vortices[i].x = x0[i] + 0.5 * dt * k1x[i];
    vortices[i].y = y0[i] + 0.5 * dt * k1y[i];
  }
  for (let i = 0; i < n; i++) {
    const uv = velocityAt(vortices[i].x, vortices[i].y, i, -1, 0);
    vortices[i].x = x0[i] + dt * uv[0];
    vortices[i].y = y0[i] + dt * uv[1];
    if (decayStep) {
      // Lamb-Oseen viscous core spreading & gentle circulation attenuation
      vortices[i].g *= 0.9964;
      vortices[i].d2 += 0.55;
      vortices[i].age++;
    }
  }

  if (decayStep) {
    vortices = vortices.filter((v) => Math.abs(v.g) > 1.2 && v.age < 400);
    if (vortices.length > MAX_VORTICES) {
      vortices.splice(0, vortices.length - MAX_VORTICES);
    }
  }
}

function updateVelocityGrid() {
  for (let gy = 0; gy < GN; gy++) {
    const y = gy * GSTEP - CY;
    const row = gy * GN;
    for (let gx = 0; gx < GN; gx++) {
      const x = gx * GSTEP - CX;
      if (COUPLING) {
        const uv = velocityAt(x, y, -1, -1, 0);
        uxGrid[row + gx] = uv[0];
        uyGrid[row + gx] = uv[1];
      } else {
        uxGrid[row + gx] = 0;
        uyGrid[row + gx] = 0;
      }
    }
  }
}

function advectPigment(dt) {
  if (!COUPLING) return;
  const maxR = R - 0.5;
  const maxR2 = maxR * maxR;
  const gLim = GN - 1.0001;

  // Pass 1: RK2 semi-Lagrangian backward trace -> (rHat, gHat, bHat), caching source cell index
  for (let py = 0; py < W; py++) {
    const row = py * W;
    for (let px = 0; px < W; px++) {
      const idx = row + px;
      if (!inBasin[idx]) continue;

      let fx = px * INV_GSTEP;
      let fy = py * INV_GSTEP;
      if (fx < 0) fx = 0; else if (fx > gLim) fx = gLim;
      if (fy < 0) fy = 0; else if (fy > gLim) fy = gLim;
      let gx0 = fx | 0;
      let gy0 = fy | 0;
      let gtx = fx - gx0;
      let gty = fy - gy0;
      let gi00 = gy0 * GN + gx0;
      let w00 = (1 - gtx) * (1 - gty);
      let w10 = gtx * (1 - gty);
      let w01 = (1 - gtx) * gty;
      let w11 = gtx * gty;
      const u1 = uxGrid[gi00] * w00 + uxGrid[gi00 + 1] * w10 + uxGrid[gi00 + GN] * w01 + uxGrid[gi00 + GN + 1] * w11;
      const v1 = uyGrid[gi00] * w00 + uyGrid[gi00 + 1] * w10 + uyGrid[gi00 + GN] * w01 + uyGrid[gi00 + GN + 1] * w11;

      let mx = px - 0.5 * dt * u1;
      let my = py - 0.5 * dt * v1;
      let mdx = mx - CX;
      let mdy = my - CY;
      let md2 = mdx * mdx + mdy * mdy;
      if (md2 > maxR2) {
        const sc = maxR / Math.sqrt(md2);
        mx = CX + mdx * sc;
        my = CY + mdy * sc;
      }

      fx = mx * INV_GSTEP;
      fy = my * INV_GSTEP;
      if (fx < 0) fx = 0; else if (fx > gLim) fx = gLim;
      if (fy < 0) fy = 0; else if (fy > gLim) fy = gLim;
      gx0 = fx | 0;
      gy0 = fy | 0;
      gtx = fx - gx0;
      gty = fy - gy0;
      gi00 = gy0 * GN + gx0;
      w00 = (1 - gtx) * (1 - gty);
      w10 = gtx * (1 - gty);
      w01 = (1 - gtx) * gty;
      w11 = gtx * gty;
      const u2 = uxGrid[gi00] * w00 + uxGrid[gi00 + 1] * w10 + uxGrid[gi00 + GN] * w01 + uxGrid[gi00 + GN + 1] * w11;
      const v2 = uyGrid[gi00] * w00 + uyGrid[gi00 + 1] * w10 + uyGrid[gi00 + GN] * w01 + uyGrid[gi00 + GN + 1] * w11;

      let sx = px - dt * u2;
      let sy = py - dt * v2;
      mdx = sx - CX;
      mdy = sy - CY;
      md2 = mdx * mdx + mdy * mdy;
      if (md2 > maxR2) {
        const sc = maxR / Math.sqrt(md2);
        sx = CX + mdx * sc;
        sy = CY + mdy * sc;
      }

      const x0 = sx | 0;
      const y0 = sy | 0;
      const tx = sx - x0;
      const ty = sy - y0;
      const i00 = y0 * W + x0;
      srcCell[idx] = i00;
      const pw00 = (1 - tx) * (1 - ty);
      const pw10 = tx * (1 - ty);
      const pw01 = (1 - tx) * ty;
      const pw11 = tx * ty;

      rHat[idx] = rCur[i00] * pw00 + rCur[i00 + 1] * pw10 + rCur[i00 + W] * pw01 + rCur[i00 + W + 1] * pw11;
      gHat[idx] = gCur[i00] * pw00 + gCur[i00 + 1] * pw10 + gCur[i00 + W] * pw01 + gCur[i00 + W + 1] * pw11;
      bHat[idx] = bCur[i00] * pw00 + bCur[i00 + 1] * pw10 + bCur[i00 + W] * pw01 + bCur[i00 + W + 1] * pw11;
    }
  }

  // Pass 2: MacCormack / BFECC reverse error-correction with strict 4-neighbor monotonicity clamp
  for (let py = 0; py < W; py++) {
    const row = py * W;
    for (let px = 0; px < W; px++) {
      const idx = row + px;
      if (!inBasin[idx]) continue;

      let fx = px * INV_GSTEP;
      let fy = py * INV_GSTEP;
      if (fx < 0) fx = 0; else if (fx > gLim) fx = gLim;
      if (fy < 0) fy = 0; else if (fy > gLim) fy = gLim;
      let gx0 = fx | 0;
      let gy0 = fy | 0;
      let gtx = fx - gx0;
      let gty = fy - gy0;
      let gi00 = gy0 * GN + gx0;
      let w00 = (1 - gtx) * (1 - gty);
      let w10 = gtx * (1 - gty);
      let w01 = (1 - gtx) * gty;
      let w11 = gtx * gty;
      const u1 = uxGrid[gi00] * w00 + uxGrid[gi00 + 1] * w10 + uxGrid[gi00 + GN] * w01 + uxGrid[gi00 + GN + 1] * w11;
      const v1 = uyGrid[gi00] * w00 + uyGrid[gi00 + 1] * w10 + uyGrid[gi00 + GN] * w01 + uyGrid[gi00 + GN + 1] * w11;

      let mfx = px + 0.5 * dt * u1;
      let mfy = py + 0.5 * dt * v1;
      let mdx = mfx - CX;
      let mdy = mfy - CY;
      let md2 = mdx * mdx + mdy * mdy;
      if (md2 > maxR2) {
        const sc = maxR / Math.sqrt(md2);
        mfx = CX + mdx * sc;
        mfy = CY + mdy * sc;
      }

      fx = mfx * INV_GSTEP;
      fy = mfy * INV_GSTEP;
      if (fx < 0) fx = 0; else if (fx > gLim) fx = gLim;
      if (fy < 0) fy = 0; else if (fy > gLim) fy = gLim;
      gx0 = fx | 0;
      gy0 = fy | 0;
      gtx = fx - gx0;
      gty = fy - gy0;
      gi00 = gy0 * GN + gx0;
      w00 = (1 - gtx) * (1 - gty);
      w10 = gtx * (1 - gty);
      w01 = (1 - gtx) * gty;
      w11 = gtx * gty;
      const uf2 = uxGrid[gi00] * w00 + uxGrid[gi00 + 1] * w10 + uxGrid[gi00 + GN] * w01 + uxGrid[gi00 + GN + 1] * w11;
      const vf2 = uyGrid[gi00] * w00 + uyGrid[gi00 + 1] * w10 + uyGrid[gi00 + GN] * w01 + uyGrid[gi00 + GN + 1] * w11;

      let qx = px + dt * uf2;
      let qy = py + dt * vf2;
      mdx = qx - CX;
      mdy = qy - CY;
      md2 = mdx * mdx + mdy * mdy;
      if (md2 > maxR2) {
        const sc = maxR / Math.sqrt(md2);
        qx = CX + mdx * sc;
        qy = CY + mdy * sc;
      }

      const fx0 = qx | 0;
      const fy0 = qy | 0;
      const ftx = qx - fx0;
      const fty = qy - fy0;
      const fi00 = fy0 * W + fx0;
      const fw00 = (1 - ftx) * (1 - fty);
      const fw10 = ftx * (1 - fty);
      const fw01 = (1 - ftx) * fty;
      const fw11 = ftx * fty;

      const rRev = rHat[fi00] * fw00 + rHat[fi00 + 1] * fw10 + rHat[fi00 + W] * fw01 + rHat[fi00 + W + 1] * fw11;
      const gRev = gHat[fi00] * fw00 + gHat[fi00 + 1] * fw10 + gHat[fi00 + W] * fw01 + gHat[fi00 + W + 1] * fw11;
      const bRev = bHat[fi00] * fw00 + bHat[fi00 + 1] * fw10 + bHat[fi00 + W] * fw01 + bHat[fi00 + W + 1] * fw11;

      const rn = rHat[idx] + 0.5 * (rCur[idx] - rRev);
      const gn = gHat[idx] + 0.5 * (gCur[idx] - gRev);
      const bn = bHat[idx] + 0.5 * (bCur[idx] - bRev);

      const bi00 = srcCell[idx];
      const bi10 = bi00 + 1;
      const bi01 = bi00 + W;
      const bi11 = bi01 + 1;

      const r0 = rCur[bi00], r1 = rCur[bi10], r2 = rCur[bi01], r3 = rCur[bi11];
      const rMin = Math.min(r0, r1, r2, r3);
      const rMax = Math.max(r0, r1, r2, r3);
      const g0 = gCur[bi00], g1 = gCur[bi10], g2 = gCur[bi01], g3 = gCur[bi11];
      const gMin = Math.min(g0, g1, g2, g3);
      const gMax = Math.max(g0, g1, g2, g3);
      const b0 = bCur[bi00], b1 = bCur[bi10], b2 = bCur[bi01], b3 = bCur[bi11];
      const bMin = Math.min(b0, b1, b2, b3);
      const bMax = Math.max(b0, b1, b2, b3);

      rNxt[idx] = rn < rMin ? rMin : rn > rMax ? rMax : rn;
      gNxt[idx] = gn < gMin ? gMin : gn > gMax ? gMax : gn;
      bNxt[idx] = bn < bMin ? bMin : bn > bMax ? bMax : bn;
    }
  }

  let tmp;
  tmp = rCur; rCur = rNxt; rNxt = tmp;
  tmp = gCur; gCur = gNxt; gNxt = tmp;
  tmp = bCur; bCur = bNxt; bNxt = tmp;
}

function stepEcosystem() {
  // 1. Advance every organism's muscular bell contraction cycle and shed vortices into the shared fluid
  for (let m = 0; m < medusae.length; m++) {
    const o = medusae[m];
    o.phase += 1 / o.cycle;
    o.prevBellR = o.bellR;
    const prof = bellProfile(o.phase, o.rRest);
    o.bellR = prof.r;
    o.bellH = prof.h;
    o.activePulse = prof.contract;
    const dR = o.bellR - o.prevBellR;
    o.skirtLag += (dR * 5.8 - o.skirtLag) * 0.16;

    // Local rhopalia sensory cues (wall tangent + gentle peer separation -> contraction asymmetry ONLY)
    // ZERO scripted paths or target waypoints: steering is 100% physically mediated by differential vortex shedding
    const fx = Math.cos(o.theta);
    const fy = Math.sin(o.theta);
    const rx = -fy; // +90 deg clockwise (right side in screen coords)
    const ry = fx;

    let biasCmd = o.chiralBias;
    const rad = Math.hypot(o.x, o.y);
    if (rad > 68) {
      // Rhopalia sense circular dish curvature and curve smoothly inward/tangentially
      const inX = -o.x / rad;
      const inY = -o.y / rad;
      const wallWeight = Math.min(1, (rad - 68) / 54);
      const inRight = inX * rx + inY * ry; // >0 means inward lies toward +right (+theta)
      const headingOut = -(inX * fx + inY * fy); // >0 when swimming toward the wall
      const signTurn = Math.abs(inRight) > 0.10 ? Math.sign(inRight) : Math.sign(o.chiralBias || 1);
      const urge = wallWeight * (0.55 + 1.10 * wallWeight) * (0.95 + Math.max(0, headingOut + 0.25) * 1.65);
      biasCmd += signTurn * urge;
    }

    // Gentle local peer-bell sensing so organisms weave past one another through companions' wakes
    let squeezeX = 0;
    let squeezeY = 0;
    for (let j = 0; j < medusae.length; j++) {
      if (j === m) continue;
      const p = medusae[j];
      const dx = o.x - p.x;
      const dy = o.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 1e-4 && dist < 96) {
        const w = (1 - dist / 96) * (1 - dist / 96);
        const awayRight = (dx * rx + dy * ry) / dist;
        biasCmd += awayRight * w * 1.4;
        // Incompressible interstitial fluid pressure cushion when two elastic domes approach < 74 px
        if (dist < 74) {
          const sw = (1 - dist / 74);
          const fSq = 0.72 * sw * sw;
          squeezeX += (dx / dist) * fSq;
          squeezeY += (dy / dist) * fSq;
        }
      }
    }

    const targetBias = Math.max(-0.56, Math.min(0.56, biasCmd));
    o.steerBias += (targetBias - o.steerBias) * 0.20;

    if (COUPLING) {
      const rimBack = -o.bellH * 0.44;
      const rightX = o.x + fx * rimBack + rx * (o.bellR * 0.92);
      const rightY = o.y + fy * rimBack + ry * (o.bellR * 0.92);
      const leftX = o.x + fx * rimBack - rx * (o.bellR * 0.92);
      const leftY = o.y + fy * rimBack - ry * (o.bellR * 0.92);

      let thrust = 0;
      let torque = 0;

      if (dR < -0.06) {
        // Starting vortex pair shedding during muscular power stroke:
        // Stronger left (-right) vortex pushes left side forward -> clockwise (+theta) torque!
        const rate = -dR;
        const gBase = rate * o.bellR * 1.16;
        const gLeft = gBase * (1 + o.steerBias);
        const gRight = gBase * (1 - o.steerBias);

        if ((frameCount + m * 2) % 8 === 0) {
          // Left (-rx) gets +gLeft, Right (+rx) gets -gRight -> backward jet along -f_hat
          if (Math.hypot(leftX, leftY) < R - 10 && Math.hypot(rightX, rightY) < R - 10) {
            vortices.push({ x: leftX, y: leftY, g: gLeft * 7.4, d2: 720, age: 0, owner: m });
            vortices.push({ x: rightX, y: rightY, g: -gRight * 7.4, d2: 720, age: 0, owner: m });
          }
        }
        // Calibrated Newton's 3rd-law hydrodynamic propulsion & differential-circulation torque
        thrust = 0.00086 * (gLeft + gRight) * o.bellR;
        torque = 0.00044 * (gLeft - gRight) * o.bellR;
      } else if (dR > 0.05) {
        // Elastic recoil stopping vortex pair (Gemmell passive energy recapture)
        const rate = dR;
        const gStop = rate * o.bellR * 0.42;
        if ((frameCount + m * 3) % 14 === 0) {
          const sxL = leftX - rx * 3;
          const syL = leftY - ry * 3;
          const sxR = rightX + rx * 3;
          const syR = rightY + ry * 3;
          if (Math.hypot(sxL, syL) < R - 10 && Math.hypot(sxR, syR) < R - 10) {
            vortices.push({ x: sxL, y: syL, g: -gStop * 3.6, d2: 800, age: 0, owner: m });
            vortices.push({ x: sxR, y: syR, g: gStop * 3.6, d2: 800, age: 0, owner: m });
          }
        }
        thrust = 0.00014 * gStop * o.bellR;
      }

      // Sample real ambient fluid velocity & rotational vorticity from companions' wakes (all ages)
      // and own aged wakes (age >= 95 frames) to avoid bound self-dipole impulse double-counting
      const span = o.bellR * 0.85;
      const uC = velocityAt(o.x, o.y, -1, m, 95);
      const uL = velocityAt(o.x - rx * span, o.y - ry * span, -1, m, 95);
      const uR = velocityAt(o.x + rx * span, o.y + ry * span, -1, m, 95);
      const uF = velocityAt(o.x + fx * span, o.y + fy * span, -1, m, 95);
      const uB = velocityAt(o.x - fx * span, o.y - fy * span, -1, m, 95);

      const uAmbX = (uC[0] * 2 + uL[0] + uR[0] + uF[0] + uB[0]) / 6;
      const uAmbY = (uC[1] * 2 + uL[1] + uR[1] + uF[1] + uB[1]) / 6;
      // Exact 2D fluid rotation rate omega_fluid = 0.5 * (dv_right/df - dv_f/dright)
      const dVrDf = ((uF[0] - uB[0]) * rx + (uF[1] - uB[1]) * ry) / (2 * span);
      const dVfDr = ((uR[0] - uL[0]) * fx + (uR[1] - uL[1]) * fy) / (2 * span);
      const omegaFluid = 0.5 * (dVrDf - dVfDr);

      const effMass = 1.0 + 0.0022 * o.bellR * o.bellR;
      // Relative velocity against the live shared fluid (gives genuine wake advection & deflection!)
      const vRelX = o.vx - uAmbX;
      const vRelY = o.vy - uAmbY;
      const vRelSp = Math.hypot(vRelX, vRelY);
      const vRelF = vRelX * fx + vRelY * fy;
      const vRelR = vRelX * rx + vRelY * ry;

      const dragF = (0.0026 * o.bellR * vRelSp + 0.0024 * o.bellR) * vRelF;
      const dragR = (0.0064 * o.bellR * vRelSp + 0.0068 * o.bellR) * vRelR;

      // Hydrodynamic added-mass & pressure-gradient entrainment by shared wake currents
      const entrainX = 0.024 * (uAmbX - o.vx) + squeezeX;
      const entrainY = 0.024 * (uAmbY - o.vy) + squeezeY;

      o.vx += (thrust * fx - dragF * fx - dragR * rx) / effMass + entrainX;
      o.vy += (thrust * fy - dragF * fy - dragR * ry) / effMass + entrainY;
      o.x += o.vx;
      o.y += o.vy;

      // Soft physical wall safety cushion if a companion jet ever pushes near the glass rim
      const newRad = Math.hypot(o.x, o.y);
      const maxOrgR = R - o.bellR - 10;
      if (newRad > maxOrgR) {
        const nx = o.x / newRad;
        const ny = o.y / newRad;
        o.x = nx * maxOrgR;
        o.y = ny * maxOrgR;
        const vn = o.vx * nx + o.vy * ny;
        if (vn > 0) {
          o.vx -= vn * nx * 1.15;
          o.vy -= vn * ny * 1.15;
        }
      }

      // Differential-circulation yaw torque + real fluid-vorticity wake torque
      const wakeTorque = 0.16 * (omegaFluid - o.omega);
      o.omega += (torque - 0.16 * o.omega) / (effMass * 0.90) + wakeTorque;
      o.theta += o.omega;
    }
  }

  // 2. Step the exact Kirchhoff-Routh circular-basin vortex system (2 RK2 half-steps)
  stepVortices(0.5, false);
  stepVortices(0.5, true);

  // 3. Cache exact shared velocity on 64x64 grid & advect 400x400 clamped MacCormack pigment
  updateVelocityGrid();
  advectPigment(1.0);

  // 4. Step all organisms' flexible oral arms & gossamer tentacles in the shared wake velocity field
  for (let m = 0; m < medusae.length; m++) {
    const o = medusae[m];
    const fx = Math.cos(o.theta);
    const fy = Math.sin(o.theta);
    const rx = -fy;
    const ry = fx;
    const manuX = o.x - fx * o.bellH * 0.18;
    const manuY = o.y - fy * o.bellH * 0.18;
    for (let i = 0; i < o.arms.length; i++) {
      const a = o.arms[i];
      const off = a.offset * o.bellR * 0.26;
      stepChain(a.pts, manuX + rx * off, manuY + ry * off, a.segLen, 0.22, 0.055, 0.90);
    }
    const rimBack = -o.bellH * 0.42;
    for (let i = 0; i < o.tentacles.length; i++) {
      const t = o.tentacles[i];
      const ax = o.x + fx * (rimBack + t.z * 2.2) + rx * (t.u * o.bellR * 0.92);
      const ay = o.y + fy * (rimBack + t.z * 2.2) + ry * (t.u * o.bellR * 0.92);
      stepChain(t.pts, ax, ay, t.segLen, 0.26, 0.024, 1.02);
    }
  }
}

function initialBandColor(rad) {
  for (let b = 0; b < BANDS.length - 1; b++) {
    const edge = BANDS[b].r;
    const nextC = BANDS[b + 1].c;
    const curC = BANDS[b].c;
    if (rad < edge - 0.8) return curC;
    if (rad <= edge + 0.8) {
      const t = (rad - (edge - 0.8)) / 1.6;
      const s = t * t * (3 - 2 * t);
      return [
        curC[0] + (nextC[0] - curC[0]) * s,
        curC[1] + (nextC[1] - curC[1]) * s,
        curC[2] + (nextC[2] - curC[2]) * s,
      ];
    }
  }
  return BANDS[BANDS.length - 1].c;
}

function createMedusa(cfg) {
  const init = bellProfile(cfg.phase, cfg.rRest);
  const fx = Math.cos(cfg.theta);
  const fy = Math.sin(cfg.theta);
  const rx = -fy;
  const ry = fx;
  const manuX = cfg.x - fx * init.h * 0.18;
  const manuY = cfg.y - fy * init.h * 0.18;

  const armSpecs = [
    { offset: -0.88, segs: 19, segLen: 3.3, width: 5.2, tint: cfg.armOuter, spine: cfg.armSpine },
    { offset: 0.88,  segs: 19, segLen: 3.4, width: 5.2, tint: cfg.armOuter, spine: cfg.armSpine },
    { offset: -0.30, segs: 21, segLen: 3.5, width: 6.4, tint: cfg.armInner, spine: cfg.armSpine },
    { offset: 0.30,  segs: 21, segLen: 3.4, width: 6.2, tint: cfg.armInner, spine: cfg.armSpine },
  ];
  const arms = armSpecs.map((spec, idx) => ({
    ...spec,
    phase: idx * 1.6 + cfg.seed,
    pts: makeChain(
      manuX + rx * spec.offset * init.r * 0.26,
      manuY + ry * spec.offset * init.r * 0.26,
      spec.segs,
      spec.segLen,
      cfg.theta,
      idx * 1.15 + cfg.seed,
    ),
  }));

  const tentacles = [];
  const nTent = 8;
  const rimBack = -init.h * 0.42;
  for (let i = 0; i < nTent; i++) {
    const a = ((i + 0.5) / nTent) * Math.PI * 2;
    const u = Math.cos(a);
    const z = Math.sin(a);
    const segs = 19 + (i % 3) * 2;
    const segLen = 3.5 + 0.45 * Math.sin(i * 1.8 + cfg.seed);
    const ax = cfg.x + fx * (rimBack + z * 2.2) + rx * (u * init.r * 0.92);
    const ay = cfg.y + fy * (rimBack + z * 2.2) + ry * (u * init.r * 0.92);
    tentacles.push({
      u,
      z,
      segLen,
      alpha: z > 0 ? 124 : 62,
      pts: makeChain(ax, ay, segs, segLen, cfg.theta, i * 0.8 + cfg.seed),
    });
  }

  return {
    x: cfg.x,
    y: cfg.y,
    vx: 0,
    vy: 0,
    theta: cfg.theta,
    omega: 0,
    rRest: cfg.rRest,
    cycle: cfg.cycle,
    phase: cfg.phase,
    chiralBias: cfg.chiralBias,
    steerBias: 0,
    bellR: init.r,
    bellH: init.h,
    prevBellR: init.r,
    activePulse: init.contract,
    skirtLag: 0,
    domeFill: cfg.domeFill,
    domeRim: cfg.domeRim,
    vaultFill: cfg.vaultFill,
    gonadOuter: cfg.gonadOuter,
    gonadInner: cfg.gonadInner,
    tentColor: cfg.tentColor,
    arms,
    tentacles,
  };
}

function setup() {
  createCanvas(W, W);
  pixelDensity(1);

  vortices = [];
  uxGrid.fill(0);
  uyGrid.fill(0);

  // Initialize anti-aliased concentric oceanic mineral bands & precomputed glass-dish rim LUT
  for (let py = 0; py < W; py++) {
    const dy = py - CY;
    const dyS = py - (CY + 1.5);
    const row = py * W;
    for (let px = 0; px < W; px++) {
      const dx = px - CX;
      const rad = Math.hypot(dx, dy);
      const idx = row + px;

      if (rad <= R + 1.5) {
        inBasin[idx] = 1;
        const c = initialBandColor(rad);
        rCur[idx] = c[0];
        gCur[idx] = c[1];
        bCur[idx] = c[2];
      } else {
        inBasin[idx] = 0;
        rCur[idx] = 9;
        gCur[idx] = 15;
        bCur[idx] = 24;
      }

      if (rad <= R - 0.8) {
        rimMode[idx] = 1;
      } else {
        // Deep nocturnal slate-obsidian archival surround with delicate glass-dish rim bevel
        const radS = Math.hypot(dx, dyS);
        let bgR = 9, bgG = 15, bgB = 24;
        if (radS < R + 4.0) {
          const rimT = Math.max(0, Math.min(1, (R + 4.0 - radS) / 2.8));
          bgR += (30 - bgR) * rimT;
          bgG += (50 - bgG) * rimT;
          bgB += (68 - bgB) * rimT;
        }
        rimBgR[idx] = bgR;
        rimBgG[idx] = bgG;
        rimBgB[idx] = bgB;

        if (rad <= R + 1.1) {
          rimMode[idx] = 2;
          const edgeT = (rad - (R - 0.8)) / 1.9;
          rimMix[idx] = edgeT * edgeT * (3 - 2 * edgeT);
          // Delicate silvery-cyan wet glass meniscus line on |z| = R
          rimMen[idx] = Math.exp(-Math.pow((rad - R) / 0.72, 2)) * 0.46;
        } else {
          rimMode[idx] = 0;
        }
      }
    }
  }

  // Four distinct translucent pelagic medusae spanning all four quadrants at t = 0
  // Two outer-mid CW cruisers & two inner-mid CCW weavers generate opposing vortex shear across all 4 quadrants
  const configs = [
    {
      x: -84, y: -66, theta: -0.72, rRest: 25.0, cycle: 96, phase: 0.04, chiralBias: 0.15, seed: 0.4,
      domeFill: [144, 218, 246], domeRim: [218, 248, 255], vaultFill: [220, 152, 186],
      gonadOuter: [252, 154, 108], gonadInner: [255, 224, 182],
      armOuter: [228, 154, 178], armInner: [250, 186, 148], armSpine: [255, 232, 212],
      tentColor: [188, 238, 255],
    },
    {
      x: 56, y: -68, theta: -2.62, rRest: 22.5, cycle: 106, phase: 0.26, chiralBias: -0.18, seed: 1.9,
      domeFill: [162, 206, 250], domeRim: [226, 242, 255], vaultFill: [232, 148, 198],
      gonadOuter: [250, 142, 158], gonadInner: [255, 216, 222],
      armOuter: [224, 146, 192], armInner: [248, 174, 184], armSpine: [255, 226, 232],
      tentColor: [198, 232, 255],
    },
    {
      x: 86, y: 62, theta: 2.38, rRest: 24.0, cycle: 102, phase: 0.52, chiralBias: 0.14, seed: 3.3,
      domeFill: [138, 224, 236], domeRim: [214, 252, 252], vaultFill: [226, 166, 154],
      gonadOuter: [255, 178, 104], gonadInner: [255, 236, 184],
      armOuter: [236, 168, 146], armInner: [254, 198, 142], armSpine: [255, 238, 206],
      tentColor: [182, 244, 248],
    },
    {
      x: -54, y: 70, theta: 0.48, rRest: 21.5, cycle: 112, phase: 0.76, chiralBias: -0.17, seed: 4.7,
      domeFill: [154, 212, 248], domeRim: [222, 244, 255], vaultFill: [218, 156, 204],
      gonadOuter: [248, 150, 128], gonadInner: [255, 220, 196],
      armOuter: [222, 152, 188], armInner: [246, 180, 164], armSpine: [255, 228, 218],
      tentColor: [192, 234, 255],
    },
  ];
  medusae = configs.map(createMedusa);
}

function drawBasinFluid() {
  loadPixels();
  for (let idx = 0; idx < NPIX; idx++) {
    const p4 = idx * 4;
    const mode = rimMode[idx];
    if (mode === 1) {
      pixels[p4] = rCur[idx];
      pixels[p4 + 1] = gCur[idx];
      pixels[p4 + 2] = bCur[idx];
      pixels[p4 + 3] = 255;
    } else if (mode === 0) {
      pixels[p4] = rimBgR[idx];
      pixels[p4 + 1] = rimBgG[idx];
      pixels[p4 + 2] = rimBgB[idx];
      pixels[p4 + 3] = 255;
    } else {
      const s = rimMix[idx];
      const men = rimMen[idx];
      const rMix = rCur[idx] + (rimBgR[idx] - rCur[idx]) * s;
      const gMix = gCur[idx] + (rimBgG[idx] - gCur[idx]) * s;
      const bMix = bCur[idx] + (rimBgB[idx] - bCur[idx]) * s;
      pixels[p4] = rMix + (146 - rMix) * men;
      pixels[p4 + 1] = gMix + (200 - gMix) * men;
      pixels[p4 + 2] = bMix + (214 - bMix) * men;
      pixels[p4 + 3] = 255;
    }
  }
  updatePixels();
}

function drawTentacle(t, col) {
  const pts = t.pts;
  noFill();
  for (let i = 0; i < pts.length - 1; i++) {
    const frac = 1 - i / (pts.length - 1);
    stroke(col[0], col[1], col[2], t.alpha * Math.pow(frac, 1.15));
    strokeWeight(0.38 + 0.72 * frac);
    line(CX + pts[i].x, CY + pts[i].y, CX + pts[i + 1].x, CY + pts[i + 1].y);
  }
}

function drawOralArm(arm) {
  const pts = arm.pts;
  const n = pts.length;
  const cr = arm.tint[0], cg = arm.tint[1], cb = arm.tint[2];
  const sr = arm.spine[0], sg = arm.spine[1], sb = arm.spine[2];

  // Translucent ruffled lace ribbon
  noStroke();
  fill(cr, cg, cb, 54);
  beginShape();
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const next = pts[Math.min(n - 1, i + 1)];
    const prev = pts[Math.max(0, i - 1)];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const tl = Math.hypot(tx, ty) || 1;
    const nx = -ty / tl;
    const ny = tx / tl;
    const frac = 1 - i / (n - 1);
    const ruff = arm.width * Math.pow(frac, 0.68) * (0.68 + 0.44 * Math.sin(i * 0.85 + arm.phase));
    vertex(CX + p.x + nx * ruff, CY + p.y + ny * ruff);
  }
  for (let i = n - 1; i >= 0; i--) {
    const p = pts[i];
    const next = pts[Math.min(n - 1, i + 1)];
    const prev = pts[Math.max(0, i - 1)];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const tl = Math.hypot(tx, ty) || 1;
    const nx = -ty / tl;
    const ny = tx / tl;
    const frac = 1 - i / (n - 1);
    const ruff = arm.width * Math.pow(frac, 0.68) * (0.68 + 0.44 * Math.cos(i * 0.85 + arm.phase));
    vertex(CX + p.x - nx * ruff, CY + p.y - ny * ruff);
  }
  endShape(CLOSE);

  // Delicate folded silk highlight along one ruffled edge
  noFill();
  stroke(sr, sg, sb, 66);
  strokeWeight(0.68);
  beginShape();
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const next = pts[Math.min(n - 1, i + 1)];
    const prev = pts[Math.max(0, i - 1)];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const tl = Math.hypot(tx, ty) || 1;
    const nx = -ty / tl;
    const ny = tx / tl;
    const frac = 1 - i / (n - 1);
    const ruff = arm.width * Math.pow(frac, 0.68) * (0.68 + 0.44 * Math.sin(i * 0.85 + arm.phase));
    vertex(CX + p.x + nx * ruff, CY + p.y + ny * ruff);
  }
  endShape();

  // Warm tapered axial core spine
  for (let i = 0; i < n - 1; i++) {
    const frac = 1 - i / (n - 1);
    stroke(sr, sg, sb, 108 * frac);
    strokeWeight(1.25 * frac + 0.30);
    line(CX + pts[i].x, CY + pts[i].y, CX + pts[i + 1].x, CY + pts[i + 1].y);
  }
}

function drawBell(o) {
  push();
  translate(CX + o.x, CY + o.y);
  rotate(o.theta + Math.PI / 2);

  const r = o.bellR;
  const h = o.bellH;
  const rimY = h * 0.42;
  const apexY = -h * 0.96;
  const lag = Math.max(-3.6, Math.min(3.6, o.skirtLag));
  const df = o.domeFill;
  const dr = o.domeRim;
  const vf = o.vaultFill;
  const go = o.gonadOuter;
  const gi = o.gonadInner;

  // Translucent rear glass-bowl rim arc
  noFill();
  stroke(df[0], df[1], df[2], 68);
  strokeWeight(0.95);
  beginShape();
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI + (i / 24) * Math.PI;
    vertex(Math.cos(a) * r * 0.96, rimY - Math.sin(a) * r * 0.14 + lag * 0.25);
  }
  endShape();

  // Subumbrella warm translucent vault
  noStroke();
  fill(vf[0], vf[1], vf[2], 56 + o.activePulse * 24);
  beginShape();
  for (let i = 0; i <= 32; i++) {
    const u = (i / 32) * 2 - 1;
    const ang = u * Math.PI * 0.5;
    vertex(Math.sin(ang) * r * 0.78, rimY - 1.5 - Math.pow(Math.cos(ang), 0.76) * (h * 1.04));
  }
  endShape(CLOSE);

  // 4 warm glowing horseshoe gonads inside the subumbrella vault
  for (let g = 0; g < 4; g++) {
    const gx = (-1.12 + g * 0.75) * r * 0.27;
    const gy = -h * 0.16 + Math.abs(gx) * 0.14;
    fill(go[0], go[1], go[2], 96 + o.activePulse * 34);
    ellipse(gx, gy, r * 0.27, h * 0.29);
    fill(gi[0], gi[1], gi[2], 142 + o.activePulse * 38);
    ellipse(gx, gy - 1.1, r * 0.14, h * 0.16);
  }

  // C1-smooth opalescent exumbrella dome & continuously tapered velarium lip (zero rim corner kink)
  fill(df[0], df[1], df[2], 52 + o.activePulse * 14);
  stroke(dr[0], dr[1], dr[2], 172);
  strokeWeight(1.15);
  beginShape();
  for (let i = 0; i <= 40; i++) {
    const u = (i / 40) * 2 - 1;
    const ang = u * Math.PI * 0.5;
    const sAng = Math.sin(ang);
    const cAng = Math.cos(ang);
    const flare = 1 + 0.035 * Math.sin(ang * 2) * Math.sin(ang * 2) * (1 - o.activePulse);
    vertex(sAng * r * flare, rimY - Math.pow(cAng, 0.70) * (rimY - apexY));
  }
  for (let i = 40; i >= 0; i--) {
    const u = (i / 40) * 2 - 1;
    const taper = 1 - u * u;
    const x = Math.sin(u * Math.PI * 0.5) * r * (1 - 0.025 * lag * taper);
    const scallop = taper * Math.sqrt(Math.max(0, taper)) * Math.cos(u * Math.PI * 2.5) * (0.9 + 0.45 * o.activePulse);
    const curve = taper * (r * 0.17 + lag * 0.48);
    vertex(x, rimY + curve + scallop);
  }
  endShape(CLOSE);

  // Soft wet-glass Fresnel apex specular crescent
  noStroke();
  fill(236, 252, 255, 68);
  beginShape();
  for (let i = 0; i <= 24; i++) {
    const u = (i / 24) * 2 - 1;
    const ang = u * Math.PI * 0.44;
    vertex(Math.sin(ang) * r * 0.66, apexY + (1 - Math.cos(ang)) * h * 0.58 + 2.0);
  }
  for (let i = 24; i >= 0; i--) {
    const u = (i / 24) * 2 - 1;
    const ang = u * Math.PI * 0.44;
    vertex(Math.sin(ang) * r * 0.54, apexY + (1 - Math.cos(ang)) * h * 0.38 + 6.2);
  }
  endShape(CLOSE);

  // Delicate radial mesoglea canals fanning from apex to margin
  noFill();
  for (let c = -3; c <= 3; c++) {
    const u = c / 3.4;
    const taper = 1 - u * u;
    const edgeX = Math.sin(u * Math.PI * 0.5) * r * 0.94;
    const edgeY = rimY + taper * (r * 0.15 + lag * 0.40);
    stroke(dr[0], dr[1], dr[2], 78 - Math.abs(c) * 9);
    strokeWeight(0.70);
    bezier(0, apexY + 2.6, edgeX * 0.42, apexY + h * 0.22, edgeX * 0.88, rimY - h * 0.22, edgeX, edgeY);
  }

  // Luminous marginal ring canal (exact match to C1-smooth lip)
  stroke(230, 252, 255, 188);
  strokeWeight(1.22);
  beginShape();
  for (let i = 0; i <= 36; i++) {
    const u = (i / 36) * 2 - 1;
    const taper = 1 - u * u;
    const x = Math.sin(u * Math.PI * 0.5) * r * (1 - 0.025 * lag * taper);
    const scallop = taper * Math.sqrt(Math.max(0, taper)) * Math.cos(u * Math.PI * 2.5) * (0.9 + 0.45 * o.activePulse);
    const curve = taper * (r * 0.17 + lag * 0.48);
    vertex(x, rimY + curve + scallop);
  }
  endShape();

  pop();
}

function draw() {
  if (frameCount > 1) {
    stepEcosystem();
  }

  // 1. Native 400x400 clamped MacCormack marbled pelagic fluid + crisp circular glass dish
  drawBasinFluid();

  // 2. Clip organisms cleanly inside circular meniscus (r = R - 0.6)
  const ctx = drawingContext;
  ctx.save();
  ctx.beginPath();
  ctx.arc(CX, CY, R - 0.6, 0, Math.PI * 2);
  ctx.clip();

  for (let m = 0; m < medusae.length; m++) {
    const o = medusae[m];
    for (let i = 0; i < o.tentacles.length; i++) {
      if (o.tentacles[i].z <= 0) drawTentacle(o.tentacles[i], o.tentColor);
    }
    for (let i = 0; i < o.arms.length; i++) {
      drawOralArm(o.arms[i]);
    }
    drawBell(o);
    for (let i = 0; i < o.tentacles.length; i++) {
      if (o.tentacles[i].z > 0) drawTentacle(o.tentacles[i], o.tentColor);
    }
  }
  ctx.restore();
}
