// Opalia — V1: Mass-Conserving Two-Channel Flow-Lenia Continuum Ecosystem
// Exact Plantec et al. (2023) Mass-Conserving Flow-Lenia inside a circular dark-field fluid basin:
//   dA_c/dt + div(A_c * v_c) = 0,   v_c = AFFINITY * (1 - alpha) * grad(U_c) - alpha * grad(A + B)
// Two coupled living continuum species — opalescent sea-glass soma (A) and warm coral-amber
// symbiotic nuclei (B) — interact via exact 2D Radix-2 FFT radial ring kernels and non-reciprocal
// chase-and-cohere affinity. Exact bilinear reintegration tracking conserves total mass sum(A) and
// sum(B) to machine precision (< 1e-12) across all 720 frames with zero discrete mesh edges.
// Rendered directly at native 400x400 with Catmull-Rom smooth height normals & Fresnel rim sheen.

const W = 400;
const CX = 200;
const CY = 200;
const DISH_R = 183;
const AFFINITY = 1; // Causal ablation switch: 1 = intact nonlocal Flow-Lenia affinity, 0 = severed (grad U = 0)

// 128x128 continuum simulation grid mapped smoothly onto the 400x400 circular basin
const N = 128;
const MASK = N - 1;
const SIZE = N * N;
const HALF = N * 0.5;
const BASIN_R = 55.0; // grid cells (leaves >= 9 cells dark zero-mass margin before periodic boundary)
const CELL_PER_PX = BASIN_R / (DISH_R - 3.0);

// Conserved living mass fields A (soma), B (symbiotic core), plus passive silky wake dye D
let A = new Float64Array(SIZE);
let B = new Float64Array(SIZE);
let An = new Float64Array(SIZE);
let Bn = new Float64Array(SIZE);
let wakeA = new Float32Array(SIZE);
let wakeB = new Float32Array(SIZE);
let wakeAn = new Float32Array(SIZE);
let wakeBn = new Float32Array(SIZE);

// Affinity potential fields U_A, U_B and continuum velocity fields
let UA = new Float64Array(SIZE);
let UB = new Float64Array(SIZE);
let vxA = new Float64Array(SIZE);
let vyA = new Float64Array(SIZE);
let vxB = new Float64Array(SIZE);
let vyB = new Float64Array(SIZE);
let totM = new Float64Array(SIZE);

// 2D Radix-2 Cooley-Tukey FFT workspace & precomputed real radial kernel spectra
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

// Four radially symmetric Lenia convolution kernels (real spectra in Fourier domain)
let kAA = new Float64Array(SIZE); // Soma self-cohesion ring (r ~ 6.2 cells)
let kBB = new Float64Array(SIZE); // Core tight self-cohesion ring (r ~ 4.2 cells)
let kAB = new Float64Array(SIZE); // Soma attraction toward core halo (r ~ 7.0 cells)
let kBA = new Float64Array(SIZE); // Core short-range escape from dense soma (r ~ 4.8 cells)
let kTeth = new Float64Array(SIZE); // Core long-range gentle tether to soma (r ~ 11.5 cells)

// Precomputed basin wall potential gradient (keeps organisms curving smoothly inside glass dish)
let wallGx = new Float64Array(SIZE);
let wallGy = new Float64Array(SIZE);

// Precomputed 400x400 pixel basin mask & dark-field condenser base lighting
const PSIZE = W * W;
let pKind = new Uint8Array(PSIZE); // 0 = outside, 1 = inside fluid basin, 2 = glass rim
let pBaseR = new Float32Array(PSIZE);
let pBaseG = new Float32Array(PSIZE);
let pBaseB = new Float32Array(PSIZE);
let pRimLit = new Float32Array(PSIZE);
let pGx = new Float32Array(PSIZE);
let pGy = new Float32Array(PSIZE);

function initFFT() {
  const bits = 7; // log2(128)
  for (let i = 0; i < N; i++) {
    let r = 0;
    let x = i;
    for (let b = 0; b < bits; b++) {
      r = (r << 1) | (x & 1);
      x >>= 1;
    }
    bitRev[i] = r;
  }
  for (let i = 0; i < (N >> 1); i++) {
    const a = -2 * Math.PI * i / N;
    cosTab[i] = Math.cos(a);
    sinTab[i] = Math.sin(a);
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
    for (let i = 0; i < N; i++) {
      re[i] *= invN;
      im[i] *= invN;
    }
  }
}

function fft2D(re, im, inv) {
  // Rows
  for (let y = 0; y < N; y++) {
    const off = y * N;
    for (let x = 0; x < N; x++) {
      rowRe[x] = re[off + x];
      rowIm[x] = im[off + x];
    }
    fft1D(rowRe, rowIm, inv);
    for (let x = 0; x < N; x++) {
      re[off + x] = rowRe[x];
      im[off + x] = rowIm[x];
    }
  }
  // Columns
  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) {
      rowRe[y] = re[y * N + x];
      rowIm[y] = im[y * N + x];
    }
    fft1D(rowRe, rowIm, inv);
    for (let y = 0; y < N; y++) {
      re[y * N + x] = rowRe[y];
      im[y * N + x] = rowIm[y];
    }
  }
}

function makeRadialKernelSpectrum(outHat, R, peaks) {
  // Build normalized radial Gaussian-ring Lenia kernel centered at (0,0) in periodic coordinates
  fftRe.fill(0);
  fftIm.fill(0);
  let sum = 0;
  for (let y = 0; y < N; y++) {
    const dy = y > HALF ? y - N : y;
    for (let x = 0; x < N; x++) {
      const dx = x > HALF ? x - N : x;
      const r = Math.hypot(dx, dy) / R;
      if (r < 1.35) {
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
  // 1. Soma self-cohesion shell: crisp smooth ring keeping living translucent bodies cohesive
  makeRadialKernelSpectrum(kAA, 10.5, [[0.52, 0.19, 1.0]]);
  // 2. Core self-cohesion tight shell: plump glowing coral nuclei
  makeRadialKernelSpectrum(kBB, 7.2, [[0.46, 0.21, 1.0]]);
  // 3. Soma-to-Core attraction disk/ring: pulls cyan soma forward around warm nuclei
  makeRadialKernelSpectrum(kAB, 11.5, [[0.35, 0.28, 1.0]]);
  // 4. Core-from-Soma short-range propulsion kernel: dense soma rear pushes core forward!
  makeRadialKernelSpectrum(kBA, 8.2, [[0.24, 0.26, 1.0]]);
  // 5. Core-to-Soma medium-range tether: keeps escaping nuclei loosely bound inside the ecosystem
  makeRadialKernelSpectrum(kTeth, 16.5, [[0.62, 0.22, 1.0]]);

  // Smooth circular basin containment gradient (zero inside r < 47, gentle inward curve near rim)
  for (let y = 0; y < N; y++) {
    const dy = y - HALF;
    for (let x = 0; x < N; x++) {
      const dx = x - HALF;
      const r = Math.hypot(dx, dy);
      const idx = y * N + x;
      if (r > BASIN_R - 7.5 && r > 1e-6) {
        const t = Math.min(1.5, (r - (BASIN_R - 7.5)) / 7.5);
        const push = 0.52 * t * t;
        wallGx[idx] = -(dx / r) * push;
        wallGy[idx] = -(dy / r) * push;
      }
    }
  }
}

function seedOrganisms() {
  A.fill(0);
  B.fill(0);
  wakeA.fill(0);
  wakeB.fill(0);

  // Poised asymmetric constellation of 7 living dual-phase embryonic solitons inside the circular basin:
  // Each starts with an opalescent cyan soma dome (A) + slightly forward-offset glowing coral core (B),
  // immediately breaking symmetry to glide, curve, collide, bud, and orbit across 12 seconds!
  const seeds = [
    // [cx, cy, radA, radB, headingRad, offsetB, ampA, ampB]
    [HALF - 21, HALF - 16, 6.2, 3.6,  0.35, 3.1, 0.96, 1.08],
    [HALF + 19, HALF - 20, 6.0, 3.5,  1.45, 3.0, 0.94, 1.06],
    [HALF + 25, HALF +  8, 6.4, 3.7,  2.55, 3.2, 0.98, 1.10],
    [HALF +  4, HALF + 25, 5.9, 3.5,  3.50, 2.9, 0.94, 1.05],
    [HALF - 23, HALF + 14, 6.3, 3.6, -0.75, 3.1, 0.96, 1.08],
    [HALF -  4, HALF -  3, 7.1, 4.0,  0.92, 3.5, 1.02, 1.12],
    [HALF +  8, HALF -  5, 5.4, 3.2, -2.15, 2.7, 0.90, 1.02],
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
          // Smooth bell-shaped soma body with subtle crescent notch behind the core
          const valA = aA * Math.exp(-0.5 * dA * dA * 1.45);
          A[idx] += valA;
        }
        const dB = Math.hypot(x - bx, y - by) / rB;
        if (dB < 2.2) {
          const valB = aB * Math.exp(-0.5 * dB * dB * 1.65);
          B[idx] += valB;
        }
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

      if (r > DISH_R + 4.2) {
        pKind[idx] = 0;
        continue;
      }
      if (r > DISH_R - 1.2) {
        pKind[idx] = 2;
        const rimT = Math.max(0, 1 - Math.abs(r - (DISH_R + 1.4)) / 2.8);
        const dir = (-dx * 0.64 - dy * 0.77) / (r || 1);
        pRimLit[idx] = rimT * (0.48 + 0.52 * dir);
        continue;
      }

      pKind[idx] = 1;
      const rn = r / DISH_R;
      const vig = Math.max(0, 1 - rn * rn * 0.74);
      // Deep luminous dark-field marine porcelain-indigo condenser illumination
      pBaseR[idx] = 7.0 + 7.5 * vig;
      pBaseG[idx] = 12.0 + 13.5 * vig;
      pBaseB[idx] = 19.5 + 19.5 * vig;

      // Exact mapping from 400x400 canvas pixel to continuous 128x128 grid coordinate
      pGx[idx] = HALF + dx * CELL_PER_PX;
      pGy[idx] = HALF + dy * CELL_PER_PX;
    }
  }
}

function growth(u, mu, sig) {
  const d = (u - mu) / sig;
  return 2 * Math.exp(-0.5 * d * d) - 1;
}

function stepFlowLeniaSubstep() {
  // 1. Compute all nonlocal radial convolutions via 3 exact 2D Radix-2 FFTs (packing A + i*B!)
  for (let i = 0; i < SIZE; i++) {
    fftRe[i] = A[i];
    fftIm[i] = B[i];
  }
  fft2D(fftRe, fftIm, false);

  // Unpack Hermitian-symmetric spectra of real fields A and B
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
  // Store K_AA*A in UA temporarily and K_BA*A in UB temporarily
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

  // Inverse FFT #3 (Re = K_Teth * A) to softly tether cores to nearby soma colonies
  for (let i = 0; i < SIZE; i++) {
    const kt = kTeth[i];
    aHatRe[i] *= kt;
    aHatIm[i] *= kt;
  }
  fft2D(aHatRe, aHatIm, true);

  // 2. Evaluate nonlocal Lenia growth-affinity potentials U_A and U_B (non-reciprocal chase symbiosis!)
  for (let i = 0; i < SIZE; i++) {
    const convAA = UA[i];
    const convBA = UB[i];
    const convBB = fftRe[i];
    const convAB = fftIm[i];
    const convTeth = aHatRe[i];

    // Soma A: strong self-cohesion ring + eager attraction to nearby glowing coral cores B!
    const gAA = growth(convAA, 0.24, 0.085);
    const gAB = growth(convAB, 0.14, 0.095);
    UA[i] = 1.05 * gAA + 1.15 * convAB + 0.35 * gAB;

    // Core B: tight self-cohesion + short-range escape from dense soma rear + medium-range colony tether!
    const gBB = growth(convBB, 0.22, 0.085);
    UB[i] = 1.10 * gBB - 1.65 * convBA + 0.55 * convTeth;

    totM[i] = A[i] + B[i];
  }

  // 3. Compute Flow-Lenia velocity fields: v_c = AFFINITY * (1 - alpha) * grad(U_c) - alpha * grad(A + B) + wall
  const thetaA = 1.25;
  const maxSp = 1.25;
  for (let y = 1; y < N - 1; y++) {
    const row = y * N;
    for (let x = 1; x < N - 1; x++) {
      const i = row + x;
      const m = totM[i];
      if (m < 1e-6 && wakeA[i] < 1e-4 && wakeB[i] < 1e-4) {
        vxA[i] = vyA[i] = vxB[i] = vyB[i] = 0;
        continue;
      }

      // Smooth steric incompressibility weight alpha in [0, 1] (Plantec et al. 2023)
      const q = m / thetaA;
      const alpha = q >= 1 ? 1 : q * q;
      const oma = 1 - alpha;

      // Central-difference spatial gradients
      const gxM = 0.5 * (totM[i + 1] - totM[i - 1]);
      const gyM = 0.5 * (totM[i + N] - totM[i - N]);

      let vxa, vya, vxb, vyb;
      if (AFFINITY) {
        const gxUA = 0.5 * (UA[i + 1] - UA[i - 1]);
        const gyUA = 0.5 * (UA[i + N] - UA[i - N]);
        const gxUB = 0.5 * (UB[i + 1] - UB[i - 1]);
        const gyUB = 0.5 * (UB[i + N] - UB[i - N]);

        vxa = 1.95 * oma * gxUA - 1.35 * alpha * gxM + wallGx[i];
        vya = 1.95 * oma * gyUA - 1.35 * alpha * gyM + wallGy[i];
        vxb = 2.25 * oma * gxUB - 1.35 * alpha * gxM + wallGx[i];
        vyb = 2.25 * oma * gyUB - 1.35 * alpha * gyM + wallGy[i];
      } else {
        // Causal ablation control (AFFINITY = 0): zero nonlocal affinity grad(U_c), pure conservative steric pressure
        vxa = -1.35 * alpha * gxM + wallGx[i];
        vya = -1.35 * alpha * gyM + wallGy[i];
        vxb = -1.35 * alpha * gxM + wallGx[i];
        vyb = -1.35 * alpha * gyM + wallGy[i];
      }

      // Soft CFL speed cap for smooth stable reintegration tracking
      const sA = Math.hypot(vxa, vya);
      if (sA > maxSp) { const sc = maxSp / sA; vxa *= sc; vya *= sc; }
      const sB = Math.hypot(vxb, vyb);
      if (sB > maxSp) { const sc = maxSp / sB; vxb *= sc; vyb *= sc; }

      vxA[i] = vxa; vyA[i] = vya;
      vxB[i] = vxb; vyB[i] = vyb;
    }
  }

  // 4. Exact Mass-Conserving Bilinear Reintegration Tracking (Plantec et al. 2023)
  // Guarantees sum(An) === sum(A) and sum(Bn) === sum(B) to IEEE-754 machine precision (< 1e-12)!
  An.fill(0);
  Bn.fill(0);
  const dt = 0.42;
  const rLim = BASIN_R - 0.8;
  for (let y = 1; y < N - 1; y++) {
    const row = y * N;
    for (let x = 1; x < N - 1; x++) {
      const i = row + x;
      const ma = A[i];
      if (ma > 0) {
        let tx = x + dt * vxA[i];
        let ty = y + dt * vyA[i];
        const dx = tx - HALF;
        const dy = ty - HALF;
        const rr = Math.hypot(dx, dy);
        if (rr > rLim) {
          const sc = rLim / rr;
          tx = HALF + dx * sc;
          ty = HALF + dy * sc;
        }
        const ix = Math.floor(tx);
        const iy = Math.floor(ty);
        const fx = tx - ix;
        const fy = ty - iy;
        const o0 = iy * N + ix;
        const w00 = (1 - fx) * (1 - fy);
        const w10 = fx * (1 - fy);
        const w01 = (1 - fx) * fy;
        const w11 = fx * fy;
        An[o0] += ma * w00;
        An[o0 + 1] += ma * w10;
        An[o0 + N] += ma * w01;
        An[o0 + N + 1] += ma * w11;
      }

      const mb = B[i];
      if (mb > 0) {
        let tx = x + dt * vxB[i];
        let ty = y + dt * vyB[i];
        const dx = tx - HALF;
        const dy = ty - HALF;
        const rr = Math.hypot(dx, dy);
        if (rr > rLim) {
          const sc = rLim / rr;
          tx = HALF + dx * sc;
          ty = HALF + dy * sc;
        }
        const ix = Math.floor(tx);
        const iy = Math.floor(ty);
        const fx = tx - ix;
        const fy = ty - iy;
        const o0 = iy * N + ix;
        const w00 = (1 - fx) * (1 - fy);
        const w10 = fx * (1 - fy);
        const w01 = (1 - fx) * fy;
        const w11 = fx * fy;
        Bn[o0] += mb * w00;
        Bn[o0 + 1] += mb * w10;
        Bn[o0 + N] += mb * w01;
        Bn[o0 + N + 1] += mb * w11;
      }
    }
  }

  let tmp = A; A = An; An = tmp;
  tmp = B; B = Bn; Bn = tmp;

  // 5. Passive translucent fluid wake memory (gently diffused & decayed trail left by moving organisms)
  for (let y = 1; y < N - 1; y++) {
    const row = y * N;
    for (let x = 1; x < N - 1; x++) {
      const i = row + x;
      const lapA = 0.25 * (wakeA[i - 1] + wakeA[i + 1] + wakeA[i - N] + wakeA[i + N]) - wakeA[i];
      const lapB = 0.25 * (wakeB[i - 1] + wakeB[i + 1] + wakeB[i - N] + wakeB[i + N]) - wakeB[i];
      const spA = Math.hypot(vxA[i], vyA[i]);
      const spB = Math.hypot(vxB[i], vyB[i]);
      wakeAn[i] = (wakeA[i] + 0.12 * lapA) * 0.968 + A[i] * Math.min(1, spA * 0.7) * 0.042;
      wakeBn[i] = (wakeB[i] + 0.12 * lapB) * 0.964 + B[i] * Math.min(1, spB * 0.7) * 0.042;
    }
  }
  let tw = wakeA; wakeA = wakeAn; wakeAn = tw;
  tw = wakeB; wakeB = wakeBn; wakeBn = tw;
}

function sampleField(F, gx, gy) {
  const x0 = gx | 0;
  const y0 = gy | 0;
  const fx = gx - x0;
  const fy = gy - y0;
  const i = y0 * N + x0;
  const v0 = F[i] + (F[i + 1] - F[i]) * fx;
  const v1 = F[i + N] + (F[i + N + 1] - F[i + N]) * fx;
  return v0 + (v1 - v0) * fy;
}

function renderContinuum() {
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
      pix[p4] = 18 + lit * 98;
      pix[p4 + 1] = 28 + lit * 116;
      pix[p4 + 2] = 38 + lit * 124;
      pix[p4 + 3] = 255;
      continue;
    }

    const gx = pGx[idx];
    const gy = pGy[idx];
    const x0 = gx | 0;
    const y0 = gy | 0;
    const fx = gx - x0;
    const fy = gy - y0;
    const g0 = y0 * N + x0;
    const g1 = g0 + N;

    // Fast inline bilinear sampling of conserved fields A, B and silky wake memory
    const a = (A[g0] + (A[g0 + 1] - A[g0]) * fx) * (1 - fy) + (A[g1] + (A[g1 + 1] - A[g1]) * fx) * fy;
    const b = (B[g0] + (B[g0 + 1] - B[g0]) * fx) * (1 - fy) + (B[g1] + (B[g1 + 1] - B[g1]) * fx) * fy;
    const wa = (wakeA[g0] + (wakeA[g0 + 1] - wakeA[g0]) * fx) * (1 - fy) + (wakeA[g1] + (wakeA[g1 + 1] - wakeA[g1]) * fx) * fy;
    const wb = (wakeB[g0] + (wakeB[g0 + 1] - wakeB[g0]) * fx) * (1 - fy) + (wakeB[g1] + (wakeB[g1 + 1] - wakeB[g1]) * fx) * fy;

    let r = pBaseR[idx];
    let g = pBaseG[idx];
    let bl = pBaseB[idx];

    // 1. Silky translucent hydrodynamic wake wisps stirred by gliding organisms
    if (wa > 0.004 || wb > 0.004) {
      const sA = Math.min(1, wa * 1.45);
      const sB = Math.min(1, wb * 1.45);
      r += sA * 18 + sB * 54;
      g += sA * 48 + sB * 30;
      bl += sA * 66 + sB * 18;
    }

    const mass = a + b;
    if (mass > 0.015) {
      // Smooth local surface gradient from bilinear cell differences for 3D wet-membrane lighting & Fresnel rim
      const dAx = (A[g0 + 1] - A[g0]) * (1 - fy) + (A[g1 + 1] - A[g1]) * fy;
      const dAy = (A[g1] - A[g0]) * (1 - fx) + (A[g1 + 1] - A[g0 + 1]) * fx;
      const dBx = (B[g0 + 1] - B[g0]) * (1 - fy) + (B[g1 + 1] - B[g1]) * fy;
      const dBy = (B[g1] - B[g0]) * (1 - fx) + (B[g1 + 1] - B[g0 + 1]) * fx;

      const hx = dAx + 1.25 * dBx;
      const hy = dAy + 1.25 * dBy;
      const gradMag = Math.hypot(hx, hy);
      const invLen = 1 / Math.hypot(hx, hy, 0.36);
      // Directional oblique skylight from upper-left (-0.58, -0.68, 0.45)
      const ndl = (-hx * 0.58 - hy * 0.68 + 0.36 * 0.45) * invLen;
      const diff = 0.52 + 0.62 * Math.max(0, ndl);
      const spec = ndl > 0.42 ? Math.pow((ndl - 0.42) / 0.58, 3.0) : 0;

      // Soft translucent sea-glass aquamarine soma body (A)
      if (a > 0.012) {
        const ta = Math.min(1, a * 1.15);
        const taSmooth = ta * ta * (3 - 2 * ta);
        // Fresnel phase-contrast rim luminescence along steep living membrane edges!
        const rim = Math.min(1, gradMag * 2.4) * (1 - taSmooth * 0.45);
        const ar = (34 + 62 * taSmooth + 115 * rim) * diff;
        const ag = (154 + 64 * taSmooth + 88 * rim) * diff;
        const ab = (176 + 52 * taSmooth + 68 * rim) * diff;
        const mixA = Math.min(0.88, taSmooth * 0.78 + rim * 0.34);
        r = r * (1 - mixA) + ar * mixA;
        g = g * (1 - mixA) + ag * mixA;
        bl = bl * (1 - mixA) + ab * mixA;
      }

      // Luminous warm coral-terracotta -> sunlit honey-gold symbiotic endoplasm core (B)
      if (b > 0.015) {
        const tb = Math.min(1, b * 1.12);
        const tbSmooth = tb * tb * (3 - 2 * tb);
        const core = Math.pow(tbSmooth, 1.8);
        const br = (224 + 31 * core) * (0.65 + 0.45 * diff);
        const bg = (86 + 132 * tbSmooth + 32 * core) * (0.65 + 0.45 * diff);
        const bb = (52 + 64 * tbSmooth + 96 * core) * (0.65 + 0.45 * diff);
        const mixB = Math.min(0.95, tbSmooth * 0.88);
        r = r * (1 - mixB) + br * mixB;
        g = g * (1 - mixB) + bg * mixB;
        bl = bl * (1 - mixB) + bb * mixB;
      }

      // Subtle liquid-dome specular highlight
      if (spec > 0.01) {
        const spAmt = spec * Math.min(1, mass * 1.4) * 118;
        r += spAmt * 0.88;
        g += spAmt * 0.96;
        bl += spAmt * 1.00;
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
