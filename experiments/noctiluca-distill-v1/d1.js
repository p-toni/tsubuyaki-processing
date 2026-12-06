// Noctiluca Distillation Round 1 (d1) — Unified Real-Time Core (`micro-law`)
// Unifications/Deletions vs v2.js:
// 1. 200x200 fluid field + native Canvas2D clip/rim (deletes maskIdx & per-pixel hypot/exp rim math)
// 2. 40x40 velocity cache + shared bilinear sampler + shared body-frame bearing helper
// 3. Deleted separate 5x5 panicked-prey spark loop in advectFields
// 4. Unified hunter rendering: shadow-glow crescent membrane + dorsal spine/caudal tail + pelvic streamers
//    (deletes outer auraX/Y array, inner mantle inX/Y array, 18 radial fin-ribs, and 8 photophores)

const W = 400, HALF = 200, R = 182, R2 = R * R;
const FG = 200, FSC = FG / W, GN = 40, GS = W / (GN - 1);
const MAX_V = 42, NP = 108, SN = 16, SL = 4.6;
const COUPLING = 1, SENSORY = 1;

let M0, M1, L0, L1, tmpM, tmpL, img, gx, gy, gw;
let vx, vy, vg, vd, ox, oy, kx, ky, vCount = 0, hunters, prey;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const bear = (a, dx, dy) => Math.atan2(Math.cos(a) * dy - Math.sin(a) * dx, Math.cos(a) * dx + Math.sin(a) * dy);
const f64 = (n) => new Float64Array(n);
const f32 = (n) => new Float32Array(n);

function sample(arr, n, fx, fy) {
  fx = clamp(fx, 0, n - 1.001);
  fy = clamp(fy, 0, n - 1.001);
  const i = fx | 0, j = fy | 0, tx = fx - i, ty = fy - j, p = j * n + i;
  const a = arr[p] + (arr[p + 1] - arr[p]) * tx;
  const b = arr[p + n] + (arr[p + n + 1] - arr[p + n]) * tx;
  return a + (b - a) * ty;
}

const sampleGrid = (px, py) => {
  const fx = (px + HALF) / GS, fy = (py + HALF) / GS;
  return [sample(gx, GN, fx, fy), sample(gy, GN, fx, fy), sample(gw, GN, fx, fy)];
};

function initEcosystem() {
  const nn = FG * FG;
  [M0, M1, L0, L1, tmpM, tmpL] = Array.from({ length: 6 }, () => f32(nn));
  for (let y = 0; y < FG; y++) {
    const dy = (y + 0.5) / FSC - HALF;
    for (let x = 0; x < FG; x++) {
      const dx = (x + 0.5) / FSC - HALF, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      M0[y * FG + x] = M1[y * FG + x] = clamp(
        0.5 + 0.40 * Math.sin(r * 0.135 + 1.05 * Math.sin(2 * a - 0.5) + 0.42 * Math.cos(3 * a + 0.8))
          + 0.24 * Math.sin(r * 0.058 - 2 * a + 0.5),
        0, 1,
      );
    }
  }

  [vx, vy, vg, vd, ox, oy, kx, ky] = Array.from({ length: 8 }, () => f64(MAX_V));
  [gx, gy, gw] = Array.from({ length: 3 }, () => f32(GN * GN));
  vCount = 0;

  hunters = [0, 1].map((i) => {
    const H = {
      x: i ? 78 : -74, y: i ? 72 : -76, ang: i ? -2.86 : 0.28,
      vx: 0, vy: 0, om: 0, phase: i ? 2.15 : 0, steer: 0, prevSin: 0,
      bias: i ? -0.28 : 0.28, hue: i, pathLen: 0,
      sx: f64(SN), sy: f64(SN), nx: f64(SN), ny: f64(SN),
    };
    H.prevSin = Math.sin(H.phase - 0.34 * (SN - 1));
    updateSpine(H);
    return H;
  });

  prey = Array.from({ length: NP }, (_, i) => {
    const rad = 16 + 70 * Math.sqrt((i + 0.5) / NP) + 7 * Math.sin(i * 3.1);
    const th = i * 2.399963229728653, tang = th + Math.PI * 0.5 + 0.24 * Math.sin(i * 1.7);
    const spd = 1.40 + 0.32 * Math.sin(i * 1.618);
    return { x: rad * Math.cos(th) * 1.1, y: rad * Math.sin(th) * 0.9, vx: Math.cos(tang) * spd, vy: Math.sin(tang) * spd, spd, turn: 0, ph: i * 0.71, panic: 0 };
  });
}

function addVortex(x, y, g, d2) {
  const r = Math.hypot(x, y);
  if (r > R - 8) { x *= (R - 8) / r; y *= (R - 8) / r; }
  let s = vCount < MAX_V ? vCount++ : 0;
  if (s === 0 && vCount === MAX_V) {
    for (let k = 1; k < MAX_V; k++) if (Math.abs(vg[k]) < Math.abs(vg[s])) s = k;
  }
  vx[s] = x; vy[s] = y; vg[s] = g; vd[s] = d2;
}

function evalFluid(px, py, skip) {
  let u = 0, v = 0, w = 0;
  for (let k = 0; k < vCount; k++) {
    const gk = vg[k], dk = vd[k], xk = vx[k], yk = vy[k], r2 = xk * xk + yk * yk;
    for (let p = 0; p < 2; p++) {
      if ((p === 0 && k === skip) || (p === 1 && r2 <= 1e-4)) continue;
      const sc = p ? R2 / r2 : 1, sgn = p ? -1 : 1, md = dk * sc;
      const dx = px - xk * sc, dy = py - yk * sc, d = dx * dx + dy * dy + md, f = (sgn * gk) / d;
      u -= dy * f; v += dx * f; w += (2 * f * md) / d;
    }
  }
  return [u, v, w];
}

function stepVortices(dt) {
  if (!COUPLING || !vCount) return;
  const n = vCount, h = dt * 0.5;
  for (let sub = 0; sub < 2; sub++) {
    for (let k = 0; k < n; k++) { ox[k] = vx[k]; oy[k] = vy[k]; [kx[k], ky[k]] = evalFluid(ox[k], oy[k], k); }
    for (let k = 0; k < n; k++) { vx[k] = ox[k] + kx[k] * h * 0.5; vy[k] = oy[k] + ky[k] * h * 0.5; }
    for (let k = 0; k < n; k++) {
      const [fu, fv] = evalFluid(vx[k], vy[k], k);
      let nx = ox[k] + fu * h, ny = oy[k] + fv * h, rad = Math.hypot(nx, ny);
      if (rad > R - 7) { nx *= (R - 7) / rad; ny *= (R - 7) / rad; }
      vx[k] = nx; vy[k] = ny;
    }
  }
  for (let k = 0; k < n; k++) { vd[k] += 0.44 * dt; vg[k] *= Math.pow(0.9964, dt); }
}

function updateGrid() {
  if (!COUPLING || !vCount) { gx.fill(0); gy.fill(0); gw.fill(0); return; }
  for (let j = 0; j < GN; j++) {
    for (let i = 0; i < GN; i++) {
      const p = j * GN + i;
      [gx[p], gy[p], gw[p]] = evalFluid(i * GS - HALF, j * GS - HALF, -1);
    }
  }
}

function updateSpine(H) {
  let x = H.x, y = H.y;
  H.sx[0] = x; H.sy[0] = y; H.nx[0] = -Math.sin(H.ang); H.ny[0] = Math.cos(H.ang);
  for (let i = 1; i < SN; i++) {
    const u = i / (SN - 1), sa = H.ang + (0.06 + 0.34 * Math.pow(u, 1.35)) * Math.sin(H.phase - 0.34 * i) + H.steer * u * 0.58;
    x -= Math.cos(sa) * SL; y -= Math.sin(sa) * SL;
    H.sx[i] = x; H.sy[i] = y; H.nx[i] = -Math.sin(sa); H.ny[i] = Math.cos(sa);
  }
}

function stepHunters() {
  for (let hi = 0; hi < 2; hi++) {
    const H = hunters[hi];
    H.phase += 0.21;
    const tailSin = Math.sin(H.phase - 0.34 * (SN - 1));
    if (!COUPLING) { H.prevSin = tailSin; updateSpine(H); continue; }

    let steerT = 0;
    if (SENSORY) {
      let wx = 0, wy = 0, ws = 0;
      for (const P of prey) {
        const dx = P.x - H.x, dy = P.y - H.y, d = Math.hypot(dx, dy);
        if (d < 235) { const wt = 1 / (d + 28); wx += dx * wt; wy += dy * wt; ws += wt; }
      }
      if (ws > 0) steerT = clamp((bear(H.ang, wx, wy) + H.bias) * 0.85, -0.84, 0.84);
    }

    const oth = hunters[1 - hi], odx = H.x - oth.x, ody = H.y - oth.y, od = Math.hypot(odx, ody);
    if (od < 112 && od > 1e-3) {
      const wP = Math.pow(1 - od / 112, 1.15);
      steerT = steerT * (1 - 0.75 * wP) + clamp(bear(H.ang, odx, ody) * 1.45, -0.95, 0.95) * wP;
      H.vx += (odx / od) * wP * 0.38; H.vy += (ody / od) * wP * 0.38;
    }

    const hr = Math.hypot(H.x, H.y);
    if (hr > 96) {
      const wW = Math.min(1, (hr - 96) / 36);
      steerT = steerT * (1 - wW) + clamp(bear(H.ang, -H.x, -H.y) * 1.28, -0.95, 0.95) * wW;
    }

    H.steer += (clamp(steerT, -0.94, 0.94) - H.steer) * 0.10;
    if ((H.prevSin <= 0 && tailSin > 0) || (H.prevSin >= 0 && tailSin < 0)) {
      const sgn = tailSin > 0 ? 1 : -1, gM = 128 + 30 * Math.abs(H.steer), t = SN - 1;
      addVortex(H.sx[t] + H.nx[t] * sgn * 9, H.sy[t] + H.ny[t] * sgn * 9, sgn * gM, 490);
      H.vx += Math.cos(H.ang) * 0.0056 * gM; H.vy += Math.sin(H.ang) * 0.0056 * gM;
      H.om += H.steer * 0.046;
    }
    H.prevSin = tailSin;

    const amb = sampleGrid(H.x, H.y), c = Math.cos(H.ang), s = Math.sin(H.ang);
    H.vx += c * 0.082 + amb[0] * 0.044; H.vy += s * 0.082 + amb[1] * 0.044;
    H.om = (H.om + H.steer * 0.013 + amb[2] * 0.12) * 0.82;
    const nPar = (H.vx * c + H.vy * s) * 0.942, nPerp = (-H.vx * s + H.vy * c) * 0.78;
    H.vx = c * nPar - s * nPerp; H.vy = s * nPar + c * nPerp;

    const px0 = H.x, py0 = H.y;
    H.x += H.vx + amb[0] * 0.22; H.y += H.vy + amb[1] * 0.22; H.ang += H.om;
    const nr = Math.hypot(H.x, H.y);
    if (nr > R - 46) { H.x *= (R - 46) / nr; H.y *= (R - 46) / nr; }
    H.pathLen += Math.hypot(H.x - px0, H.y - py0);
    updateSpine(H);
  }
}

function stepPrey() {
  for (let i = 0; i < NP; i++) {
    const P = prey[i];
    let sx = 0, sy = 0, ax = 0, ay = 0, ac = 0, cx = 0, cy = 0, cc = 0;
    for (let j = 0; j < NP; j++) {
      if (i === j) continue;
      const Q = prey[j], dx = Q.x - P.x, dy = Q.y - P.y, d2 = dx * dx + dy * dy;
      if (d2 < 3400 && d2 > 1e-4) {
        const d = Math.sqrt(d2);
        if (d < 10.8) { const rep = Math.pow((10.8 - d) / 10.8, 1.4) / d; sx -= dx * rep; sy -= dy * rep; }
        if (d < 36) { ax += Q.vx; ay += Q.vy; ac++; }
        if (d < 58) { cx += dx; cy += dy; cc++; }
      }
    }
    let fx = sx * 0.22 + (ac ? (ax / ac - P.vx) * 0.044 : 0) + (cc ? (cx / cc) * 0.0062 : 0);
    let fy = sy * 0.22 + (ac ? (ay / ac - P.vy) * 0.044 : 0) + (cc ? (cy / cc) * 0.0062 : 0);
    const r = Math.hypot(P.x, P.y), pSpd = Math.hypot(P.vx, P.vy) + 1e-6;
    if (r > 116) { fx -= (P.x / r) * (r - 116) * 0.011; fy -= (P.y / r) * (r - 116) * 0.011; }
    const sw = 0.012 * Math.sin(frameCount * 0.018 + P.ph * 0.35);
    fx += (-P.vy / pSpd) * sw; fy += (P.vx / pSpd) * sw;

    let panicT = 0;
    if (COUPLING && SENSORY) {
      for (const H of hunters) {
        const hc = Math.cos(H.ang), hs = Math.sin(H.ang);
        for (let si = 0; si <= 8; si += 4) {
          const dx = P.x - H.sx[si], dy = P.y - H.sy[si], d = Math.hypot(dx, dy);
          if (d < 58 && d > 1e-3) {
            const w = 1 - d / 58, w2 = w * w, side = dx * -hs + dy * hc >= 0 ? 1 : -1;
            fx += (dx / d) * w2 * 0.96 + (-hc * 0.58 - hs * side * 0.82) * w2 * 0.68;
            fy += (dy / d) * w2 * 0.96 + (-hs * 0.58 + hc * side * 0.82) * w2 * 0.68;
            if (w > panicT) panicT = w;
          }
        }
      }
    }
    P.panic += (panicT - P.panic) * 0.22;
    P.fx = fx; P.fy = fy;
  }

  for (const P of prey) {
    const ovx = P.vx, ovy = P.vy;
    P.vx += P.fx; P.vy += P.fy;
    const spd = Math.hypot(P.vx, P.vy) + 1e-6, nSpd = spd + (P.spd + P.panic * 1.45 - spd) * 0.16;
    P.vx *= nSpd / spd; P.vy *= nSpd / spd;
    P.turn += (clamp(Math.atan2(ovx * P.vy - ovy * P.vx, ovx * P.vx + ovy * P.vy) * 4.2, -0.45, 0.45) - P.turn) * 0.3;

    const amb = COUPLING ? sampleGrid(P.x, P.y) : [0, 0];
    P.x += P.vx + amb[0] * 0.76; P.y += P.vy + amb[1] * 0.76;
    const r = Math.hypot(P.x, P.y);
    if (r > R - 16) {
      P.x *= (R - 16) / r; P.y *= (R - 16) / r;
      const nx = P.x / (R - 16), ny = P.y / (R - 16), dot = P.vx * nx + P.vy * ny;
      if (dot > 0) { P.vx -= 1.5 * dot * nx; P.vy -= 1.5 * dot * ny; }
    }
  }
}

function advectFields() {
  if (!COUPLING) return;
  const stepF = (src, dst, buf, pass) => {
    for (let y = 0; y < FG; y++) {
      const gyf = (y / (FG - 1)) * (GN - 1);
      for (let x = 0; x < FG; x++) {
        const p = y * FG + x, gxf = (x / (FG - 1)) * (GN - 1);
        const u = sample(gx, GN, gxf, gyf) * FSC, v = sample(gy, GN, gxf, gyf) * FSC;
        if (pass === 0) buf[p] = sample(src, FG, x - u, y - v);
        else {
          const sp = (clamp(y - v, 0, FG - 1.001) | 0) * FG + (clamp(x - u, 0, FG - 1.001) | 0);
          const v0 = src[sp], v1 = src[sp + 1], v2 = src[sp + FG], v3 = src[sp + FG + 1];
          let c = clamp(buf[p] + 0.5 * (src[p] - sample(buf, FG, x + u, y + v)), Math.min(v0, v1, v2, v3), Math.max(v0, v1, v2, v3));
          if (dst === L1) {
            const ex = Math.max(0, Math.abs(sample(gw, GN, gxf, gyf)) - 0.062);
            c = Math.min(0.94, c * 0.981 + ((ex * 0.21) / (1 + ex * 1.55)) * (1 - c * 0.68));
          }
          dst[p] = c;
        }
      }
    }
  };
  for (let pass = 0; pass < 2; pass++) { stepF(M0, M1, tmpM, pass); stepF(L0, L1, tmpL, pass); }
  [M0, M1] = [M1, M0]; [L0, L1] = [L1, L0];
}

function renderScene() {
  img.loadPixels();
  for (let i = 0; i < FG * FG; i++) {
    const m = M0[i], l = L0[i], m2 = m * m, lS = l / (0.62 + l), lE = l * (1 - 0.3 * l), o = i * 4;
    img.pixels[o] = clamp(4 + 13 * m + 22 * m2 * m + 22 * lE + 68 * lS * lS, 0, 255);
    img.pixels[o + 1] = clamp(12 + 48 * m + 52 * m2 + 155 * lE + 66 * lS * lS, 0, 255);
    img.pixels[o + 2] = clamp(26 + 82 * m + 58 * m2 + 192 * lE + 54 * lS * lS, 0, 255);
    img.pixels[o + 3] = 255;
  }
  img.updatePixels();

  const ctx = drawingContext;
  ctx.save();
  ctx.fillStyle = '#040810';
  ctx.fillRect(0, 0, W, W);
  ctx.beginPath(); ctx.arc(HALF, HALF, R, 0, Math.PI * 2); ctx.clip();
  ctx.imageSmoothingEnabled = true;
  image(img, 0, 0, W, W);
  ctx.translate(HALF, HALF);

  for (const P of prey) {
    const spd = Math.hypot(P.vx, P.vy) + 1e-6, c = P.vx / spd, s = P.vy / spd, nx = -s, ny = c;
    const wag = Math.sin(frameCount * 0.44 + P.ph) * (1.2 + P.panic * 1.3) + P.turn * 2.8, len = 5 + P.panic * 1.2;
    ctx.strokeStyle = `rgba(175,248,236,${(0.28 + P.panic * 0.34).toFixed(2)})`;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(P.x - c * 2, P.y - s * 2);
    ctx.quadraticCurveTo(P.x - c * (len + 1) + nx * wag * 0.45, P.y - s * (len + 1) + ny * wag * 0.45, P.x - c * (len + 4.8) + nx * wag, P.y - s * (len + 4.8) + ny * wag);
    ctx.stroke();

    ctx.fillStyle = P.panic > 0.25 ? 'rgba(255,248,214,0.92)' : 'rgba(235,246,232,0.80)';
    ctx.beginPath();
    ctx.moveTo(P.x + c * 4.3, P.y + s * 4.3);
    ctx.quadraticCurveTo(P.x + c + nx * (2.05 + P.turn * 0.8), P.y + s + ny * (2.05 + P.turn * 0.8), P.x - c * len + nx * wag * 0.28, P.y - s * len + ny * wag * 0.28);
    ctx.quadraticCurveTo(P.x + c - nx * (2.05 - P.turn * 0.8), P.y + s - ny * (2.05 - P.turn * 0.8), P.x + c * 4.3, P.y + s * 4.3);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,246,198,0.96)';
    ctx.beginPath(); ctx.arc(P.x + c * 1.9, P.y + s * 1.9, 1.08, 0, Math.PI * 2); ctx.fill();
  }

  for (const H of hunters) {
    const h0 = H.hue ? 344 : 30, lx = [], ly = [], rx = [], ry = [];
    for (let i = 0; i < SN; i++) {
      const u = i / (SN - 1), env = u < 0.62 ? Math.pow(Math.sin((u / 0.62) * Math.PI), 1.45) : 0;
      const wO = (1 - u) * 5.4 * Math.sin(Math.pow(u, 0.5) * Math.PI * 0.9 + 0.18) + 1 + env * 15.2 + Math.sin(H.phase * 1.15 - u * 5.2) * 2.1 * env;
      const tx = i < SN - 1 ? H.sx[i + 1] - H.sx[i] : H.sx[i] - H.sx[i - 1], ty = i < SN - 1 ? H.sy[i + 1] - H.sy[i] : H.sy[i] - H.sy[i - 1];
      const tl = Math.hypot(tx, ty) + 1e-6, ax = (tx / tl) * env * 5.5, ay = (ty / tl) * env * 5.5;
      lx.push(H.sx[i] + H.nx[i] * wO + ax); ly.push(H.sy[i] + H.ny[i] * wO + ay);
      rx.unshift(H.sx[i] - H.nx[i] * wO + ax); ry.unshift(H.sy[i] - H.ny[i] * wO + ay);
    }
    const px = [H.sx[0] + Math.cos(H.ang) * 5, ...lx, ...rx], py = [H.sy[0] + Math.sin(H.ang) * 5, ...ly, ...ry], n = px.length;

    ctx.save();
    ctx.shadowColor = `hsla(${h0},100%,65%,0.55)`; ctx.shadowBlur = 11;
    ctx.fillStyle = `hsla(${h0},95%,64%,0.42)`; ctx.strokeStyle = `hsla(${h0},100%,84%,0.9)`; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo((px[n - 1] + px[0]) * 0.5, (py[n - 1] + py[0]) * 0.5);
    for (let i = 0; i < n; i++) ctx.quadraticCurveTo(px[i], py[i], (px[i] + px[(i + 1) % n]) * 0.5, (py[i] + py[(i + 1) % n]) * 0.5);
    ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0; ctx.stroke();
    ctx.restore();

    const ambT = sampleGrid(H.sx[10], H.sy[10]);
    ctx.strokeStyle = `hsla(${h0},95%,78%,0.52)`; ctx.lineWidth = 1;
    for (const sgn of [-1, 1]) {
      const bx = H.sx[8] + H.nx[8] * 3.8 * sgn, by = H.sy[8] + H.ny[8] * 3.8 * sgn;
      const ex = H.sx[SN - 1] + H.nx[SN - 1] * 6 * sgn + ambT[0] * 6.5, ey = H.sy[SN - 1] + H.ny[SN - 1] * 6 * sgn + ambT[1] * 6.5;
      ctx.beginPath(); ctx.moveTo(bx, by);
      ctx.quadraticCurveTo((bx + ex) * 0.5 + H.nx[11] * 4.2 * sgn + ambT[0] * 3.2, (by + ey) * 0.5 + H.ny[11] * 4.2 * sgn + ambT[1] * 3.2, ex, ey);
      ctx.stroke();
    }

    ctx.strokeStyle = `hsla(${h0},100%,93%,0.94)`; ctx.lineWidth = 1.85;
    ctx.beginPath(); ctx.moveTo(H.sx[0], H.sy[0]);
    for (let i = 1; i < SN - 1; i++) ctx.quadraticCurveTo(H.sx[i], H.sy[i], (H.sx[i] + H.sx[i + 1]) * 0.5, (H.sy[i] + H.sy[i + 1]) * 0.5);
    ctx.lineTo(H.sx[SN - 1] + (H.sx[SN - 1] - H.sx[SN - 2]) * 2.4 + ambT[0] * 3, H.sy[SN - 1] + (H.sy[SN - 1] - H.sy[SN - 2]) * 2.4 + ambT[1] * 3);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save(); ctx.strokeStyle = 'rgba(116,192,226,0.58)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(HALF, HALF, R, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
}

function setup() { createCanvas(W, W); pixelDensity(1); img = createImage(FG, FG); initEcosystem(); }
function draw() { if (frameCount > 1) { stepVortices(1); updateGrid(); stepHunters(); stepPrey(); advectFields(); } renderScene(); }
