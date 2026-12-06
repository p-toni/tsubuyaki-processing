// Candidate C — Veliger: Mass-Conserving Flow-Lenia Morphogenetic Solitons + 3D Wet-Membrane Shading
// Separable ring affinity kernel + curl-augmented gradient transport + exact mass conservation
const W = 400, HALF = 200, R = 182, N = 104, NN = N * N, H = W / (N - 1);
const COUPLING = 1;

let A, A1, K, B1, B2, mask, img;
const f32 = () => new Float32Array(NN);
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

function blurSep(src, dst, tmp, rad) {
  const w = 2 * rad + 1;
  for (let j = 0; j < N; j++) {
    let sum = 0;
    const row = j * N;
    for (let k = -rad; k <= rad; k++) sum += src[row + clamp(k, 0, N - 1)];
    for (let i = 0; i < N; i++) {
      tmp[row + i] = sum / w;
      sum += src[row + clamp(i + rad + 1, 0, N - 1)] - src[row + clamp(i - rad, 0, N - 1)];
    }
  }
  for (let i = 0; i < N; i++) {
    let sum = 0;
    for (let k = -rad; k <= rad; k++) sum += tmp[clamp(k, 0, N - 1) * N + i];
    for (let j = 0; j < N; j++) {
      dst[j * N + i] = sum / w;
      sum += tmp[clamp(j + rad + 1, 0, N - 1) * N + i] - tmp[clamp(j - rad, 0, N - 1) * N + i];
    }
  }
}

function initVeliger() {
  [A, A1, K, B1, B2] = Array.from({ length: 5 }, f32);
  mask = new Uint8Array(NN);
  const lobes = [[-72, -45, 24, 1.4], [68, -58, 22, 1.35], [-18, 68, 26, 1.45], [76, 52, 21, 1.3], [10, -8, 25, 1.4]];
  for (let j = 0; j < N; j++) {
    const py = j * H - HALF;
    for (let i = 0; i < N; i++) {
      const px = i * H - HALF, p = j * N + i;
      if (Math.hypot(px, py) <= R - 7) mask[p] = 1;
      let val = 0;
      for (const [lx, ly, lr, amp] of lobes) {
        const d2 = (px - lx) ** 2 + (py - ly) ** 2;
        val += amp * Math.exp(-d2 / (2 * lr * lr)) * (0.78 + 0.25 * Math.cos(Math.hypot(px - lx, py - ly) * 0.22));
      }
      A[p] = mask[p] ? clamp(val, 0, 1.6) : 0;
    }
  }
  updateAffinity();
}

function updateAffinity() {
  blurSep(A, B1, B2, 6);
  blurSep(A, K, B2, 2);
  for (let i = 0; i < NN; i++) K[i] = clamp(1.38 * B1[i] - 0.58 * K[i], 0, 2);
}

function stepVeliger() {
  if (!COUPLING) return;
  updateAffinity();
  // Growth field stored in B1
  for (let i = 0; i < NN; i++) {
    const z = (K[i] - 0.28) / 0.115;
    B1[i] = Math.exp(-z * z);
  }
  A1.fill(0);
  const maxR = (R - 8) / H, mid = (N - 1) * 0.5;
  for (let j = 1; j < N - 1; j++) {
    for (let i = 1; i < N - 1; i++) {
      const p = j * N + i, m = A[p];
      if (m <= 1e-6) continue;
      const gxU = B1[p + 1] - B1[p - 1], gyU = B1[p + N] - B1[p - N];
      const gxA = A[p + 1] - A[p - 1], gyA = A[p + N] - A[p - N];
      // Gradient ascent + crowding pressure + tangential swirl around basin & contours
      const rx = i - mid, ry = j - mid;
      let vx = (gxU * 1.45 - gxA * 0.52 - gyA * 0.42) - ry * 0.008;
      let vy = (gyU * 1.45 - gyA * 0.52 + gxA * 0.42) + rx * 0.008;
      const spd = Math.hypot(vx, vy);
      if (spd > 0.72) { vx *= 0.72 / spd; vy *= 0.72 / spd; }

      let tx = i + vx, ty = j + vy;
      const dr = Math.hypot(tx - mid, ty - mid);
      if (dr > maxR) { tx = mid + ((tx - mid) * maxR) / dr; ty = mid + ((ty - mid) * maxR) / dr; }
      const i0 = tx | 0, j0 = ty | 0, fx = tx - i0, fy = ty - j0, d = j0 * N + i0;
      A1[d] += m * (1 - fx) * (1 - fy);
      A1[d + 1] += m * fx * (1 - fy);
      A1[d + N] += m * (1 - fx) * fy;
      A1[d + N + 1] += m * fx * fy;
    }
  }
  [A, A1] = [A1, A];
}

function renderScene() {
  updateAffinity();
  img.loadPixels();
  for (let j = 1; j < N - 1; j++) {
    for (let i = 1; i < N - 1; i++) {
      const p = j * N + i, o = p * 4, a = clamp(A[p], 0, 1.6), k = K[p];
      const gx = (A[p - 1] - A[p + 1]) * 3.2, gy = (A[p - N] - A[p + N]) * 3.2;
      const inv = 1 / Math.hypot(gx, gy, 1), nx = gx * inv, ny = gy * inv, nz = inv;
      const diff = clamp(nx * -0.45 + ny * -0.55 + nz * 0.7, 0, 1);
      const spec = Math.pow(clamp(nx * -0.35 + ny * -0.45 + nz * 0.82, 0, 1), 22);
      const rim = Math.pow(1 - nz, 2.2) * clamp(a * 1.8, 0, 1);
      const gel = clamp(a * 0.85, 0, 1), org = clamp(k * 1.5, 0, 1) * gel;
      img.pixels[o] = clamp(4 + gel * (20 + 68 * diff) + org * 145 + spec * 195 + rim * 120, 0, 255);
      img.pixels[o + 1] = clamp(10 + gel * (82 + 110 * diff) + org * 85 + spec * 225 + rim * 190, 0, 255);
      img.pixels[o + 2] = clamp(24 + gel * (112 + 108 * diff) + org * 24 + spec * 245 + rim * 220, 0, 255);
      img.pixels[o + 3] = 255;
    }
  }
  img.updatePixels();

  background(4, 8, 16);
  const ctx = drawingContext;
  ctx.save();
  ctx.beginPath(); ctx.arc(HALF, HALF, R, 0, Math.PI * 2); ctx.clip();
  ctx.imageSmoothingEnabled = true;
  image(img, 0, 0, W, W);
  ctx.restore();

  ctx.strokeStyle = 'rgba(126,204,240,0.62)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(HALF, HALF, R, 0, Math.PI * 2); ctx.stroke();
}

function setup() { createCanvas(W, W); pixelDensity(1); img = createImage(N, N); initVeliger(); }
function draw() { if (frameCount > 1) stepVeliger(); renderScene(); }
