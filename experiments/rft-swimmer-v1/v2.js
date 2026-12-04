// RFT Swimmer — V2: Nishikigoi in Caustic Temple Pond
// Upgrades v1 with: (1) high-resolution 160x160 continuous 2D water-surface wave PDE with dipole
// bow wake & crisp Kármán tail-beat ripples (eliminating v1's white snout "headlamp" blob),
// (2) real Snell-law underwater refracted sunlight caustics (-∇²h projected down-right onto the
// pond floor & submerged stones), (3) multi-station phase-lagging silk caudal tail & curved
// pectoral fins, and (4) ukiyo-e corner lily pad + varied notched sakura petals riding ∇h.
// Preserves exact Gray & Hancock (1955) Resistive Force Theory (zero scripted swimming path).

const W = 400;
const ANISOTROPY = 1; // Causal ablation switch: 1 = real RFT (C_perp = 8.5 * C_par), 0 = isotropic (C_perp = C_par)

// Articulated 18-segment elastic spine & CPG parameters
const NS = 18;
const BODY_LEN = 126;
const DS = BODY_LEN / (NS - 1);
const C_PAR = 0.016;
const C_PERP = ANISOTROPY ? 0.136 : 0.016;
const BODY_MASS = 10.5;
const BODY_INERTIA = 14000;

// Free-swimming 2D rigid-frame state (driven strictly by RFT sum of forces & torques)
let bx = 114;
let by = 278;
let bvx = 0;
let bvy = 0;
let theta = -0.68;
let omega = 0;

// Coupled Kuramoto CPG oscillators & elastic spinal curvature joints
let phi = new Float64Array(NS);
let alpha = new Float64Array(NS);
let lxCur = new Float64Array(NS);
let lyCur = new Float64Array(NS);
let lxPrev = new Float64Array(NS);
let lyPrev = new Float64Array(NS);
let wx = new Float64Array(NS);
let wy = new Float64Array(NS);
let segWidth = new Float64Array(NS);
let segArea = new Float64Array(NS);
let turnBias = 0;
let finLagL = 0;
let finLagR = 0;
let tailCurl = 0;
let tailCurlVel = 0;

// High-resolution 160x160 continuous 2D water-surface wave PDE (caustics + specular ripples)
const GN = 160;
const GSIZE = GN * GN;
let hPrev = new Float32Array(GSIZE);
let hCur = new Float32Array(GSIZE);
let hNext = new Float32Array(GSIZE);
let causticsGfx;
let surfGfx;

let petals = [];
let stones = [];

function koiHalfWidth(s) {
  if (s < 0.045) return 15.8 * Math.sqrt(Math.max(0, s / 0.045)) * 0.56;
  const front = Math.pow(Math.sin(Math.min(1, s / 0.33) * Math.PI * 0.5), 0.72);
  const taper = Math.pow(Math.max(0, 1 - Math.max(0, s - 0.22) / 0.78), 1.38);
  return 16.0 * front * taper + 1.5 * (1 - s);
}

function koiLateralArea(s) {
  const torso = 0.7 + 1.25 * Math.sin(Math.min(1, s / 0.85) * Math.PI);
  const caudal = s > 0.72 ? 2.6 * Math.pow((s - 0.72) / 0.28, 1.35) : 0;
  return torso + caudal;
}

function rebuildLocalSpine(outX, outY) {
  outX[0] = 0;
  outY[0] = 0;
  let psi = 0;
  for (let i = 1; i < NS; i++) {
    psi += alpha[i - 1];
    outX[i] = outX[i - 1] - DS * Math.cos(psi);
    outY[i] = outY[i - 1] - DS * Math.sin(psi);
  }
  // Center strictly on area-weighted COM so pure internal bending adds ZERO spurious linear force
  // when C_perp === C_par (exact Gray & Hancock / Purcell ablation!)
  let cx = 0;
  let cy = 0;
  let wSum = 0;
  for (let i = 0; i < NS; i++) {
    cx += outX[i] * segArea[i];
    cy += outY[i] * segArea[i];
    wSum += segArea[i];
  }
  cx /= wSum;
  cy /= wSum;
  for (let i = 0; i < NS; i++) {
    outX[i] -= cx;
    outY[i] -= cy;
  }
}

function syncWorldSpine() {
  const ct = Math.cos(theta);
  const st = Math.sin(theta);
  for (let i = 0; i < NS; i++) {
    wx[i] = bx + ct * lxCur[i] - st * lyCur[i];
    wy[i] = by + st * lxCur[i] + ct * lyCur[i];
  }
}

function injectWave(x, y, amp, radiusCells) {
  const gx = (x / W) * (GN - 1);
  const gy = (y / W) * (GN - 1);
  const r = Math.ceil(radiusCells);
  const x0 = Math.max(2, Math.floor(gx - r));
  const x1 = Math.min(GN - 3, Math.ceil(gx + r));
  const y0 = Math.max(2, Math.floor(gy - r));
  const y1 = Math.min(GN - 3, Math.ceil(gy + r));
  const inv2s2 = 1 / (2 * radiusCells * radiusCells * 0.36);
  for (let iy = y0; iy <= y1; iy++) {
    const dy = iy - gy;
    const row = iy * GN;
    for (let ix = x0; ix <= x1; ix++) {
      const dx = ix - gx;
      hCur[row + ix] += amp * Math.exp(-(dx * dx + dy * dy) * inv2s2);
    }
  }
}

function stepWaterWave() {
  const c2 = 0.22;
  for (let y = 1; y < GN - 1; y++) {
    const row = y * GN;
    const edgeY = Math.min(y, GN - 1 - y);
    for (let x = 1; x < GN - 1; x++) {
      const i = row + x;
      const edge = Math.min(edgeY, x, GN - 1 - x);
      const damp = edge < 12 ? 0.92 + 0.068 * (edge / 12) : 0.9885;
      const lap = hCur[i - 1] + hCur[i + 1] + hCur[i - GN] + hCur[i + GN] - 4 * hCur[i];
      hNext[i] = (2 * hCur[i] - hPrev[i] + c2 * lap) * damp;
    }
  }
  const tmp = hPrev;
  hPrev = hCur;
  hCur = hNext;
  hNext = tmp;
}

function stepSwimmer() {
  // 1. Coupled Kuramoto CPG traveling rostro-caudal wave
  const omega0 = 0.148;
  const kCpg = 0.24;
  const lag = 0.31;
  const dPhi = new Float64Array(NS);
  for (let i = 0; i < NS; i++) {
    let coup = 0;
    if (i > 0) coup += Math.sin(phi[i - 1] - phi[i] - lag);
    if (i < NS - 1) coup += Math.sin(phi[i + 1] - phi[i] + lag);
    dPhi[i] = omega0 + kCpg * coup;
  }
  for (let i = 0; i < NS; i++) phi[i] += dPhi[i];

  // 2. Sensory foraging steering: O(1) wrapped heading error biases ONLY internal spinal arch
  const tSec = frameCount / 60;
  const cueX = 204 + 94 * Math.sin(tSec * 0.44 + 0.5);
  const cueY = 204 - 88 * Math.cos(tSec * 0.34 - 0.15);
  const rawErr = Math.atan2(cueY - by, cueX - bx) - theta;
  const err = Math.atan2(Math.sin(rawErr), Math.cos(rawErr));
  const targetTurn = Math.max(-0.22, Math.min(0.22, err * 0.28));
  turnBias += (targetTurn - turnBias) * 0.08;

  for (let i = 0; i < NS - 1; i++) {
    const s = i / (NS - 2);
    const amp = 0.032 + 0.245 * Math.pow(s, 1.55);
    const turnWeight = 0.54 * (1 - 0.50 * s);
    const targetAlpha = -turnBias * turnWeight + amp * Math.sin(phi[i]);
    alpha[i] += (targetAlpha - alpha[i]) * 0.24;
  }

  finLagL += (Math.max(0, turnBias * 3.5) - finLagL) * 0.12;
  finLagR += (Math.max(0, -turnBias * 3.5) - finLagR) * 0.12;

  // 3. Reconstruct body-frame spine & exact body-frame deformation velocity u_rel
  lxPrev.set(lxCur);
  lyPrev.set(lyCur);
  rebuildLocalSpine(lxCur, lyCur);

  // 4. Exact Gray & Hancock (1955) Resistive Force Theory integrated cleanly with 4 substeps
  const substeps = 4;
  const dt = 1 / substeps;
  let tailVPerp = 0;
  for (let sub = 0; sub < substeps; sub++) {
    const ct = Math.cos(theta);
    const st = Math.sin(theta);
    let fxTot = 0;
    let fyTot = 0;
    let tauTot = 0;

    for (let i = 0; i < NS; i++) {
      const rx = ct * lxCur[i] - st * lyCur[i];
      const ry = st * lxCur[i] + ct * lyCur[i];
      const uxLoc = lxCur[i] - lxPrev[i];
      const uyLoc = lyCur[i] - lyPrev[i];
      const uxW = ct * uxLoc - st * uyLoc;
      const uyW = st * uxLoc + ct * uyLoc;

      const vx = bvx - omega * ry + uxW;
      const vy = bvy + omega * rx + uyW;

      const iPrev = Math.max(0, i - 1);
      const iNext = Math.min(NS - 1, i + 1);
      const dtxL = lxCur[iPrev] - lxCur[iNext];
      const dtyL = lyCur[iPrev] - lyCur[iNext];
      const dtl = Math.hypot(dtxL, dtyL) || 1;
      const txL = dtxL / dtl;
      const tyL = dtyL / dtl;
      const tx = ct * txL - st * tyL;
      const ty = st * txL + ct * tyL;
      const nx = -ty;
      const ny = tx;

      const vPar = vx * tx + vy * ty;
      const vPerp = vx * nx + vy * ny;
      const area = segArea[i];

      const fPar = -area * C_PAR * vPar;
      const fPerp = -area * C_PERP * vPerp;

      const fx = fPar * tx + fPerp * nx;
      const fy = fPar * ty + fPerp * ny;
      fxTot += fx;
      fyTot += fy;
      tauTot += rx * fy - ry * fx;

      if (sub === 0) {
        const px = bx + rx;
        const py = by + ry;
        if (i === 0) {
          // Physical submerged bow dipole (gentle crest ahead + counter-trough behind -> crisp Kelvin V-wake, zero white headlamp!)
          const fwdSp = Math.max(0, vPar);
          if (fwdSp > 0.08) {
            injectWave(px + tx * 4, py + ty * 4, fwdSp * 0.055, 2.4);
            injectWave(px - tx * 6, py - ty * 6, -fwdSp * 0.048, 2.6);
          }
        } else if (i >= 11 && i % 2 === 1) {
          // Crisp alternating Kármán tail-beat ripples driven by real lateral pushing velocity
          injectWave(px + nx * 5, py + ny * 5, -vPerp * 0.082 * (i / NS), 2.5);
          injectWave(px - nx * 5, py - ny * 5, vPerp * 0.068 * (i / NS), 2.5);
        }
        if (i === NS - 1) tailVPerp = vPerp;
      }
    }

    bvx += (fxTot / BODY_MASS) * dt;
    bvy += (fyTot / BODY_MASS) * dt;
    bx += bvx * dt;
    by += bvy * dt;
    omega += (tauTot / BODY_INERTIA) * dt;
    theta += omega * dt;
  }

  // Passive elastic silk-tail curl driven by real hydrodynamic lateral tail velocity
  const targetCurl = Math.max(-0.55, Math.min(0.55, -tailVPerp * 0.14));
  tailCurlVel = (tailCurlVel + (targetCurl - tailCurl) * 0.14) * 0.76;
  tailCurl += tailCurlVel;

  syncWorldSpine();

  // Step 160x160 2D wave PDE (3 substeps keeps physical ripple propagation graceful across the pond)
  stepWaterWave();
  stepWaterWave();
  stepWaterWave();

  // Floating sakura/camellia petals gently advected and rotated by live surface wave gradient ∇h
  for (let i = 0; i < petals.length; i++) {
    const p = petals[i];
    const gx = Math.max(2, Math.min(GN - 3, Math.round((p.x / W) * (GN - 1))));
    const gy = Math.max(2, Math.min(GN - 3, Math.round((p.y / W) * (GN - 1))));
    const idx = gy * GN + gx;
    const dhx = hCur[idx + 1] - hCur[idx - 1];
    const dhy = hCur[idx + GN] - hCur[idx - GN];
    p.vx = (p.vx - dhx * 0.72) * 0.94;
    p.vy = (p.vy - dhy * 0.72) * 0.94;
    p.x += p.vx;
    p.y += p.vy;
    p.ang += (dhx - dhy) * 0.14 + p.spin;
    if (p.x < 18) { p.x = 18; p.vx = Math.abs(p.vx) * 0.5; }
    if (p.x > W - 18) { p.x = W - 18; p.vx = -Math.abs(p.vx) * 0.5; }
    if (p.y < 18) { p.y = 18; p.vy = Math.abs(p.vy) * 0.5; }
    if (p.y > W - 18) { p.y = W - 18; p.vy = -Math.abs(p.vy) * 0.5; }
  }
}

function setup() {
  createCanvas(W, W);
  pixelDensity(1);
  causticsGfx = createGraphics(GN, GN);
  causticsGfx.pixelDensity(1);
  surfGfx = createGraphics(GN, GN);
  surfGfx.pixelDensity(1);

  for (let i = 0; i < NS; i++) {
    const s = i / (NS - 1);
    segWidth[i] = koiHalfWidth(s);
    segArea[i] = koiLateralArea(s);
    phi[i] = -i * 0.31 + 0.14 * Math.sin(i * 1.1);
  }
  for (let i = 0; i < NS - 1; i++) {
    const s = i / (NS - 2);
    const amp = 0.032 + 0.245 * Math.pow(s, 1.55);
    alpha[i] = amp * Math.sin(phi[i]);
  }
  rebuildLocalSpine(lxCur, lyCur);
  lxPrev.set(lxCur);
  lyPrev.set(lyCur);
  syncWorldSpine();

  // Submerged smooth slate & moss river stones resting deep on the temple pond bed
  stones = [
    { x: 96,  y: 128, rx: 54, ry: 38, a: 0.32,  c: [20, 44, 46] },
    { x: 314, y: 112, rx: 62, ry: 42, a: -0.38, c: [17, 38, 42] },
    { x: 292, y: 318, rx: 68, ry: 46, a: 0.24,  c: [15, 34, 38] },
    { x: 84,  y: 322, rx: 50, ry: 34, a: -0.46, c: [16, 36, 40] },
    { x: 204, y: 214, rx: 58, ry: 40, a: 0.14,  c: [18, 41, 44] },
    { x: 212, y: 92,  rx: 42, ry: 28, a: 0.55,  c: [19, 43, 45] },
  ];

  // Five varied notched blush-ivory sakura/camellia petals floating on the pond surface
  petals = [
    { x: 266, y: 146, vx: 0, vy: 0, ang: 0.45,  spin: 0.0022,  r: 8.2, tint: [246, 206, 206] },
    { x: 254, y: 158, vx: 0, vy: 0, ang: -1.2,  spin: -0.0018, r: 5.6, tint: [242, 194, 198] },
    { x: 142, y: 132, vx: 0, vy: 0, ang: 2.15,  spin: -0.0016, r: 7.0, tint: [248, 214, 212] },
    { x: 286, y: 274, vx: 0, vy: 0, ang: -0.85, spin: 0.0020,  r: 7.6, tint: [244, 200, 202] },
    { x: 112, y: 224, vx: 0, vy: 0, ang: 1.35,  spin: 0.0014,  r: 5.8, tint: [246, 212, 210] },
  ];
}

function sampleSpine(s) {
  const f = Math.max(0, Math.min(NS - 1.0001, s * (NS - 1)));
  const i0 = f | 0;
  const t = f - i0;
  const iM = Math.max(0, i0 - 1);
  const i1 = Math.min(NS - 1, i0 + 1);
  const i2 = Math.min(NS - 1, i0 + 2);

  const t2 = t * t;
  const t3 = t2 * t;
  const x = 0.5 * ((2 * wx[i0]) + (-wx[iM] + wx[i1]) * t + (2 * wx[iM] - 5 * wx[i0] + 4 * wx[i1] - wx[i2]) * t2 + (-wx[iM] + 3 * wx[i0] - 3 * wx[i1] + wx[i2]) * t3);
  const y = 0.5 * ((2 * wy[i0]) + (-wy[iM] + wy[i1]) * t + (2 * wy[iM] - 5 * wy[i0] + 4 * wy[i1] - wy[i2]) * t2 + (-wy[iM] + 3 * wy[i0] - 3 * wy[i1] + wy[i2]) * t3);

  const dx = 0.5 * ((-wx[iM] + wx[i1]) + 2 * (2 * wx[iM] - 5 * wx[i0] + 4 * wx[i1] - wx[i2]) * t + 3 * (-wx[iM] + 3 * wx[i0] - 3 * wx[i1] + wx[i2]) * t2);
  const dy = 0.5 * ((-wy[iM] + wy[i1]) + 2 * (2 * wy[iM] - 5 * wy[i0] + 4 * wy[i1] - wy[i2]) * t + 3 * (-wy[iM] + 3 * wy[i0] - 3 * wy[i1] + wy[i2]) * t2);
  const dl = Math.hypot(dx, dy) || 1;
  const tx = -dx / dl;
  const ty = -dy / dl;
  const nx = -ty;
  const ny = tx;
  return { x, y, tx, ty, nx, ny, w: koiHalfWidth(s) };
}

function drawGossamerFin(base, side, len, span, sweep, rays, col, shadowOffset) {
  const ox = shadowOffset ? shadowOffset[0] : 0;
  const oy = shadowOffset ? shadowOffset[1] : 0;
  const bx0 = base.x + ox + base.nx * side * (base.w * 0.76);
  const by0 = base.y + oy + base.ny * side * (base.w * 0.76);
  const dirX = base.nx * side * Math.cos(sweep) - base.tx * Math.sin(sweep);
  const dirY = base.ny * side * Math.cos(sweep) - base.ty * Math.sin(sweep);
  const perpX = -base.tx;
  const perpY = -base.ty;

  noStroke();
  fill(col[0], col[1], col[2], col[3]);
  beginShape();
  vertex(bx0 + base.tx * 4, by0 + base.ty * 4);
  for (let i = 0; i <= 18; i++) {
    const u = i / 18;
    const arch = Math.sin(u * Math.PI);
    const out = len * (0.24 + 0.80 * Math.pow(arch, 0.68));
    const back = span * (u - 0.14) + Math.pow(u, 2) * 3.5;
    vertex(bx0 + dirX * out + perpX * back, by0 + dirY * out + perpY * back);
  }
  vertex(bx0 + perpX * (span * 0.78) - base.nx * side * 2.5, by0 + perpY * (span * 0.78) - base.ny * side * 2.5);
  endShape(CLOSE);

  if (!shadowOffset && rays > 0) {
    // Soft pearlescent leading-edge ray + sheer silk fin veins
    for (let r = 1; r < rays; r++) {
      const u = r / rays;
      const arch = Math.sin(u * Math.PI);
      const out = len * (0.24 + 0.76 * Math.pow(arch, 0.68));
      const back = span * (u - 0.14) + Math.pow(u, 2) * 3.5;
      stroke(250, 245, 236, (r === 1 ? 84 : 46) * arch);
      strokeWeight(r === 1 ? 1.05 : 0.62);
      line(bx0, by0, bx0 + dirX * out + perpX * back, by0 + dirY * out + perpY * back);
    }
  }
}

function drawCaudalTail(shadowOffset) {
  const ox = shadowOffset ? shadowOffset[0] : 0;
  const oy = shadowOffset ? shadowOffset[1] : 0;
  const ped = sampleSpine(0.86);
  const tip = sampleSpine(1.0);
  // Multi-station curved silk caudal tail bending smoothly with real passive tailCurl lag
  const baseAng = Math.atan2(-tip.ty, -tip.tx);
  const tailLen = 38;
  const tailSpread = 21;

  function tailPoint(fracLen, uLat) {
    const ang = baseAng + tailCurl * Math.pow(fracLen, 1.35);
    const bxDir = Math.cos(ang);
    const byDir = Math.sin(ang);
    const nxDir = -byDir;
    const nyDir = bxDir;
    const spread = tailSpread * Math.pow(fracLen, 0.88);
    return [
      tip.x + ox + bxDir * (tailLen * fracLen) + nxDir * (uLat * spread),
      tip.y + oy + byDir * (tailLen * fracLen) + nyDir * (uLat * spread),
    ];
  }

  noStroke();
  fill(shadowOffset ? 4 : 246, shadowOffset ? 13 : 240, shadowOffset ? 16 : 230, shadowOffset ? 48 : 88);
  beginShape();
  vertex(ped.x + ox + ped.nx * 2.6, ped.y + oy + ped.ny * 2.6);
  for (let i = 1; i <= 6; i++) {
    const [px, py] = tailPoint(i / 6, -1);
    vertex(px, py);
  }
  for (let i = 0; i <= 26; i++) {
    const u = (i / 26) * 2 - 1;
    const fork = 0.72 + 0.36 * Math.pow(Math.abs(u), 1.32) - 0.12 * Math.pow(u, 4);
    const [px, py] = tailPoint(fork, u);
    vertex(px, py);
  }
  for (let i = 6; i >= 1; i--) {
    const [px, py] = tailPoint(i / 6, 1);
    vertex(px, py);
  }
  vertex(ped.x + ox - ped.nx * 2.6, ped.y + oy - ped.ny * 2.6);
  endShape(CLOSE);

  if (!shadowOffset) {
    // Curved translucent silk caudal fin rays following the elastic tail curl
    noFill();
    for (let r = -7; r <= 7; r++) {
      const u = r / 7.2;
      const fork = 0.72 + 0.34 * Math.pow(Math.abs(u), 1.32) - 0.12 * Math.pow(u, 4);
      const [m1x, m1y] = tailPoint(fork * 0.45, u * 0.85);
      const [m2x, m2y] = tailPoint(fork * 0.78, u * 0.96);
      const [ex, ey] = tailPoint(fork, u);
      stroke(254, 248, 240, 74 - Math.abs(r) * 4);
      strokeWeight(0.75);
      bezier(ped.x, ped.y, m1x, m1y, m2x, m2y, ex, ey);
    }
  }
}

function drawBodyPatch(sCenter, sRad, latCenter, latRad, col) {
  noStroke();
  fill(col[0], col[1], col[2], col[3]);
  beginShape();
  for (let i = 0; i <= 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const wob = 1 + 0.14 * Math.sin(a * 3 + sCenter * 9) + 0.08 * Math.cos(a * 2 - latCenter * 5);
    const s = Math.max(0.02, Math.min(0.94, sCenter + Math.cos(a) * sRad * wob));
    const sp = sampleSpine(s);
    const lat = Math.max(-0.92, Math.min(0.92, latCenter + Math.sin(a) * latRad * wob));
    vertex(sp.x + sp.nx * (lat * sp.w), sp.y + sp.ny * (lat * sp.w));
  }
  endShape(CLOSE);
}

function drawKoi(isShadow) {
  const shOff = isShadow ? [13, 17] : null;
  const ox = isShadow ? 13 : 0;
  const oy = isShadow ? 17 : 0;

  const pecBase = sampleSpine(0.24);
  const pelBase = sampleSpine(0.54);
  const finCol = isShadow ? [4, 13, 16, 44] : [246, 240, 230, 78];
  drawGossamerFin(pecBase, 1, 26 + finLagL * 5, 23, 0.34 - finLagL * 0.12, isShadow ? 0 : 9, finCol, shOff);
  drawGossamerFin(pecBase, -1, 26 + finLagR * 5, 23, 0.34 - finLagR * 0.12, isShadow ? 0 : 9, finCol, shOff);
  drawGossamerFin(pelBase, 1, 14, 14, 0.48, isShadow ? 0 : 5, isShadow ? [4, 13, 16, 34] : [244, 238, 228, 62], shOff);
  drawGossamerFin(pelBase, -1, 14, 14, 0.48, isShadow ? 0 : 5, isShadow ? [4, 13, 16, 34] : [244, 238, 228, 62], shOff);

  drawCaudalTail(shOff);

  const stations = 38;
  const samples = [];
  for (let i = 0; i <= stations; i++) samples.push(sampleSpine(i / stations));

  noStroke();
  if (isShadow) {
    for (let pass = 0; pass < 2; pass++) {
      const expand = pass === 0 ? 1.18 : 1.0;
      fill(4, 13, 16, pass === 0 ? 30 : 52);
      beginShape();
      for (let i = 0; i <= stations; i++) vertex(samples[i].x + ox + samples[i].nx * samples[i].w * expand, samples[i].y + oy + samples[i].ny * samples[i].w * expand);
      for (let i = stations; i >= 0; i--) vertex(samples[i].x + ox - samples[i].nx * samples[i].w * expand, samples[i].y + oy - samples[i].ny * samples[i].w * expand);
      endShape(CLOSE);
    }
    return;
  }

  // Cool submerged pearl flank -> warm porcelain ivory inner body
  fill(214, 214, 206);
  beginShape();
  for (let i = 0; i <= stations; i++) vertex(samples[i].x + samples[i].nx * samples[i].w, samples[i].y + samples[i].ny * samples[i].w);
  for (let i = stations; i >= 0; i--) vertex(samples[i].x - samples[i].nx * samples[i].w, samples[i].y - samples[i].ny * samples[i].w);
  endShape(CLOSE);

  fill(247, 242, 231);
  beginShape();
  for (let i = 0; i <= stations; i++) vertex(samples[i].x + samples[i].nx * samples[i].w * 0.86, samples[i].y + samples[i].ny * samples[i].w * 0.86);
  for (let i = stations; i >= 0; i--) vertex(samples[i].x - samples[i].nx * samples[i].w * 0.86, samples[i].y - samples[i].ny * samples[i].w * 0.86);
  endShape(CLOSE);

  // Body-mapped Kohaku/Sanke vermilion lacquer hi markings + rich inner depth + sumi accents
  drawBodyPatch(0.14, 0.088, 0.05, 0.58, [206, 62, 34, 232]);
  drawBodyPatch(0.37, 0.138, -0.13, 0.74, [216, 68, 38, 235]);
  drawBodyPatch(0.36, 0.085, -0.10, 0.44, [232, 92, 50, 95]); // warm sunlit lacquer sheen
  drawBodyPatch(0.65, 0.108, 0.15, 0.66, [202, 58, 32, 228]);
  drawBodyPatch(0.28, 0.044, 0.42, 0.28, [30, 34, 40, 195]);
  drawBodyPatch(0.54, 0.048, -0.36, 0.30, [28, 32, 38, 188]);

  // Sunlit dorsal ridge & undulating translucent dorsal fin veil
  noFill();
  stroke(255, 252, 242, 74);
  strokeWeight(4.4);
  beginShape();
  for (let i = 3; i <= 27; i++) vertex(samples[i].x, samples[i].y);
  endShape();

  stroke(252, 247, 238, 138);
  strokeWeight(1.85);
  beginShape();
  for (let i = 10; i <= 28; i++) {
    const sp = samples[i];
    const u = (i - 10) / 18;
    const sway = Math.sin(phi[Math.min(NS - 1, Math.round(u * 8 + 5))] - 0.8) * 4.0 * Math.sin(u * Math.PI);
    vertex(sp.x + sp.nx * sway, sp.y + sp.ny * sway);
  }
  endShape();

  // Glossy dark eyes & delicate sensory barbels
  const eyePos = sampleSpine(0.085);
  noStroke();
  fill(20, 24, 28);
  circle(eyePos.x + eyePos.nx * (eyePos.w * 0.78), eyePos.y + eyePos.ny * (eyePos.w * 0.78), 3.4);
  circle(eyePos.x - eyePos.nx * (eyePos.w * 0.78), eyePos.y - eyePos.ny * (eyePos.w * 0.78), 3.4);
  fill(238, 244, 246, 165);
  circle(eyePos.x + eyePos.nx * (eyePos.w * 0.78) - 0.5, eyePos.y + eyePos.ny * (eyePos.w * 0.78) - 0.5, 1.0);
  circle(eyePos.x - eyePos.nx * (eyePos.w * 0.78) - 0.5, eyePos.y - eyePos.ny * (eyePos.w * 0.78) - 0.5, 1.0);

  const snout = sampleSpine(0.024);
  noFill();
  stroke(238, 226, 212, 150);
  strokeWeight(0.85);
  for (const side of [-1, 1]) {
    const sx = snout.x + snout.nx * side * 3.2;
    const sy = snout.y + snout.ny * side * 3.2;
    bezier(
      sx, sy,
      sx + snout.tx * 4 + snout.nx * side * 5, sy + snout.ty * 4 + snout.ny * side * 5,
      sx + snout.tx * 2 + snout.nx * side * 9, sy + snout.ty * 2 + snout.ny * side * 9,
      sx - snout.tx * 2 + snout.nx * side * 11, sy - snout.ty * 2 + snout.ny * side * 11,
    );
  }
}

function drawPondFloorAndCaustics() {
  // Serene sunlit upper-left -> deep jade-teal lower-right temple pond floor
  noStroke();
  for (let band = 0; band < 40; band++) {
    const t = band / 39;
    fill(22 - t * 11, 50 - t * 21, 54 - t * 20);
    rect(0, band * 10, W, 11);
  }
  // Soft low-contrast submerged river stones
  for (let i = 0; i < stones.length; i++) {
    const st = stones[i];
    push();
    translate(st.x, st.y);
    rotate(st.a);
    fill(st.c[0], st.c[1], st.c[2], 78);
    ellipse(0, 0, st.rx * 2, st.ry * 2);
    fill(st.c[0] + 8, st.c[1] + 13, st.c[2] + 12, 42);
    ellipse(-st.rx * 0.14, -st.ry * 0.14, st.rx * 1.4, st.ry * 1.3);
    pop();
  }

  // Real Snell-law underwater refracted sunlight caustics (-∇²h projected down-right onto pond bed!)
  causticsGfx.loadPixels();
  const cpix = causticsGfx.pixels;
  for (let y = 1; y < GN - 1; y++) {
    const row = y * GN;
    for (let x = 1; x < GN - 1; x++) {
      const i = row + x;
      const focus = -(hCur[i - 1] + hCur[i + 1] + hCur[i - GN] + hCur[i + GN] - 4 * hCur[i]);
      const p4 = i * 4;
      if (focus > 0.004) {
        const s = Math.min(1, focus * 11.5);
        cpix[p4] = 152 + 78 * s;
        cpix[p4 + 1] = 216 + 34 * s;
        cpix[p4 + 2] = 198 + 30 * s;
        cpix[p4 + 3] = Math.min(105, Math.pow(s, 1.2) * 98);
      } else {
        cpix[p4] = 0;
        cpix[p4 + 1] = 0;
        cpix[p4 + 2] = 0;
        cpix[p4 + 3] = 0;
      }
    }
  }
  causticsGfx.updatePixels();
  // Project refracted caustics slightly down-right matching overhead light angle
  image(causticsGfx, 10, 14, W, W);
}

function drawWaterSurfaceOverlay() {
  // Crisp high-res 160x160 liquid-glass surface normal highlights & subtle dark troughs over the koi
  surfGfx.loadPixels();
  const pix = surfGfx.pixels;
  for (let y = 0; y < GN; y++) {
    const ym = y > 0 ? y - 1 : 0;
    const yp = y < GN - 1 ? y + 1 : GN - 1;
    const row = y * GN;
    for (let x = 0; x < GN; x++) {
      const xm = x > 0 ? x - 1 : 0;
      const xp = x < GN - 1 ? x + 1 : GN - 1;
      const gx = hCur[row + xp] - hCur[row + xm];
      const gy = hCur[yp * GN + x] - hCur[ym * GN + x];
      const lit = -gx * 0.66 - gy * 0.75;
      const p4 = (row + x) * 4;
      if (lit > 0.005) {
        const s = Math.min(1, lit * 3.1);
        const spec = Math.pow(s, 1.65);
        pix[p4] = 212 + 40 * spec;
        pix[p4 + 1] = 236 + 18 * spec;
        pix[p4 + 2] = 232 + 18 * spec;
        pix[p4 + 3] = Math.min(155, s * 86 + spec * 72);
      } else if (lit < -0.005) {
        const s = Math.min(1, -lit * 2.5);
        pix[p4] = 5;
        pix[p4 + 1] = 18;
        pix[p4 + 2] = 22;
        pix[p4 + 3] = Math.min(95, s * 88);
      } else {
        pix[p4] = 0;
        pix[p4 + 1] = 0;
        pix[p4 + 2] = 0;
        pix[p4 + 3] = 0;
      }
    }
  }
  surfGfx.updatePixels();
  image(surfGfx, 0, 0, W, W);
}

function drawCornerLilyPad() {
  // Subtle tranquil Japanese mossy lily-pad tucked at upper-left margin (sways slightly with local wave!)
  const idx = 16 * GN + 14;
  const swayX = (hCur[idx + 1] - hCur[idx - 1]) * 12;
  const swayY = (hCur[idx + GN] - hCur[idx - GN]) * 12;
  const lx = 34 + swayX;
  const ly = 38 + swayY;

  // Soft underwater pad shadow
  push();
  translate(lx + 12, ly + 15);
  noStroke();
  fill(4, 13, 16, 56);
  beginShape();
  vertex(0, 0);
  for (let i = 0; i <= 32; i++) {
    const a = 0.42 + (i / 32) * (Math.PI * 2 - 0.56);
    const rr = 56 + 2.5 * Math.sin(a * 5);
    vertex(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  endShape(CLOSE);
  pop();

  // Translucent moss-jade floating pad with subtle radial leaf veins
  push();
  translate(lx, ly);
  noStroke();
  fill(34, 72, 58, 224);
  beginShape();
  vertex(0, 0);
  for (let i = 0; i <= 32; i++) {
    const a = 0.42 + (i / 32) * (Math.PI * 2 - 0.56);
    const rr = 56 + 2.5 * Math.sin(a * 5);
    vertex(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  endShape(CLOSE);
  // Subtle warm sunlit rim sheen
  noFill();
  stroke(92, 136, 108, 72);
  strokeWeight(1.0);
  for (let v = 0; v < 9; v++) {
    const a = 0.72 + v * 0.62;
    line(0, 0, Math.cos(a) * 51, Math.sin(a) * 51);
  }
  pop();
}

function drawPetals() {
  for (let i = 0; i < petals.length; i++) {
    const p = petals[i];
    push();
    translate(p.x + 10, p.y + 13);
    rotate(p.ang);
    noStroke();
    fill(4, 13, 16, 44);
    ellipse(0, 0, p.r * 2.0, p.r * 1.42);
    pop();

    push();
    translate(p.x, p.y);
    rotate(p.ang);
    noStroke();
    fill(p.tint[0], p.tint[1], p.tint[2], 234);
    beginShape();
    for (let k = 0; k <= 18; k++) {
      const a = (k / 18) * Math.PI * 2;
      const notch = 1 - 0.22 * Math.exp(-Math.pow((a - Math.PI) / 0.30, 2));
      vertex(Math.cos(a) * p.r * notch, Math.sin(a) * p.r * 0.74 * notch);
    }
    endShape(CLOSE);
    fill(222, 146, 152, 128);
    ellipse(p.r * 0.28, 0, p.r * 0.72, p.r * 0.42);
    pop();
  }
}

function draw() {
  if (frameCount > 1) {
    stepSwimmer();
  }

  drawPondFloorAndCaustics();
  drawKoi(true);
  drawKoi(false);
  drawWaterSurfaceOverlay();
  drawCornerLilyPad();
  drawPetals();
}
