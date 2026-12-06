// Candidate B (Polished v2) — Cestum: Kirchhoff-Routh Veined Pelagic Ribbons + Native 400x400 Vortex-Silk Ribbons
// Exact circular-basin Lamb-Oseen Biot-Savart vortices + 3 skeletal veined swimmers + 1350 dual-layer silk ribbons
const W = 400, HALF = 200, R = 182, R2 = R * R, MAX_V = 48, SN = 16, SL = 4.6, NS = 1350;
const COUPLING = 1;

let vx, vy, vg, vd, ox, oy, kx, ky, vCount = 0, swimmers, silk, trail;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const bear = (a, dx, dy) => Math.atan2(Math.cos(a) * dy - Math.sin(a) * dx, Math.cos(a) * dx + Math.sin(a) * dy);
const capRad = (x, y, lim) => { const r = Math.hypot(x, y); return r > lim ? [(x * lim) / r, (y * lim) / r] : [x, y]; };
const f64 = (n) => new Float64Array(n);
const hs = (h, l, a) => `hsla(${h},96%,${l}%,${a})`;

function initEcosystem() {
  [vx, vy, vg, vd, ox, oy, kx, ky] = Array.from({ length: 8 }, () => f64(MAX_V));
  vCount = 0;

  const hues = [32, 344, 174];
  swimmers = hues.map((hue, i) => {
    const th = i * 2.0944 + 0.3, H = {
      x: Math.cos(th) * 84, y: Math.sin(th) * 84, ang: th + 1.82,
      vx: 0, vy: 0, om: 0, phase: i * 2.1, steer: 0, prevSin: 0, hue,
      bias: (i - 1) * 0.16, pathLen: 0, sx: f64(SN), sy: f64(SN),
    };
    H.prevSin = Math.sin(H.phase - 0.34 * (SN - 1));
    updateSpine(H);
    return H;
  });

  silk = Array.from({ length: NS }, (_, i) => {
    const r = Math.sqrt((i + 0.5) / NS) * (R - 4), th = i * 2.39996;
    const x = r * Math.cos(th), y = r * Math.sin(th);
    return { x, y, px: x, py: y, age: i % 150 };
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
  const n = vCount, h = 0.5;
  for (let sub = 0; sub < 2; sub++) {
    for (let k = 0; k < n; k++) { ox[k] = vx[k]; oy[k] = vy[k]; [kx[k], ky[k]] = evalFluid(ox[k], oy[k], k); }
    for (let k = 0; k < n; k++) { vx[k] = ox[k] + kx[k] * h * 0.5; vy[k] = oy[k] + ky[k] * h * 0.5; }
    for (let k = 0; k < n; k++) {
      const [fu, fv] = evalFluid(vx[k], vy[k], k);
      [vx[k], vy[k]] = capRad(ox[k] + fu * h, oy[k] + fv * h, R - 7);
    }
  }
  for (let k = 0; k < n; k++) { vd[k] += 0.44; vg[k] *= 0.9964; }
}

function updateSpine(H) {
  let x = H.x, y = H.y;
  H.sx[0] = x; H.sy[0] = y;
  for (let i = 1; i < SN; i++) {
    const u = i / (SN - 1), sa = H.ang + (0.06 + 0.36 * u * u) * Math.sin(H.phase - 0.34 * i) + H.steer * u * 0.56;
    H.sx[i] = x -= Math.cos(sa) * SL; H.sy[i] = y -= Math.sin(sa) * SL;
  }
}

function stepSwimmers() {
  for (let hi = 0; hi < swimmers.length; hi++) {
    const H = swimmers[hi];
    H.phase += 0.21;
    const tailSin = Math.sin(H.phase - 0.34 * (SN - 1));
    if (!COUPLING) { H.prevSin = tailSin; updateSpine(H); continue; }

    let fx = Math.cos(H.ang + H.bias) * 0.35, fy = Math.sin(H.ang + H.bias) * 0.35;
    for (let oi = 0; oi < swimmers.length; oi++) {
      if (oi === hi) continue;
      const O = swimmers[oi], dx = H.x - O.x, dy = H.y - O.y, d = Math.hypot(dx, dy);
      if (d < 122 && d > 1e-3) {
        const w = 1 - d / 122;
        fx += (dx / d) * w * 3.5; fy += (dy / d) * w * 3.5;
        H.vx += (dx / d) * w * 0.42; H.vy += (dy / d) * w * 0.42;
      }
    }
    const hr = Math.hypot(H.x, H.y);
    if (hr > 94) { const w = clamp((hr - 94) / 14, 0, 3.6); fx += (-H.x / hr) * w; fy += (-H.y / hr) * w; }

    H.steer += (clamp(bear(H.ang, fx, fy) * 0.9, -0.92, 0.92) - H.steer) * 0.1;
    if ((H.prevSin <= 0 && tailSin > 0) || (H.prevSin >= 0 && tailSin < 0)) {
      const sgn = tailSin > 0 ? 1 : -1, gM = 134 + 28 * Math.abs(H.steer), t = SN - 1;
      const dx = H.sx[t] - H.sx[t - 1], dy = H.sy[t] - H.sy[t - 1], dl = Math.hypot(dx, dy) + 1e-6;
      let s = vCount < MAX_V ? vCount++ : 0;
      if (s === 0 && vCount === MAX_V) for (let k = 1; k < MAX_V; k++) if (Math.abs(vg[k]) < Math.abs(vg[s])) s = k;
      [vx[s], vy[s]] = capRad(H.sx[t] - (dy / dl) * sgn * 9, H.sy[t] + (dx / dl) * sgn * 9, R - 8);
      vg[s] = sgn * gM; vd[s] = 490;
      H.vx += Math.cos(H.ang) * 0.0056 * gM; H.vy += Math.sin(H.ang) * 0.0056 * gM; H.om += H.steer * 0.045;
    }
    H.prevSin = tailSin;

    const amb = evalFluid(H.x, H.y, -1), c = Math.cos(H.ang), s = Math.sin(H.ang);
    H.vx += c * 0.084 + amb[0] * 0.048; H.vy += s * 0.084 + amb[1] * 0.048;
    H.om = (H.om + H.steer * 0.013 + amb[2] * 0.13) * 0.82;
    const par = (H.vx * c + H.vy * s) * 0.162;
    H.vx = H.vx * 0.78 + c * par; H.vy = H.vy * 0.78 + s * par;

    const px0 = H.x, py0 = H.y;
    [H.x, H.y] = capRad(H.x + H.vx + amb[0] * 0.24, H.y + H.vy + amb[1] * 0.24, R - 46);
    H.ang += H.om;
    H.pathLen += Math.hypot(H.x - px0, H.y - py0);
    updateSpine(H);
  }
}

function stepSilk() {
  if (!COUPLING) return;
  for (const S of silk) {
    S.px = S.x; S.py = S.y;
    const [u, v] = evalFluid(S.x, S.y, -1);
    S.x += u * 1.15; S.y += v * 1.15;
    if (++S.age > 150 || Math.hypot(S.x, S.y) > R - 4) {
      const a = (S.age * 2.39996 + frameCount * 0.17) % (Math.PI * 2), r = Math.sqrt(((S.age * 53) % 100) / 100) * (R - 8);
      S.x = S.px = r * Math.cos(a); S.y = S.py = r * Math.sin(a); S.age = 0;
    }
  }
}

function renderScene() {
  const tctx = trail.drawingContext;
  if (frameCount === 1) {
    const bg = tctx.createRadialGradient(HALF, HALF, 16, HALF, HALF, R);
    bg.addColorStop(0, '#09223e'); bg.addColorStop(0.7, '#061529'); bg.addColorStop(1, '#040814');
    tctx.fillStyle = bg; tctx.fillRect(0, 0, W, W);
    // Silky concentric abyssal bands on Frame 1 (zero dot-grid moire)
    for (let r = 18; r < R - 6; r += 13) {
      tctx.strokeStyle = `rgba(38,128,176,${(0.16 + 0.1 * Math.sin(r * 0.18)).toFixed(2)})`;
      tctx.lineWidth = 4.5;
      tctx.beginPath(); tctx.arc(HALF, HALF, r, 0, Math.PI * 2); tctx.stroke();
    }
  } else if (COUPLING) {
    tctx.fillStyle = 'rgba(4,9,20,0.038)';
    tctx.fillRect(0, 0, W, W);
    tctx.save();
    tctx.translate(HALF, HALF);
    tctx.lineCap = 'round';
    for (const S of silk) {
      const sp = Math.hypot(S.x - S.px, S.y - S.py);
      if (sp < 0.03 || sp > 22) continue;
      const lum = clamp(sp * 0.34, 0, 1);
      // Soft volumetric sea-glass under-glow + razor-sharp cerulean core filament
      tctx.strokeStyle = hs(204 - lum * 18, 52 + lum * 18, 0.055 + lum * 0.075);
      tctx.lineWidth = 4.6;
      tctx.beginPath(); tctx.moveTo(S.px, S.py); tctx.lineTo(S.x, S.y); tctx.stroke();
      tctx.strokeStyle = hs(194 - lum * 14, 62 + lum * 28, 0.24 + lum * 0.56);
      tctx.lineWidth = 0.8 + lum * 0.75;
      tctx.beginPath(); tctx.moveTo(S.px, S.py); tctx.lineTo(S.x, S.y); tctx.stroke();
    }
    tctx.restore();
  }

  background(4, 8, 16);
  const ctx = drawingContext;
  ctx.save();
  ctx.beginPath(); ctx.arc(HALF, HALF, R, 0, Math.PI * 2); ctx.clip();
  image(trail, 0, 0);
  ctx.translate(HALF, HALF);

  for (const H of swimmers) {
    const h0 = H.hue, hc = Math.cos(H.ang), hs0 = Math.sin(H.ang), nx = -hs0, ny = hc;
    const ws = 19 + Math.sin(H.phase * 1.15 - 1.2) * 2.3, mx = H.sx[4] - hc * 4, my = H.sy[4] - hs0 * 4;
    const tip = (sgn, f) => [mx + nx * ws * sgn + hc * f, my + ny * ws * sgn + hs0 * f];

    ctx.save();
    ctx.shadowColor = hs(h0, 68, 0.58); ctx.shadowBlur = 13;
    ctx.fillStyle = hs(h0, 62, 0.38); ctx.strokeStyle = hs(h0, 86, 0.92); ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(H.sx[0] + hc * 5, H.sy[0] + hs0 * 5);
    ctx.bezierCurveTo(H.sx[0] + nx * 8, H.sy[0] + ny * 8, ...tip(1, 5), ...tip(1, -7));
    ctx.quadraticCurveTo(H.sx[5] + nx * 4, H.sy[5] + ny * 4, H.sx[10], H.sy[10]);
    ctx.quadraticCurveTo(H.sx[5] - nx * 4, H.sy[5] - ny * 4, ...tip(-1, -7));
    ctx.bezierCurveTo(...tip(-1, 5), H.sx[0] - nx * 8, H.sy[0] - ny * 8, H.sx[0] + hc * 5, H.sy[0] + hs0 * 5);
    ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0; ctx.stroke();

    ctx.strokeStyle = hs(h0, 82, 0.38); ctx.lineWidth = 0.85;
    for (let i = 2; i < 9; i += 2) {
      const u = i / 8, w = (1 - 0.35 * u) * ws * Math.sin(u * Math.PI * 0.85);
      for (const sgn of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(H.sx[i - 1], H.sy[i - 1]);
        ctx.quadraticCurveTo(H.sx[i] + nx * w * 0.5 * sgn, H.sy[i] + ny * w * 0.5 * sgn, H.sx[i + 1] + nx * w * sgn - hc * 3, H.sy[i + 1] + ny * w * sgn - hs0 * 3);
        ctx.stroke();
      }
    }
    ctx.restore();

    ctx.strokeStyle = hs(h0, 94, 0.95); ctx.lineWidth = 1.85;
    ctx.beginPath(); ctx.moveTo(H.sx[0], H.sy[0]);
    for (let i = 1; i < SN; i++) ctx.lineTo(H.sx[i], H.sy[i]);
    ctx.lineTo(H.sx[SN - 1] * 3.2 - H.sx[SN - 2] * 2.2, H.sy[SN - 1] * 3.2 - H.sy[SN - 2] * 2.2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = hs(198, 72, 0.62); ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(HALF, HALF, R, 0, Math.PI * 2); ctx.stroke();
}

function setup() { createCanvas(W, W); pixelDensity(1); trail = createGraphics(W, W); trail.pixelDensity(1); initEcosystem(); }
function draw() { if (frameCount > 1) { stepVortices(); stepSwimmers(); stepSilk(); } renderScene(); }
