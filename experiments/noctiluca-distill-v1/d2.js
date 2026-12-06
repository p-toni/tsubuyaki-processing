// Noctiluca Distillation Round 2 (d2) — Mathematical Law Unification (`micro-law`)
// Unifications/Deletions vs d1.js:
// 1. Delete 40x40 velocity cache (gx/gy/gw/sampleGrid): organisms query exact evalFluid directly, while advectSilk caches |w| in W0 at 128x128
// 2. Replace advected L0/L1 PDE & BFECC with analytic Kirchhoff-Routh |vorticity|-driven mechanoluminescence
// 3. Vector-superposition hunter steering + shared radial clamp helper + single-step vortex integrator
// 4. Unified spline-free Bezier wing + bioluminescent prey dart + algebraic wall reflections

const W = 400, HALF = 200, R = 182, R2 = R * R;
const FG = 128, FSC = FG / W, MAX_V = 42, NP = 108, SN = 16, SL = 4.6;
const COUPLING = 1, SENSORY = 1;

let M0, M1, W0, img, vx, vy, vg, vd, vCount = 0, vPtr = 0, hunters, prey;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const bear = (a, dx, dy) => Math.atan2(Math.cos(a) * dy - Math.sin(a) * dx, Math.cos(a) * dx + Math.sin(a) * dy);
const arr = (C, n, k) => Array.from({ length: k }, () => new C(n));
const capRad = (x, y, lim) => { const r = Math.hypot(x, y); return r > lim ? [(x * lim) / r, (y * lim) / r] : [x, y]; };
const hs = (h, l, a) => `hsla(${h},98%,${l}%,${a})`;

function sample(a, n, fx, fy) {
  fx = clamp(fx, 0, n - 1.001); fy = clamp(fy, 0, n - 1.001);
  const i = fx | 0, j = fy | 0, tx = fx - i, ty = fy - j, p = j * n + i;
  const u = a[p] + (a[p + 1] - a[p]) * tx;
  return u + (a[p + n] + (a[p + n + 1] - a[p + n]) * tx - u) * ty;
}

function initEcosystem() {
  [M0, M1, W0] = arr(Float32Array, FG * FG, 3);
  for (let y = 0; y < FG; y++) {
    const dy = (y + 0.5) / FSC - HALF;
    for (let x = 0; x < FG; x++) {
      const dx = (x + 0.5) / FSC - HALF;
      M0[y * FG + x] = clamp(0.5 + 0.45 * Math.sin(Math.hypot(dx, dy) * 0.135 + Math.sin(2 * Math.atan2(dy, dx) - 0.5)), 0, 1);
    }
  }
  [vx, vy, vg, vd] = arr(Float64Array, MAX_V, 4);
  vCount = vPtr = 0;

  hunters = [0, 1].map((i) => {
    const H = {
      x: i ? 78 : -74, y: i ? 72 : -76, ang: i ? -2.86 : 0.28, vx: 0, vy: 0, om: 0,
      phase: i ? 2.15 : 0, steer: 0, prevSin: 0, bias: i ? -0.28 : 0.28, hue: i,
      pathLen: 0, sx: new Float64Array(SN), sy: new Float64Array(SN),
    };
    H.prevSin = Math.sin(H.phase - 0.34 * (SN - 1));
    updateSpine(H);
    return H;
  });

  prey = Array.from({ length: NP }, (_, i) => {
    const rad = 16 + 70 * Math.sqrt((i + 0.5) / NP) + 7 * Math.sin(i * 3.1), th = i * 2.4;
    const ta = th + 1.57 + 0.24 * Math.sin(i * 1.7), spd = 1.4 + 0.32 * Math.sin(i * 1.618);
    return { x: rad * Math.cos(th) * 1.1, y: rad * Math.sin(th) * 0.9, vx: Math.cos(ta) * spd, vy: Math.sin(ta) * spd, spd, ph: i * 0.71, panic: 0 };
  });
}

function evalFluid(px, py, skip) {
  let u = 0, v = 0, w = 0;
  for (let k = 0; k < vCount; k++) {
    const gk = vg[k], dk = vd[k], xk = vx[k], yk = vy[k], r2 = xk * xk + yk * yk;
    for (let p = 0; p < 2; p++) {
      if ((p === 0 && k === skip) || (p === 1 && r2 <= 1e-4)) continue;
      const sc = p ? R2 / r2 : 1, md = dk * sc;
      const dx = px - xk * sc, dy = py - yk * sc, d = dx * dx + dy * dy + md, f = ((p ? -1 : 1) * gk) / d;
      u -= dy * f; v += dx * f; w += (2 * f * md) / d;
    }
  }
  return [u, v, w];
}

function stepVortices() {
  if (!COUPLING || !vCount) return;
  for (let k = 0; k < vCount; k++) {
    const [u, v] = evalFluid(vx[k], vy[k], k);
    [vx[k], vy[k]] = capRad(vx[k] + u, vy[k] + v, R - 7);
    vd[k] += 0.44; vg[k] *= 0.9964;
  }
}

function updateSpine(H) {
  let x = H.x, y = H.y;
  H.sx[0] = x; H.sy[0] = y;
  for (let i = 1; i < SN; i++) {
    const u = i / (SN - 1), sa = H.ang + (0.06 + 0.34 * u * u) * Math.sin(H.phase - 0.34 * i) + H.steer * u * 0.58;
    H.sx[i] = x -= Math.cos(sa) * SL; H.sy[i] = y -= Math.sin(sa) * SL;
  }
}

function stepHunters() {
  for (let hi = 0; hi < 2; hi++) {
    const H = hunters[hi];
    H.phase += 0.21;
    const tailSin = Math.sin(H.phase - 0.34 * (SN - 1));
    if (!COUPLING) { H.prevSin = tailSin; updateSpine(H); continue; }

    let fx = 0, fy = 0;
    if (SENSORY) {
      let wx = 0, wy = 0;
      for (const P of prey) {
        const dx = P.x - H.x, dy = P.y - H.y, d = Math.hypot(dx, dy);
        if (d < 235) { const wt = 1 / (d + 28); wx += dx * wt; wy += dy * wt; }
      }
      const wl = Math.hypot(wx, wy);
      if (wl > 0) { const cb = Math.cos(H.bias), sb = Math.sin(H.bias); fx += (wx * cb - wy * sb) / wl; fy += (wx * sb + wy * cb) / wl; }
    }
    const oth = hunters[1 - hi], odx = H.x - oth.x, ody = H.y - oth.y, od = Math.hypot(odx, ody);
    if (od < 112 && od > 1e-3) {
      const wP = 1 - od / 112;
      fx += (odx / od) * wP * 2.5; fy += (ody / od) * wP * 2.5;
      H.vx += (odx / od) * wP * 0.38; H.vy += (ody / od) * wP * 0.38;
    }
    const hr = Math.hypot(H.x, H.y);
    if (hr > 96) { const wW = clamp((hr - 96) / 12, 0, 3); fx += (-H.x / hr) * wW; fy += (-H.y / hr) * wW; }

    H.steer += (clamp(bear(H.ang, fx, fy) * 0.9, -0.94, 0.94) - H.steer) * 0.1;

    if ((H.prevSin <= 0 && tailSin > 0) || (H.prevSin >= 0 && tailSin < 0)) {
      const sgn = tailSin > 0 ? 1 : -1, gM = 128 + 30 * Math.abs(H.steer), t = SN - 1;
      const dx = H.sx[t] - H.sx[t - 1], dy = H.sy[t] - H.sy[t - 1], dl = Math.hypot(dx, dy) + 1e-6;
      const s = vPtr++ % MAX_V;
      if (vCount < MAX_V) vCount++;
      [vx[s], vy[s]] = capRad(H.sx[t] - (dy / dl) * sgn * 9, H.sy[t] + (dx / dl) * sgn * 9, R - 8);
      vg[s] = sgn * gM; vd[s] = 490;
      H.vx += Math.cos(H.ang) * 0.0056 * gM; H.vy += Math.sin(H.ang) * 0.0056 * gM; H.om += H.steer * 0.046;
    }
    H.prevSin = tailSin;

    const amb = evalFluid(H.x, H.y, -1), c = Math.cos(H.ang), s = Math.sin(H.ang);
    H.vx += c * 0.082 + amb[0] * 0.044; H.vy += s * 0.082 + amb[1] * 0.044;
    H.om = (H.om + H.steer * 0.013 + amb[2] * 0.12) * 0.82;
    const par = (H.vx * c + H.vy * s) * 0.162;
    H.vx = H.vx * 0.78 + c * par; H.vy = H.vy * 0.78 + s * par;

    const px0 = H.x, py0 = H.y;
    [H.x, H.y] = capRad(H.x + H.vx + amb[0] * 0.22, H.y + H.vy + amb[1] * 0.22, R - 46);
    H.ang += H.om;
    H.pathLen += Math.hypot(H.x - px0, H.y - py0);
    updateSpine(H);
  }
}

function stepPrey() {
  for (let i = 0; i < NP; i++) {
    const P = prey[i];
    let fx = 0, fy = 0, ax = 0, ay = 0, ac = 0;
    for (let j = 0; j < NP; j++) {
      if (i === j) continue;
      const Q = prey[j], dx = Q.x - P.x, dy = Q.y - P.y, d2 = dx * dx + dy * dy;
      if (d2 < 3364 && d2 > 1e-4) {
        const d = Math.sqrt(d2);
        if (d < 11) { const s = 1 - d / 11, rep = (s * s * 0.22) / d; fx -= dx * rep; fy -= dy * rep; }
        if (d < 36) { ax += Q.vx; ay += Q.vy; ac++; }
        fx += dx * 0.000075; fy += dy * 0.000075;
      }
    }
    if (ac) { fx += (ax / ac - P.vx) * 0.044; fy += (ay / ac - P.vy) * 0.044; }
    const r = Math.hypot(P.x, P.y), ps = Math.hypot(P.vx, P.vy) + 1e-6;
    if (r > 116) { fx -= (P.x / r) * (r - 116) * 0.011; fy -= (P.y / r) * (r - 116) * 0.011; }
    const sw = 0.012 * Math.sin(frameCount * 0.018 + P.ph * 0.35);
    fx += (-P.vy / ps) * sw; fy += (P.vx / ps) * sw;

    let panicT = 0;
    if (COUPLING && SENSORY) {
      for (const H of hunters) {
        const hc = Math.cos(H.ang), hs = Math.sin(H.ang), dx = P.x - H.sx[2], dy = P.y - H.sy[2], d = Math.hypot(dx, dy);
        if (d < 64 && d > 1e-3) {
          const w = 1 - d / 64, w2 = w * w, side = dx * -hs + dy * hc >= 0 ? 1 : -1;
          fx += ((dx / d) * 1.15 - (hc * 0.46 + hs * side * 0.66)) * w2;
          fy += ((dy / d) * 1.15 - (hs * 0.46 - hc * side * 0.66)) * w2;
          if (w > panicT) panicT = w;
        }
      }
    }
    P.panic += (panicT - P.panic) * 0.22; P.fx = fx; P.fy = fy;
  }

  for (const P of prey) {
    P.vx += P.fx; P.vy += P.fy;
    const spd = Math.hypot(P.vx, P.vy) + 1e-6, ns = spd + (P.spd + P.panic * 1.45 - spd) * 0.16;
    P.vx *= ns / spd; P.vy *= ns / spd;
    const amb = COUPLING ? evalFluid(P.x, P.y, -1) : [0, 0];
    [P.x, P.y] = capRad(P.x + P.vx + amb[0] * 0.76, P.y + P.vy + amb[1] * 0.76, R - 16);
    const rr = P.x * P.x + P.y * P.y, dot = (P.vx * P.x + P.vy * P.y) / rr;
    if (rr >= 27550 && dot > 0) { P.vx -= 1.5 * dot * P.x; P.vy -= 1.5 * dot * P.y; }
  }
}

function advectSilk() {
  if (!COUPLING) return;
  for (let y = 0; y < FG; y++) {
    const py = (y + 0.5) / FSC - HALF;
    for (let x = 0; x < FG; x++) {
      const p = y * FG + x, [u, v, w] = evalFluid((x + 0.5) / FSC - HALF, py, -1);
      const sM = sample(M0, FG, x - u * FSC, y - v * FSC);
      M1[p] = clamp(sM + 0.075 * sM * (1 - sM) * (sM - 0.5), 0, 1);
      W0[p] = clamp((Math.abs(w) - 0.02) * 2.2, 0, 1);
    }
  }
  [M0, M1] = [M1, M0];
}

function renderScene() {
  img.loadPixels();
  for (let i = FG; i < FG * FG - FG; i++) {
    const m = M0[i], gm = Math.abs(M0[i + 1] - M0[i - 1]) + Math.abs(M0[i + FG] - M0[i - FG]);
    const l = clamp(gm * W0[i] * 3.0, 0, 0.94), o = i * 4;
    img.pixels[o] = 4 + 35 * m * m + 75 * l;
    img.pixels[o + 1] = 12 + 95 * m + 195 * l;
    img.pixels[o + 2] = 26 + 135 * m + 220 * l;
    img.pixels[o + 3] = 255;
  }
  img.updatePixels();

  background(4, 8, 16);
  const ctx = drawingContext;
  ctx.save();
  ctx.beginPath(); ctx.arc(HALF, HALF, R, 0, Math.PI * 2); ctx.clip();
  ctx.imageSmoothingEnabled = true; image(img, 0, 0, W, W);
  ctx.translate(HALF, HALF);

  for (const P of prey) {
    const spd = Math.hypot(P.vx, P.vy) + 1e-6, c = P.vx / spd, s = P.vy / spd;
    const wag = Math.sin(frameCount * 0.44 + P.ph) * (1.2 + P.panic * 1.3);
    ctx.fillStyle = hs(P.panic > 0.25 ? 48 : 112, 92, P.panic > 0.25 ? 0.94 : 0.84);
    ctx.beginPath();
    ctx.moveTo(P.x + c * 4.5, P.y + s * 4.5);
    ctx.quadraticCurveTo(P.x - s * 2.2, P.y + c * 2.2, P.x - c * 6.5 - s * wag * 0.6, P.y - s * 6.5 + c * wag * 0.6);
    ctx.quadraticCurveTo(P.x + s * 2.2, P.y - c * 2.2, P.x + c * 4.5, P.y + s * 4.5);
    ctx.fill();
  }

  for (const H of hunters) {
    const h0 = H.hue ? 344 : 30, hc = Math.cos(H.ang), hs0 = Math.sin(H.ang), nx = -hs0, ny = hc;
    const ws = 20.5 + Math.sin(H.phase * 1.15 - 1.2) * 2.2, mx = H.sx[4] - hc * 4, my = H.sy[4] - hs0 * 4;
    const tip = (sgn, f) => [mx + nx * ws * sgn + hc * f, my + ny * ws * sgn + hs0 * f];

    ctx.save();
    ctx.shadowColor = hs(h0, 65, 0.55); ctx.shadowBlur = 11;
    ctx.fillStyle = hs(h0, 64, 0.44); ctx.strokeStyle = hs(h0, 84, 0.9); ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(H.sx[0] + hc * 5, H.sy[0] + hs0 * 5);
    ctx.bezierCurveTo(H.sx[0] + nx * 8, H.sy[0] + ny * 8, ...tip(1, 5), ...tip(1, -7));
    ctx.quadraticCurveTo(H.sx[5] + nx * 4, H.sy[5] + ny * 4, H.sx[10], H.sy[10]);
    ctx.quadraticCurveTo(H.sx[5] - nx * 4, H.sy[5] - ny * 4, ...tip(-1, -7));
    ctx.bezierCurveTo(...tip(-1, 5), H.sx[0] - nx * 8, H.sy[0] - ny * 8, H.sx[0] + hc * 5, H.sy[0] + hs0 * 5);
    ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0; ctx.stroke(); ctx.restore();

    ctx.strokeStyle = hs(h0, 93, 0.94); ctx.lineWidth = 1.85;
    ctx.beginPath(); ctx.moveTo(H.sx[0], H.sy[0]);
    for (let i = 1; i < SN; i++) ctx.lineTo(H.sx[i], H.sy[i]);
    ctx.lineTo(H.sx[SN - 1] * 3.4 - H.sx[SN - 2] * 2.4, H.sy[SN - 1] * 3.4 - H.sy[SN - 2] * 2.4);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = hs(198, 72, 0.58); ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(HALF, HALF, R, 0, Math.PI * 2); ctx.stroke();
}

function setup() { createCanvas(W, W); pixelDensity(1); img = createImage(FG, FG); initEcosystem(); }
function draw() { if (frameCount > 1) { stepVortices(); stepHunters(); stepPrey(); advectSilk(); } renderScene(); }
