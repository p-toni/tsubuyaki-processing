// Continuum Flow — V1: Suminagashi (Kirchhoff-Routh circular-basin vortex sheet + adaptive ink contours)
// Exact divergence-free 2D incompressible Euler flow (∇·u = 0) with exact circular-wall method of images
// (u·n = 0 on |z| = R even with finite Krasny core softening δ > 0).

const W = 400;
const CX = 200;
const CY = 200;
const R = 182;
const R2 = R * R;
const DELTA = 24;
const DELTA2 = DELTA * DELTA;
const MAX_SEG = 3.2;
const MAX_RING_PTS = 1600;

let vortices = [];
let rings = [];

// Palette of alternating Japanese suminagashi pigments & pale water bands (outermost to innermost)
const BAND_COLORS = [
  [247, 243, 234], // pale washi water
  [24, 38, 54],    // deep Prussian sumi
  [243, 238, 226], // warm water
  [54, 88, 104],   // slate indigo
  [246, 241, 231], // pale water
  [162, 181, 188], // mist celadon-blue
  [247, 243, 234], // pale water
  [29, 32, 36],    // charcoal sumi
  [239, 232, 218], // warm parchment water
  [78, 110, 122],  // river teal
  [247, 243, 234], // pale water
  [178, 86, 54],   // mineral cinnabar-ochre accent
  [245, 240, 230], // pale water
  [22, 34, 49],    // deep ink
  [228, 215, 192], // warm sand tint
  [44, 74, 92],    // indigo-slate
  [246, 242, 233], // pale core water
  [196, 118, 68],  // warm ochre drop
];

function velocityAt(x, y, skipIndex) {
  let vx = 0;
  let vy = 0;
  for (let k = 0; k < vortices.length; k++) {
    const v = vortices[k];
    const xk = v.x;
    const yk = v.y;
    const g = v.g;

    // Real Krasny-regularized Biot-Savart vortex
    if (k !== skipIndex) {
      const dx = x - xk;
      const dy = y - yk;
      const s = dx * dx + dy * dy + DELTA2;
      vx -= (g * dy) / s;
      vy += (g * dx) / s;
    }

    // Exact circular-basin mirror image at z* = (R^2 / |z_k|^2) z_k with scaled softening (R^2 / r_k^2) δ^2
    // Guarantees ψ = const on |z| = R identically, hence u·n = 0 on the circular rim.
    const rk2 = xk * xk + yk * yk;
    if (rk2 > 1e-6) {
      const scale = R2 / rk2;
      const xi = xk * scale;
      const yi = yk * scale;
      const dx2 = x - xi;
      const dy2 = y - yi;
      const s2 = dx2 * dx2 + dy2 * dy2 + DELTA2 * scale;
      vx += (g * dy2) / s2;
      vy -= (g * dx2) / s2;
    }
  }
  return [vx, vy];
}

function stepVortices(dt) {
  const n = vortices.length;
  const x0 = new Float64Array(n);
  const y0 = new Float64Array(n);
  const k1x = new Float64Array(n);
  const k1y = new Float64Array(n);

  // RK2 midpoint stage 1
  for (let i = 0; i < n; i++) {
    x0[i] = vortices[i].x;
    y0[i] = vortices[i].y;
    const [vx, vy] = velocityAt(x0[i], y0[i], i);
    k1x[i] = vx;
    k1y[i] = vy;
  }
  for (let i = 0; i < n; i++) {
    vortices[i].x = x0[i] + 0.5 * dt * k1x[i];
    vortices[i].y = y0[i] + 0.5 * dt * k1y[i];
  }

  // RK2 midpoint stage 2
  const k2x = new Float64Array(n);
  const k2y = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const [vx, vy] = velocityAt(vortices[i].x, vortices[i].y, i);
    k2x[i] = vx;
    k2y[i] = vy;
  }
  for (let i = 0; i < n; i++) {
    vortices[i].x = x0[i] + dt * k2x[i];
    vortices[i].y = y0[i] + dt * k2y[i];
  }
}

function advectRings(dt) {
  for (let r = 0; r < rings.length; r++) {
    const pts = rings[r].pts;
    const m = pts.length;
    for (let i = 0; i < m; i++) {
      const p = pts[i];
      const [vx1, vy1] = velocityAt(p[0], p[1], -1);
      const mx = p[0] + 0.5 * dt * vx1;
      const my = p[1] + 0.5 * dt * vy1;
      const [vx2, vy2] = velocityAt(mx, my, -1);
      p[0] += dt * vx2;
      p[1] += dt * vy2;
    }

    // Adaptive cubic-midpoint subdivision whenever fluid shear stretches a segment past MAX_SEG
    if (pts.length < MAX_RING_PTS) {
      const next = [];
      const maxSeg2 = MAX_SEG * MAX_SEG;
      for (let i = 0; i < m; i++) {
        const p0 = pts[(i - 1 + m) % m];
        const p1 = pts[i];
        const p2 = pts[(i + 1) % m];
        const p3 = pts[(i + 2) % m];
        next.push(p1);
        const dx = p2[0] - p1[0];
        const dy = p2[1] - p1[1];
        if (dx * dx + dy * dy > maxSeg2 && next.length + (m - i) < MAX_RING_PTS) {
          next.push([
            (9 * (p1[0] + p2[0]) - (p0[0] + p3[0])) / 16,
            (9 * (p1[1] + p2[1]) - (p0[1] + p3[1])) / 16,
          ]);
        }
      }
      rings[r].pts = next;
    }
  }
}

function setup() {
  createCanvas(W, W);
  pixelDensity(1);

  // Two opposing curved shear arcs (Kelvin-Helmholtz vortex sheets) with mild natural asymmetry
  // so billows roll up, pair into translating dipoles, rebound off the circular wall, and mix.
  vortices = [];
  for (let i = 0; i < 8; i++) {
    const s = (i - 3.5) / 3.5; // -1 .. +1
    const baseX = s * 116;
    const baseY = 22 * Math.sin(s * 2.15) - 24;
    vortices.push({
      x: baseX + 5 * Math.cos(i * 1.9),
      y: baseY + 4 * Math.sin(i * 2.3),
      g: 26 + 4 * Math.sin(i * 1.3),
    });
  }
  for (let i = 0; i < 7; i++) {
    const s = (i - 3.0) / 3.0; // -1 .. +1
    const baseX = s * 110 + 8;
    const baseY = 22 * Math.sin(s * 2.15 + 0.35) + 26;
    vortices.push({
      x: baseX - 5 * Math.sin(i * 1.7),
      y: baseY + 4 * Math.cos(i * 2.1),
      g: -(27 + 4 * Math.cos(i * 1.5)),
    });
  }

  // Concentric suminagashi ink rings resting cleanly inside the circular bath
  rings = [];
  const count = BAND_COLORS.length;
  for (let r = 0; r < count; r++) {
    const t = r / (count - 1); // 0 outer -> 1 inner
    const rad = 171 - t * 153;
    const nPts = Math.max(72, Math.round((2 * Math.PI * rad) / 4.2));
    const pts = [];
    for (let i = 0; i < nPts; i++) {
      const a = (i / nPts) * Math.PI * 2;
      pts.push([rad * Math.cos(a), rad * Math.sin(a)]);
    }
    rings.push({ pts, color: BAND_COLORS[r] });
  }
}

function draw() {
  // Draw frame 1 at resting initial state, then evolve via RK2 incompressible vortex dynamics
  if (frameCount > 1) {
    // Substep with dt = 0.5 twice per frame for tight Hamiltonian energy & boundary accuracy
    for (let sub = 0; sub < 2; sub++) {
      advectRings(0.5);
      stepVortices(0.5);
    }
  }

  // Archival warm washi surround and subtle ceramic marbling dish rim
  background(240, 234, 222);
  noStroke();
  fill(224, 216, 202);
  circle(CX, CY + 1.5, R * 2 + 6);
  fill(247, 243, 234);
  circle(CX, CY, R * 2);

  // Paint nested area-preserving ink bands from outermost to innermost
  for (let r = 0; r < rings.length; r++) {
    const { pts, color } = rings[r];
    fill(color[0], color[1], color[2]);
    stroke(24, 34, 46, 30);
    strokeWeight(0.55);
    beginShape();
    for (let i = 0; i < pts.length; i++) {
      vertex(CX + pts[i][0], CY + pts[i][1]);
    }
    endShape(CLOSE);
  }

  // Crisp subtle circular water meniscus ring
  noFill();
  stroke(196, 186, 170, 140);
  strokeWeight(1.1);
  circle(CX, CY, R * 2);
}
