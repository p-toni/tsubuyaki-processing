// Study 12 (Rung 6) — Candidate v1: Asymmetric Pelagic Predator-Prey & Mechanoluminescent Wake Ecosystem
// Exact circular-basin Kirchhoff-Routh Lamb-Oseen Biot-Savart fluid (R = 182 px)
// + 2 fluid-coupled sinuous bioluminescent ribbon-ray hunters (zero scripted paths)
// + 96 hydrodynamically coupled schooling lanternfish prey (evasive fountain/vacuole)
// + native 400x400 clamped 2nd-order MacCormack advection of mineral silk (M) & shear-excited bioluminescence (L)

const W = 400;
const HALF = 200;
const R = 182;
const R2 = R * R;
const COUPLING = 1;
const SENSORY = 1;

const GRID_N = 64;
const GRID_STEP = W / (GRID_N - 1);
const MAX_VORTICES = 44;
const NUM_PREY = 96;
const SPINE_N = 16;
const SEG_LEN = 5.1;

let M0, M1, L0, L1, tmpM, tmpL;
let maskIdx;
let gx, gy, gw;
let vx, vy, vg, vd, vCount;
let hunters;
let prey;
let img;

function basinMaskInit() {
  const idx = [];
  for (let y = 0; y < W; y++) {
    const dy = y - HALF + 0.5;
    for (let x = 0; x < W; x++) {
      const dx = x - HALF + 0.5;
      const d2 = dx * dx + dy * dy;
      if (d2 <= (R + 1.5) * (R + 1.5)) {
        idx.push(y * W + x);
      }
    }
  }
  maskIdx = new Int32Array(idx);
}

function initFields() {
  M0 = new Float32Array(W * W);
  M1 = new Float32Array(W * W);
  L0 = new Float32Array(W * W);
  L1 = new Float32Array(W * W);
  tmpM = new Float32Array(W * W);
  tmpL = new Float32Array(W * W);

  for (let y = 0; y < W; y++) {
    const dy = y - HALF + 0.5;
    for (let x = 0; x < W; x++) {
      const dx = x - HALF + 0.5;
      const r = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      // Organic undulating pelagic mineral-silk currents across all four quadrants
      const band = Math.sin(r * 0.145 + 1.15 * Math.sin(2 * a - 0.4) + 0.48 * Math.cos(3 * a + 0.7));
      const ripple = 0.22 * Math.sin(r * 0.065 - a * 2 + 0.6);
      const val = Math.max(0, Math.min(1, 0.5 + 0.42 * band + ripple));
      const p = y * W + x;
      M0[p] = val;
      M1[p] = val;
      L0[p] = 0;
      L1[p] = 0;
    }
  }
}

function initEcosystem() {
  vx = new Float64Array(MAX_VORTICES);
  vy = new Float64Array(MAX_VORTICES);
  vg = new Float64Array(MAX_VORTICES);
  vd = new Float64Array(MAX_VORTICES);
  vCount = 0;

  gx = new Float32Array(GRID_N * GRID_N);
  gy = new Float32Array(GRID_N * GRID_N);
  gw = new Float32Array(GRID_N * GRID_N);

  // Two contrasting luminous translucent pelagic ribbon-ray hunters
  hunters = [
    {
      x: -116,
      y: -44,
      ang: 0.32,
      vx: 0,
      vy: 0,
      omega: 0,
      phase: 0.0,
      prevSin: 0.0,
      steer: 0.0,
      hueType: 0, // warm amber-gold
      sx: new Float64Array(SPINE_N),
      sy: new Float64Array(SPINE_N),
      nx: new Float64Array(SPINE_N),
      ny: new Float64Array(SPINE_N),
      pathLen: 0,
    },
    {
      x: 118,
      y: 46,
      ang: -2.80,
      vx: 0,
      vy: 0,
      omega: 0,
      phase: 2.35,
      prevSin: Math.sin(2.35 - 0.34 * (SPINE_N - 1)),
      steer: 0.0,
      hueType: 1, // luminous coral-rose
      sx: new Float64Array(SPINE_N),
      sy: new Float64Array(SPINE_N),
      nx: new Float64Array(SPINE_N),
      ny: new Float64Array(SPINE_N),
      pathLen: 0,
    },
  ];
  for (let h = 0; h < hunters.length; h++) {
    hunters[h].prevSin = Math.sin(hunters[h].phase - 0.34 * (SPINE_N - 1));
    updateHunterSpine(hunters[h]);
  }

  // Deterministic golden-angle schooling baitball of 96 translucent lanternfish
  prey = [];
  for (let i = 0; i < NUM_PREY; i++) {
    const u = (i + 0.5) / NUM_PREY;
    const rad = 22 + 76 * Math.sqrt(u);
    const th = i * 2.399963229728653;
    const px = rad * Math.cos(th) * 1.06;
    const py = rad * Math.sin(th) * 0.94;
    // Initial gentle counterclockwise mill velocity
    const tang = th + Math.PI * 0.5 + 0.12 * Math.sin(i * 1.7);
    const spd = 1.45 + 0.25 * Math.sin(i * 2.3);
    prey.push({
      x: px,
      y: py,
      vx: Math.cos(tang) * spd,
      vy: Math.sin(tang) * spd,
      ph: i * 0.73,
      panic: 0,
    });
  }
}

function addVortex(x, y, g, d2) {
  const r = Math.hypot(x, y);
  if (r > R - 5) {
    const s = (R - 5) / r;
    x *= s;
    y *= s;
  }
  if (vCount < MAX_VORTICES) {
    vx[vCount] = x;
    vy[vCount] = y;
    vg[vCount] = g;
    vd[vCount] = d2;
    vCount++;
  } else {
    // Replace weakest vortex
    let wi = 0;
    let minA = Math.abs(vg[0]);
    for (let k = 1; k < MAX_VORTICES; k++) {
      const a = Math.abs(vg[k]);
      if (a < minA) {
        minA = a;
        wi = k;
      }
    }
    vx[wi] = x;
    vy[wi] = y;
    vg[wi] = g;
    vd[wi] = d2;
  }
}

// Exact circular-basin Kirchhoff-Routh Lamb-Oseen velocity & vorticity at basin coords (px, py)
function evalFluid(px, py, skipIdx) {
  let u = 0;
  let v = 0;
  let w = 0;
  for (let k = 0; k < vCount; k++) {
    const gk = vg[k];
    const dk = vd[k];
    const xk = vx[k];
    const yk = vy[k];
    if (k !== skipIdx) {
      const dx = px - xk;
      const dy = py - yk;
      const denom = dx * dx + dy * dy + dk;
      const s1 = gk / denom;
      u -= dy * s1;
      v += dx * s1;
      w += (2 * gk * dk) / (denom * denom);
    }
    const r2 = xk * xk + yk * yk;
    if (r2 > 1e-4) {
      const sc = R2 / r2;
      const mx = xk * sc;
      const my = yk * sc;
      const md = dk * sc;
      const ix = px - mx;
      const iy = py - my;
      const iden = ix * ix + iy * iy + md;
      const s2 = gk / iden;
      u += iy * s2;
      v -= ix * s2;
      w -= (2 * gk * md) / (iden * iden);
    }
  }
  return [u, v, w];
}

function stepVortices(dt) {
  if (!COUPLING || vCount === 0) return;
  const n = vCount;
  const ox = new Float64Array(n);
  const oy = new Float64Array(n);
  const k1x = new Float64Array(n);
  const k1y = new Float64Array(n);

  for (let sub = 0; sub < 2; sub++) {
    const h = dt * 0.5;
    for (let k = 0; k < n; k++) {
      ox[k] = vx[k];
      oy[k] = vy[k];
      const f = evalFluid(ox[k], oy[k], k);
      k1x[k] = f[0];
      k1y[k] = f[1];
    }
    for (let k = 0; k < n; k++) {
      vx[k] = ox[k] + k1x[k] * h * 0.5;
      vy[k] = oy[k] + k1y[k] * h * 0.5;
    }
    for (let k = 0; k < n; k++) {
      const f = evalFluid(vx[k], vy[k], k);
      let nx = ox[k] + f[0] * h;
      let ny = oy[k] + f[1] * h;
      const rad = Math.hypot(nx, ny);
      if (rad > R - 4) {
        const s = (R - 4) / rad;
        nx *= s;
        ny *= s;
      }
      vx[k] = nx;
      vy[k] = ny;
    }
  }
  for (let k = 0; k < n; k++) {
    vd[k] += 0.42 * dt;
    vg[k] *= Math.pow(0.9965, dt);
  }
}

function updateFluidGrid() {
  if (!COUPLING || vCount === 0) {
    gx.fill(0);
    gy.fill(0);
    gw.fill(0);
    return;
  }
  for (let j = 0; j < GRID_N; j++) {
    const py = j * GRID_STEP - HALF;
    const row = j * GRID_N;
    for (let i = 0; i < GRID_N; i++) {
      const px = i * GRID_STEP - HALF;
      const f = evalFluid(px, py, -1);
      gx[row + i] = f[0];
      gy[row + i] = f[1];
      gw[row + i] = f[2];
    }
  }
}

function sampleGrid(px, py) {
  let fx = (px + HALF) / GRID_STEP;
  let fy = (py + HALF) / GRID_STEP;
  if (fx < 0) fx = 0;
  else if (fx > GRID_N - 1.001) fx = GRID_N - 1.001;
  if (fy < 0) fy = 0;
  else if (fy > GRID_N - 1.001) fy = GRID_N - 1.001;
  const i0 = fx | 0;
  const j0 = fy | 0;
  const tx = fx - i0;
  const ty = fy - j0;
  const p00 = j0 * GRID_N + i0;
  const p10 = p00 + 1;
  const p01 = p00 + GRID_N;
  const p11 = p01 + 1;
  const w00 = (1 - tx) * (1 - ty);
  const w10 = tx * (1 - ty);
  const w01 = (1 - tx) * ty;
  const w11 = tx * ty;
  return [
    gx[p00] * w00 + gx[p10] * w10 + gx[p01] * w01 + gx[p11] * w11,
    gy[p00] * w00 + gy[p10] * w10 + gy[p01] * w01 + gy[p11] * w11,
    gw[p00] * w00 + gw[p10] * w10 + gw[p01] * w01 + gw[p11] * w11,
  ];
}

function updateHunterSpine(H) {
  let x = H.x;
  let y = H.y;
  let a = H.ang;
  H.sx[0] = x;
  H.sy[0] = y;
  H.nx[0] = -Math.sin(a);
  H.ny[0] = Math.cos(a);
  for (let i = 1; i < SPINE_N; i++) {
    const u = i / (SPINE_N - 1);
    const amp = 0.08 + 0.34 * Math.pow(u, 1.3);
    const segA = a + amp * Math.sin(H.phase - 0.34 * i) + H.steer * u * 0.55;
    x -= Math.cos(segA) * SEG_LEN;
    y -= Math.sin(segA) * SEG_LEN;
    H.sx[i] = x;
    H.sy[i] = y;
    H.nx[i] = -Math.sin(segA);
    H.ny[i] = Math.cos(segA);
  }
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function stepHunters() {
  for (let hi = 0; hi < hunters.length; hi++) {
    const H = hunters[hi];
    // Internal muscular traveling wave ALWAYS advances identically (even when COUPLING = 0)
    H.phase += 0.22;
    const tailSin = Math.sin(H.phase - 0.34 * (SPINE_N - 1));

    if (!COUPLING) {
      H.prevSin = tailSin;
      updateHunterSpine(H);
      continue;
    }

    // Sensory pursuit steering toward densest local pocket of prey
    let targetSteer = 0;
    if (SENSORY) {
      let wx = 0;
      let wy = 0;
      let wsum = 0;
      for (let i = 0; i < NUM_PREY; i++) {
        const P = prey[i];
        const dx = P.x - H.x;
        const dy = P.y - H.y;
        const d = Math.hypot(dx, dy);
        if (d < 220) {
          const wt = 1 / (d + 28);
          wx += dx * wt;
          wy += dy * wt;
          wsum += wt;
        }
      }
      if (wsum > 0) {
        const desired = Math.atan2(wy, wx);
        const diff = wrapAngle(desired - H.ang);
        targetSteer = Math.max(-0.85, Math.min(0.85, diff * 0.85));
      }
    }

    // Peer-hunter gentle mutual spacing so the two hunters weave dynamic figure-eights instead of overlapping
    const other = hunters[1 - hi];
    const odx = H.x - other.x;
    const ody = H.y - other.y;
    const od = Math.hypot(odx, ody);
    if (od < 72 && od > 1e-3) {
      const away = Math.atan2(ody, odx);
      const adiff = wrapAngle(away - H.ang);
      targetSteer += adiff * (1 - od / 72) * 0.9;
    }

    // Soft basin-wall sensory turning well before rim
    const hr = Math.hypot(H.x, H.y);
    if (hr > 122) {
      const inward = Math.atan2(-H.y, -H.x);
      const idiff = wrapAngle(inward - H.ang);
      const wallW = Math.min(1, (hr - 122) / 34);
      targetSteer = targetSteer * (1 - wallW) + Math.max(-0.95, Math.min(0.95, idiff * 1.15)) * wallW;
    }

    targetSteer = Math.max(-0.92, Math.min(0.92, targetSteer));
    H.steer += (targetSteer - H.steer) * 0.10;

    // Reverse-von-Kármán vortex shedding at each tail-beat zero crossing
    const tailX = H.sx[SPINE_N - 1];
    const tailY = H.sy[SPINE_N - 1];
    const tailNx = H.nx[SPINE_N - 1];
    const tailNy = H.ny[SPINE_N - 1];

    if ((H.prevSin <= 0 && tailSin > 0) || (H.prevSin >= 0 && tailSin < 0)) {
      const sign = tailSin > 0 ? 1 : -1;
      const gMag = 148 + 38 * Math.abs(H.steer);
      // Alternating reverse-von-Kármán thrust vortex displaced slightly to the sweeping side
      addVortex(tailX + tailNx * sign * 9, tailY + tailNy * sign * 9, sign * gMag, 440);
      // Newton's 3rd-law hydrodynamic propulsion impulse from shed vortex circulation
      const impulse = 0.0052 * gMag;
      H.vx += Math.cos(H.ang) * impulse;
      H.vy += Math.sin(H.ang) * impulse;
      // Asymmetric shedding yaw impulse
      H.omega += H.steer * 0.042;
    }
    H.prevSin = tailSin;

    // Continuous smooth swimming thrust + turning torque from undulating fin wave + ambient fluid advection
    const amb = sampleGrid(H.x, H.y);
    const c = Math.cos(H.ang);
    const s = Math.sin(H.ang);
    // Steady fluid reaction to traveling fin wave (always proportional to COUPLING)
    H.vx += c * 0.088 + amb[0] * 0.045;
    H.vy += s * 0.088 + amb[1] * 0.045;
    H.omega += H.steer * 0.0115 + amb[2] * 0.14;

    // Anisotropic hydrodynamic drag (low longitudinal drag, higher lateral drag)
    const vPar = H.vx * c + H.vy * s;
    const vPerp = -H.vx * s + H.vy * c;
    const nPar = vPar * 0.942;
    const nPerp = vPerp * 0.80;
    H.vx = c * nPar - s * nPerp;
    H.vy = s * nPar + c * nPerp;
    H.omega *= 0.82;

    const prevX = H.x;
    const prevY = H.y;
    H.x += H.vx + amb[0] * 0.22;
    H.y += H.vy + amb[1] * 0.22;
    H.ang = wrapAngle(H.ang + H.omega);

    // Gentle radial cushion strictly inside basin (head never approaches rim closer than 20 px)
    const nr = Math.hypot(H.x, H.y);
    if (nr > R - 22) {
      const sc = (R - 22) / nr;
      H.x *= sc;
      H.y *= sc;
    }
    H.pathLen += Math.hypot(H.x - prevX, H.y - prevY);
    updateHunterSpine(H);
  }
}

function stepPrey() {
  const n = NUM_PREY;
  const ax = new Float64Array(n);
  const ay = new Float64Array(n);

  for (let i = 0; i < n; i++) {
    const P = prey[i];
    let sepX = 0, sepY = 0;
    let aliX = 0, aliY = 0, aliC = 0;
    let cohX = 0, cohY = 0, cohC = 0;

    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const Q = prey[j];
      const dx = Q.x - P.x;
      const dy = Q.y - P.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < 2900 && d2 > 1e-4) {
        const d = Math.sqrt(d2);
        if (d < 13.5) {
          const rep = (13.5 - d) / (13.5 * d);
          sepX -= dx * rep;
          sepY -= dy * rep;
        }
        if (d < 38) {
          aliX += Q.vx;
          aliY += Q.vy;
          aliC++;
        }
        if (d < 54) {
          cohX += dx;
          cohY += dy;
          cohC++;
        }
      }
    }

    let fx = sepX * 0.28;
    let fy = sepY * 0.28;
    if (aliC > 0) {
      fx += (aliX / aliC - P.vx) * 0.055;
      fy += (aliY / aliC - P.vy) * 0.055;
    }
    if (cohC > 0) {
      fx += (cohX / cohC) * 0.0042;
      fy += (cohY / cohC) * 0.0042;
    }

    // Gentle basin-centering coherence so school keeps orbiting inside the circular dish
    const r = Math.hypot(P.x, P.y);
    if (r > 128) {
      const pull = (r - 128) * 0.0085 / r;
      fx -= P.x * pull;
      fy -= P.y * pull;
    }

    // Asymmetric predator evasion: fountain maneuver & living vacuole clearing!
    let panicTarget = 0;
    if (COUPLING && SENSORY) {
      for (let hi = 0; hi < hunters.length; hi++) {
        const H = hunters[hi];
        // Check against head and anterior torso of hunter
        for (let si = 0; si <= 8; si += 4) {
          const dx = P.x - H.sx[si];
          const dy = P.y - H.sy[si];
          const d = Math.hypot(dx, dy);
          if (d < 64 && d > 1e-3) {
            const w = (1 - d / 64);
            const w2 = w * w;
            // Radial push away from hunter body
            fx += (dx / d) * w2 * 1.15;
            fy += (dy / d) * w2 * 1.15;
            // Classic fountain split: curve tangentially backward around hunter flanks!
            const hc = Math.cos(H.ang);
            const hs = Math.sin(H.ang);
            const side = (dx * (-hs) + dy * hc) >= 0 ? 1 : -1;
            const tangX = -hc * 0.55 + (-hs) * side * 0.85;
            const tangY = -hs * 0.55 + hc * side * 0.85;
            fx += tangX * w2 * 0.72;
            fy += tangY * w2 * 0.72;
            if (w > panicTarget) panicTarget = w;
          }
        }
      }
    }
    P.panic += (panicTarget - P.panic) * 0.25;

    ax[i] = fx;
    ay[i] = fy;
  }

  for (let i = 0; i < n; i++) {
    const P = prey[i];
    P.vx += ax[i];
    P.vy += ay[i];

    // Regulate intrinsic cruising / burst swimming speed
    const targetSpd = 1.55 + P.panic * 1.65;
    const spd = Math.hypot(P.vx, P.vy) + 1e-6;
    const nSpd = spd + (targetSpd - spd) * 0.16;
    P.vx = (P.vx / spd) * nSpd;
    P.vy = (P.vy / spd) * nSpd;

    // Exact hydrodynamic wake advection by the Kirchhoff-Routh fluid velocity u(x)
    let ux = 0, uy = 0;
    if (COUPLING) {
      const f = sampleGrid(P.x, P.y);
      ux = f[0] * 0.68;
      uy = f[1] * 0.68;
    }

    P.x += P.vx + ux;
    P.y += P.vy + uy;

    const r = Math.hypot(P.x, P.y);
    if (r > R - 10) {
      const sc = (R - 10) / r;
      P.x *= sc;
      P.y *= sc;
      const nx = P.x / (R - 10);
      const ny = P.y / (R - 10);
      const dot = P.vx * nx + P.vy * ny;
      if (dot > 0) {
        P.vx -= 1.6 * dot * nx;
        P.vy -= 1.6 * dot * ny;
      }
    }
  }
}

function sampleBilinear(arr, x, y) {
  if (x < 0) x = 0;
  else if (x > W - 1.001) x = W - 1.001;
  if (y < 0) y = 0;
  else if (y > W - 1.001) y = W - 1.001;
  const i = x | 0;
  const j = y | 0;
  const tx = x - i;
  const ty = y - j;
  const p = j * W + i;
  return (
    arr[p] * (1 - tx) * (1 - ty) +
    arr[p + 1] * tx * (1 - ty) +
    arr[p + W] * (1 - tx) * ty +
    arr[p + W + 1] * tx * ty
  );
}

// Clamped 2nd-order MacCormack (BFECC) advection of BOTH mineral silk (M) and mechanoluminescence (L)
function advectFields() {
  if (!COUPLING) return;
  const count = maskIdx.length;
  const invStep = 1 / GRID_STEP;
  const gMax = GRID_N - 1.001;

  // Pass 1: Backward semi-Lagrangian predictor -> tmpM, tmpL
  for (let m = 0; m < count; m++) {
    const p = maskIdx[m];
    const x = p % W;
    const y = (p / W) | 0;

    let fx = x * invStep;
    let fy = y * invStep;
    if (fx > gMax) fx = gMax;
    if (fy > gMax) fy = gMax;
    const gi = fx | 0;
    const gj = fy | 0;
    const tx = fx - gi;
    const ty = fy - gj;
    const gp = gj * GRID_N + gi;
    const w00 = (1 - tx) * (1 - ty);
    const w10 = tx * (1 - ty);
    const w01 = (1 - tx) * ty;
    const w11 = tx * ty;
    const u = gx[gp] * w00 + gx[gp + 1] * w10 + gx[gp + GRID_N] * w01 + gx[gp + GRID_N + 1] * w11;
    const v = gy[gp] * w00 + gy[gp + 1] * w10 + gy[gp + GRID_N] * w01 + gy[gp + GRID_N + 1] * w11;

    const sx = x - u;
    const sy = y - v;
    tmpM[p] = sampleBilinear(M0, sx, sy);
    tmpL[p] = sampleBilinear(L0, sx, sy);
  }

  // Pass 2: Forward error estimate + strict 4-neighbor monotonicity clamp + shear-vorticity bioluminescence excitation
  for (let m = 0; m < count; m++) {
    const p = maskIdx[m];
    const x = p % W;
    const y = (p / W) | 0;

    let fx = x * invStep;
    let fy = y * invStep;
    if (fx > gMax) fx = gMax;
    if (fy > gMax) fy = gMax;
    const gi = fx | 0;
    const gj = fy | 0;
    const tx = fx - gi;
    const ty = fy - gj;
    const gp = gj * GRID_N + gi;
    const w00 = (1 - tx) * (1 - ty);
    const w10 = tx * (1 - ty);
    const w01 = (1 - tx) * ty;
    const w11 = tx * ty;
    const u = gx[gp] * w00 + gx[gp + 1] * w10 + gx[gp + GRID_N] * w01 + gx[gp + GRID_N + 1] * w11;
    const v = gy[gp] * w00 + gy[gp + 1] * w10 + gy[gp + GRID_N] * w01 + gy[gp + GRID_N + 1] * w11;
    const wv = gw[gp] * w00 + gw[gp + 1] * w10 + gw[gp + GRID_N] * w01 + gw[gp + GRID_N + 1] * w11;

    // MacCormack error correction
    const rx = x + u;
    const ry = y + v;
    const bM = sampleBilinear(tmpM, rx, ry);
    const bL = sampleBilinear(tmpL, rx, ry);
    let cM = tmpM[p] + 0.5 * (M0[p] - bM);
    let cL = tmpL[p] + 0.5 * (L0[p] - bL);

    // Clamp strictly to donor 4-neighbor bounds at (x - u, y - v)
    let sx = x - u;
    let sy = y - v;
    if (sx < 0) sx = 0;
    else if (sx > W - 1.001) sx = W - 1.001;
    if (sy < 0) sy = 0;
    else if (sy > W - 1.001) sy = W - 1.001;
    const si = sx | 0;
    const sj = sy | 0;
    const sp = sj * W + si;

    const m00 = M0[sp], m10 = M0[sp + 1], m01 = M0[sp + W], m11 = M0[sp + W + 1];
    const mMin = Math.min(m00, m10, m01, m11);
    const mMax = Math.max(m00, m10, m01, m11);
    if (cM < mMin) cM = mMin;
    else if (cM > mMax) cM = mMax;

    const l00 = L0[sp], l10 = L0[sp + 1], l01 = L0[sp + W], l11 = L0[sp + W + 1];
    const lMin = Math.min(l00, l10, l01, l11);
    const lMax = Math.max(l00, l10, l01, l11);
    if (cL < lMin) cL = lMin;
    else if (cL > lMax) cL = lMax;

    // Dinoflagellate mechanoluminescence PDE: shear/vorticity excitation minus smooth bioluminescent decay
    const excite = Math.max(0, Math.abs(wv) - 0.085) * 0.24;
    let nextL = cL * 0.985 + excite;
    if (nextL > 1) nextL = 1;

    M1[p] = cM;
    L1[p] = nextL;
  }

  // Subtle mechanoluminescent flash from panicked bursting prey (real Noctiluca burst glow)
  for (let i = 0; i < NUM_PREY; i++) {
    const P = prey[i];
    if (P.panic > 0.18) {
      const cx = (P.x + HALF) | 0;
      const cy = (P.y + HALF) | 0;
      const boost = P.panic * 0.18;
      for (let oy = -2; oy <= 2; oy++) {
        const yy = cy + oy;
        if (yy < 1 || yy >= W - 1) continue;
        for (let ox = -2; ox <= 2; ox++) {
          const xx = cx + ox;
          if (xx < 1 || xx >= W - 1) continue;
          const d2 = ox * ox + oy * oy;
          if (d2 <= 5) {
            const p = yy * W + xx;
            const nl = L1[p] + boost * (1 - d2 * 0.16);
            L1[p] = nl > 1 ? 1 : nl;
          }
        }
      }
    }
  }

  let sw = M0; M0 = M1; M1 = sw;
  sw = L0; L0 = L1; L1 = sw;
}

function renderFluidToPixels() {
  img.loadPixels();
  const px = img.pixels;
  for (let y = 0; y < W; y++) {
    const dy = y - HALF + 0.5;
    for (let x = 0; x < W; x++) {
      const dx = x - HALF + 0.5;
      const r = Math.hypot(dx, dy);
      const idx = y * W + x;
      const o = idx * 4;
      if (r > R + 1.5) {
        // Deep abyssal outer matte
        px[o] = 5;
        px[o + 1] = 10;
        px[o + 2] = 18;
        px[o + 3] = 255;
        continue;
      }

      const m = M0[idx];
      const l = L0[idx];
      // Rich analogous ocean-jewel silk ramp (never muddies): abyssal indigo -> royal sapphire -> cerulean-teal -> sea-glass mist
      const m2 = m * m;
      let rr = 6 + 22 * m + 18 * m2;
      let gg = 17 + 62 * m + 54 * m2;
      let bb = 34 + 86 * m + 58 * m2;

      // Mechanoluminescent electric turquoise-aqua glow layered smoothly onto fluid folds
      const lGlow = Math.pow(l, 0.85);
      const lCore = l * l;
      rr += 52 * lGlow + 135 * lCore;
      gg += 188 * lGlow + 78 * lCore;
      bb += 215 * lGlow + 52 * lCore;

      // Subtle spherical meniscus depth vignette near circular glass basin wall
      const edge = Math.max(0, (r - (R - 20)) / 20);
      const vig = 1 - 0.24 * edge * edge;
      rr *= vig;
      gg *= vig;
      bb *= vig;

      // Smooth 1.5px anti-aliased refractive glass rim
      if (r > R - 1.5) {
        const rimT = Math.max(0, Math.min(1, (R + 1.5 - r) / 3.0));
        const glint = Math.exp(-Math.pow((r - R) * 1.4, 2)) * (0.45 + 0.35 * (-dx * 0.7 - dy * 0.7) / R);
        rr = 5 + (rr - 5) * rimT + 90 * Math.max(0, glint);
        gg = 10 + (gg - 10) * rimT + 145 * Math.max(0, glint);
        bb = 18 + (bb - 18) * rimT + 175 * Math.max(0, glint);
      }

      px[o] = rr > 255 ? 255 : rr < 0 ? 0 : rr;
      px[o + 1] = gg > 255 ? 255 : gg < 0 ? 0 : gg;
      px[o + 2] = bb > 255 ? 255 : bb < 0 ? 0 : bb;
      px[o + 3] = 255;
    }
  }
  img.updatePixels();
  image(img, 0, 0);
}

function drawPrey() {
  const ctx = drawingContext;
  ctx.save();
  ctx.translate(HALF, HALF);
  for (let i = 0; i < NUM_PREY; i++) {
    const P = prey[i];
    const spd = Math.hypot(P.vx, P.vy) + 1e-6;
    const c = P.vx / spd;
    const s = P.vy / spd;
    const nx = -s;
    const ny = c;
    const wag = Math.sin(frameCount * 0.42 + P.ph) * (1.1 + P.panic * 1.4);
    const len = 5.4 + P.panic * 1.4;
    const wid = 2.0;

    // Delicate curved translucent tail filament
    const tx = P.x - c * (len + 5.5) + nx * wag;
    const ty = P.y - s * (len + 5.5) + ny * wag;
    ctx.strokeStyle = `rgba(170,242,255,${(0.32 + P.panic * 0.35).toFixed(2)})`;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(P.x - c * 2.5, P.y - s * 2.5);
    ctx.quadraticCurveTo(P.x - c * (len + 1.5) + nx * wag * 0.45, P.y - s * (len + 1.5) + ny * wag * 0.45, tx, ty);
    ctx.stroke();

    // Translucent silver-pearl fusiform lanternfish body
    ctx.fillStyle = P.panic > 0.25 ? 'rgba(232,253,255,0.88)' : 'rgba(205,244,252,0.74)';
    ctx.beginPath();
    ctx.moveTo(P.x + c * 4.4, P.y + s * 4.4);
    ctx.quadraticCurveTo(P.x + c * 1.0 + nx * wid, P.y + s * 1.0 + ny * wid, P.x - c * len + nx * wag * 0.25, P.y - s * len + ny * wag * 0.25);
    ctx.quadraticCurveTo(P.x + c * 1.0 - nx * wid, P.y + s * 1.0 - ny * wid, P.x + c * 4.4, P.y + s * 4.4);
    ctx.fill();

    // Warm silver-ivory bioluminescent head glint
    ctx.fillStyle = 'rgba(255,252,235,0.92)';
    ctx.beginPath();
    ctx.arc(P.x + c * 2.1, P.y + s * 2.1, 1.05, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHunters() {
  const ctx = drawingContext;
  ctx.save();
  ctx.translate(HALF, HALF);

  for (let hi = 0; hi < hunters.length; hi++) {
    const H = hunters[hi];
    const warm = H.hueType === 0;
    const leftX = new Float64Array(SPINE_N);
    const leftY = new Float64Array(SPINE_N);
    const rightX = new Float64Array(SPINE_N);
    const rightY = new Float64Array(SPINE_N);
    const innerLX = new Float64Array(SPINE_N);
    const innerLY = new Float64Array(SPINE_N);
    const innerRX = new Float64Array(SPINE_N);
    const innerRY = new Float64Array(SPINE_N);

    for (let i = 0; i < SPINE_N; i++) {
      const u = i / (SPINE_N - 1);
      // Sculpted pelagic ribbon-ray silhouette: sleek snout -> sweeping translucent pectoral wings -> tapered undulating ribbon tail
      const wing = Math.exp(-Math.pow((u - 0.28) / 0.17, 2)) * 15.5;
      const body = (1 - u) * 5.2 * Math.sin(Math.pow(u, 0.55) * Math.PI * 0.92 + 0.15) + 1.1;
      const finFlutter = 1.6 * Math.sin(H.phase * 1.15 - i * 0.55) * Math.sin(u * Math.PI);
      const wOuter = body + wing + Math.max(0, finFlutter);
      const wInner = body * 0.85 + wing * 0.34;
      leftX[i] = H.sx[i] + H.nx[i] * wOuter;
      leftY[i] = H.sy[i] + H.ny[i] * wOuter;
      rightX[i] = H.sx[i] - H.nx[i] * wOuter;
      rightY[i] = H.sy[i] - H.ny[i] * wOuter;
      innerLX[i] = H.sx[i] + H.nx[i] * wInner;
      innerLY[i] = H.sy[i] + H.ny[i] * wInner;
      innerRX[i] = H.sx[i] - H.nx[i] * wInner;
      innerRY[i] = H.sy[i] - H.ny[i] * wInner;
    }

    const headX = H.sx[0] + Math.cos(H.ang) * 4.5;
    const headY = H.sy[0] + Math.sin(H.ang) * 4.5;

    // 1. Soft translucent outer bioluminescent aura
    ctx.fillStyle = warm ? 'rgba(255,155,70,0.14)' : 'rgba(255,108,132,0.14)';
    ctx.beginPath();
    ctx.moveTo(headX, headY);
    for (let i = 0; i < SPINE_N; i++) {
      ctx.lineTo(H.sx[i] + (leftX[i] - H.sx[i]) * 1.32, H.sy[i] + (leftY[i] - H.sy[i]) * 1.32);
    }
    for (let i = SPINE_N - 1; i >= 0; i--) {
      ctx.lineTo(H.sx[i] + (rightX[i] - H.sx[i]) * 1.32, H.sy[i] + (rightY[i] - H.sy[i]) * 1.32);
    }
    ctx.closePath();
    ctx.fill();

    // 2. Sculpted translucent undulating wing-skirt membrane with luminous rim
    ctx.fillStyle = warm ? 'rgba(255,168,84,0.34)' : 'rgba(255,122,148,0.34)';
    ctx.strokeStyle = warm ? 'rgba(255,224,158,0.82)' : 'rgba(255,198,214,0.82)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(headX, headY);
    for (let i = 0; i < SPINE_N; i++) ctx.lineTo(leftX[i], leftY[i]);
    for (let i = SPINE_N - 1; i >= 0; i--) ctx.lineTo(rightX[i], rightY[i]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Delicate sweeping translucent fin-ray ribs
    ctx.strokeStyle = warm ? 'rgba(255,212,144,0.34)' : 'rgba(255,180,200,0.34)';
    ctx.lineWidth = 0.85;
    for (let i = 2; i < SPINE_N - 2; i++) {
      ctx.beginPath();
      ctx.moveTo(H.sx[i], H.sy[i]);
      ctx.lineTo(leftX[i + 1], leftY[i + 1]);
      ctx.moveTo(H.sx[i], H.sy[i]);
      ctx.lineTo(rightX[i + 1], rightY[i + 1]);
      ctx.stroke();
    }

    // 4. Inner translucent visceral core
    ctx.fillStyle = warm ? 'rgba(255,198,118,0.52)' : 'rgba(255,152,174,0.52)';
    ctx.beginPath();
    ctx.moveTo(headX, headY);
    for (let i = 0; i < SPINE_N; i++) ctx.lineTo(innerLX[i], innerLY[i]);
    for (let i = SPINE_N - 1; i >= 0; i--) ctx.lineTo(innerRX[i], innerRY[i]);
    ctx.closePath();
    ctx.fill();

    // 5. Luminous golden-ivory dorsal notochord + delicate trailing caudal filament
    ctx.strokeStyle = warm ? 'rgba(255,244,208,0.92)' : 'rgba(255,232,240,0.92)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(H.sx[0], H.sy[0]);
    for (let i = 1; i < SPINE_N; i++) ctx.lineTo(H.sx[i], H.sy[i]);
    const txDir = H.sx[SPINE_N - 1] - H.sx[SPINE_N - 2];
    const tyDir = H.sy[SPINE_N - 1] - H.sy[SPINE_N - 2];
    ctx.lineTo(H.sx[SPINE_N - 1] + txDir * 2.2, H.sy[SPINE_N - 1] + tyDir * 2.2);
    ctx.stroke();

    // Subtle bioluminescent cephalic sensors
    ctx.fillStyle = 'rgba(255,252,238,0.95)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(H.sx[1] + H.nx[1] * 2.8 * side, H.sy[1] + H.ny[1] * 2.8 * side, 1.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function setup() {
  createCanvas(W, W);
  pixelDensity(1);
  img = createImage(W, W);
  basinMaskInit();
  initFields();
  initEcosystem();
}

function draw() {
  if (frameCount > 1) {
    stepVortices(1.0);
    updateFluidGrid();
    stepHunters();
    stepPrey();
    advectFields();
  }
  renderFluidToPixels();
  drawPrey();
  drawHunters();
}
