// Candidate A (Polished v2) — Nematis: Active Nematic Liquid Crystal & Topological Defect Ecology
// Unified Landau-de Gennes Q-tensor + Active Stokes Streamfunction (exact discrete div(u) = 0)
const W = 400, HALF = 200, R = 182, N = 112, NN = N * N, H = W / (N - 1), INV2H = 1 / (2 * H);
const ACTIVITY = 1, ALPHA = 0.62, DT = 0.24, NT = 360;

let qx, qy, nx, ny, fx, fy, om, psi, ux, uy, mask, img, tracers;
const f32 = () => new Float32Array(NN);
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

function sample(arr, gx, gy) {
  gx = clamp(gx, 1, N - 2.001); gy = clamp(gy, 1, N - 2.001);
  const i = gx | 0, j = gy | 0, tx = gx - i, ty = gy - j, p = j * N + i;
  const a = arr[p] + (arr[p + 1] - arr[p]) * tx;
  return a + (arr[p + N] + (arr[p + N + 1] - arr[p + N]) * tx - a) * ty;
}

function initNematis() {
  [qx, qy, nx, ny, fx, fy, om] = Array.from({ length: 7 }, f32);
  [psi, ux, uy] = Array.from({ length: 3 }, () => new Float64Array(NN));
  mask = new Uint8Array(NN);
  for (let j = 0; j < N; j++) {
    const dy = j * H - HALF;
    for (let i = 0; i < N; i++) {
      const dx = i * H - HALF, r = Math.hypot(dx, dy), p = j * N + i;
      if (r <= R - 2) mask[p] = 1;
      const th = Math.atan2(dy, dx);
      const ang = 2 * th + 0.044 * r + 1.45 * Math.sin(dx * 0.036 + 0.4) * Math.cos(dy * 0.032 - 0.3);
      const s0 = 0.88 * Math.tanh(r / 15 + 0.14);
      qx[p] = s0 * Math.cos(ang);
      qy[p] = s0 * Math.sin(ang);
    }
  }
  tracers = Array.from({ length: NT }, (_, i) => {
    const rad = Math.sqrt((i + 0.5) / NT) * (R - 10), th = i * 2.39996;
    return { x: rad * Math.cos(th), y: rad * Math.sin(th), px: rad * Math.cos(th), py: rad * Math.sin(th), life: (i * 17) % 100 };
  });
}

function solveActiveStokes() {
  if (!ACTIVITY) { ux.fill(0); uy.fill(0); return; }
  for (let j = 1; j < N - 1; j++) {
    for (let i = 1; i < N - 1; i++) {
      const p = j * N + i;
      if (!mask[p]) { fx[p] = fy[p] = 0; continue; }
      fx[p] = -ALPHA * ((qx[p + 1] - qx[p - 1]) + (qy[p + N] - qy[p - N])) * INV2H;
      fy[p] = -ALPHA * ((qy[p + 1] - qy[p - 1]) - (qx[p + N] - qx[p - N])) * INV2H;
    }
  }
  for (let j = 2; j < N - 2; j++) {
    for (let i = 2; i < N - 2; i++) {
      const p = j * N + i;
      om[p] = mask[p] ? ((fy[p + 1] - fy[p - 1]) - (fx[p + N] - fx[p - N])) * INV2H : 0;
    }
  }
  const h2 = H * H;
  for (let it = 0; it < 14; it++) {
    for (let j = 1; j < N - 1; j++) {
      for (let i = 1 + ((j + it) & 1); i < N - 1; i += 2) {
        const p = j * N + i;
        if (!mask[p]) { psi[p] = 0; continue; }
        psi[p] = -0.65 * psi[p] + 1.65 * 0.25 * (psi[p - 1] + psi[p + 1] + psi[p - N] + psi[p + N] + h2 * om[p]);
      }
    }
  }
  for (let j = 1; j < N - 1; j++) {
    for (let i = 1; i < N - 1; i++) {
      const p = j * N + i;
      ux[p] = (psi[p + N] - psi[p - N]) * INV2H * 11;
      uy[p] = -(psi[p + 1] - psi[p - 1]) * INV2H * 11;
    }
  }
}

function stepQTensor() {
  for (let sub = 0; sub < 2; sub++) {
    solveActiveStokes();
    const invH = 1 / H;
    for (let j = 2; j < N - 2; j++) {
      for (let i = 2; i < N - 2; i++) {
        const p = j * N + i;
        if (!mask[p]) continue;
        const bx = i - ux[p] * DT * invH, by = j - uy[p] * DT * invH;
        const ax = sample(qx, bx, by), ay = sample(qy, bx, by);
        const lapX = qx[p - 1] + qx[p + 1] + qx[p - N] + qx[p + N] - 4 * qx[p];
        const lapY = qy[p - 1] + qy[p + 1] + qy[p - N] + qy[p + N] - 4 * qy[p];
        const dudx = (ux[p + 1] - ux[p - 1]) * INV2H, dvdy = (uy[p + N] - uy[p - N]) * INV2H;
        const dvdx = (uy[p + 1] - uy[p - 1]) * INV2H, dudy = (ux[p + N] - ux[p - N]) * INV2H;
        const w = 0.5 * (dvdx - dudy), exy = 0.5 * (dvdx + dudy), exx = 0.5 * (dudx - dvdy);
        const s2 = ax * ax + ay * ay;
        let qxn = ax + DT * (0.28 * lapX + 0.72 * (0.95 - s2) * ax - 2 * w * ay + 0.45 * exx);
        let qyn = ay + DT * (0.28 * lapY + 0.72 * (0.95 - s2) * ay + 2 * w * ax + 0.45 * exy);
        const mag = Math.hypot(qxn, qyn);
        if (mag > 1.15) { qxn *= 1.15 / mag; qyn *= 1.15 / mag; }
        nx[p] = qxn; ny[p] = qyn;
      }
    }
    [qx, nx] = [nx, qx]; [qy, ny] = [ny, qy];
  }
  for (const T of tracers) {
    T.px = T.x; T.py = T.y;
    const gx = (T.x + HALF) / H, gy = (T.y + HALF) / H;
    T.x += sample(ux, gx, gy) * 0.52; T.y += sample(uy, gx, gy) * 0.52;
    if (++T.life > 100 || Math.hypot(T.x, T.y) > R - 6) {
      const a = (T.life * 2.39996 + frameCount * 0.13) % (Math.PI * 2), r = Math.sqrt(((T.life * 37) % 100) / 100) * (R - 14);
      T.x = T.px = r * Math.cos(a); T.y = T.py = r * Math.sin(a); T.life = 0;
    }
  }
}

function renderScene() {
  img.loadPixels();
  for (let j = 1; j < N - 1; j++) {
    for (let i = 1; i < N - 1; i++) {
      const p = j * N + i, o = p * 4;
      const a = qx[p], b = qy[p], s = Math.hypot(a, b);
      // High-contrast abyssal mineral indigo troughs + luminous turquoise fold crests + molten amber defect cores
      const sch = Math.pow(0.5 + 0.5 * (a / (s + 0.04)), 1.6);
      const gq = clamp(Math.hypot(qx[p + 1] - qx[p - 1], qy[p + N] - qy[p - N]) * 1.15, 0, 1.4);
      const defect = Math.exp(-s * s * 8.5);
      const spd = Math.min(1, Math.hypot(ux[p], uy[p]) * 0.42);
      img.pixels[o] = clamp(3 + 14 * sch + 62 * gq * gq + 225 * defect + 28 * spd, 0, 255);
      img.pixels[o + 1] = clamp(8 + 52 * sch + 152 * gq + 152 * defect + 86 * spd, 0, 255);
      img.pixels[o + 2] = clamp(18 + 92 * sch + 188 * gq + 72 * defect + 108 * spd, 0, 255);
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

  ctx.translate(HALF, HALF);
  // Subtle spherical rim depth vignette
  const vig = ctx.createRadialGradient(0, 0, R - 26, 0, 0, R);
  vig.addColorStop(0, 'rgba(4,8,16,0)'); vig.addColorStop(1, 'rgba(4,8,16,0.38)');
  ctx.fillStyle = vig; ctx.fillRect(-HALF, -HALF, W, W);

  // Motile topological defect highlights (golden-pearl cores + curved flow streamlines)
  for (let j = 4; j < N - 4; j += 2) {
    for (let i = 4; i < N - 4; i += 2) {
      const p = j * N + i;
      if (!mask[p]) continue;
      const s = Math.hypot(qx[p], qy[p]);
      if (s < 0.24 && s <= Math.hypot(qx[p - 1], qy[p - 1]) && s <= Math.hypot(qx[p + 1], qy[p + 1]) && s <= Math.hypot(qx[p - N], qy[p - N]) && s <= Math.hypot(qx[p + N], qy[p + N])) {
        const px = i * H - HALF, py = j * H - HALF, u0 = ux[p], v0 = uy[p], ul = Math.hypot(u0, v0) + 1e-4;
        ctx.fillStyle = 'rgba(255,212,138,0.68)';
        ctx.beginPath(); ctx.arc(px, py, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,236,192,0.75)'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (u0 / ul) * 9, py + (v0 / ul) * 9); ctx.stroke();
      }
    }
  }

  ctx.lineWidth = 1.15;
  for (const T of tracers) {
    const dx = T.x - T.px, dy = T.y - T.py, sp = Math.hypot(dx, dy);
    if (sp < 0.06 || sp > 18) continue;
    ctx.strokeStyle = sp > 1.2 ? 'rgba(182,248,255,0.45)' : 'rgba(116,204,238,0.24)';
    ctx.beginPath(); ctx.moveTo(T.px - dx * 2.5, T.py - dy * 2.5); ctx.lineTo(T.x, T.y); ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(126,204,240,0.64)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(HALF, HALF, R, 0, Math.PI * 2); ctx.stroke();
}

function setup() { createCanvas(W, W); pixelDensity(1); img = createImage(N, N); initNematis(); }
function draw() { if (frameCount > 1) stepQTensor(); renderScene(); }
