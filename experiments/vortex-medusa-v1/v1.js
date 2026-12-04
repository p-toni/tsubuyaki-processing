// Vortex Medusa — V1: Fluid-Coupled Living Jellyfish (Dabiri vortex-ring propulsion)
// Real 2D fluid-structure interaction: rhythmic muscular bell contractions shed
// Krasny-regularized Lamb-Oseen Biot-Savart vortex pairs off the bell margins.
// Newton's 3rd law (hydrodynamic vortex-ring impulse, added mass, quadratic drag)
// causally propels and steers the medusa; trailing elastic oral arms, slender tentacles,
// and mechanoluminescent plankton motes advect passively inside the shed fluid wake.

const W = 400;
const CYCLE_FRAMES = 126; // ~2.1s per rhythmic medusa swimming stroke (~5.7 strokes in 12s)
const COUPLING = 1;       // Causal ablation switch: 1 = full fluid-structure coupling, 0 = severed

// Organism rigid-plus-elastic state (NO scripted path: motion comes strictly from fluid impulse)
let bx = 132;
let by = 292;
let bvx = 0;
let bvy = 0;
let theta = -1.12; // initial heading (up-right through open deep-sea water)
let omega = 0;

// Bell muscular state & smooth contraction tracking
let bellR = 44;
let bellH = 34;
let prevBellR = 44;
let phase = 0.08;
let steerBias = 0;
let activePulse = 0;

// Fluid wake: Lamb-Oseen viscous Krasny-regularized point vortices {x, y, g, d2, age}
let vortices = [];
const MAX_VORTICES = 44;

// Trailing elastic filaments (4 ruffled central oral arms + 10 gossamer marginal tentacles)
let arms = [];
let tentacles = [];

// Pelagic mechanoluminescent marine snow / plankton motes revealing shed vortex rings
let motes = [];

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

// Smooth physiological jellyfish bell waveform:
// fast muscular power contraction (0.00..0.34), slower elastic mesoglea recoil (0.34..0.82), calm glide (0.82..1.00)
function bellProfile(ph) {
  const p = ph % 1;
  let contract;
  if (p < 0.34) {
    const u = p / 0.34;
    contract = 0.5 - 0.5 * Math.cos(Math.PI * Math.pow(u, 0.85));
  } else if (p < 0.84) {
    const u = (p - 0.34) / 0.50;
    contract = 0.5 + 0.5 * Math.cos(Math.PI * Math.pow(u, 1.15));
  } else {
    contract = 0;
  }
  // Volume-conserving dome deformation: narrowing rim elongates apex
  const r = 46 - 17.5 * contract;
  const h = 31 + 12.5 * contract;
  return { r, h, contract };
}

function makeChain(anchorX, anchorY, segs, segLen, headingAngle) {
  const pts = [];
  const backX = -Math.cos(headingAngle);
  const backY = -Math.sin(headingAngle);
  for (let i = 0; i < segs; i++) {
    const px = anchorX + backX * segLen * i;
    const py = anchorY + backY * segLen * i;
    pts.push({ x: px, y: py, ox: px, oy: py });
  }
  return pts;
}

function stepChain(pts, ax, ay, segLen, drag, bendStiff, wakeGain) {
  // Anchor root cleanly to live bell attachment point
  pts[0].x = ax;
  pts[0].y = ay;
  pts[0].ox = ax;
  pts[0].oy = ay;

  // Verlet integration driven by actual Biot-Savart fluid wake velocity + hydrodynamic drag
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    const vx = p.x - p.ox;
    const vy = p.y - p.oy;
    p.ox = p.x;
    p.oy = p.y;

    const [ux, uy] = fluidVelocity(p.x, p.y, -1);
    // Fluid parcel drag pulls filament smoothly toward local fluid velocity (u_fluid - v_node)
    const fx = (ux * wakeGain - vx) * drag;
    const fy = (uy * wakeGain - vy) * drag + 0.012; // whisper-light negative buoyancy of wet tissue
    p.x += vx + fx;
    p.y += vy + fy;
  }

  // Soft bending elasticity + inextensible tissue distance constraints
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
    // Gentle curvature smoothing near base so tentacles emerge smoothly from bell margin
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

  // RK2 mutual Biot-Savart advection so vortex rings roll and propagate behind the bell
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
    // Lamb-Oseen viscous diffusion: core broadens and circulation decays smoothly
    vortices[i].g *= 0.992;
    vortices[i].d2 += 0.34;
    vortices[i].age++;
  }

  // Cull thoroughly dissipated vortices
  vortices = vortices.filter((v) => Math.abs(v.g) > 1.2 && v.age < 380);
  if (vortices.length > MAX_VORTICES) {
    vortices.splice(0, vortices.length - MAX_VORTICES);
  }
}

function stepOrganism() {
  phase += 1 / CYCLE_FRAMES;
  prevBellR = bellR;
  const prof = bellProfile(phase);
  bellR = prof.r;
  bellH = prof.h;
  activePulse = prof.contract;
  const dR = bellR - prevBellR; // negative during power contraction, positive during elastic recoil

  // Biological rhopalia / phototaxis sensory cue: gently aims asymmetric muscular contraction
  // toward a drifting open-water light cue so the medusa traces a graceful pelagic S-tour.
  // Steering ONLY modulates left/right bell circulation (zero direct force if COUPLING = 0!).
  const tSec = frameCount / 60;
  const cueX = 200 + 82 * Math.sin(tSec * 0.42 + 0.4);
  const cueY = 188 - 72 * Math.cos(tSec * 0.31 + 0.2);
  const desired = Math.atan2(cueY - by, cueX - bx);
  let err = desired - theta;
  while (err > Math.PI) err -= Math.PI * 2;
  while (err < -Math.PI) err += Math.PI * 2;
  // Smooth neural asymmetry inside bell musculature
  const targetBias = Math.max(-0.34, Math.min(0.34, err * 0.38));
  steerBias += (targetBias - steerBias) * 0.08;

  const fx = Math.cos(theta);
  const fy = Math.sin(theta);
  const lx = -fy; // port (left) unit normal
  const ly = fx;

  if (COUPLING) {
    // 1. Shed real starting vortex ring pair during muscular contraction (dR < 0)
    //    and weaker opposite-sign stopping vortex pair during recoil (dR > 0)
    const rimBack = -bellH * 0.42;
    const leftX = bx + fx * rimBack + lx * (bellR * 0.92);
    const leftY = by + fy * rimBack + ly * (bellR * 0.92);
    const rightX = bx + fx * rimBack - lx * (bellR * 0.92);
    const rightY = by + fy * rimBack - ly * (bellR * 0.92);

    let thrust = 0;
    let torque = 0;

    if (dR < -0.18) {
      // Starting vortex ring shedding: jet expelled backward along -f_hat
      const rate = -dR;
      const gBase = rate * bellR * 0.82;
      const gL = gBase * (1 + steerBias);
      const gR = gBase * (1 - steerBias);

      // Shed every 4 frames during active contraction for clean coherent vortex-ring trains
      if (frameCount % 4 === 0) {
        // Sign convention: u = -g*dy/s, v = +g*dx/s.
        // Between left (+lx) and right (-lx), for backward jet along -f_hat:
        // left vortex needs negative g, right vortex needs positive g!
        vortices.push({ x: leftX, y: leftY, g: -gL * 2.35, d2: 260, age: 0 });
        vortices.push({ x: rightX, y: rightY, g: gR * 2.35, d2: 260, age: 0 });
      }

      // Newton's 3rd law: hydrodynamic vortex-ring impulse reaction propels bell forward
      thrust = 0.00295 * (gL + gR) * bellR;
      // Differential circulation on left vs right margin produces genuine hydrodynamic yaw torque
      torque = 0.000046 * (gL - gR) * bellR;
    } else if (dR > 0.14) {
      // Passive energy recapture (Gemmell et al. 2013): gentler opposite-sign stopping vortex
      const rate = dR;
      const gStop = rate * bellR * 0.28;
      if (frameCount % 8 === 0) {
        vortices.push({ x: leftX - lx * 6, y: leftY - ly * 6, g: gStop * 1.4, d2: 340, age: 0 });
        vortices.push({ x: rightX + lx * 6, y: rightY + ly * 6, g: -gStop * 1.4, d2: 340, age: 0 });
      }
      // Secondary recoil pressure boost (~18% of contraction impulse)
      thrust = 0.00055 * gStop * bellR;
    }

    // Effective mass includes fluid added mass proportional to bell cross-section
    const effMass = 1.0 + 0.0012 * bellR * bellR;
    const speed = Math.hypot(bvx, bvy);
    // Anisotropic hydrodynamic drag: streamlined contracted bell experiences far lower drag
    const vFwd = bvx * fx + bvy * fy;
    const vLat = bvx * lx + bvy * ly;
    const dragFwd = (0.00048 * bellR * speed + 0.00052 * bellR) * vFwd;
    const dragLat = (0.0016 * bellR * speed + 0.0018 * bellR) * vLat;

    const ax = (thrust * fx - dragFwd * fx - dragLat * lx) / effMass;
    const ay = (thrust * fy - dragFwd * fy - dragLat * ly) / effMass;

    bvx += ax;
    bvy += ay;
    bx += bvx;
    by += bvy;

    // Angular inertia & rotational fluid damping
    omega += (torque - 0.14 * omega) / (effMass * 1.1);
    theta += omega;
  }

  // Step mutual vortex wake dynamics
  stepVortexWake();

  // Step 4 central ruffled oral arms anchored at the subumbrella manubrium
  const fx2 = Math.cos(theta);
  const fy2 = Math.sin(theta);
  const lx2 = -fy2;
  const ly2 = fx2;
  const manuX = bx - fx2 * bellH * 0.18;
  const manuY = by - fy2 * bellH * 0.18;
  for (let i = 0; i < arms.length; i++) {
    const off = arms[i].offset * bellR * 0.22;
    stepChain(arms[i].pts, manuX + lx2 * off, manuY + ly2 * off, arms[i].segLen, 0.22, 0.09, 0.72);
  }

  // Step 10 slender marginal tentacles anchored around the live contracting bell rim
  const rimBack = -bellH * 0.38;
  for (let i = 0; i < tentacles.length; i++) {
    const t = tentacles[i];
    const ax = bx + fx2 * (rimBack + t.z * 3.5) + lx2 * (t.u * bellR * 0.94);
    const ay = by + fy2 * (rimBack + t.z * 3.5) + ly2 * (t.u * bellR * 0.94);
    stepChain(t.pts, ax, ay, t.segLen, 0.28, 0.04, 0.88);
  }

  // Step mechanoluminescent plankton motes advected by the exact fluid wake
  for (let i = 0; i < motes.length; i++) {
    const m = motes[i];
    m.px = m.x;
    m.py = m.y;
    const [u, v] = fluidVelocity(m.x, m.y, -1);
    const sp = Math.hypot(u, v);
    // Mechanoluminescence: plankton flashes softly when stirred by vortex shear, then fades
    const targetGlow = Math.min(1, Math.pow(sp * 0.72, 1.45));
    m.glow = Math.max(targetGlow, m.glow * 0.965);
    m.x += u * 0.95;
    m.y += v * 0.95;
    // Gentle pelagic wrap so motes remain evenly distributed in the abyss
    if (m.x < -12) { m.x += W + 24; m.px = m.x; }
    if (m.x > W + 12) { m.x -= W + 24; m.px = m.x; }
    if (m.y < -12) { m.y += W + 24; m.py = m.y; }
    if (m.y > W + 12) { m.y -= W + 24; m.py = m.y; }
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

  // 4 central ruffled oral arms (layered back-to-front)
  const armConfigs = [
    { offset: -0.95, segs: 22, segLen: 5.0, width: 7.5, tint: [228, 162, 186] },
    { offset: 0.95,  segs: 22, segLen: 5.2, width: 7.5, tint: [224, 158, 184] },
    { offset: -0.35, segs: 24, segLen: 5.4, width: 9.2, tint: [246, 194, 178] },
    { offset: 0.35,  segs: 24, segLen: 5.3, width: 9.0, tint: [242, 186, 176] },
  ];
  const manuX = bx - fx * bellH * 0.18;
  const manuY = by - fy * bellH * 0.18;
  arms = armConfigs.map((cfg, idx) => ({
    ...cfg,
    phase: idx * 1.4,
    pts: makeChain(manuX + lx * cfg.offset * bellR * 0.22, manuY + ly * cfg.offset * bellR * 0.22, cfg.segs, cfg.segLen, theta),
  }));

  // 10 marginal gossamer tentacles arranged around the 3D circular bell rim (u = cos, z = sin)
  tentacles = [];
  const nTent = 10;
  for (let i = 0; i < nTent; i++) {
    const a = ((i + 0.5) / nTent) * Math.PI * 2;
    const u = Math.cos(a);
    const z = Math.sin(a); // z < 0 back of rim, z > 0 front of rim
    const segLen = 5.4 + 0.7 * Math.sin(i * 2.1);
    const rimBack = -bellH * 0.38;
    const ax = bx + fx * (rimBack + z * 3.5) + lx * (u * bellR * 0.94);
    const ay = by + fy * (rimBack + z * 3.5) + ly * (u * bellR * 0.94);
    tentacles.push({
      u,
      z,
      segLen,
      alpha: z > 0 ? 115 : 62,
      pts: makeChain(ax, ay, 24, segLen, theta),
    });
  }

  // Deterministic blue-noise-like R2 marine snow / mechanoluminescent plankton across the abyss
  motes = [];
  const g1 = 0.7548776662466927;
  const g2 = 0.5698402909980532;
  for (let i = 0; i < 360; i++) {
    const x = (((i + 1) * g1) % 1) * W;
    const y = (((i + 1) * g2) % 1) * W;
    motes.push({
      x,
      y,
      px: x,
      py: y,
      size: 1.0 + (i % 5) * 0.28,
      baseAlpha: 22 + (i % 4) * 8,
      glow: 0,
    });
  }
}

function drawTentacle(t) {
  const pts = t.pts;
  noFill();
  for (let i = 0; i < pts.length - 1; i++) {
    const frac = 1 - i / (pts.length - 1);
    const a = t.alpha * Math.pow(frac, 1.15);
    stroke(168, 224, 250, a);
    strokeWeight(0.55 + 0.85 * frac);
    line(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
  }
}

function drawOralArm(arm) {
  const pts = arm.pts;
  const n = pts.length;
  const [cr, cg, cb] = arm.tint;

  // Sheer outer ruffled lace veil
  noStroke();
  fill(cr, cg, cb, 42);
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
    const ruff = arm.width * Math.pow(frac, 0.7) * (0.72 + 0.42 * Math.sin(i * 0.85 + arm.phase));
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
    const ruff = arm.width * Math.pow(frac, 0.7) * (0.72 + 0.42 * Math.cos(i * 0.85 + arm.phase));
    vertex(p.x - nx * ruff, p.y - ny * ruff);
  }
  endShape(CLOSE);

  // Luminous central spine of oral arm
  noFill();
  for (let i = 0; i < n - 1; i++) {
    const frac = 1 - i / (n - 1);
    stroke(252, 218, 206, 85 * frac);
    strokeWeight(1.5 * frac + 0.35);
    line(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
  }
}

function drawBell() {
  push();
  translate(bx, by);
  rotate(theta + Math.PI / 2); // local -y is forward (apex), local +y is trailing rim

  const r = bellR;
  const h = bellH;
  const rimY = h * 0.42;
  const apexY = -h * 0.92;

  // Soft bioluminescent aura around the bell
  noStroke();
  for (let g = 3; g >= 1; g--) {
    fill(90, 185, 240, 10 + (3 - g) * 4);
    ellipse(0, -h * 0.14, r * (2.15 + g * 0.22), h * (1.55 + g * 0.18));
  }

  // Back rim arc (gives genuine 3D translucent bowl depth)
  noFill();
  stroke(135, 205, 240, 52);
  strokeWeight(1.1);
  beginShape();
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI + (i / 24) * Math.PI;
    const lx = Math.cos(a) * r * 0.98;
    const ly = rimY - Math.sin(a) * r * 0.16;
    vertex(lx, ly);
  }
  endShape();

  // Inner translucent subumbrella cavity glow
  noStroke();
  fill(218, 152, 198, 42);
  beginShape();
  for (let i = 0; i <= 32; i++) {
    const u = (i / 32) * 2 - 1; // -1 .. +1
    const ang = u * Math.PI * 0.5;
    const x = Math.sin(ang) * r * 0.78;
    const dome = Math.cos(ang);
    const y = rimY - 2 - Math.pow(dome, 0.72) * (h * 0.98);
    vertex(x, y);
  }
  endShape(CLOSE);

  // 4 glowing horseshoe gonads suspended inside the translucent bell vault
  for (let g = 0; g < 4; g++) {
    const gx = (-1.15 + g * 0.77) * r * 0.28;
    const gy = -h * 0.16 + Math.abs(gx) * 0.16;
    fill(248, 166, 128, 72);
    ellipse(gx, gy, r * 0.24, h * 0.26);
    fill(255, 214, 182, 95);
    ellipse(gx, gy - 1.5, r * 0.13, h * 0.14);
  }

  // Main translucent opalescent exumbrella dome with scalloped marginal lappets
  fill(142, 212, 248, 48);
  stroke(196, 240, 255, 138);
  strokeWeight(1.25);
  beginShape();
  for (let i = 0; i <= 40; i++) {
    const u = (i / 40) * 2 - 1;
    const ang = u * Math.PI * 0.5;
    // Slight inward curl of margin during active muscular contraction
    const flare = 1 + 0.08 * Math.sin(ang * 2) * (1 - activePulse);
    const x = Math.sin(ang) * r * flare;
    const dome = Math.cos(ang);
    const y = rimY - Math.pow(dome, 0.68) * (rimY - apexY);
    vertex(x, y);
  }
  // Scalloped front bell margin returning right -> left
  for (let i = 40; i >= 0; i--) {
    const u = (i / 40) * 2 - 1;
    const x = u * r;
    const scallop = Math.cos(u * Math.PI * 4) * (1.8 + 1.2 * activePulse);
    const curve = (1 - u * u) * r * 0.16;
    vertex(x, rimY + curve + scallop);
  }
  endShape(CLOSE);

  // Inner mesoglea sheen highlight crescent near dome apex
  noStroke();
  fill(222, 246, 255, 48);
  beginShape();
  for (let i = 0; i <= 24; i++) {
    const u = (i / 24) * 2 - 1;
    const ang = u * Math.PI * 0.44;
    const x = Math.sin(ang) * r * 0.66;
    const y = apexY + (1 - Math.cos(ang)) * h * 0.62 + 3.5;
    vertex(x, y);
  }
  for (let i = 24; i >= 0; i--) {
    const u = (i / 24) * 2 - 1;
    const ang = u * Math.PI * 0.44;
    const x = Math.sin(ang) * r * 0.58;
    const y = apexY + (1 - Math.cos(ang)) * h * 0.42 + 9.5;
    vertex(x, y);
  }
  endShape(CLOSE);

  // 8 fine radial canals fanning from apex to scalloped bell rim
  noFill();
  for (let c = -3; c <= 3; c++) {
    const u = c / 3.4;
    const edgeX = u * r * 0.94;
    const edgeY = rimY + (1 - u * u) * r * 0.15;
    stroke(205, 242, 255, 62 - Math.abs(c) * 8);
    strokeWeight(0.8);
    bezier(0, apexY + 4, edgeX * 0.42, apexY + h * 0.22, edgeX * 0.9, rimY - h * 0.25, edgeX, edgeY);
  }

  // Luminous marginal ring canal along the flexing rim
  stroke(214, 248, 255, 165);
  strokeWeight(1.4);
  beginShape();
  for (let i = 0; i <= 36; i++) {
    const u = (i / 36) * 2 - 1;
    const x = u * r;
    const scallop = Math.cos(u * Math.PI * 4) * (1.8 + 1.2 * activePulse);
    const curve = (1 - u * u) * r * 0.16;
    vertex(x, rimY + curve + scallop);
  }
  endShape();

  pop();
}

function drawAbyssAndWake() {
  // Deep pelagic vertical depth gradient (subtle sunlit surface tint -> midnight abyssal indigo)
  noStroke();
  for (let band = 0; band < 40; band++) {
    const t = band / 39;
    fill(
      11 - t * 6,
      24 - t * 14,
      44 - t * 24,
    );
    rect(0, band * 10, W, 11);
  }

  // Whisper-soft bioluminescent mist marking live shed vortex-ring cores (zero when COUPLING = 0)
  if (COUPLING) {
    for (let k = 0; k < vortices.length; k++) {
      const v = vortices[k];
      const strength = Math.min(1, Math.abs(v.g) / 68);
      const rad = Math.sqrt(v.d2) * 1.45;
      fill(86, 198, 240, strength * 14);
      circle(v.x, v.y, rad * 2.1);
      fill(155, 232, 255, strength * 12);
      circle(v.x, v.y, rad * 0.9);
    }
  }

  // Drifting plankton motes & mechanoluminescent fluid wake streaks
  for (let i = 0; i < motes.length; i++) {
    const m = motes[i];
    const g = m.glow;
    const dx = m.x - m.px;
    const dy = m.y - m.py;
    const step = Math.hypot(dx, dy);

    if (step > 0.15 && step < 25) {
      // Short velocity streak showing real local vortex-ring advection
      stroke(115 + 110 * g, 210 + 42 * g, 255, m.baseAlpha + g * 165);
      strokeWeight(0.75 + g * 1.15);
      line(m.x - dx * 3.6, m.y - dy * 3.6, m.x, m.y);
    }
    noStroke();
    fill(145 + 100 * g, 222 + 33 * g, 255, m.baseAlpha + g * 175);
    circle(m.x, m.y, m.size + g * 1.5);
  }
}

function draw() {
  if (frameCount > 1) {
    stepOrganism();
  }

  drawAbyssAndWake();

  // Depth-ordered living organism: rear tentacles -> central ruffled oral arms -> translucent bell -> front tentacles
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
