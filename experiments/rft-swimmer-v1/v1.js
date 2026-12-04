// RFT Swimmer — V1: Nishikigoi (Coupled CPG + Gray & Hancock Resistive Force Theory + 2D Wave Surface)
// Zero scripted swimming path: 18-segment articulated elastic spine driven by a coupled Kuramoto CPG
// traveling wave; exact anisotropic fluid drag (C_perp >> C_par) generates 100% of forward propulsion
// and hydrodynamic turning torque. Lateral segment forces excite a continuous 2D damped water-surface
// wave PDE whose specular ripples shimmer over the submerged koi and nudge floating camellia petals.

const W = 400;
const ANISOTROPY = 1; // Causal ablation switch: 1 = real RFT (C_perp = 8.5 * C_par), 0 = isotropic (C_perp = C_par)

// Articulated spine & CPG parameters
const NS = 18;
const BODY_LEN = 124;
const DS = BODY_LEN / (NS - 1);
const C_PAR = 0.016;
const C_PERP = ANISOTROPY ? 0.136 : 0.016; // 8.5x drag anisotropy in intact koi; 1.0x in causal control
const BODY_MASS = 10.5;
const BODY_INERTIA = 14000;

// Free-swimming 2D rigid-frame state (NO scripted path: driven solely by RFT sum of forces & torques)
let bx = 112;
let by = 278;
let bvx = 0;
let bvy = 0;
let theta = -0.68;
let omega = 0;

// Coupled Kuramoto CPG phase oscillators & muscular curvature joints
let phi = new Float64Array(NS);
let alpha = new Float64Array(NS);
let lxCur = new Float64Array(NS);
let lyCur = new Float64Array(NS);
let lxPrev = new Float64Array(NS);
let lyPrev = new Float64Array(NS);
let wx = new Float64Array(NS);
let wy = new Float64Array(NS);
let segWeight = new Float64Array(NS);
let segWidth = new Float64Array(NS);
let segArea = new Float64Array(NS);
let turnBias = 0;
let finLagL = 0;
let finLagR = 0;

// Continuous 2D water-surface wave PDE (100x100 grid composited smoothly at 400x400)
const GN = 100;
const GSIZE = GN * GN;
let hPrev = new Float32Array(GSIZE);
let hCur = new Float32Array(GSIZE);
let hNext = new Float32Array(GSIZE);
let surfGfx;

// Floating camellia petals drifting passively on the 2D water-surface wave gradient
let petals = [];
// Deep submerged river stones (soft low-contrast pond floor depth)
let stones = [];

function koiHalfWidth(s) {
  // Natural Nishikigoi top-down dorsal silhouette (rounded snout -> broad shoulders -> sleek peduncle)
  if (s < 0.04) return 15.2 * Math.sqrt(Math.max(0, s / 0.04)) * 0.58;
  const front = Math.pow(Math.sin(Math.min(1, s / 0.34) * Math.PI * 0.5), 0.72);
  const taper = Math.pow(Math.max(0, 1 - Math.max(0, s - 0.22) / 0.78), 1.38);
  return 15.6 * front * taper + 1.4 * (1 - s);
}

function koiLateralArea(s) {
  // Effective lateral hydrodynamic pushing depth (body height + dorsal fin + tall sweeping caudal tail!)
  const torso = 0.7 + 1.25 * Math.sin(Math.min(1, s / 0.85) * Math.PI);
  const caudal = s > 0.72 ? 2.6 * Math.pow((s - 0.72) / 0.28, 1.35) : 0;
  return torso + caudal;
}

function rebuildLocalSpine(outX, outY) {
  // Build articulated spine from snout (0) to tail tip (NS-1) in body frame (+x forward)
  outX[0] = 0;
  outY[0] = 0;
  let psi = 0;
  for (let i = 1; i < NS; i++) {
    psi += alpha[i - 1];
    outX[i] = outX[i - 1] - DS * Math.cos(psi);
    outY[i] = outY[i - 1] - DS * Math.sin(psi);
  }
  // Center strictly on area-weighted COM so pure internal bending adds ZERO spurious linear momentum
  // when C_perp === C_par (exact Gray & Hancock / Purcell propulsion ablation!)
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
  const inv2s2 = 1 / (2 * radiusCells * radiusCells * 0.38);
  for (let iy = y0; iy <= y1; iy++) {
    const dy = iy - gy;
    const row = iy * GN;
    for (let ix = x0; ix <= x1; ix++) {
      const dx = ix - gx;
      const w = Math.exp(-(dx * dx + dy * dy) * inv2s2);
      hCur[row + ix] += amp * w;
    }
  }
}

function stepWaterWave() {
  const c2 = 0.21;
  for (let y = 1; y < GN - 1; y++) {
    const row = y * GN;
    const edgeY = Math.min(y, GN - 1 - y);
    for (let x = 1; x < GN - 1; x++) {
      const i = row + x;
      const edge = Math.min(edgeY, x, GN - 1 - x);
      const damp = edge < 9 ? 0.92 + 0.066 * (edge / 9) : 0.986;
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
  // 1. Coupled Kuramoto CPG along the spine (rostro-caudal traveling neuromuscular wave)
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

  // 2. Sensory foraging steering: O(1) wrapped angle error biases ONLY internal spinal arch alpha[i]
  const tSec = frameCount / 60;
  const cueX = 200 + 96 * Math.sin(tSec * 0.44 + 0.5);
  const cueY = 200 - 90 * Math.cos(tSec * 0.34 - 0.15);
  const rawErr = Math.atan2(cueY - by, cueX - bx) - theta;
  const err = Math.atan2(Math.sin(rawErr), Math.cos(rawErr));
  const targetTurn = Math.max(-0.22, Math.min(0.22, err * 0.28));
  turnBias += (targetTurn - turnBias) * 0.08;

  // Elastic muscle relaxation toward CPG target curvature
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

      // Exact linear Gray & Hancock (1955) RFT drag (guarantees zero net force when C_perp === C_par!)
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
          const fwdSp = Math.max(0, vPar);
          if (fwdSp > 0.08) injectWave(px, py, fwdSp * 0.18, 2.2);
        } else if (i >= 11 && i % 2 === 1) {
          injectWave(px + nx * 3.5, py + ny * 3.5, -vPerp * 0.12 * (i / NS), 2.3);
        }
      }
    }

    bvx += (fxTot / BODY_MASS) * dt;
    bvy += (fyTot / BODY_MASS) * dt;
    bx += bvx * dt;
    by += bvy * dt;
    omega += (tauTot / BODY_INERTIA) * dt;
    theta += omega * dt;
  }

  syncWorldSpine();

  // Step 2D pond water-surface wave PDE (2 substeps for crisp wave propagation speed)
  stepWaterWave();
  stepWaterWave();

  // Step floating camellia petals advected gently by the live 2D water wave gradient ∇h
  for (let i = 0; i < petals.length; i++) {
    const p = petals[i];
    const gx = Math.max(2, Math.min(GN - 3, Math.round((p.x / W) * (GN - 1))));
    const gy = Math.max(2, Math.min(GN - 3, Math.round((p.y / W) * (GN - 1))));
    const idx = gy * GN + gx;
    const dhx = hCur[idx + 1] - hCur[idx - 1];
    const dhy = hCur[idx + GN] - hCur[idx - GN];
    p.vx = (p.vx - dhx * 0.42) * 0.94;
    p.vy = (p.vy - dhy * 0.42) * 0.94;
    p.x += p.vx;
    p.y += p.vy;
    p.ang += (dhx - dhy) * 0.08 + p.spin;
    // Soft pond containment for floating petals
    if (p.x < 18) { p.x = 18; p.vx = Math.abs(p.vx) * 0.5; }
    if (p.x > W - 18) { p.x = W - 18; p.vx = -Math.abs(p.vx) * 0.5; }
    if (p.y < 18) { p.y = 18; p.vy = Math.abs(p.vy) * 0.5; }
    if (p.y > W - 18) { p.y = W - 18; p.vy = -Math.abs(p.vy) * 0.5; }
  }
}

function setup() {
  createCanvas(W, W);
  pixelDensity(1);
  surfGfx = createGraphics(GN, GN);
  surfGfx.pixelDensity(1);

  for (let i = 0; i < NS; i++) {
    const s = i / (NS - 1);
    segWidth[i] = koiHalfWidth(s);
    segWeight[i] = 0.25 + segWidth[i] * segWidth[i] * 0.045;
    segArea[i] = koiLateralArea(s);
    // Initialize near traveling-wave phase with slight natural offset so CPG locks cleanly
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

  // Subtle submerged river stones far beneath the clear water surface
  stones = [
    { x: 92, y: 118, rx: 48, ry: 34, a: 0.35, c: [16, 36, 40] },
    { x: 312, y: 108, rx: 56, ry: 38, a: -0.4, c: [14, 32, 37] },
    { x: 286, y: 318, rx: 62, ry: 42, a: 0.22, c: [12, 28, 34] },
    { x: 86, y: 314, rx: 44, ry: 30, a: -0.5, c: [14, 30, 35] },
    { x: 205, y: 208, rx: 52, ry: 36, a: 0.15, c: [15, 34, 38] },
  ];

  // Three delicate floating pale-blush camellia petals resting on the water surface
  petals = [
    { x: 266, y: 142, vx: 0, vy: 0, ang: 0.4, spin: 0.0025, r: 7.5 },
    { x: 138, y: 126, vx: 0, vy: 0, ang: 2.1, spin: -0.0018, r: 6.2 },
    { x: 284, y: 274, vx: 0, vy: 0, ang: -0.9, spin: 0.0021, r: 6.8 },
  ];
}

// Compute smooth spine point, tangent, normal, and half-width at normalized body coordinate s ∈ [0, 1]
function sampleSpine(s) {
  const f = Math.max(0, Math.min(NS - 1.0001, s * (NS - 1)));
  const i0 = f | 0;
  const t = f - i0;
  const iM = Math.max(0, i0 - 1);
  const i1 = Math.min(NS - 1, i0 + 1);
  const i2 = Math.min(NS - 1, i0 + 2);

  // Catmull-Rom cubic interpolation for C1-smooth curve with zero angular kinks
  const t2 = t * t;
  const t3 = t2 * t;
  const x = 0.5 * ((2 * wx[i0]) + (-wx[iM] + wx[i1]) * t + (2 * wx[iM] - 5 * wx[i0] + 4 * wx[i1] - wx[i2]) * t2 + (-wx[iM] + 3 * wx[i0] - 3 * wx[i1] + wx[i2]) * t3);
  const y = 0.5 * ((2 * wy[i0]) + (-wy[iM] + wy[i1]) * t + (2 * wy[iM] - 5 * wy[i0] + 4 * wy[i1] - wy[i2]) * t2 + (-wy[iM] + 3 * wy[i0] - 3 * wy[i1] + wy[i2]) * t3);

  const dx = 0.5 * ((-wx[iM] + wx[i1]) + 2 * (2 * wx[iM] - 5 * wx[i0] + 4 * wx[i1] - wx[i2]) * t + 3 * (-wx[iM] + 3 * wx[i0] - 3 * wx[i1] + wx[i2]) * t2);
  const dy = 0.5 * ((-wy[iM] + wy[i1]) + 2 * (2 * wy[iM] - 5 * wy[i0] + 4 * wy[i1] - wy[i2]) * t + 3 * (-wy[iM] + 3 * wy[i0] - 3 * wy[i1] + wy[i2]) * t2);
  const dl = Math.hypot(dx, dy) || 1;
  // Forward tangent points from tail toward head (-dx, -dy)
  const tx = -dx / dl;
  const ty = -dy / dl;
  const nx = -ty;
  const ny = tx;
  return { x, y, tx, ty, nx, ny, w: koiHalfWidth(s) };
}

function drawGossamerFin(base, side, len, span, sweep, rays, col, shadowOffset) {
  const ox = shadowOffset ? shadowOffset[0] : 0;
  const oy = shadowOffset ? shadowOffset[1] : 0;
  const bx0 = base.x + ox + base.nx * side * (base.w * 0.78);
  const by0 = base.y + oy + base.ny * side * (base.w * 0.78);
  const dirX = base.nx * side * Math.cos(sweep) - base.tx * Math.sin(sweep);
  const dirY = base.ny * side * Math.cos(sweep) - base.ty * Math.sin(sweep);
  const perpX = -base.tx;
  const perpY = -base.ty;

  noStroke();
  fill(col[0], col[1], col[2], col[3]);
  beginShape();
  vertex(bx0 + base.tx * 4, by0 + base.ty * 4);
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    const arch = Math.sin(u * Math.PI);
    const out = len * (0.28 + 0.78 * Math.pow(arch, 0.72));
    const back = span * (u - 0.16);
    vertex(bx0 + dirX * out + perpX * back, by0 + dirY * out + perpY * back);
  }
  vertex(bx0 + perpX * (span * 0.75) - base.nx * side * 3, by0 + perpY * (span * 0.75) - base.ny * side * 3);
  endShape(CLOSE);

  if (!shadowOffset && rays > 0) {
    for (let r = 1; r < rays; r++) {
      const u = r / rays;
      const arch = Math.sin(u * Math.PI);
      const out = len * (0.28 + 0.75 * Math.pow(arch, 0.72));
      const back = span * (u - 0.16);
      stroke(248, 244, 236, 44 * arch);
      strokeWeight(0.65);
      line(bx0, by0, bx0 + dirX * out + perpX * back, by0 + dirY * out + perpY * back);
    }
  }
}

function drawCaudalTail(shadowOffset) {
  const ox = shadowOffset ? shadowOffset[0] : 0;
  const oy = shadowOffset ? shadowOffset[1] : 0;
  const ped = sampleSpine(0.86);
  const tip = sampleSpine(1.0);
  // Tail flow direction smoothly follows tail tangent with gentle elastic curl
  const backX = -tip.tx;
  const backY = -tip.ty;
  const nx = tip.nx;
  const ny = tip.ny;
  const tailLen = 34;
  const tailSpread = 19;

  noStroke();
  if (shadowOffset) {
    fill(4, 12, 16, 48);
  } else {
    fill(244, 238, 228, 86);
  }
  beginShape();
  vertex(ped.x + ox + ped.nx * 2.5, ped.y + oy + ped.ny * 2.5);
  // Sweeping upper lobe -> forked notch -> sweeping lower lobe
  for (let i = 0; i <= 24; i++) {
    const u = (i / 24) * 2 - 1; // -1 .. +1
    const fork = 0.74 + 0.34 * Math.pow(Math.abs(u), 1.35) - 0.12 * Math.pow(u, 4);
    const curl = Math.sin(u * Math.PI) * 3.5;
    const px = tip.x + ox + backX * (tailLen * fork) + nx * (u * tailSpread + curl * 0.25);
    const py = tip.y + oy + backY * (tailLen * fork) + ny * (u * tailSpread + curl * 0.25);
    vertex(px, py);
  }
  vertex(ped.x + ox - ped.nx * 2.5, ped.y + oy - ped.ny * 2.5);
  endShape(CLOSE);

  if (!shadowOffset) {
    // Translucent silk tail rays & whisper-soft vermilion blush near root
    for (let r = -7; r <= 7; r++) {
      const u = r / 7.2;
      const fork = 0.74 + 0.32 * Math.pow(Math.abs(u), 1.35) - 0.12 * Math.pow(u, 4);
      const px = tip.x + backX * (tailLen * fork) + nx * (u * tailSpread);
      const py = tip.y + backY * (tailLen * fork) + ny * (u * tailSpread);
      stroke(252, 248, 240, 68 - Math.abs(r) * 4);
      strokeWeight(0.75);
      line(ped.x, ped.y, px, py);
    }
  }
}

function drawBodyPatch(sCenter, sRad, latCenter, latRad, col) {
  noStroke();
  fill(col[0], col[1], col[2], col[3]);
  beginShape();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    // Organic asymmetry so Kohaku lacquer spots read like hand-painted natural koi scales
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

  // 1. Pectoral & pelvic gossamer silk fins (flaring naturally with turnBias)
  const pecBase = sampleSpine(0.24);
  const pelBase = sampleSpine(0.54);
  const finCol = isShadow ? [4, 12, 16, 44] : [244, 238, 228, 76];
  drawGossamerFin(pecBase, 1, 25 + finLagL * 5, 22, 0.34 - finLagL * 0.12, isShadow ? 0 : 8, finCol, shOff);
  drawGossamerFin(pecBase, -1, 25 + finLagR * 5, 22, 0.34 - finLagR * 0.12, isShadow ? 0 : 8, finCol, shOff);
  drawGossamerFin(pelBase, 1, 14, 14, 0.48, isShadow ? 0 : 5, isShadow ? [4, 12, 16, 36] : [242, 236, 226, 62], shOff);
  drawGossamerFin(pelBase, -1, 14, 14, 0.48, isShadow ? 0 : 5, isShadow ? [4, 12, 16, 36] : [242, 236, 226, 62], shOff);

  // 2. Sweeping forked caudal tail veil
  drawCaudalTail(shOff);

  // 3. Smooth C1 dorsal torso outline (36 cubic-interpolated stations -> zero kinks)
  const stations = 36;
  const samples = [];
  for (let i = 0; i <= stations; i++) samples.push(sampleSpine(i / stations));

  noStroke();
  if (isShadow) {
    // Soft dual-layer submerged cast shadow
    for (let pass = 0; pass < 2; pass++) {
      const expand = pass === 0 ? 1.18 : 1.0;
      fill(4, 12, 16, pass === 0 ? 32 : 52);
      beginShape();
      for (let i = 0; i <= stations; i++) {
        const sp = samples[i];
        vertex(sp.x + ox + sp.nx * sp.w * expand, sp.y + oy + sp.ny * sp.w * expand);
      }
      for (let i = stations; i >= 0; i--) {
        const sp = samples[i];
        vertex(sp.x + ox - sp.nx * sp.w * expand, sp.y + oy - sp.ny * sp.w * expand);
      }
      endShape(CLOSE);
    }
    return;
  }

  // Soft outer rim shading (cool translucent underwater edge)
  fill(218, 214, 204);
  beginShape();
  for (let i = 0; i <= stations; i++) vertex(samples[i].x + samples[i].nx * samples[i].w, samples[i].y + samples[i].ny * samples[i].w);
  for (let i = stations; i >= 0; i--) vertex(samples[i].x - samples[i].nx * samples[i].w, samples[i].y - samples[i].ny * samples[i].w);
  endShape(CLOSE);

  // Warm porcelain-ivory inner body sheen
  fill(246, 241, 230);
  beginShape();
  for (let i = 0; i <= stations; i++) vertex(samples[i].x + samples[i].nx * samples[i].w * 0.86, samples[i].y + samples[i].ny * samples[i].w * 0.86);
  for (let i = stations; i >= 0; i--) vertex(samples[i].x - samples[i].nx * samples[i].w * 0.86, samples[i].y - samples[i].ny * samples[i].w * 0.86);
  endShape(CLOSE);

  // 4. Body-mapped Kohaku/Sanke vermilion-cinnabar lacquer markings (hi) & subtle sumi accents
  drawBodyPatch(0.14, 0.085, 0.06, 0.56, [208, 66, 38, 228]);   // crimson head/shoulder crown
  drawBodyPatch(0.37, 0.135, -0.14, 0.72, [214, 72, 42, 232]);  // sweeping dorsal saddle
  drawBodyPatch(0.65, 0.105, 0.16, 0.66, [202, 62, 36, 224]);   // rear lumbar patch
  drawBodyPatch(0.28, 0.042, 0.42, 0.28, [34, 38, 44, 190]);    // subtle sumi-ink accent fleck
  drawBodyPatch(0.54, 0.048, -0.36, 0.30, [32, 36, 42, 185]);   // subtle sumi-ink rear fleck

  // 5. Delicate sunlit dorsal crest highlight along the spine
  noFill();
  stroke(255, 252, 244, 72);
  strokeWeight(4.2);
  beginShape();
  for (let i = 3; i <= 26; i++) vertex(samples[i].x, samples[i].y);
  endShape();

  // Translucent undulating dorsal fin veil along mid-back (drifts laterally with tail phase!)
  stroke(250, 245, 236, 130);
  strokeWeight(1.8);
  beginShape();
  for (let i = 10; i <= 27; i++) {
    const sp = samples[i];
    const u = (i - 10) / 17;
    const sway = Math.sin(phi[Math.min(NS - 1, Math.round(u * 8 + 5))] - 0.8) * 3.8 * Math.sin(u * Math.PI);
    vertex(sp.x + sp.nx * sway, sp.y + sp.ny * sway);
  }
  endShape();

  // 6. Subtle glossy dark eyes & delicate sensory barbels on snout
  const eyePos = sampleSpine(0.085);
  noStroke();
  fill(22, 26, 30);
  circle(eyePos.x + eyePos.nx * (eyePos.w * 0.78), eyePos.y + eyePos.ny * (eyePos.w * 0.78), 3.3);
  circle(eyePos.x - eyePos.nx * (eyePos.w * 0.78), eyePos.y - eyePos.ny * (eyePos.w * 0.78), 3.3);
  fill(235, 242, 245, 160);
  circle(eyePos.x + eyePos.nx * (eyePos.w * 0.78) - 0.5, eyePos.y + eyePos.ny * (eyePos.w * 0.78) - 0.5, 1.0);
  circle(eyePos.x - eyePos.nx * (eyePos.w * 0.78) - 0.5, eyePos.y - eyePos.ny * (eyePos.w * 0.78) - 0.5, 1.0);

  const snout = sampleSpine(0.025);
  noFill();
  stroke(236, 224, 210, 145);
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

function drawPondFloor() {
  // Serene deep temple-pond vertical-diagonal water depth gradient
  noStroke();
  for (let band = 0; band < 40; band++) {
    const t = band / 39;
    fill(19 - t * 9, 43 - t * 18, 48 - t * 18);
    rect(0, band * 10, W, 11);
  }
  // Soft low-contrast submerged river stones far beneath the koi
  for (let i = 0; i < stones.length; i++) {
    const st = stones[i];
    push();
    translate(st.x, st.y);
    rotate(st.a);
    fill(st.c[0], st.c[1], st.c[2], 70);
    ellipse(0, 0, st.rx * 2, st.ry * 2);
    fill(st.c[0] + 6, st.c[1] + 10, st.c[2] + 10, 38);
    ellipse(-st.rx * 0.14, -st.ry * 0.14, st.rx * 1.4, st.ry * 1.3);
    pop();
  }
}

function drawWaterSurfaceOverlay() {
  // Render continuous 2D wave-normal sky reflection & trough shading into 100x100 surface buffer,
  // then composite bilinearly OVER the submerged koi so real ripples shimmer across its back!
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
      // Directional sky-light reflection from upper-left (-0.65, -0.76)
      const lit = (-gx * 0.65 - gy * 0.76);
      const p4 = (row + x) * 4;
      if (lit > 0.008) {
        const s = Math.min(1, lit * 2.15);
        const spec = Math.pow(s, 1.35);
        pix[p4] = 216 + 34 * spec;
        pix[p4 + 1] = 236 + 16 * spec;
        pix[p4 + 2] = 234 + 14 * spec;
        pix[p4 + 3] = Math.min(185, s * 135 + spec * 55);
      } else if (lit < -0.008) {
        const s = Math.min(1, -lit * 1.85);
        pix[p4] = 5;
        pix[p4 + 1] = 16;
        pix[p4 + 2] = 20;
        pix[p4 + 3] = Math.min(115, s * 105);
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

function drawPetals() {
  for (let i = 0; i < petals.length; i++) {
    const p = petals[i];
    // Cast subtle underwater petal shadow down-right
    push();
    translate(p.x + 11, p.y + 14);
    rotate(p.ang);
    noStroke();
    fill(4, 12, 16, 46);
    ellipse(0, 0, p.r * 2.1, p.r * 1.45);
    pop();

    // Pale blush floating camellia petal on the water surface
    push();
    translate(p.x, p.y);
    rotate(p.ang);
    noStroke();
    fill(244, 206, 206, 232);
    beginShape();
    for (let k = 0; k <= 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const notch = 1 - 0.18 * Math.exp(-Math.pow((a - Math.PI) / 0.32, 2));
      vertex(Math.cos(a) * p.r * notch, Math.sin(a) * p.r * 0.72 * notch);
    }
    endShape(CLOSE);
    fill(226, 154, 158, 125);
    ellipse(p.r * 0.28, 0, p.r * 0.75, p.r * 0.45);
    pop();
  }
}

function draw() {
  if (frameCount > 1) {
    stepSwimmer();
  }

  drawPondFloor();
  drawKoi(true);            // soft submerged shadow
  drawKoi(false);           // living Kohaku Nishikigoi beneath water surface
  drawWaterSurfaceOverlay();// continuous 2D wave-normal ripples shimmering OVER the koi
  drawPetals();             // floating camellia petals riding the surface wave gradient
}
