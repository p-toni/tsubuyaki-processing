// Continuum Flow — V2: Suminagashi Continuum (Exact Kirchhoff-Routh circular-basin vortex dynamics
// coupled to full-resolution 400x400 clamped MacCormack/BFECC optical pigment advection).
// Eliminates v1's Lagrangian polygon-cap fracture while preserving exact ∇·u = 0, u·n = 0 on |z| = R,
// and conserved vortex circulation across all 720 frames.

const W = 400;
const CX = 200;
const CY = 200;
const R = 182;
const R2 = R * R;
const DELTA = 28;
const DELTA2 = DELTA * DELTA;

// Coarse velocity cache grid (smooth since Krasny core δ = 28 px >> grid step 6.45 px)
const GN = 64;
const GSTEP = W / (GN - 1);
const uxGrid = new Float32Array(GN * GN);
const uyGrid = new Float32Array(GN * GN);

// Native 400x400 RGB pigment fields for clamped MacCormack (BFECC) advection
const NPIX = W * W;
let rCur = new Float32Array(NPIX);
let gCur = new Float32Array(NPIX);
let bCur = new Float32Array(NPIX);
let rHat = new Float32Array(NPIX);
let gHat = new Float32Array(NPIX);
let bHat = new Float32Array(NPIX);
let rNxt = new Float32Array(NPIX);
let gNxt = new Float32Array(NPIX);
let bNxt = new Float32Array(NPIX);
const inBasin = new Uint8Array(NPIX);

let vortices = [];

// Alternating Japanese suminagashi ink & pale water bands (innermost radius -> outermost)
const BANDS = [
  { r: 16,  c: [192, 108, 62]  }, // warm mineral ochre core drop
  { r: 29,  c: [246, 242, 233] }, // pale washi water
  { r: 41,  c: [24, 38, 56]    }, // deep Prussian sumi
  { r: 55,  c: [243, 237, 225] }, // warm water
  { r: 67,  c: [176, 84, 52]   }, // cinnabar-terracotta ribbon
  { r: 80,  c: [246, 241, 232] }, // pale water
  { r: 94,  c: [52, 86, 104]   }, // slate indigo
  { r: 108, c: [240, 233, 219] }, // parchment water
  { r: 121, c: [26, 30, 36]    }, // charcoal sumi
  { r: 135, c: [246, 242, 233] }, // pale water
  { r: 148, c: [132, 158, 168] }, // mist celadon-blue
  { r: 160, c: [244, 239, 228] }, // pale water
  { r: 171, c: [30, 50, 70]    }, // outer indigo ring
  { r: 185, c: [247, 243, 234] }, // outer basin margin water
];

function velocityAt(x, y, skipIndex) {
  let vx = 0;
  let vy = 0;
  for (let k = 0; k < vortices.length; k++) {
    const v = vortices[k];
    const xk = v.x;
    const yk = v.y;
    const g = v.g;

    if (k !== skipIndex) {
      const dx = x - xk;
      const dy = y - yk;
      const s = dx * dx + dy * dy + DELTA2;
      vx -= (g * dy) / s;
      vy += (g * dx) / s;
    }

    // Exact circular-basin mirror image preserving ψ = const (u·n = 0) on |z| = R
    const rk2 = xk * xk + yk * yk;
    if (rk2 > 1e-6) {
      const scale = R2 / rk2;
      const dx2 = x - xk * scale;
      const dy2 = y - yk * scale;
      const s2 = dx2 * dx2 + dy2 * dy2 + DELTA2 * scale;
      vx += (g * dy2) / s2;
      vy -= (g * dx2) / s2;
    }
  }
  return [vx, vy];
}

function stepVortices(dt) {
  const n = vortices.length;
  const x0 = new Float64Array(n);
  const y0 = new Float64Array(n);
  const k1x = new Float64Array(n);
  const k1y = new Float64Array(n);

  for (let i = 0; i < n; i++) {
    x0[i] = vortices[i].x;
    y0[i] = vortices[i].y;
    const [vx, vy] = velocityAt(x0[i], y0[i], i);
    k1x[i] = vx;
    k1y[i] = vy;
  }
  for (let i = 0; i < n; i++) {
    vortices[i].x = x0[i] + 0.5 * dt * k1x[i];
    vortices[i].y = y0[i] + 0.5 * dt * k1y[i];
  }

  const k2x = new Float64Array(n);
  const k2y = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const [vx, vy] = velocityAt(vortices[i].x, vortices[i].y, i);
    k2x[i] = vx;
    k2y[i] = vy;
  }
  for (let i = 0; i < n; i++) {
    vortices[i].x = x0[i] + dt * k2x[i];
    vortices[i].y = y0[i] + dt * k2y[i];
  }
}

function updateVelocityGrid() {
  for (let gy = 0; gy < GN; gy++) {
    const y = gy * GSTEP - CY;
    const row = gy * GN;
    for (let gx = 0; gx < GN; gx++) {
      const x = gx * GSTEP - CX;
      const [vx, vy] = velocityAt(x, y, -1);
      uxGrid[row + gx] = vx;
      uyGrid[row + gx] = vy;
    }
  }
}

function sampleVel(px, py) {
  let fx = px / GSTEP;
  let fy = py / GSTEP;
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

function clampToBasin(px, py) {
  const dx = px - CX;
  const dy = py - CY;
  const d2 = dx * dx + dy * dy;
  const maxR = R - 0.5;
  if (d2 > maxR * maxR) {
    const s = maxR / Math.sqrt(d2);
    return [CX + dx * s, CY + dy * s];
  }
  return [px, py];
}

function advectPigment(dt) {
  updateVelocityGrid();

  // Pass 1: Standard semi-Lagrangian RK2 back-trace -> (rHat, gHat, bHat)
  for (let py = 0; py < W; py++) {
    const row = py * W;
    for (let px = 0; px < W; px++) {
      const idx = row + px;
      if (!inBasin[idx]) continue;

      const [u1, v1] = sampleVel(px, py);
      const [mx, my] = clampToBasin(px - 0.5 * dt * u1, py - 0.5 * dt * v1);
      const [u2, v2] = sampleVel(mx, my);
      const [sx, sy] = clampToBasin(px - dt * u2, py - dt * v2);

      const x0 = sx | 0;
      const y0 = sy | 0;
      const tx = sx - x0;
      const ty = sy - y0;
      const i00 = y0 * W + x0;
      const i10 = i00 + 1;
      const i01 = i00 + W;
      const i11 = i01 + 1;
      const w00 = (1 - tx) * (1 - ty);
      const w10 = tx * (1 - ty);
      const w01 = (1 - tx) * ty;
      const w11 = tx * ty;

      rHat[idx] = rCur[i00] * w00 + rCur[i10] * w10 + rCur[i01] * w01 + rCur[i11] * w11;
      gHat[idx] = gCur[i00] * w00 + gCur[i10] * w10 + gCur[i01] * w01 + gCur[i11] * w11;
      bHat[idx] = bCur[i00] * w00 + bCur[i10] * w10 + bCur[i01] * w01 + bCur[i11] * w11;
    }
  }

  // Pass 2: MacCormack / BFECC reverse error-correction with strict 4-neighbor monotonicity clamp
  for (let py = 0; py < W; py++) {
    const row = py * W;
    for (let px = 0; px < W; px++) {
      const idx = row + px;
      if (!inBasin[idx]) continue;

      const [u1, v1] = sampleVel(px, py);
      // Forward trace for BFECC reverse estimate q_rev = interp(qHat, x + dt*u)
      const [mfx, mfy] = clampToBasin(px + 0.5 * dt * u1, py + 0.5 * dt * v1);
      const [uf2, vf2] = sampleVel(mfx, mfy);
      const [fx, fy] = clampToBasin(px + dt * uf2, py + dt * vf2);

      const fx0 = fx | 0;
      const fy0 = fy | 0;
      const ftx = fx - fx0;
      const fty = fy - fy0;
      const fi00 = fy0 * W + fx0;
      const fi10 = fi00 + 1;
      const fi01 = fi00 + W;
      const fi11 = fi01 + 1;
      const fw00 = (1 - ftx) * (1 - fty);
      const fw10 = ftx * (1 - fty);
      const fw01 = (1 - ftx) * fty;
      const fw11 = ftx * fty;

      const rRev = rHat[fi00] * fw00 + rHat[fi10] * fw10 + rHat[fi01] * fw01 + rHat[fi11] * fw11;
      const gRev = gHat[fi00] * fw00 + gHat[fi10] * fw10 + gHat[fi01] * fw01 + gHat[fi11] * fw11;
      const bRev = bHat[fi00] * fw00 + bHat[fi10] * fw10 + bHat[fi01] * fw01 + bHat[fi11] * fw11;

      let rn = rHat[idx] + 0.5 * (rCur[idx] - rRev);
      let gn = gHat[idx] + 0.5 * (gCur[idx] - gRev);
      let bn = bHat[idx] + 0.5 * (bCur[idx] - bRev);

      // Recompute source stencil around (x - dt*u) to clamp strictly inside local min/max (zero ringing)
      const [mbx, mby] = clampToBasin(px - 0.5 * dt * u1, py - 0.5 * dt * v1);
      const [ub2, vb2] = sampleVel(mbx, mby);
      const [sx, sy] = clampToBasin(px - dt * ub2, py - dt * vb2);
      const bx0 = sx | 0;
      const by0 = sy | 0;
      const bi00 = by0 * W + bx0;
      const bi10 = bi00 + 1;
      const bi01 = bi00 + W;
      const bi11 = bi01 + 1;

      const rMin = Math.min(rCur[bi00], rCur[bi10], rCur[bi01], rCur[bi11]);
      const rMax = Math.max(rCur[bi00], rCur[bi10], rCur[bi01], rCur[bi11]);
      const gMin = Math.min(gCur[bi00], gCur[bi10], gCur[bi01], gCur[bi11]);
      const gMax = Math.max(gCur[bi00], gCur[bi10], gCur[bi01], gCur[bi11]);
      const bMin = Math.min(bCur[bi00], bCur[bi10], bCur[bi01], bCur[bi11]);
      const bMax = Math.max(bCur[bi00], bCur[bi10], bCur[bi01], bCur[bi11]);

      rNxt[idx] = rn < rMin ? rMin : rn > rMax ? rMax : rn;
      gNxt[idx] = gn < gMin ? gMin : gn > gMax ? gMax : gn;
      bNxt[idx] = bn < bMin ? bMin : bn > bMax ? bMax : bn;
    }
  }

  // Swap double buffers
  let tmp;
  tmp = rCur; rCur = rNxt; rNxt = tmp;
  tmp = gCur; gCur = gNxt; gNxt = tmp;
  tmp = bCur; bCur = bNxt; bNxt = tmp;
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

function setup() {
  createCanvas(W, W);
  pixelDensity(1);

  // Two opposing curved shear sheets spanning both halves of the basin with mild asymmetry
  // Calibrated circulation (~13-16) for a graceful 12-second arc: onset -> KH billows -> dipoles -> deep marbling
  vortices = [];
  for (let i = 0; i < 8; i++) {
    const s = (i - 3.5) / 3.5; // -1 .. +1
    const baseX = s * 124;
    const baseY = 26 * Math.sin(s * 2.4) - 24;
    vortices.push({
      x: baseX + 5 * Math.cos(i * 1.9),
      y: baseY + 4 * Math.sin(i * 2.3),
      g: 13.5 + 2.6 * Math.sin(i * 1.4),
    });
  }
  for (let i = 0; i < 8; i++) {
    const s = (i - 3.5) / 3.5; // -1 .. +1
    const baseX = s * 120 + 6;
    const baseY = 26 * Math.sin(s * 2.4 + 0.55) + 25;
    vortices.push({
      x: baseX - 5 * Math.sin(i * 1.7),
      y: baseY + 4 * Math.cos(i * 2.1),
      g: -(13.0 + 2.4 * Math.cos(i * 1.6)),
    });
  }

  // Initialize anti-aliased concentric suminagashi bands inside the circular basin
  for (let py = 0; py < W; py++) {
    const dy = py - CY;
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
        rCur[idx] = 240;
        gCur[idx] = 234;
        bCur[idx] = 222;
      }
    }
  }
}

function draw() {
  if (frameCount > 1) {
    advectPigment(1.0);
    stepVortices(0.5);
    stepVortices(0.5);
  }

  loadPixels();
  for (let py = 0; py < W; py++) {
    const dy = py - CY;
    const dyShadow = py - (CY + 1.6);
    const row = py * W;
    for (let px = 0; px < W; px++) {
      const dx = px - CX;
      const rad = Math.hypot(dx, dy);
      const idx = row + px;
      const p4 = idx * 4;

      if (rad <= R - 0.8) {
        pixels[p4] = rCur[idx];
        pixels[p4 + 1] = gCur[idx];
        pixels[p4 + 2] = bCur[idx];
        pixels[p4 + 3] = 255;
      } else {
        // Warm archival washi surround with subtle ceramic dish rim & meniscus blend
        const radS = Math.hypot(dx, dyShadow);
        let bgR = 240, bgG = 234, bgB = 222;
        if (radS < R + 3.2) {
          const rimT = Math.max(0, Math.min(1, (R + 3.2 - radS) / 2.2));
          bgR += (220 - bgR) * rimT;
          bgG += (212 - bgG) * rimT;
          bgB += (198 - bgB) * rimT;
        }
        if (rad <= R + 1.0) {
          const edgeT = (rad - (R - 0.8)) / 1.8;
          const s = edgeT * edgeT * (3 - 2 * edgeT);
          // Delicate meniscus line right on the water rim
          const men = Math.exp(-Math.pow((rad - R) / 0.75, 2)) * 0.35;
          const rMix = rCur[idx] + (bgR - rCur[idx]) * s;
          const gMix = gCur[idx] + (bgG - gCur[idx]) * s;
          const bMix = bCur[idx] + (bgB - bCur[idx]) * s;
          pixels[p4] = rMix + (182 - rMix) * men;
          pixels[p4 + 1] = gMix + (172 - gMix) * men;
          pixels[p4 + 2] = bMix + (156 - bMix) * men;
        } else {
          pixels[p4] = bgR;
          pixels[p4 + 1] = bgG;
          pixels[p4 + 2] = bgB;
        }
        pixels[p4 + 3] = 255;
      }
    }
  }
  updatePixels();
}
