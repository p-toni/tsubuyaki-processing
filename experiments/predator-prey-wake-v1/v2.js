// Study 12 (Rung 6) — Candidate v2 (Observation-Led Revision):
// Asymmetric Pelagic Predator-Prey & Mechanoluminescent Wake Ecosystem
// Exact circular-basin Kirchhoff-Routh Lamb-Oseen Biot-Savart fluid (R = 182 px)
// + 2 fluid-coupled swept-wing translucent pelagic manta-rays (zero scripted paths, C^1 spline membranes, pincer-herding choreography)
// + 108 hydrodynamically coupled pearl-champagne lanternfish prey (flowing ribbon-school + living vacuole fountain)
// + native 400x400 clamped 2nd-order MacCormack advection of abyssal mineral silk (M) & tone-mapped mechanoluminescent vortex filaments (L)

const W = 400;
const HALF = 200;
const R = 182;
const R2 = R * R;
const COUPLING = 1;
const SENSORY = 1;

const GRID_N = 64;
const GRID_STEP = W / (GRID_N - 1);
const MAX_VORTICES = 42;
const NUM_PREY = 108;
const SPINE_N = 16;
const SEG_LEN = 4.6;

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
      if (dx * dx + dy * dy <= (R + 1.5) * (R + 1.5)) {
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
      // Velvety organic ocean-silk strata filling all four quadrants smoothly
      const band = Math.sin(r * 0.135 + 1.05 * Math.sin(2 * a - 0.5) + 0.42 * Math.cos(3 * a + 0.8));
      const swell = 0.24 * Math.sin(r * 0.058 - a * 2 + 0.5);
      const val = Math.max(0, Math.min(1, 0.5 + 0.40 * band + swell));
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

  // Asymmetric flanking entries well inside the dish so entire bodies & tails stay strictly inside R = 182
  hunters = [
    {
      x: -74,
      y: -76,
      ang: 0.28,
      vx: 0,
      vy: 0,
      omega: 0,
      phase: 0.0,
      prevSin: 0.0,
      steer: 0.0,
      hueType: 0, // molten amber-gold translucent manta-ray
      flankBias: 0.28,
      sx: new Float64Array(SPINE_N),
      sy: new Float64Array(SPINE_N),
      nx: new Float64Array(SPINE_N),
      ny: new Float64Array(SPINE_N),
      pathLen: 0,
    },
    {
      x: 78,
      y: 72,
      ang: -2.86,
      vx: 0,
      vy: 0,
      omega: 0,
      phase: 2.15,
      prevSin: 0.0,
      steer: 0.0,
      hueType: 1, // luminous coral-rose translucent manta-ray
      flankBias: -0.28,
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

  // Flowing, organically staggered baitball of 108 pearl-champagne translucent lanternfish
  prey = [];
  for (let i = 0; i < NUM_PREY; i++) {
    const u = (i + 0.5) / NUM_PREY;
    const rad = 16 + 70 * Math.sqrt(u) + 7 * Math.sin(i * 3.1);
    const th = i * 2.399963229728653;
    const px = rad * Math.cos(th) * 1.10;
    const py = rad * Math.sin(th) * 0.90;
    const tang = th + Math.PI * 0.5 + 0.24 * Math.sin(i * 1.7);
    const baseSpd = 1.40 + 0.32 * Math.sin(i * 1.618);
    prey.push({
      x: px,
      y: py,
      vx: Math.cos(tang) * baseSpd,
      vy: Math.sin(tang) * baseSpd,
      baseSpd,
      turn: 0,
      ph: i * 0.71,
      panic: 0,
    });
  }
}

function addVortex(x, y, g, d2) {
  const r = Math.hypot(x, y);
  if (r > R - 8) {
    const s = (R - 8) / r;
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

// Exact circular-basin Kirchhoff-Routh Lamb-Oseen velocity & analytic vorticity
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
      if (rad > R - 7) {
        const s = (R - 7) / rad;
        nx *= s;
        ny *= s;
      }
      vx[k] = nx;
      vy[k] = ny;
    }
  }
  for (let k = 0; k < n; k++) {
    vd[k] += 0.44 * dt;
    vg[k] *= Math.pow(0.9964, dt);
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
  const w00 = (1 - tx) * (1 - ty);
  const w10 = tx * (1 - ty);
  const w01 = (1 - tx) * ty;
  const w11 = tx * ty;
  return [
    gx[p00] * w00 + gx[p00 + 1] * w10 + gx[p00 + GRID_N] * w01 + gx[p00 + GRID_N + 1] * w11,
    gy[p00] * w00 + gy[p00 + 1] * w10 + gy[p00 + GRID_N] * w01 + gy[p00 + GRID_N + 1] * w11,
    gw[p00] * w00 + gw[p00 + 1] * w10 + gw[p00 + GRID_N] * w01 + gw[p00 + GRID_N + 1] * w11,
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
    const amp = 0.06 + 0.34 * Math.pow(u, 1.35);
    const segA = a + amp * Math.sin(H.phase - 0.34 * i) + H.steer * u * 0.58;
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
    H.phase += 0.21;
    const tailSin = Math.sin(H.phase - 0.34 * (SPINE_N - 1));

    if (!COUPLING) {
      H.prevSin = tailSin;
      updateHunterSpine(H);
      continue;
    }

    // Sensory pincer-herding pursuit toward densest local prey cluster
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
        if (d < 235) {
          const wt = 1 / (d + 28);
          wx += dx * wt;
          wy += dy * wt;
          wsum += wt;
        }
      }
      if (wsum > 0) {
        const desired = Math.atan2(wy, wx) + H.flankBias;
        const diff = wrapAngle(desired - H.ang);
        targetSteer = Math.max(-0.84, Math.min(0.84, diff * 0.85));
      }
    }

    // Firm smooth peer-hunter spacing so the two manta-rays sweep graceful pincers without overlapping
    const other = hunters[1 - hi];
    const odx = H.x - other.x;
    const ody = H.y - other.y;
    const od = Math.hypot(odx, ody);
    if (od < 112 && od > 1e-3) {
      const away = Math.atan2(ody, odx);
      const adiff = wrapAngle(away - H.ang);
      const wPeer = Math.pow(1 - od / 112, 1.15);
      targetSteer = targetSteer * (1 - 0.75 * wPeer) + Math.max(-0.95, Math.min(0.95, adiff * 1.45)) * wPeer;
      H.vx += (odx / od) * wPeer * 0.38;
      H.vy += (ody / od) * wPeer * 0.38;
    }

    // Early smooth basin-wall sensory arc so neither head nor tail ever approaches the glass rim
    const hr = Math.hypot(H.x, H.y);
    if (hr > 96) {
      const inward = Math.atan2(-H.y, -H.x);
      const idiff = wrapAngle(inward - H.ang);
      const wallW = Math.min(1, (hr - 96) / 36);
      targetSteer = targetSteer * (1 - wallW) + Math.max(-0.95, Math.min(0.95, idiff * 1.28)) * wallW;
    }

    targetSteer = Math.max(-0.94, Math.min(0.94, targetSteer));
    H.steer += (targetSteer - H.steer) * 0.10;

    // Reverse-von-Kármán thrust vortex shedding at each tail-beat zero crossing
    const tailX = H.sx[SPINE_N - 1];
    const tailY = H.sy[SPINE_N - 1];
    const tailNx = H.nx[SPINE_N - 1];
    const tailNy = H.ny[SPINE_N - 1];

    if ((H.prevSin <= 0 && tailSin > 0) || (H.prevSin >= 0 && tailSin < 0)) {
      const sign = tailSin > 0 ? 1 : -1;
      const gMag = 128 + 30 * Math.abs(H.steer);
      addVortex(tailX + tailNx * sign * 9.0, tailY + tailNy * sign * 9.0, sign * gMag, 490);
      const impulse = 0.0056 * gMag;
      H.vx += Math.cos(H.ang) * impulse;
      H.vy += Math.sin(H.ang) * impulse;
      H.omega += H.steer * 0.046;
    }
    H.prevSin = tailSin;

    const amb = sampleGrid(H.x, H.y);
    const c = Math.cos(H.ang);
    const s = Math.sin(H.ang);
    H.vx += c * 0.082 + amb[0] * 0.044;
    H.vy += s * 0.082 + amb[1] * 0.044;
    H.omega += H.steer * 0.013 + amb[2] * 0.12;

    // Anisotropic hydrodynamic drag
    const vPar = H.vx * c + H.vy * s;
    const vPerp = -H.vx * s + H.vy * c;
    const nPar = vPar * 0.942;
    const nPerp = vPerp * 0.78;
    H.vx = c * nPar - s * nPerp;
    H.vy = s * nPar + c * nPerp;
    H.omega *= 0.82;

    const prevX = H.x;
    const prevY = H.y;
    H.x += H.vx + amb[0] * 0.22;
    H.y += H.vy + amb[1] * 0.22;
    H.ang = wrapAngle(H.ang + H.omega);

    // Keep entire articulated spine (head + 69 px tail) comfortably inside circular glass dish
    const nr = Math.hypot(H.x, H.y);
    if (nr > R - 46) {
      const sc = (R - 46) / nr;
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
      if (d2 < 3400 && d2 > 1e-4) {
        const d = Math.sqrt(d2);
        if (d < 10.8) {
          const rep = Math.pow((10.8 - d) / 10.8, 1.4) / d;
          sepX -= dx * rep;
          sepY -= dy * rep;
        }
        if (d < 36) {
          aliX += Q.vx;
          aliY += Q.vy;
          aliC++;
        }
        if (d < 58) {
          cohX += dx;
          cohY += dy;
          cohC++;
        }
      }
    }

    let fx = sepX * 0.22;
    let fy = sepY * 0.22;
    if (aliC > 0) {
      fx += (aliX / aliC - P.vx) * 0.044;
      fy += (aliY / aliC - P.vy) * 0.044;
    }
    if (cohC > 0) {
      fx += (cohX / cohC) * 0.0062;
      fy += (cohY / cohC) * 0.0062;
    }

    // Gentle orbital cohesion keeping the school ribbon flowing gracefully inside the dish
    const r = Math.hypot(P.x, P.y);
    if (r > 116) {
      const pull = (r - 116) * 0.011 / r;
      fx -= P.x * pull;
      fy -= P.y * pull;
    }
    // Subtle organic schooling swirl curvature (prevents flat static grid lock)
    const pSpd = Math.hypot(P.vx, P.vy) + 1e-6;
    const swirl = 0.012 * Math.sin(frameCount * 0.018 + P.ph * 0.35);
    fx += (-P.vy / pSpd) * swirl;
    fy += (P.vx / pSpd) * swirl;

    // Asymmetric predator evasion: living vacuole opening & curving fountain split!
    let panicTarget = 0;
    if (COUPLING && SENSORY) {
      for (let hi = 0; hi < hunters.length; hi++) {
        const H = hunters[hi];
        for (let si = 0; si <= 8; si += 4) {
          const dx = P.x - H.sx[si];
          const dy = P.y - H.sy[si];
          const d = Math.hypot(dx, dy);
          if (d < 58 && d > 1e-3) {
            const w = 1 - d / 58;
            const w2 = w * w;
            fx += (dx / d) * w2 * 0.96;
            fy += (dy / d) * w2 * 0.96;
            const hc = Math.cos(H.ang);
            const hs = Math.sin(H.ang);
            const side = (dx * (-hs) + dy * hc) >= 0 ? 1 : -1;
            const tangX = -hc * 0.58 + (-hs) * side * 0.82;
            const tangY = -hs * 0.58 + hc * side * 0.82;
            fx += tangX * w2 * 0.68;
            fy += tangY * w2 * 0.68;
            if (w > panicTarget) panicTarget = w;
          }
        }
      }
    }
    P.panic += (panicTarget - P.panic) * 0.22;

    ax[i] = fx;
    ay[i] = fy;
  }

  for (let i = 0; i < n; i++) {
    const P = prey[i];
    const oldAng = Math.atan2(P.vy, P.vx);
    P.vx += ax[i];
    P.vy += ay[i];

    const targetSpd = P.baseSpd + P.panic * 1.45;
    const spd = Math.hypot(P.vx, P.vy) + 1e-6;
    const nSpd = spd + (targetSpd - spd) * 0.16;
    P.vx = (P.vx / spd) * nSpd;
    P.vy = (P.vy / spd) * nSpd;

    const newAng = Math.atan2(P.vy, P.vx);
    const dAng = wrapAngle(newAng - oldAng);
    P.turn += (Math.max(-0.45, Math.min(0.45, dAng * 4.2)) - P.turn) * 0.3;

    // Strong hydrodynamic wake advection by the exact Kirchhoff-Routh velocity u(x)
    let ux = 0, uy = 0;
    if (COUPLING) {
      const f = sampleGrid(P.x, P.y);
      ux = f[0] * 0.76;
      uy = f[1] * 0.76;
    }

    P.x += P.vx + ux;
    P.y += P.vy + uy;

    const r = Math.hypot(P.x, P.y);
    if (r > R - 16) {
      const sc = (R - 16) / r;
      P.x *= sc;
      P.y *= sc;
      const nx = P.x / (R - 16);
      const ny = P.y / (R - 16);
      const dot = P.vx * nx + P.vy * ny;
      if (dot > 0) {
        P.vx -= 1.5 * dot * nx;
        P.vy -= 1.5 * dot * ny;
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

// Clamped 2nd-order MacCormack (BFECC) advection of mineral silk (M) + tone-mapped mechanoluminescent filaments (L)
function advectFields() {
  if (!COUPLING) return;
  const count = maskIdx.length;
  const invStep = 1 / GRID_STEP;
  const gMax = GRID_N - 1.001;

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

    tmpM[p] = sampleBilinear(M0, x - u, y - v);
    tmpL[p] = sampleBilinear(L0, x - u, y - v);
  }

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

    const bM = sampleBilinear(tmpM, x + u, y + v);
    const bL = sampleBilinear(tmpL, x + u, y + v);
    let cM = tmpM[p] + 0.5 * (M0[p] - bM);
    let cL = tmpL[p] + 0.5 * (L0[p] - bL);

    let sx = x - u;
    let sy = y - v;
    if (sx < 0) sx = 0;
    else if (sx > W - 1.001) sx = W - 1.001;
    if (sy < 0) sy = 0;
    else if (sy > W - 1.001) sy = W - 1.001;
    const sp = (sy | 0) * W + (sx | 0);

    const mMin = Math.min(M0[sp], M0[sp + 1], M0[sp + W], M0[sp + W + 1]);
    const mMax = Math.max(M0[sp], M0[sp + 1], M0[sp + W], M0[sp + W + 1]);
    if (cM < mMin) cM = mMin;
    else if (cM > mMax) cM = mMax;

    const lMin = Math.min(L0[sp], L0[sp + 1], L0[sp + W], L0[sp + W + 1]);
    const lMax = Math.max(L0[sp], L0[sp + 1], L0[sp + W], L0[sp + W + 1]);
    if (cL < lMin) cL = lMin;
    else if (cL > lMax) cL = lMax;

    // Sustained silky mechanoluminescence: stays luminous & sharp through 00:11 without blowing out to white glare
    const aw = Math.abs(wv);
    const rawEx = Math.max(0, aw - 0.062);
    const excite = (rawEx * 0.21) / (1 + rawEx * 1.55);
    let nextL = cL * 0.981 + excite * (1 - cL * 0.68);
    if (nextL > 0.94) nextL = 0.94;

    M1[p] = cM;
    L1[p] = nextL;
  }

  // Subtle Noctiluca disturbance spark around panicked bursting prey
  for (let i = 0; i < NUM_PREY; i++) {
    const P = prey[i];
    if (P.panic > 0.20) {
      const cx = (P.x + HALF) | 0;
      const cy = (P.y + HALF) | 0;
      const boost = P.panic * 0.11;
      for (let oy = -2; oy <= 2; oy++) {
        const yy = cy + oy;
        if (yy < 1 || yy >= W - 1) continue;
        for (let ox = -2; ox <= 2; ox++) {
          const xx = cx + ox;
          if (xx < 1 || xx >= W - 1) continue;
          const d2 = ox * ox + oy * oy;
          if (d2 <= 5) {
            const p = yy * W + xx;
            const nl = L1[p] + boost * (1 - d2 * 0.18) * (1 - L1[p]);
            L1[p] = nl > 0.94 ? 0.94 : nl;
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
        px[o] = 4;
        px[o + 1] = 8;
        px[o + 2] = 16;
        px[o + 3] = 255;
        continue;
      }

      const m = M0[idx];
      const l = L0[idx];
      // Rich dark-abyssal mineral silk: deep midnight navy -> royal indigo -> cerulean teal -> soft sea-glass ribbon
      const m2 = m * m;
      const m3 = m2 * m;
      let rr = 4 + 13 * m + 22 * m3;
      let gg = 12 + 48 * m + 52 * m2;
      let bb = 26 + 82 * m + 58 * m2;

      // Translucent electric-cerulean / deep-turquoise dinoflagellate bioluminescence (keeps crisp figure-ground contrast!)
      const lSoft = l / (0.62 + l);
      const lEdge = l * (1 - 0.30 * l);
      rr += 22 * lEdge + 68 * lSoft * lSoft;
      gg += 155 * lEdge + 66 * lSoft * lSoft;
      bb += 192 * lEdge + 54 * lSoft * lSoft;

      // Subtle spherical meniscus depth vignette near circular glass rim
      const edge = Math.max(0, (r - (R - 22)) / 22);
      const vig = 1 - 0.28 * edge * edge;
      rr *= vig;
      gg *= vig;
      bb *= vig;

      // Anti-aliased refractive marine-glass dish rim
      if (r > R - 1.5) {
        const rimT = Math.max(0, Math.min(1, (R + 1.5 - r) / 3.0));
        const glint = Math.exp(-Math.pow((r - R) * 1.4, 2)) * (0.44 + 0.36 * (-dx * 0.7 - dy * 0.7) / R);
        rr = 4 + (rr - 4) * rimT + 84 * Math.max(0, glint);
        gg = 8 + (gg - 8) * rimT + 146 * Math.max(0, glint);
        bb = 16 + (bb - 16) * rimT + 182 * Math.max(0, glint);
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

function drawSmoothClosedContour(ctx, ptsX, ptsY, n) {
  ctx.beginPath();
  const mx0 = (ptsX[n - 1] + ptsX[0]) * 0.5;
  const my0 = (ptsY[n - 1] + ptsY[0]) * 0.5;
  ctx.moveTo(mx0, my0);
  for (let i = 0; i < n; i++) {
    const ni = (i + 1) % n;
    ctx.quadraticCurveTo(ptsX[i], ptsY[i], (ptsX[i] + ptsX[ni]) * 0.5, (ptsY[i] + ptsY[ni]) * 0.5);
  }
  ctx.closePath();
}

function drawPrey() {
  const ctx = drawingContext;
  ctx.save();
  ctx.translate(HALF, HALF);
  ctx.beginPath();
  ctx.arc(0, 0, R - 1, 0, Math.PI * 2);
  ctx.clip();

  for (let i = 0; i < NUM_PREY; i++) {
    const P = prey[i];
    const spd = Math.hypot(P.vx, P.vy) + 1e-6;
    const c = P.vx / spd;
    const s = P.vy / spd;
    const nx = -s;
    const ny = c;
    const wag = Math.sin(frameCount * 0.44 + P.ph) * (1.2 + P.panic * 1.3) + P.turn * 2.8;
    const len = 5.0 + P.panic * 1.2;
    const wid = 2.05;

    // Soft curved translucent sea-mint tail filament
    const tx = P.x - c * (len + 4.8) + nx * wag;
    const ty = P.y - s * (len + 4.8) + ny * wag;
    ctx.strokeStyle = `rgba(175,248,236,${(0.28 + P.panic * 0.34).toFixed(2)})`;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(P.x - c * 2.0, P.y - s * 2.0);
    ctx.quadraticCurveTo(P.x - c * (len + 1.0) + nx * wag * 0.45, P.y - s * (len + 1.0) + ny * wag * 0.45, tx, ty);
    ctx.stroke();

    // Warm champagne-pearl fusiform lanternfish body curved organically into turns
    ctx.fillStyle = P.panic > 0.25 ? 'rgba(255,248,214,0.92)' : 'rgba(235,246,232,0.80)';
    ctx.beginPath();
    ctx.moveTo(P.x + c * 4.3, P.y + s * 4.3);
    ctx.quadraticCurveTo(P.x + c * 1.0 + nx * (wid + P.turn * 0.8), P.y + s * 1.0 + ny * (wid + P.turn * 0.8), P.x - c * len + nx * wag * 0.28, P.y - s * len + ny * wag * 0.28);
    ctx.quadraticCurveTo(P.x + c * 1.0 - nx * (wid - P.turn * 0.8), P.y + s * 1.0 - ny * (wid - P.turn * 0.8), P.x + c * 4.3, P.y + s * 4.3);
    ctx.fill();

    // Warm ivory-gold bioluminescent cephalic lantern glint
    ctx.fillStyle = 'rgba(255,246,198,0.96)';
    ctx.beginPath();
    ctx.arc(P.x + c * 1.9, P.y + s * 1.9, 1.08, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHunters() {
  const ctx = drawingContext;
  ctx.save();
  ctx.translate(HALF, HALF);
  ctx.beginPath();
  ctx.arc(0, 0, R - 1, 0, Math.PI * 2);
  ctx.clip();

  for (let hi = 0; hi < hunters.length; hi++) {
    const H = hunters[hi];
    const warm = H.hueType === 0;
    const totalPts = SPINE_N * 2 + 1;
    const outX = new Float64Array(totalPts);
    const outY = new Float64Array(totalPts);
    const auraX = new Float64Array(totalPts);
    const auraY = new Float64Array(totalPts);
    const inX = new Float64Array(totalPts);
    const inY = new Float64Array(totalPts);

    const hc = Math.cos(H.ang);
    const hs = Math.sin(H.ang);
    outX[0] = H.sx[0] + hc * 5.0;
    outY[0] = H.sy[0] + hs * 5.0;
    auraX[0] = H.sx[0] + hc * 8.0;
    auraY[0] = H.sy[0] + hs * 8.0;
    inX[0] = H.sx[0] + hc * 3.2;
    inY[0] = H.sy[0] + hs * 3.2;

    for (let i = 0; i < SPINE_N; i++) {
      const u = i / (SPINE_N - 1);
      // Lush swept-back crescent manta-ray wing silhouette
      const wingEnv = Math.pow(Math.sin(Math.min(1, u / 0.62) * Math.PI), 1.45) * (u < 0.62 ? 1 : 0);
      const wingSweep = wingEnv * 5.5;
      const flutter = Math.sin(H.phase * 1.15 - u * 5.2) * 2.1 * wingEnv;
      const body = (1 - u) * 5.4 * Math.sin(Math.pow(u, 0.5) * Math.PI * 0.9 + 0.18) + 1.0;
      const wOut = body + wingEnv * 15.2 + flutter;
      const wIn = body * 0.88 + wingEnv * 5.0;
      const wAura = wOut * 1.32 + 2.4;

      const tx = i < SPINE_N - 1 ? H.sx[i + 1] - H.sx[i] : H.sx[i] - H.sx[i - 1];
      const ty = i < SPINE_N - 1 ? H.sy[i + 1] - H.sy[i] : H.sy[i] - H.sy[i - 1];
      const tl = Math.hypot(tx, ty) + 1e-6;
      const ax = (tx / tl) * wingSweep;
      const ay = (ty / tl) * wingSweep;

      const li = 1 + i;
      const ri = totalPts - 1 - i;
      outX[li] = H.sx[i] + H.nx[i] * wOut + ax;
      outY[li] = H.sy[i] + H.ny[i] * wOut + ay;
      outX[ri] = H.sx[i] - H.nx[i] * wOut + ax;
      outY[ri] = H.sy[i] - H.ny[i] * wOut + ay;

      auraX[li] = H.sx[i] + H.nx[i] * wAura + ax * 1.15;
      auraY[li] = H.sy[i] + H.ny[i] * wAura + ay * 1.15;
      auraX[ri] = H.sx[i] - H.nx[i] * wAura + ax * 1.15;
      auraY[ri] = H.sy[i] - H.ny[i] * wAura + ay * 1.15;

      inX[li] = H.sx[i] + H.nx[i] * wIn + ax * 0.35;
      inY[li] = H.sy[i] + H.ny[i] * wIn + ay * 0.35;
      inX[ri] = H.sx[i] - H.nx[i] * wIn + ax * 0.35;
      inY[ri] = H.sy[i] - H.ny[i] * wIn + ay * 0.35;
    }

    // 1. Volumetric bioluminescent outer halo (smooth C^1 spline)
    ctx.fillStyle = warm ? 'rgba(255,148,58,0.16)' : 'rgba(255,96,128,0.16)';
    drawSmoothClosedContour(ctx, auraX, auraY, totalPts);
    ctx.fill();

    // 2. Translucent undulating crescent-wing membrane + iridescent rim
    ctx.fillStyle = warm ? 'rgba(255,164,74,0.38)' : 'rgba(255,114,142,0.38)';
    ctx.strokeStyle = warm ? 'rgba(255,228,164,0.88)' : 'rgba(255,204,220,0.88)';
    ctx.lineWidth = 1.3;
    drawSmoothClosedContour(ctx, outX, outY, totalPts);
    ctx.fill();
    ctx.stroke();

    // 3. Soft curved translucent radial fin-ribs sweeping organically backward
    ctx.strokeStyle = warm ? 'rgba(255,214,142,0.32)' : 'rgba(255,182,202,0.32)';
    ctx.lineWidth = 0.85;
    for (let i = 2; i < 11; i++) {
      const li = 1 + i;
      const ri = totalPts - 1 - i;
      ctx.beginPath();
      ctx.moveTo(H.sx[i - 1], H.sy[i - 1]);
      ctx.quadraticCurveTo((H.sx[i] + outX[li]) * 0.5, (H.sy[i] + outY[li]) * 0.5, outX[li], outY[li]);
      ctx.moveTo(H.sx[i - 1], H.sy[i - 1]);
      ctx.quadraticCurveTo((H.sx[i] + outX[ri]) * 0.5, (H.sy[i] + outY[ri]) * 0.5, outX[ri], outY[ri]);
      ctx.stroke();
    }

    // 4. Translucent inner visceral mantle (smooth C^1 spline)
    ctx.fillStyle = warm ? 'rgba(255,196,112,0.56)' : 'rgba(255,148,172,0.56)';
    drawSmoothClosedContour(ctx, inX, inY, totalPts);
    ctx.fill();

    // 5. Twin delicate flowing silk pelvic/tail streamers bent by local wake velocity
    const ambTail = sampleGrid(H.sx[10], H.sy[10]);
    ctx.strokeStyle = warm ? 'rgba(255,216,144,0.52)' : 'rgba(255,186,208,0.52)';
    ctx.lineWidth = 1.0;
    for (const side of [-1, 1]) {
      const bx = H.sx[8] + H.nx[8] * 3.8 * side;
      const by = H.sy[8] + H.ny[8] * 3.8 * side;
      const ex = H.sx[SPINE_N - 1] + H.nx[SPINE_N - 1] * 6.0 * side + ambTail[0] * 6.5;
      const ey = H.sy[SPINE_N - 1] + H.ny[SPINE_N - 1] * 6.0 * side + ambTail[1] * 6.5;
      const cx = (bx + ex) * 0.5 + H.nx[11] * 4.2 * side + ambTail[0] * 3.2;
      const cy = (by + ey) * 0.5 + H.ny[11] * 4.2 * side + ambTail[1] * 3.2;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(cx, cy, ex, ey);
      ctx.stroke();
    }

    // 6. Luminous ivory-gold dorsal notochord + glowing photophores + wispy caudal filament
    ctx.strokeStyle = warm ? 'rgba(255,246,214,0.94)' : 'rgba(255,234,242,0.94)';
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.moveTo(H.sx[0], H.sy[0]);
    for (let i = 1; i < SPINE_N - 1; i++) {
      ctx.quadraticCurveTo(H.sx[i], H.sy[i], (H.sx[i] + H.sx[i + 1]) * 0.5, (H.sy[i] + H.sy[i + 1]) * 0.5);
    }
    const txDir = H.sx[SPINE_N - 1] - H.sx[SPINE_N - 2];
    const tyDir = H.sy[SPINE_N - 1] - H.sy[SPINE_N - 2];
    ctx.lineTo(H.sx[SPINE_N - 1] + txDir * 2.4 + ambTail[0] * 3.0, H.sy[SPINE_N - 1] + tyDir * 2.4 + ambTail[1] * 3.0);
    ctx.stroke();

    for (let p = 1; p <= 4; p++) {
      const glow = 0.65 + 0.35 * Math.sin(H.phase - p * 0.7);
      ctx.fillStyle = warm
        ? `rgba(255,244,196,${(0.82 * glow).toFixed(2)})`
        : `rgba(255,226,238,${(0.82 * glow).toFixed(2)})`;
      const off = p === 1 ? 2.7 : 2.0;
      const rad = p === 1 ? 1.28 : 0.98;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(H.sx[p] + H.nx[p] * off * side, H.sy[p] + H.ny[p] * off * side, rad, 0, Math.PI * 2);
        ctx.fill();
      }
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
