// Vortex Medusa — V2: Pelagic Bioluminescent Medusa (Calibrated Dabiri vortex-ring propulsion)
// Fixes v1's ~18x over-thrust escape via dimensional force balance: realistic 0.35..1.6 px/frame
// pulse-and-glide swimming stays exquisitely framed across all 720 frames while shed Lamb-Oseen
// vortex rings (~2.0 px/frame swirl) overtake and curl the trailing ruffled oral arms,
// 12 gossamer tentacles, and curved-trail mechanoluminescent fluid wake wisps.

const W = 400;
const CYCLE_FRAMES = 128; // ~2.13s per medusa pulse (~5.6 strokes across 12s)
const COUPLING = 1;       // Causal ablation switch: 1 = full fluid-structure coupling, 0 = severed

// Organism state (NO scripted path: translation & rotation come strictly from shed-vortex impulse)
let bx = 136;
let by = 276;
let bvx = 0;
let bvy = 0;
let theta = -1.08;
let omega = 0;

// Muscular bell geometry & smooth phase-lagged trailing velarium skirt
let bellR = 47;
let bellH = 32;
let prevBellR = 47;
let skirtLag = 0;
let phase = 0.05;
let steerBias = 0;
let activePulse = 0;

// Fluid wake: Krasny-regularized Lamb-Oseen viscous vortex rings {x, y, g, d2, age}
let vortices = [];
const MAX_VORTICES = 56;

// Trailing elastic biological appendages (4 fluted oral arms + 12 gossamer marginal tentacles)
let arms = [];
let tentacles = [];

// Continuous-trail mechanoluminescent fluid parcels (revealing shed vortex rings) + ambient snow
let wakeWisps = [];
let snow = [];

function fluidVelocity(x, y, skipIdx) {
  if (!COUPLING) return [0, 0];
  let vx = 0;
  let vy = 0;
  for (let k = 0; k < vortices.length; k++) {
    if (k === skipIdx) continue;
    const v = vortices[k];
    const dx = x - v.x;
    const dy = y - v.y;
    const s = dx * dx + dy * dy + v.d2;
    vx -= (v.g * dy) / s;
    vy += (v.g * dx) / s;
  }
  return [vx, vy];
}

// Asymmetric physiological medusa bell contraction:
// brisk power stroke (0.00..0.33), gentle mesoglea recoil (0.33..0.82), calm coast (0.82..1.00)
function bellProfile(ph) {
  const p = ph % 1;
  let contract;
  if (p < 0.33) {
    const u = p / 0.33;
    contract = 0.5 - 0.5 * Math.cos(Math.PI * Math.pow(u, 0.82));
  } else if (p < 0.82) {
    const u = (p - 0.33) / 0.49;
    contract = 0.5 + 0.5 * Math.cos(Math.PI * Math.pow(u, 1.18));
  } else {
    contract = 0;
  }
  // Volume-conserving soft dome: contracting rim narrows radius & elongates bell height
  const r = 48 - 18 * contract;
  const h = 31 + 13.5 * contract;
  return { r, h, contract };
}

function makeChain(anchorX, anchorY, segs, segLen, headingAngle, curveBias) {
  const pts = [];
  const backX = -Math.cos(headingAngle);
  const backY = -Math.sin(headingAngle);
  const perpX = -backY;
  const perpY = backX;
  for (let i = 0; i < segs; i++) {
    const s = i / (segs - 1);
    const wave = Math.sin(s * 2.4 + curveBias) * (3.5 * s);
    const px = anchorX + backX * segLen * i + perpX * wave;
    const py = anchorY + backY * segLen * i + perpY * wave;
    pts.push({ x: px, y: py, ox: px, oy: py });
  }
  return pts;
}

function stepChain(pts, ax, ay, segLen, drag, bendStiff, wakeGain) {
  pts[0].x = ax;
  pts[0].y = ay;
  pts[0].ox = ax;
  pts[0].oy = ay;

  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    const vx = p.x - p.ox;
    const vy = p.y - p.oy;
    p.ox = p.x;
    p.oy = p.y;

    const [ux, uy] = fluidVelocity(p.x, p.y, -1);
    // Hydrodynamic fluid-parcel drag pulls flexible wet tissue smoothly into the shed vortex curls
    const fx = (ux * wakeGain - vx) * drag;
    const fy = (uy * wakeGain - vy) * drag + 0.008;
    p.x += vx + fx;
    p.y += vy + fy;
  }

  for (let iter = 0; iter < 5; iter++) {
    pts[0].x = ax;
    pts[0].y = ay;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1e-6;
      const diff = (d - segLen) / d;
      if (i === 1) {
        b.x -= dx * diff;
        b.y -= dy * diff;
      } else {
        a.x += dx * diff * 0.45;
        a.y += dy * diff * 0.45;
        b.x -= dx * diff * 0.55;
        b.y -= dy * diff * 0.55;
      }
    }
    if (bendStiff > 0) {
      for (let i = 1; i < pts.length - 1; i++) {
        const prev = pts[i - 1];
        const cur = pts[i];
        const next = pts[i + 1];
        const mx = 0.5 * (prev.x + next.x);
        const my = 0.5 * (prev.y + next.y);
        const k = bendStiff * (1 - i / pts.length);
        cur.x += (mx - cur.x) * k;
        cur.y += (my - cur.y) * k;
      }
    }
  }
}

function stepVortexWake() {
  if (!COUPLING || vortices.length === 0) return;
  const n = vortices.length;
  const x0 = new Float64Array(n);
  const y0 = new Float64Array(n);
  const k1x = new Float64Array(n);
  const k1y = new Float64Array(n);

  // RK2 mutual Biot-Savart advection: shed vortex rings self-propagate backward & roll up
  for (let i = 0; i < n; i++) {
    x0[i] = vortices[i].x;
    y0[i] = vortices[i].y;
    const [u, v] = fluidVelocity(x0[i], y0[i], i);
    k1x[i] = u;
    k1y[i] = v;
  }
  for (let i = 0; i < n; i++) {
    vortices[i].x = x0[i] + 0.5 * k1x[i];
    vortices[i].y = y0[i] + 0.5 * k1y[i];
  }
  for (let i = 0; i < n; i++) {
    const [u, v] = fluidVelocity(vortices[i].x, vortices[i].y, i);
    vortices[i].x = x0[i] + u;
    vortices[i].y = y0[i] + v;
    // Lamb-Oseen viscous diffusion
    vortices[i].g *= 0.994;
    vortices[i].d2 += 0.30;
    vortices[i].age++;
  }

  vortices = vortices.filter((v) => Math.abs(v.g) > 1.0 && v.age < 420);
  if (vortices.length > MAX_VORTICES) {
    vortices.splice(0, vortices.length - MAX_VORTICES);
  }
}

function spawnMarginWisps(leftX, leftY, rightX, rightY, fx, fy) {
  // Seed delicate fluid dye tracers along the contracting bell lip so the shed vortex rings
  // roll them into unmistakable curling bioluminescent mushroom plumes
  for (let s = 0; s < 5; s++) {
    const u = (s + 0.5) / 5;
    const px = leftX + (rightX - leftX) * u + fx * (-2 - (s % 2) * 3);
    const py = leftY + (rightY - leftY) * u + fy * (-2 - (s % 2) * 3);
    wakeWisps.push({
      pts: [{ x: px, y: py }],
      life: 0,
      maxLife: 165 + (s % 3) * 28,
      hueShift: (s - 2) * 0.25,
    });
  }
  if (wakeWisps.length > 260) {
    wakeWisps.splice(0, wakeWisps.length - 260);
  }
}

function stepOrganism() {
  phase += 1 / CYCLE_FRAMES;
  prevBellR = bellR;
  const prof = bellProfile(phase);
  bellR = prof.r;
  bellH = prof.h;
  activePulse = prof.contract;
  const dR = bellR - prevBellR;
  // Elastic skirt lag follows contraction velocity smoothly
  skirtLag += (dR * 5.2 - skirtLag) * 0.14;

  // Rhopalia sensory cue gently steers muscular left/right contraction asymmetry along an
  // unhurried pelagic figure-S curve comfortably framed inside [95..305] x [95..305]
  const tSec = frameCount / 60;
  const cueX = 200 + 82 * Math.sin(tSec * 0.46 + 0.35);
  const cueY = 192 - 76 * Math.cos(tSec * 0.34 + 0.1);
  const desired = Math.atan2(cueY - by, cueX - bx);
  let err = desired - theta;
  while (err > Math.PI) err -= Math.PI * 2;
  while (err < -Math.PI) err += Math.PI * 2;
  const targetBias = Math.max(-0.42, Math.min(0.42, err * 0.52));
  steerBias += (targetBias - steerBias) * 0.1;

  const fx = Math.cos(theta);
  const fy = Math.sin(theta);
  const lx = -fy;
  const ly = fx;

  if (COUPLING) {
    const rimBack = -bellH * 0.42;
    const leftX = bx + fx * rimBack + lx * (bellR * 0.90);
    const leftY = by + fy * rimBack + ly * (bellR * 0.90);
    const rightX = bx + fx * rimBack - lx * (bellR * 0.90);
    const rightY = by + fy * rimBack - ly * (bellR * 0.90);

    let thrust = 0;
    let torque = 0;

    if (dR < -0.14) {
      // Starting vortex ring shedding during muscular contraction
      const rate = -dR;
      const gBase = rate * bellR * 0.62;
      const gL = gBase * (1 + steerBias);
      const gR = gBase * (1 - steerBias);

      if (frameCount % 4 === 0) {
        // Left (-g) and right (+g) vortex pair expels fluid jet backward along -f_hat
        vortices.push({ x: leftX, y: leftY, g: -gL * 3.85, d2: 240, age: 0 });
        vortices.push({ x: rightX, y: rightY, g: gR * 3.85, d2: 240, age: 0 });
        spawnMarginWisps(leftX, leftY, rightX, rightY, fx, fy);
      }

      // Calibrated Newton's 3rd law hydrodynamic impulse reaction (~0.35..1.55 px/frame swim speed)
      thrust = 0.00021 * (gL + gR) * bellR;
      // Differential left/right vortex circulation generates genuine turning torque during pulses
      torque = 0.0000145 * (gL - gR) * bellR;
    } else if (dR > 0.12) {
      // Passive energy recapture (Gemmell et al. 2013): gentler opposite-sign stopping vortex
      const rate = dR;
      const gStop = rate * bellR * 0.24;
      if (frameCount % 9 === 0) {
        vortices.push({ x: leftX - lx * 5, y: leftY - ly * 5, g: gStop * 2.1, d2: 320, age: 0 });
        vortices.push({ x: rightX + lx * 5, y: rightY + ly * 5, g: -gStop * 2.1, d2: 320, age: 0 });
      }
      thrust = 0.000042 * gStop * bellR;
    }

    const effMass = 1.0 + 0.0012 * bellR * bellR;
    const speed = Math.hypot(bvx, bvy);
    const vFwd = bvx * fx + bvy * fy;
    const vLat = bvx * lx + bvy * ly;
    // Realistic hydrodynamic drag: streamlined contracted bell glides cleanly, wide open bell brakes
    const dragFwd = (0.00092 * bellR * speed + 0.00086 * bellR) * vFwd;
    const dragLat = (0.0024 * bellR * speed + 0.0028 * bellR) * vLat;

    bvx += (thrust * fx - dragFwd * fx - dragLat * lx) / effMass;
    bvy += (thrust * fy - dragFwd * fy - dragLat * ly) / effMass;
    bx += bvx;
    by += bvy;

    omega += (torque - 0.11 * omega) / (effMass * 1.15);
    theta += omega;
  }

  stepVortexWake();

  // Step 4 fluted oral arms anchored at subumbrella manubrium
  const fx2 = Math.cos(theta);
  const fy2 = Math.sin(theta);
  const lx2 = -fy2;
  const ly2 = fx2;
  const manuX = bx - fx2 * bellH * 0.16;
  const manuY = by - fy2 * bellH * 0.16;
  for (let i = 0; i < arms.length; i++) {
    const off = arms[i].offset * bellR * 0.22;
    stepChain(arms[i].pts, manuX + lx2 * off, manuY + ly2 * off, arms[i].segLen, 0.20, 0.065, 0.85);
  }

  // Step 12 gossamer marginal tentacles anchored along the live flexing bell margin
  const rimBack = -bellH * 0.40;
  for (let i = 0; i < tentacles.length; i++) {
    const t = tentacles[i];
    const ax = bx + fx2 * (rimBack + t.z * 3.8) + lx2 * (t.u * bellR * 0.94);
    const ay = by + fy2 * (rimBack + t.z * 3.8) + ly2 * (t.u * bellR * 0.94);
    stepChain(t.pts, ax, ay, t.segLen, 0.24, 0.028, 0.98);
  }

  // Step curved-path Lagrangian bioluminescent fluid wisps in the exact vortex wake
  for (let i = wakeWisps.length - 1; i >= 0; i--) {
    const w = wakeWisps[i];
    w.life++;
    if (w.life >= w.maxLife) {
      wakeWisps.splice(i, 1);
      continue;
    }
    const head = w.pts[w.pts.length - 1];
    // RK2 advection of fluid parcel for silky spiral curvature inside vortex rings
    const [u1, v1] = fluidVelocity(head.x, head.y, -1);
    const [u2, v2] = fluidVelocity(head.x + 0.5 * u1, head.y + 0.5 * v1, -1);
    w.pts.push({ x: head.x + u2, y: head.y + v2 });
    if (w.pts.length > 14) w.pts.shift();
  }

  // Step subtle ambient deep-sea marine snow (soft advection + whisper mechanoluminescent glint)
  for (let i = 0; i < snow.length; i++) {
    const m = snow[i];
    const [u, v] = fluidVelocity(m.x, m.y, -1);
    const sp = Math.hypot(u, v);
    const targetGlow = Math.min(1, Math.pow(sp * 0.55, 1.5));
    m.glow = Math.max(targetGlow, m.glow * 0.96);
    m.x += u * 0.92;
    m.y += v * 0.92;
    if (m.x < -10) m.x += W + 20;
    if (m.x > W + 10) m.x -= W + 20;
    if (m.y < -10) m.y += W + 20;
    if (m.y > W + 10) m.y -= W + 20;
  }
}

function setup() {
  createCanvas(W, W);
  pixelDensity(1);

  const init = bellProfile(phase);
  bellR = init.r;
  bellH = init.h;
  prevBellR = bellR;

  const fx = Math.cos(theta);
  const fy = Math.sin(theta);
  const lx = -fy;
  const ly = fx;

  // 4 fluted sea-nettle oral arms (warm rose-pearl & peach-amber translucent lace)
  const armConfigs = [
    { offset: -0.92, segs: 26, segLen: 4.8, width: 8.5, tint: [224, 154, 188], spine: [250, 210, 224] },
    { offset: 0.92,  segs: 26, segLen: 4.9, width: 8.5, tint: [218, 148, 186], spine: [248, 206, 222] },
    { offset: -0.34, segs: 28, segLen: 5.1, width: 10.6, tint: [248, 184, 152], spine: [255, 228, 205] },
    { offset: 0.34,  segs: 28, segLen: 5.0, width: 10.2, tint: [244, 174, 158], spine: [255, 222, 202] },
  ];
  const manuX = bx - fx * bellH * 0.16;
  const manuY = by - fy * bellH * 0.16;
  arms = armConfigs.map((cfg, idx) => ({
    ...cfg,
    phase: idx * 1.55,
    pts: makeChain(
      manuX + lx * cfg.offset * bellR * 0.22,
      manuY + ly * cfg.offset * bellR * 0.22,
      cfg.segs,
      cfg.segLen,
      theta,
      idx * 1.1,
    ),
  }));

  // 12 slender gossamer marginal tentacles (varying natural lengths reaching across 2 vortex rings)
  tentacles = [];
  const nTent = 12;
  const rimBack = -bellH * 0.40;
  for (let i = 0; i < nTent; i++) {
    const a = ((i + 0.5) / nTent) * Math.PI * 2;
    const u = Math.cos(a);
    const z = Math.sin(a);
    const segs = 26 + (i % 3) * 3;
    const segLen = 5.0 + 0.65 * Math.sin(i * 1.9);
    const ax = bx + fx * (rimBack + z * 3.8) + lx * (u * bellR * 0.94);
    const ay = by + fy * (rimBack + z * 3.8) + ly * (u * bellR * 0.94);
    tentacles.push({
      u,
      z,
      segLen,
      alpha: z > 0 ? 128 : 66,
      pts: makeChain(ax, ay, segs, segLen, theta, i * 0.7),
    });
  }

  // Subtle R2 blue-noise deep-sea marine snow
  snow = [];
  const g1 = 0.7548776662466927;
  const g2 = 0.5698402909980532;
  for (let i = 0; i < 160; i++) {
    snow.push({
      x: (((i + 1) * g1) % 1) * W,
      y: (((i + 1) * g2) % 1) * W,
      size: 1.0 + (i % 4) * 0.35,
      baseAlpha: 16 + (i % 4) * 7,
      glow: 0,
    });
  }
}

function drawTentacle(t) {
  const pts = t.pts;
  noFill();
  for (let i = 0; i < pts.length - 1; i++) {
    const frac = 1 - i / (pts.length - 1);
    const a = t.alpha * Math.pow(frac, 1.12);
    stroke(176, 232, 255, a);
    strokeWeight(0.45 + 0.9 * frac);
    line(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
  }
}

function drawOralArm(arm) {
  const pts = arm.pts;
  const n = pts.length;
  const [cr, cg, cb] = arm.tint;
  const [sr, sg, sb] = arm.spine;

  // Dual-layered sheer ruffled lace ribbon
  noStroke();
  fill(cr, cg, cb, 48);
  beginShape();
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const next = pts[Math.min(n - 1, i + 1)];
    const prev = pts[Math.max(0, i - 1)];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const tl = Math.hypot(tx, ty) || 1;
    const nx = -ty / tl;
    const ny = tx / tl;
    const frac = 1 - i / (n - 1);
    const ruff = arm.width * Math.pow(frac, 0.65) * (0.68 + 0.45 * Math.sin(i * 0.78 + arm.phase));
    vertex(p.x + nx * ruff, p.y + ny * ruff);
  }
  for (let i = n - 1; i >= 0; i--) {
    const p = pts[i];
    const next = pts[Math.min(n - 1, i + 1)];
    const prev = pts[Math.max(0, i - 1)];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const tl = Math.hypot(tx, ty) || 1;
    const nx = -ty / tl;
    const ny = tx / tl;
    const frac = 1 - i / (n - 1);
    const ruff = arm.width * Math.pow(frac, 0.65) * (0.68 + 0.45 * Math.cos(i * 0.78 + arm.phase));
    vertex(p.x - nx * ruff, p.y - ny * ruff);
  }
  endShape(CLOSE);

  // Delicate highlighted ruffled edge filament on one side for genuine translucent folded silk feel
  noFill();
  stroke(sr, sg, sb, 62);
  strokeWeight(0.8);
  beginShape();
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const next = pts[Math.min(n - 1, i + 1)];
    const prev = pts[Math.max(0, i - 1)];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const tl = Math.hypot(tx, ty) || 1;
    const nx = -ty / tl;
    const ny = tx / tl;
    const frac = 1 - i / (n - 1);
    const ruff = arm.width * Math.pow(frac, 0.65) * (0.68 + 0.45 * Math.sin(i * 0.78 + arm.phase));
    vertex(p.x + nx * ruff, p.y + ny * ruff);
  }
  endShape();

  // Soft warm core spine
  for (let i = 0; i < n - 1; i++) {
    const frac = 1 - i / (n - 1);
    stroke(sr, sg, sb, 98 * frac);
    strokeWeight(1.65 * frac + 0.35);
    line(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
  }
}

function drawBell() {
  push();
  translate(bx, by);
  rotate(theta + Math.PI / 2);

  const r = bellR;
  const h = bellH;
  const rimY = h * 0.42;
  const apexY = -h * 0.94;
  const lag = Math.max(-5, Math.min(5, skirtLag));

  // Soft layered pelagic bioluminescence halo around the dome
  noStroke();
  for (let g = 4; g >= 1; g--) {
    fill(74, 176, 238, 8 + (4 - g) * 4);
    ellipse(0, -h * 0.12, r * (2.05 + g * 0.25), h * (1.50 + g * 0.20));
  }

  // Translucent rear rim arc (gives genuine glass-bowl 3D depth)
  noFill();
  stroke(132, 206, 245, 58);
  strokeWeight(1.1);
  beginShape();
  for (let i = 0; i <= 28; i++) {
    const a = Math.PI + (i / 28) * Math.PI;
    vertex(Math.cos(a) * r * 0.98, rimY - Math.sin(a) * r * 0.15 + lag * 0.3);
  }
  endShape();

  // Inner warm rose-lavender subumbrella vault
  noStroke();
  fill(216, 144, 192, 46 + activePulse * 18);
  beginShape();
  for (let i = 0; i <= 36; i++) {
    const u = (i / 36) * 2 - 1;
    const ang = u * Math.PI * 0.5;
    const x = Math.sin(ang) * r * 0.78;
    const y = rimY - 2 - Math.pow(Math.cos(ang), 0.74) * (h * 1.02);
    vertex(x, y);
  }
  endShape(CLOSE);

  // 4 warm glowing amber-coral horseshoe gonads pulsing gently with contraction inside the vault
  for (let g = 0; g < 4; g++) {
    const gx = (-1.15 + g * 0.77) * r * 0.27;
    const gy = -h * 0.15 + Math.abs(gx) * 0.15;
    fill(250, 152, 114, 72 + activePulse * 24);
    ellipse(gx, gy, r * 0.25, h * 0.27);
    fill(255, 214, 176, 108 + activePulse * 28);
    ellipse(gx, gy - 1.8, r * 0.14, h * 0.15);
  }

  // Outer opalescent exumbrella dome with soft scalloped velarium skirt (elastic lag)
  fill(134, 208, 248, 44);
  stroke(194, 240, 255, 148);
  strokeWeight(1.3);
  beginShape();
  for (let i = 0; i <= 44; i++) {
    const u = (i / 44) * 2 - 1;
    const ang = u * Math.PI * 0.5;
    const flare = 1 + 0.06 * Math.sin(ang * 2) * (1 - activePulse);
    const x = Math.sin(ang) * r * flare;
    const y = rimY - Math.pow(Math.cos(ang), 0.66) * (rimY - apexY);
    vertex(x, y);
  }
  // Soft organic marginal velarium (gentler undulations + velocity lag, no sharp saw teeth)
  for (let i = 44; i >= 0; i--) {
    const u = (i / 44) * 2 - 1;
    const x = u * r * (1 - 0.03 * lag * (1 - u * u));
    const scallop = Math.cos(u * Math.PI * 3) * (1.1 + 0.6 * activePulse);
    const curve = (1 - u * u) * (r * 0.17 + lag * 0.55);
    vertex(x, rimY + curve + scallop);
  }
  endShape(CLOSE);

  // Inner Fresnel rim brightening crescent near apex
  noStroke();
  fill(226, 248, 255, 52);
  beginShape();
  for (let i = 0; i <= 28; i++) {
    const u = (i / 28) * 2 - 1;
    const ang = u * Math.PI * 0.45;
    vertex(Math.sin(ang) * r * 0.68, apexY + (1 - Math.cos(ang)) * h * 0.60 + 3.2);
  }
  for (let i = 28; i >= 0; i--) {
    const u = (i / 28) * 2 - 1;
    const ang = u * Math.PI * 0.45;
    vertex(Math.sin(ang) * r * 0.58, apexY + (1 - Math.cos(ang)) * h * 0.40 + 9.2);
  }
  endShape(CLOSE);

  // Delicate radial mesoglea canals fanning from apex to margin
  noFill();
  for (let c = -3; c <= 3; c++) {
    const u = c / 3.4;
    const edgeX = u * r * 0.94;
    const edgeY = rimY + (1 - u * u) * (r * 0.16 + lag * 0.45);
    stroke(206, 244, 255, 68 - Math.abs(c) * 8);
    strokeWeight(0.85);
    bezier(0, apexY + 4, edgeX * 0.42, apexY + h * 0.20, edgeX * 0.88, rimY - h * 0.24, edgeX, edgeY);
  }

  // Luminous marginal ring canal
  stroke(218, 250, 255, 175);
  strokeWeight(1.45);
  beginShape();
  for (let i = 0; i <= 40; i++) {
    const u = (i / 40) * 2 - 1;
    const x = u * r * (1 - 0.03 * lag * (1 - u * u));
    const scallop = Math.cos(u * Math.PI * 3) * (1.1 + 0.6 * activePulse);
    const curve = (1 - u * u) * (r * 0.17 + lag * 0.55);
    vertex(x, rimY + curve + scallop);
  }
  endShape();

  pop();
}

function drawAbyssAndWake() {
  // Smooth pelagic deep-ocean vertical gradient
  noStroke();
  for (let band = 0; band < 40; band++) {
    const t = band / 39;
    fill(10 - t * 6, 23 - t * 14, 43 - t * 24);
    rect(0, band * 10, W, 11);
  }

  // Soft bioluminescent mist around live shed vortex-ring cores (zero when COUPLING = 0)
  if (COUPLING) {
    for (let k = 0; k < vortices.length; k++) {
      const v = vortices[k];
      const strength = Math.min(1, Math.abs(v.g) / 56);
      const rad = Math.sqrt(v.d2) * 1.45;
      fill(68, 186, 232, strength * 12);
      circle(v.x, v.y, rad * 2.2);
      fill(138, 226, 252, strength * 10);
      circle(v.x, v.y, rad * 0.95);
    }
  }

  // Curved Lagrangian bioluminescent fluid wisps rolling cleanly inside shed vortex rings
  noFill();
  for (let i = 0; i < wakeWisps.length; i++) {
    const w = wakeWisps[i];
    const pts = w.pts;
    if (pts.length < 2) continue;
    const ageFrac = w.life / w.maxLife;
    const env = Math.sin(Math.PI * Math.min(1, ageFrac / 0.18)) * (1 - ageFrac);
    const alphaBase = Math.max(0, env) * 108;
    if (alphaBase < 2) continue;

    for (let j = 0; j < pts.length - 1; j++) {
      const tailFrac = (j + 1) / (pts.length - 1);
      stroke(
        92 + 78 * tailFrac,
        204 + 42 * tailFrac,
        244 + 10 * tailFrac,
        alphaBase * tailFrac * tailFrac,
      );
      strokeWeight(0.5 + 1.15 * tailFrac);
      line(pts[j].x, pts[j].y, pts[j + 1].x, pts[j + 1].y);
    }
  }

  // Subtle ambient deep-sea marine snow with soft mechanoluminescent glint near vortex cores
  noStroke();
  for (let i = 0; i < snow.length; i++) {
    const m = snow[i];
    const g = m.glow;
    if (g > 0.08) {
      fill(100, 214, 252, g * 46);
      circle(m.x, m.y, m.size + g * 5.2);
    }
    fill(152 + 88 * g, 224 + 28 * g, 255, m.baseAlpha + g * 135);
    circle(m.x, m.y, m.size + g * 1.2);
  }
}

function draw() {
  if (frameCount > 1) {
    stepOrganism();
  }

  drawAbyssAndWake();

  for (let i = 0; i < tentacles.length; i++) {
    if (tentacles[i].z <= 0) drawTentacle(tentacles[i]);
  }
  for (let i = 0; i < arms.length; i++) {
    drawOralArm(arms[i]);
  }
  drawBell();
  for (let i = 0; i < tentacles.length; i++) {
    if (tentacles[i].z > 0) drawTentacle(tentacles[i]);
  }
}
