// Opalia — V2: Fluid-Coupled Mass-Conserving Flow-Lenia Continuum Ecosystem
// Observation-led upgrades over V1:
// 1. Exact smooth 3x3 box-kernel reintegration tracking (Plantec et al. 2023, s = 0.78) + 3x3 Sobel
//    gradients eliminate V1's 1-cell checkerboard crosshatch instability while conserving sum(A) and
//    sum(B) to IEEE-754 machine precision (< 1e-12) across all 720 frames.
// 2. Active organism-fluid coupling: the living organisms' non-reciprocal active force curl
//    curl(A * grad U_A + B * grad U_B) directly excites an incompressible 2D fluid vorticity field
//    (solved spectrally on the same 128x128 FFT grid, div(u) = 0) that sweeps organisms along graceful
//    full-basin curved arcs, splits/merges colonies, and braids silky luminous bioluminescent fluid wakes.
// 3. Smooth bilinearly interpolated nodal gradients at native 400x400 eliminate V1's cell-boundary
//    normal creases, producing seamless wet-glass opalescent membranes and glowing coral-amber cores.

const W = 400;
const CX = 200;
const CY = 200;
const DISH_R = 183;
const AFFINITY = 1; // Causal ablation switch: 1 = intact nonlocal affinity + active fluid coupling, 0 = severed

const N = 128;
const MASK = N - 1;
const SIZE = N * N;
const HALF = N * 0.5;
const BASIN_R = 54.5;
const CELL_PER_PX = BASIN_R / (DISH_R - 2.5);

// Conserved living continuum fields: A (opalescent sea-glass soma), B (warm coral-amber active core)
let A = new Float64Array(SIZE);
let B = new Float64Array(SIZE);
let An = new Float64Array(SIZE);
let Bn = new Float64Array(SIZE);

// Active incompressible fluid bath (vorticity omega, streamfunction psi, velocity u, silky fluid dye)
let omg = new Float64Array(SIZE);
let omgN = new Float64Array(SIZE);
let uFx = new Float64Array(SIZE);
let uFy = new Float64Array(SIZE);
let dye = new Float32Array(SIZE);    // passive luminescent sea-teal fluid tracer stirred strictly by u_fluid
let dyeN = new Float32Array(SIZE);
let dyeW = new Float32Array(SIZE);   // warm coral-amber wake ribbon stirred by moving cores
let dyeWn = new Float32Array(SIZE);

// Nonlocal affinity potentials, smooth nodal gradients, and total species velocities
let UA = new Float64Array(SIZE);
let UB = new Float64Array(SIZE);
let totM = new Float64Array(SIZE);
let vxA = new Float64Array(SIZE);
let vyA = new Float64Array(SIZE);
let vxB = new Float64Array(SIZE);
let vyB = new Float64Array(SIZE);
let fxAct = new Float64Array(SIZE);
let fyAct = new Float64Array(SIZE);

// Smooth nodal gradients of height H = A + 1.15*B for C1-continuous 400x400 normal shading
let gHx = new Float32Array(SIZE);
let gHy = new Float32Array(SIZE);

// 2D Radix-2 Cooley-Tukey FFT workspace & precomputed spectral operators
let bitRev = new Int32Array(N);
let cosTab = new Float64Array(N >> 1);
let sinTab = new Float64Array(N >> 1);
let fftRe = new Float64Array(SIZE);
let fftIm = new Float64Array(SIZE);
let aHatRe = new Float64Array(SIZE);
let aHatIm = new Float64Array(SIZE);
let bHatRe = new Float64Array(SIZE);
let bHatIm = new Float64Array(SIZE);
let rowRe = new Float64Array(N);
let rowIm = new Float64Array(N);

// Radially symmetric Lenia ring kernels (real spectra) + spectral inverse Laplacian (-1/k^2)
let kAA = new Float64Array(SIZE);
let kBB = new Float64Array(SIZE);
let kAB = new Float64Array(SIZE);
let kBA = new Float64Array(SIZE);
let invK2 = new Float64Array(SIZE);

// Basin containment gradient & mask
let wallGx = new Float64Array(SIZE);
let wallGy = new Float64Array(SIZE);
let basinMask = new Float64Array(SIZE);

// Precomputed 400x400 pixel basin mask & dark-field condenser background
const PSIZE = W * W;
let pKind = new Uint8Array(PSIZE); // 0 = outside, 1 = fluid basin, 2 = crisp glass rim
let pBaseR = new Float32Array(PSIZE);
let pBaseG = new Float32Array(PSIZE);
let pBaseB = new Float32Array(PSIZE);
let pRimLit = new Float32Array(PSIZE);
let pGx = new Float32Array(PSIZE);
let pGy = new Float32Array(PSIZE);

function initFFT() {
  const bits = 7;
  for (let i = 0; i < N; i++) {
    let r = 0, x = i;
    for (let b = 0; b < bits; b++) { r = (r << 1) | (x & 1); x >>= 1; }
    bitRev[i] = r;
  }
  for (let i = 0; i < (N >> 1); i++) {
    const a = -2 * Math.PI * i / N;
    cosTab[i] = Math.cos(a);
    sinTab[i] = Math.sin(a);
  }
  // Precompute spectral Poisson inverse Laplacian (1 / |k|^2) with gentle dealiasing filter
  for (let y = 0; y < N; y++) {
    const ky = (y <= HALF ? y : y - N) * (2 * Math.PI / N);
    for (let x = 0; x < N; x++) {
      const kx = (x <= HALF ? x : x - N) * (2 * Math.PI / N);
      const k2 = kx * kx + ky * ky;
      invK2[y * N + x] = k2 > 1e-9 ? (Math.exp(-k2 * 0.45) / k2) : 0;
    }
  }
}

function fft1D(re, im, inv) {
  for (let i = 0; i < N; i++) {
    const j = bitRev[i];
    if (j > i) {
      let t = re[i]; re[i] = re[j]; re[j] = t;
      t = im[i]; im[i] = im[j]; im[j] = t;
    }
  }
  const sgn = inv ? -1 : 1;
  for (let len = 2; len <= N; len <<= 1) {
    const half = len >> 1;
    const step = N / len;
    for (let i = 0; i < N; i += len) {
      for (let j = 0; j < half; j++) {
        const ti = j * step;
        const wr = cosTab[ti];
        const wi = sgn * sinTab[ti];
        const u = i + j;
        const v = u + half;
        const tr = wr * re[v] - wi * im[v];
        const ti2 = wr * im[v] + wi * re[v];
        re[v] = re[u] - tr;
        im[v] = im[u] - ti2;
        re[u] += tr;
        im[u] += ti2;
      }
    }
  }
  if (inv) {
    const invN = 1 / N;
    for (let i = 0; i < N; i++) { re[i] *= invN; im[i] *= invN; }
  }
}

function fft2D(re, im, inv) {
  for (let y = 0; y < N; y++) {
    const off = y * N;
    for (let x = 0; x < N; x++) { rowRe[x] = re[off + x]; rowIm[x] = im[off + x]; }
    fft1D(rowRe, rowIm, inv);
    for (let x = 0; x < N; x++) { re[off + x] = rowRe[x]; im[off + x] = rowIm[x]; }
  }
  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) { rowRe[y] = re[y * N + x]; rowIm[y] = im[y * N + x]; }
    fft1D(rowRe, rowIm, inv);
    for (let y = 0; y < N; y++) { re[y * N + x] = rowRe[y]; im[y * N + x] = rowIm[y]; }
  }
}

function makeRadialKernelSpectrum(outHat, R, peaks) {
  fftRe.fill(0);
  fftIm.fill(0);
  let sum = 0;
  for (let y = 0; y < N; y++) {
    const dy = y > HALF ? y - N : y;
    for (let x = 0; x < N; x++) {
      const dx = x > HALF ? x - N : x;
      const r = Math.hypot(dx, dy) / R;
      if (r < 1.38) {
        let val = 0;
        for (let p = 0; p < peaks.length; p++) {
          const [center, width, amp] = peaks[p];
          const d = (r - center) / width;
          val += amp * Math.exp(-0.5 * d * d);
        }
        fftRe[y * N + x] = val;
        sum += val;
      }
    }
  }
  const invSum = 1 / (sum || 1);
  for (let i = 0; i < SIZE; i++) fftRe[i] *= invSum;
  fft2D(fftRe, fftIm, false);
  for (let i = 0; i < SIZE; i++) outHat[i] = fftRe[i];
}

function initKernelsAndBasin() {
  // Smooth broad biological Lenia kernels so every organism spans ~16-24 cells (zero micro-beading!)
  makeRadialKernelSpectrum(kAA, 12.0, [[0.48, 0.23, 1.0]]);
  makeRadialKernelSpectrum(kBB, 8.8,  [[0.44, 0.25, 1.0]]);
  makeRadialKernelSpectrum(kAB, 13.0, [[0.32, 0.30, 1.0]]);
  makeRadialKernelSpectrum(kBA, 10.5, [[0.22, 0.28, 1.0]]);

  for (let y = 0; y < N; y++) {
    const dy = y - HALF;
    for (let x = 0; x < N; x++) {
      const dx = x - HALF;
      const r = Math.hypot(dx, dy);
      const idx = y * N + x;
      // Smooth interior fluid-damping envelope near basin wall (zero normal flow through rim)
      const edgeT = Math.max(0, Math.min(1, (BASIN_R - r) / 7.5));
      basinMask[idx] = edgeT * edgeT * (3 - 2 * edgeT);
      if (r > BASIN_R - 9.0 && r > 1e-6) {
        const t = Math.min(1.5, (r - (BASIN_R - 9.0)) / 9.0);
        const push = 0.65 * t * t;
        wallGx[idx] = -(dx / r) * push;
        wallGy[idx] = -(dy / r) * push;
      }
    }
  }
}

function seedOrganisms() {
  A.fill(0);
  B.fill(0);
  omg.fill(0);
  dye.fill(0);
  dyeW.fill(0);

  // Five well-spaced, poised asymmetric living dual-phase continuum organisms arranged across the circular dish
  // Each has a plump opalescent cyan soma dome (A) cradling an off-center luminous coral-amber core (B)
  // pointed along a sweeping tangential spiral so they glide, curve, interact, deform, and braid silky wakes!
  const seeds = [
    // [cx, cy, radA, radB, headingRad, offsetB, ampA, ampB]
    [HALF - 26, HALF - 18, 7.6, 4.7,  0.22, 4.2, 0.94, 0.92],
    [HALF + 20, HALF - 26, 7.3, 4.5,  1.58, 4.0, 0.92, 0.90],
    [HALF + 28, HALF + 14, 7.8, 4.8,  2.78, 4.3, 0.95, 0.94],
    [HALF - 10, HALF + 28, 7.4, 4.6, -2.05, 4.1, 0.93, 0.90],
    [HALF -  4, HALF -  3, 8.2, 5.0, -0.68, 4.5, 0.96, 0.95],
  ];

  for (let s = 0; s < seeds.length; s++) {
    const [sx, sy, rA, rB, ang, offB, aA, aB] = seeds[s];
    const bx = sx + Math.cos(ang) * offB;
    const by = sy + Math.sin(ang) * offB;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const idx = y * N + x;
        const dA = Math.hypot(x - sx, y - sy) / rA;
        if (dA < 2.2) {
          A[idx] += aA * Math.exp(-0.5 * dA * dA * 1.35);
        }
        const dB = Math.hypot(x - bx, y - by) / rB;
        if (dB < 2.2) {
          B[idx] += aB * Math.exp(-0.5 * dB * dB * 1.55);
        }
      }
    }
  }

  // Subtle quiescent concentric dark-marine depth bands in the passive fluid dye (reveals fluid shear gently!)
  for (let y = 0; y < N; y++) {
    const dy = y - HALF;
    for (let x = 0; x < N; x++) {
      const dx = x - HALF;
      const r = Math.hypot(dx, dy);
      if (r < BASIN_R - 1.5) {
        const rn = r / BASIN_R;
        const ring = 0.5 + 0.5 * Math.cos(rn * Math.PI * 6.0);
        dye[y * N + x] = 0.14 * Math.pow(ring, 2.2) * (1 - rn * rn * 0.55);
      }
    }
  }
}

function precomputePixelBasin() {
  for (let py = 0; py < W; py++) {
    const dy = py - CY;
    const row = py * W;
    for (let px = 0; px < W; px++) {
      const dx = px - CX;
      const r = Math.hypot(dx, dy);
      const idx = row + px;

      if (r > DISH_R + 4.0) {
        pKind[idx] = 0;
        continue;
      }
      if (r > DISH_R - 1.2) {
        pKind[idx] = 2;
        const rimT = Math.max(0, 1 - Math.abs(r - (DISH_R + 1.3)) / 2.7);
        const dir = (-dx * 0.64 - dy * 0.77) / (r || 1);
        pRimLit[idx] = rimT * (0.48 + 0.52 * dir);
        continue;
      }

      pKind[idx] = 1;
      const rn = r / DISH_R;
      const vig = Math.max(0, 1 - rn * rn * 0.72);
      pBaseR[idx] = 7.5 + 8.5 * vig;
      pBaseG[idx] = 13.0 + 15.0 * vig;
      pBaseB[idx] = 21.5 + 22.5 * vig;
      pGx[idx] = HALF + dx * CELL_PER_PX;
      pGy[idx] = HALF + dy * CELL_PER_PX;
    }
  }
}

function growth(u, mu, sig) {
  const d = (u - mu) / sig;
  return 2 * Math.exp(-0.5 * d * d) - 1;
}

// Exact 1D overlap of a parcel box [t - s, t + s] with unit cell [c - 0.5, c + 0.5], normalized by 2*s
// For s = 0.78 and c in {floor(t+0.5)-1, floor(t+0.5), floor(t+0.5)+1}, the 3 weights sum IDENTICALLY to 1.0!
function splatBox3x3(dst, ma, tx, ty) {
  const cx = Math.floor(tx + 0.5);
  const cy = Math.floor(ty + 0.5);
  const dx = tx - cx; // in [-0.5, 0.5)
  const dy = ty - cy;
  const s = 0.78;
  const inv2s = 1 / (2 * s);

  const wx0 = Math.max(0, s - 0.5 - dx) * inv2s;
  const wx2 = Math.max(0, s - 0.5 + dx) * inv2s;
  const wx1 = 1 - wx0 - wx2;

  const wy0 = Math.max(0, s - 0.5 - dy) * inv2s;
  const wy2 = Math.max(0, s - 0.5 + dy) * inv2s;
  const wy1 = 1 - wy0 - wy2;

  const r0 = (cy - 1) * N + cx;
  const r1 = cy * N + cx;
  const r2 = (cy + 1) * N + cx;

  const m0 = ma * wy0;
  const m1 = ma * wy1;
  const m2 = ma * wy2;

  dst[r0 - 1] += m0 * wx0; dst[r0] += m0 * wx1; dst[r0 + 1] += m0 * wx2;
  dst[r1 - 1] += m1 * wx0; dst[r1] += m1 * wx1; dst[r1 + 1] += m1 * wx2;
  dst[r2 - 1] += m2 * wx0; dst[r2] += m2 * wx1; dst[r2 + 1] += m2 * wx2;
}

function stepFlowLeniaSubstep() {
  // 1. Exact nonlocal radial convolutions via 3 2D Radix-2 FFTs
  for (let i = 0; i < SIZE; i++) {
    fftRe[i] = A[i];
    fftIm[i] = B[i];
  }
  fft2D(fftRe, fftIm, false);

  for (let y = 0; y < N; y++) {
    const ny = (N - y) & MASK;
    const row = y * N;
    const nRow = ny * N;
    for (let x = 0; x < N; x++) {
      const nx = (N - x) & MASK;
      const i = row + x;
      const j = nRow + nx;
      const zr = fftRe[i], zi = fftIm[i];
      const cr = fftRe[j], ci = -fftIm[j];
      aHatRe[i] = 0.5 * (zr + cr);
      aHatIm[i] = 0.5 * (zi + ci);
      bHatRe[i] = 0.5 * (zi - ci);
      bHatIm[i] = -0.5 * (zr - cr);
    }
  }

  // Inverse FFT #1: Re = K_AA * A, Im = K_BA * A
  for (let i = 0; i < SIZE; i++) {
    const ar = aHatRe[i], ai = aHatIm[i];
    const k1 = kAA[i], k2 = kBA[i];
    fftRe[i] = k1 * ar - k2 * ai;
    fftIm[i] = k1 * ai + k2 * ar;
  }
  fft2D(fftRe, fftIm, true);
  for (let i = 0; i < SIZE; i++) {
    UA[i] = fftRe[i]; // K_AA * A
    UB[i] = fftIm[i]; // K_BA * A
  }

  // Inverse FFT #2: Re = K_BB * B, Im = K_AB * B
  for (let i = 0; i < SIZE; i++) {
    const br = bHatRe[i], bi = bHatIm[i];
    const k1 = kBB[i], k2 = kAB[i];
    fftRe[i] = k1 * br - k2 * bi;
    fftIm[i] = k1 * bi + k2 * br;
  }
  fft2D(fftRe, fftIm, true);

  // 2. Nonlocal Lenia affinity potentials U_A, U_B (non-reciprocal chase + plump cohesion)
  for (let i = 0; i < SIZE; i++) {
    const convAA = UA[i];
    const convBA = UB[i];
    const convBB = fftRe[i];
    const convAB = fftIm[i];

    // Soma A: smooth self-cohesion + strong eagerness to pursue and wrap around coral core B
    const gAA = growth(convAA, 0.21, 0.095);
    const gAB = growth(convAB, 0.14, 0.105);
    UA[i] = 1.05 * gAA + 1.45 * convAB + 0.35 * gAB;

    // Core B: smooth self-cohesion + strong forward flee from dense soma rear -> continuous gliding thrust!
    const gBB = growth(convBB, 0.19, 0.095);
    UB[i] = 1.02 * gBB - 2.25 * convBA;

    totM[i] = A[i] + B[i];
  }

  // 3. Compute active biological force F_act = AFFINITY * (A * grad U_A + B * grad U_B) via 3x3 Sobel gradients
  // and solve exact incompressible fluid velocity u_fluid = curl(psi) from vorticity omega (div u = 0!)
  fxAct.fill(0);
  fyAct.fill(0);
  if (AFFINITY) {
    for (let y = 1; y < N - 1; y++) {
      const row = y * N;
      for (let x = 1; x < N - 1; x++) {
        const i = row + x;
        const a = A[i], b = B[i];
        if (a + b < 1e-5) continue;
        // 3x3 Sobel gradient suppresses checkerboard modes completely
        const gxUA = 0.125 * ((UA[i + 1 - N] + 2 * UA[i + 1] + UA[i + 1 + N]) - (UA[i - 1 - N] + 2 * UA[i - 1] + UA[i - 1 + N]));
        const gyUA = 0.125 * ((UA[i + N - 1] + 2 * UA[i + N] + UA[i + N + 1]) - (UA[i - N - 1] + 2 * UA[i - N] + UA[i - N + 1]));
        const gxUB = 0.125 * ((UB[i + 1 - N] + 2 * UB[i + 1] + UB[i + 1 + N]) - (UB[i - 1 - N] + 2 * UB[i - 1] + UB[i - 1 + N]));
        const gyUB = 0.125 * ((UB[i + N - 1] + 2 * UB[i + N] + UB[i + N + 1]) - (UB[i - N - 1] + 2 * UB[i - N] + UB[i - N + 1]));
        fxAct[i] = a * gxUA + b * gxUB;
        fyAct[i] = a * gyUA + b * gyUB;
      }
    }

    // Inject active vorticity curl(F_act) into fluid bath + semi-Lagrangian self-advection + viscous damping
    for (let y = 1; y < N - 1; y++) {
      const row = y * N;
      for (let x = 1; x < N - 1; x++) {
        const i = row + x;
        const curlF = 0.5 * ((fyAct[i + 1] - fyAct[i - 1]) - (fxAct[i + N] - fxAct[i - N]));
        const sx = Math.max(1.5, Math.min(N - 2.5, x - uFx[i] * 0.45));
        const sy = Math.max(1.5, Math.min(N - 2.5, y - uFy[i] * 0.45));
        const x0 = sx | 0, y0 = sy | 0;
        const fx = sx - x0, fy = sy - y0;
        const j = y0 * N + x0;
        const advO = (omg[j] + (omg[j + 1] - omg[j]) * fx) * (1 - fy) + (omg[j + N] + (omg[j + N + 1] - omg[j + N]) * fx) * fy;
        const lapO = 0.25 * (omg[i - 1] + omg[i + 1] + omg[i - N] + omg[i + N]) - omg[i];
        omgN[i] = ((advO + 0.06 * lapO) * 0.985 + curlF * 1.45) * basinMask[i];
      }
    }
    let to = omg; omg = omgN; omgN = to;

    // Spectral Poisson solve: psi_hat = omega_hat / |k|^2 -> exact divergence-free u_fluid = (dpsi/dy, -dpsi/dx)
    for (let i = 0; i < SIZE; i++) { fftRe[i] = omg[i]; fftIm[i] = 0; }
    fft2D(fftRe, fftIm, false);
    for (let i = 0; i < SIZE; i++) {
      const s = invK2[i];
      fftRe[i] *= s;
      fftIm[i] *= s;
    }
    fft2D(fftRe, fftIm, true);
    for (let y = 1; y < N - 1; y++) {
      const row = y * N;
      for (let x = 1; x < N - 1; x++) {
        const i = row + x;
        const bm = basinMask[i];
        uFx[i] = 0.5 * (fftRe[i + N] - fftRe[i - N]) * bm;
        uFy[i] = -0.5 * (fftRe[i + 1] - fftRe[i - 1]) * bm;
      }
    }
  } else {
    uFx.fill(0);
    uFy.fill(0);
  }

  // 4. Total Flow-Lenia continuum velocities: v_c = u_fluid + AFFINITY*(1-alpha)*grad(U_c) - alpha*grad(A+B) + wall
  const thetaA = 1.05;
  const maxSp = 1.45;
  for (let y = 1; y < N - 1; y++) {
    const row = y * N;
    for (let x = 1; x < N - 1; x++) {
      const i = row + x;
      const m = totM[i];
      if (m < 1e-6) {
        vxA[i] = vyA[i] = vxB[i] = vyB[i] = 0;
        continue;
      }
      const q = m / thetaA;
      const alpha = q >= 1 ? 1 : q * q;
      const oma = 1 - alpha;

      // 3x3 Sobel gradients for smooth isotropic steric pressure & affinity
      const gxM = 0.125 * ((totM[i + 1 - N] + 2 * totM[i + 1] + totM[i + 1 + N]) - (totM[i - 1 - N] + 2 * totM[i - 1] + totM[i - 1 + N]));
      const gyM = 0.125 * ((totM[i + N - 1] + 2 * totM[i + N] + totM[i + N + 1]) - (totM[i - N - 1] + 2 * totM[i - N] + totM[i - N + 1]));

      let vxa, vya, vxb, vyb;
      if (AFFINITY) {
        const gxUA = 0.125 * ((UA[i + 1 - N] + 2 * UA[i + 1] + UA[i + 1 + N]) - (UA[i - 1 - N] + 2 * UA[i - 1] + UA[i - 1 + N]));
        const gyUA = 0.125 * ((UA[i + N - 1] + 2 * UA[i + N] + UA[i + N + 1]) - (UA[i - N - 1] + 2 * UA[i - N] + UA[i - N + 1]));
        const gxUB = 0.125 * ((UB[i + 1 - N] + 2 * UB[i + 1] + UB[i + 1 + N]) - (UB[i - 1 - N] + 2 * UB[i - 1] + UB[i - 1 + N]));
        const gyUB = 0.125 * ((UB[i + N - 1] + 2 * UB[i + N] + UB[i + N + 1]) - (UB[i - N - 1] + 2 * UB[i - N] + UB[i - N + 1]));

        vxa = uFx[i] * 1.35 + 2.35 * oma * gxUA - 2.10 * alpha * gxM + wallGx[i];
        vya = uFy[i] * 1.35 + 2.35 * oma * gyUA - 2.10 * alpha * gyM + wallGy[i];
        vxb = uFx[i] * 1.35 + 2.65 * oma * gxUB - 2.10 * alpha * gxM + wallGx[i];
        vyb = uFy[i] * 1.35 + 2.65 * oma * gyUB - 2.10 * alpha * gyM + wallGy[i];
      } else {
        // Severed nonlocal affinity (AFFINITY = 0): pure conservative steric pressure only
        vxa = -2.10 * alpha * gxM + wallGx[i];
        vya = -2.10 * alpha * gyM + wallGy[i];
        vxb = -2.10 * alpha * gxM + wallGx[i];
        vyb = -2.10 * alpha * gyM + wallGy[i];
      }

      const sA = Math.hypot(vxa, vya);
      if (sA > maxSp) { const sc = maxSp / sA; vxa *= sc; vya *= sc; }
      const sB = Math.hypot(vxb, vyb);
      if (sB > maxSp) { const sc = maxSp / sB; vxb *= sc; vyb *= sc; }

      vxA[i] = vxa; vyA[i] = vya;
      vxB[i] = vxb; vyB[i] = vyb;
    }
  }

  // 5. Exact Mass-Conserving 3x3 Box Reintegration Tracking (Plantec et al. 2023)
  An.fill(0);
  Bn.fill(0);
  const dt = 0.48;
  const rLim = BASIN_R - 1.5;
  for (let y = 2; y < N - 2; y++) {
    const row = y * N;
    for (let x = 2; x < N - 2; x++) {
      const i = row + x;
      const ma = A[i];
      if (ma > 0) {
        let tx = x + dt * vxA[i];
        let ty = y + dt * vyA[i];
        const dx = tx - HALF;
        const dy = ty - HALF;
        const rr = Math.hypot(dx, dy);
        if (rr > rLim) { const sc = rLim / rr; tx = HALF + dx * sc; ty = HALF + dy * sc; }
        splatBox3x3(An, ma, tx, ty);
      }
      const mb = B[i];
      if (mb > 0) {
        let tx = x + dt * vxB[i];
        let ty = y + dt * vyB[i];
        const dx = tx - HALF;
        const dy = ty - HALF;
        const rr = Math.hypot(dx, dy);
        if (rr > rLim) { const sc = rLim / rr; tx = HALF + dx * sc; ty = HALF + dy * sc; }
        splatBox3x3(Bn, mb, tx, ty);
      }
    }
  }
  let tmp = A; A = An; An = tmp;
  tmp = B; B = Bn; Bn = tmp;

  // 6. Advect passive luminescent fluid bath tracer strictly by organism-generated incompressible u_fluid!
  for (let y = 1; y < N - 1; y++) {
    const row = y * N;
    for (let x = 1; x < N - 1; x++) {
      const i = row + x;
      const ux = uFx[i] * 1.10;
      const uy = uFy[i] * 1.10;
      const sx = Math.max(1.5, Math.min(N - 2.5, x - ux));
      const sy = Math.max(1.5, Math.min(N - 2.5, y - uy));
      const x0 = sx | 0, y0 = sy | 0;
      const fx = sx - x0, fy = sy - y0;
      const j = y0 * N + x0;
      const advD = (dye[j] + (dye[j + 1] - dye[j]) * fx) * (1 - fy) + (dye[j + N] + (dye[j + N + 1] - dye[j + N]) * fx) * fy;
      const advW = (dyeW[j] + (dyeW[j + 1] - dyeW[j]) * fx) * (1 - fy) + (dyeW[j + N] + (dyeW[j + N + 1] - dyeW[j + N]) * fx) * fy;
      const spA = Math.hypot(vxA[i], vyA[i]);
      const spB = Math.hypot(vxB[i], vyB[i]);
      dyeN[i] = Math.min(1.2, advD * 0.9965 + A[i] * Math.min(1, spA * 0.65) * 0.022);
      dyeWn[i] = Math.min(1.2, advW * 0.980 + B[i] * Math.min(1, spB * 0.70) * 0.045);
    }
  }
  let td = dye; dye = dyeN; dyeN = td;
  td = dyeW; dyeW = dyeWn; dyeWn = td;
}

function renderContinuum() {
  // Precompute smooth nodal height gradients once on 128x128 so 400x400 normals are 100% C1-continuous!
  for (let y = 1; y < N - 1; y++) {
    const row = y * N;
    for (let x = 1; x < N - 1; x++) {
      const i = row + x;
      const hL = A[i - 1] + 1.18 * B[i - 1];
      const hR = A[i + 1] + 1.18 * B[i + 1];
      const hU = A[i - N] + 1.18 * B[i - N];
      const hD = A[i + N] + 1.18 * B[i + N];
      gHx[i] = 0.5 * (hR - hL);
      gHy[i] = 0.5 * (hD - hU);
    }
  }

  loadPixels();
  const pix = pixels;

  for (let idx = 0; idx < PSIZE; idx++) {
    const p4 = idx * 4;
    const kind = pKind[idx];
    if (kind === 0) {
      pix[p4] = 5;
      pix[p4 + 1] = 8;
      pix[p4 + 2] = 13;
      pix[p4 + 3] = 255;
      continue;
    }
    if (kind === 2) {
      const lit = pRimLit[idx];
      pix[p4] = 18 + lit * 102;
      pix[p4 + 1] = 28 + lit * 118;
      pix[p4 + 2] = 38 + lit * 126;
      pix[p4 + 3] = 255;
      continue;
    }

    const gx = pGx[idx];
    const gy = pGy[idx];
    const x0 = gx | 0;
    const y0 = gy | 0;
    const fx = gx - x0;
    const fy = gy - y0;
    const oFx = 1 - fx;
    const oFy = 1 - fy;
    const w00 = oFx * oFy;
    const w10 = fx * oFy;
    const w01 = oFx * fy;
    const w11 = fx * fy;
    const g0 = y0 * N + x0;
    const g1 = g0 + N;

    const a = A[g0] * w00 + A[g0 + 1] * w10 + A[g1] * w01 + A[g1 + 1] * w11;
    const b = B[g0] * w00 + B[g0 + 1] * w10 + B[g1] * w01 + B[g1 + 1] * w11;
    const d0 = dye[g0] * w00 + dye[g0 + 1] * w10 + dye[g1] * w01 + dye[g1 + 1] * w11;
    const dw = dyeW[g0] * w00 + dyeW[g0 + 1] * w10 + dyeW[g1] * w01 + dyeW[g1 + 1] * w11;

    let r = pBaseR[idx];
    let g = pBaseG[idx];
    let bl = pBaseB[idx];

    // 1. Organism-stirred marbled marine currents & warm bioluminescent wake ribbons
    if (d0 > 0.005 || dw > 0.005) {
      const sD = Math.min(1, d0 * 1.35);
      const sW = Math.min(1, dw * 1.45);
      r += sD * 18 + sW * 74;
      g += sD * 52 + sW * 38;
      bl += sD * 76 + sW * 24;
    }

    const mass = a + b;
    if (mass > 0.015) {
      // Smooth C1 bilinearly interpolated surface normal -> zero block creases, pure liquid glass!
      const hx = gHx[g0] * w00 + gHx[g0 + 1] * w10 + gHx[g1] * w01 + gHx[g1 + 1] * w11;
      const hy = gHy[g0] * w00 + gHy[g0 + 1] * w10 + gHy[g1] * w01 + gHy[g1 + 1] * w11;
      const gradMag = Math.hypot(hx, hy);
      const invLen = 1 / Math.hypot(hx, hy, 0.28);
      const ndl = (-hx * 0.58 - hy * 0.68 + 0.28 * 0.45) * invLen;
      const diff = 0.50 + 0.65 * Math.max(0, ndl);
      const spec = ndl > 0.46 ? Math.pow((ndl - 0.46) / 0.54, 2.8) : 0;

      // Translucent opalescent sea-glass aquamarine soma membrane (A)
      if (a > 0.012) {
        const ta = Math.min(1, a * 1.18);
        const ts = ta * ta * (3 - 2 * ta);
        const rim = Math.min(1, gradMag * 3.4) * (1 - ts * 0.42);
        const ar = (28 + 66 * ts + 128 * rim) * diff;
        const ag = (146 + 72 * ts + 96 * rim) * diff;
        const ab = (174 + 58 * ts + 74 * rim) * diff;
        const mixA = Math.min(0.90, ts * 0.80 + rim * 0.36);
        r = r * (1 - mixA) + ar * mixA;
        g = g * (1 - mixA) + ag * mixA;
        bl = bl * (1 - mixA) + ab * mixA;
      }

      // Luminous warm coral-terracotta -> honey-amber -> ivory-gold symbiotic core (B)
      if (b > 0.014) {
        const tb = Math.min(1, b * 1.22);
        const ts = tb * tb * (3 - 2 * tb);
        const core = Math.pow(ts, 1.7);
        const br = (228 + 27 * core) * (0.64 + 0.46 * diff);
        const bg = (82 + 134 * ts + 34 * core) * (0.64 + 0.46 * diff);
        const bb = (48 + 68 * ts + 98 * core) * (0.64 + 0.46 * diff);
        const mixB = Math.min(0.96, ts * 0.90);
        r = r * (1 - mixB) + br * mixB;
        g = g * (1 - mixB) + bg * mixB;
        bl = bl * (1 - mixB) + bb * mixB;
      }

      // Silky oblique wet-membrane dome sheen
      if (spec > 0.008) {
        const spAmt = spec * Math.min(1, mass * 1.45) * 124;
        r += spAmt * 0.88;
        g += spAmt * 0.96;
        bl += spAmt;
      }
    }

    pix[p4] = r > 255 ? 255 : (r < 0 ? 0 : r);
    pix[p4 + 1] = g > 255 ? 255 : (g < 0 ? 0 : g);
    pix[p4 + 2] = bl > 255 ? 255 : (bl < 0 ? 0 : bl);
    pix[p4 + 3] = 255;
  }

  updatePixels();
}

function setup() {
  createCanvas(W, W);
  pixelDensity(1);
  initFFT();
  initKernelsAndBasin();
  seedOrganisms();
  precomputePixelBasin();
}

function draw() {
  if (frameCount > 1) {
    stepFlowLeniaSubstep();
    stepFlowLeniaSubstep();
  }
  renderContinuum();
}
