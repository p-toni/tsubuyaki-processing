// Physarum Plasmodium — V2: High-Contrast Murray-Law Vascular Self-Organization & Shuttle Streaming
// Complete amorphous living organism (Physarum polycephalum) on dark-field circular wet nutrient agar.
// Observation-led upgrades over V1:
// 1. Finer irregular planar triangulation (H=7.6) with velvety 200x200 continuous ruffled lamellipodium
//    fan-sheet and crisp 400x400 glass Petri-dish rim — eliminating V1's wireframe frontier triangles.
// 2. Sharper superlinear Tero et al. (2007) Hagen-Poiseuille competition (mu=1.85, stronger pruning)
//    carving sculpted, hierarchical golden-amber arterial highways separated by glistening dark agar
//    and faint extracellular slime trails (preventing V1's over-saturated interior spaghetti).
// 3. Visceral bidirectional peristaltic shuttle-streaming surges (tangent-aligned cytoplasmic streaks
//    + live flux-modulated endoplasm luminescence) and hydrated translucent nutrient hubs.

const W = 400;
const CX = 200;
const CY = 200;
const DISH_R = 183;
const FEEDBACK = 1; // Causal ablation switch: 1 = intact Tero flux feedback + chemotaxis, 0 = severed feedback

// Deterministic PRNG (Mulberry32)
let rngState = 271829;
function rand() {
  rngState = (rngState + 0x6D2B79F5) | 0;
  let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// Finer irregular planar triangulation inside circular Petri dish
const H_STEP = 7.6;
let N = 0;
let E = 0;
let nx, ny;          // node coordinates
let nM, nC, nP, nS;  // biomass M in [0,1], chemoattractant C, pressure p, conserved source S
let nTrail;          // translucent extracellular slime-sheath memory
let nPhase;          // spatial peristaltic wave phase
let nDegree;
let nFoodId, nFoodW;
let nMaxD;           // max incident conductivity per node (for biomass retraction & fan rendering)
let anchorNode = 0;

let eA, eB;          // edge endpoints
let eL;              // edge length
let eD;              // Hagen-Poiseuille hydraulic conductivity D_ij
let eQ;              // signed instantaneous cytoplasmic flux Q_ij
let eQAvg;           // smoothed |Q_ij| magnitude
let eMx, eMy;        // organic curved control point
let eActive;         // whether edge has ever been colonized

// CSR adjacency for fast in-place Gauss-Seidel SOR & granule routing
let adjOff, adjNb, adjEd;

// Tangent-aligned luminous cytoplasmic shuttle-streaming streaks advected strictly by real Q_ij
const NUM_STREAKS = 520;
let gEdge, gPos, gLen;

// Inoculum & five asymmetric hydrated oat-flake nutrient islands
const INOC_X = 148;
const INOC_Y = 236;
const FOODS = [
  { x: 106, y: 140, r: 9.0, phase: 0.90, freq: 1.00, reserve: 1.0, reachedFrame: -1, lobes: [] },
  { x: 222, y: 158, r: 8.5, phase: 2.25, freq: 1.07, reserve: 1.0, reachedFrame: -1, lobes: [] },
  { x: 266, y: 274, r: 9.0, phase: 3.55, freq: 0.94, reserve: 1.0, reachedFrame: -1, lobes: [] },
  { x: 320, y: 184, r: 8.8, phase: 4.85, freq: 1.04, reserve: 1.0, reachedFrame: -1, lobes: [] },
  { x: 194, y: 82,  r: 8.4, phase: 5.80, freq: 0.98, reserve: 1.0, reachedFrame: -1, lobes: [] },
];

// Sharper continuous 200x200 wet-agar & ruffled protoplasmic fan-sheet buffer
const GN = 200;
const GSIZE = GN * GN;
let agarGfx;
let gInDish;         // 0 = outside, 1 = inside agar
let gI0, gI1, gI2;   // nearest 3 irregular mesh nodes per pixel
let gW0, gW1, gW2;   // normalized Shepard weights
let gBaseR, gBaseG, gBaseB;

// Scratch buffers
let cNext, mGrow;

function buildIrregularMesh() {
  const rowH = H_STEP * 0.8660254;
  const cols = Math.ceil((DISH_R * 2) / H_STEP) + 2;
  const rows = Math.ceil((DISH_R * 2) / rowH) + 2;
  const xStart = CX - (cols * H_STEP) * 0.5;
  const yStart = CY - (rows * rowH) * 0.5;
  const gridIdx = new Int32Array(cols * rows).fill(-1);

  const tmpX = [];
  const tmpY = [];
  for (let r = 0; r < rows; r++) {
    const xOff = (r & 1) ? H_STEP * 0.5 : 0;
    for (let c = 0; c < cols; c++) {
      let x = xStart + c * H_STEP + xOff;
      let y = yStart + r * rowH;
      const jAng = rand() * Math.PI * 2;
      const jRad = (0.12 + 0.21 * rand()) * H_STEP;
      x += Math.cos(jAng) * jRad;
      y += Math.sin(jAng) * jRad;
      if (Math.hypot(x - CX, y - CY) <= DISH_R - 6.5) {
        gridIdx[r * cols + c] = tmpX.length;
        tmpX.push(x);
        tmpY.push(y);
      }
    }
  }

  N = tmpX.length;
  nx = Float64Array.from(tmpX);
  ny = Float64Array.from(tmpY);

  const tmpA = [];
  const tmpB = [];
  function tryEdge(u, v) {
    if (u < 0 || v < 0) return;
    tmpA.push(u);
    tmpB.push(v);
  }
  for (let r = 0; r < rows; r++) {
    const odd = r & 1;
    for (let c = 0; c < cols; c++) {
      const u = gridIdx[r * cols + c];
      if (u < 0) continue;
      if (c + 1 < cols) tryEdge(u, gridIdx[r * cols + c + 1]);
      if (r + 1 < rows) {
        const cLeft = odd ? c : c - 1;
        const cRight = odd ? c + 1 : c;
        if (cLeft >= 0 && cLeft < cols) tryEdge(u, gridIdx[(r + 1) * cols + cLeft]);
        if (cRight >= 0 && cRight < cols) tryEdge(u, gridIdx[(r + 1) * cols + cRight]);
      }
    }
  }

  E = tmpA.length;
  eA = Int32Array.from(tmpA);
  eB = Int32Array.from(tmpB);
  eL = new Float64Array(E);
  eD = new Float64Array(E);
  eQ = new Float64Array(E);
  eQAvg = new Float64Array(E);
  eMx = new Float64Array(E);
  eMy = new Float64Array(E);
  eActive = new Uint8Array(E);

  nM = new Float64Array(N);
  nC = new Float64Array(N);
  nP = new Float64Array(N);
  nS = new Float64Array(N);
  nTrail = new Float64Array(N);
  nPhase = new Float64Array(N);
  nDegree = new Int32Array(N);
  nFoodId = new Int32Array(N).fill(-1);
  nFoodW = new Float64Array(N);
  nMaxD = new Float64Array(N);

  cNext = new Float64Array(N);
  mGrow = new Float64Array(N);

  for (let e = 0; e < E; e++) {
    const u = eA[e];
    const v = eB[e];
    const dx = nx[v] - nx[u];
    const dy = ny[v] - ny[u];
    eL[e] = Math.hypot(dx, dy);
    const bend = (rand() - 0.5) * 0.30;
    eMx[e] = 0.5 * (nx[u] + nx[v]) - dy * bend;
    eMy[e] = 0.5 * (ny[u] + ny[v]) + dx * bend;
    nDegree[u]++;
    nDegree[v]++;
  }

  adjOff = new Int32Array(N + 1);
  for (let i = 0; i < N; i++) adjOff[i + 1] = adjOff[i] + nDegree[i];
  adjNb = new Int32Array(E * 2);
  adjEd = new Int32Array(E * 2);
  const cursor = Int32Array.from(adjOff);
  for (let e = 0; e < E; e++) {
    const u = eA[e];
    const v = eB[e];
    const cu = cursor[u]++;
    adjNb[cu] = v;
    adjEd[cu] = e;
    const cv = cursor[v]++;
    adjNb[cv] = u;
    adjEd[cv] = e;
  }

  // Initialize smooth organic inoculum colony & 5 nutrient hubs
  let bestAnchorDist = 1e9;
  for (let i = 0; i < N; i++) {
    const dxI = nx[i] - INOC_X;
    const dyI = ny[i] - INOC_Y;
    const dI = Math.hypot(dxI, dyI);
    if (dI < bestAnchorDist) {
      bestAnchorDist = dI;
      anchorNode = i;
    }
    nPhase[i] = (nx[i] - CX) * 0.019 + (ny[i] - CY) * 0.013;

    const ang = Math.atan2(dyI, dxI);
    const scallopedR = 25 + 4.4 * Math.sin(ang * 5 + 0.4) + 2.8 * Math.cos(ang * 3 - 0.8);
    if (dI < scallopedR) {
      const t = 1 - dI / scallopedR;
      nM[i] = Math.min(1, 0.25 + 0.82 * Math.pow(t, 0.58));
      nTrail[i] = nM[i] * 0.4;
    }

    for (let f = 0; f < FOODS.length; f++) {
      const fd = FOODS[f];
      const df = Math.hypot(nx[i] - fd.x, ny[i] - fd.y);
      if (df < fd.r + 7.0) {
        const w = Math.exp(-(df * df) / (2 * 6.0 * 6.0));
        if (w > nFoodW[i]) {
          nFoodId[i] = f;
          nFoodW[i] = w;
        }
      }
    }
  }

  // Seed fine radial nascent veins inside the inoculum (thickest near core, tapering softly to rim)
  for (let e = 0; e < E; e++) {
    const u = eA[e];
    const v = eB[e];
    const mMin = Math.min(nM[u], nM[v]);
    if (mMin > 0.18) {
      const mx = 0.5 * (nx[u] + nx[v]) - INOC_X;
      const my = 0.5 * (ny[u] + ny[v]) - INOC_Y;
      const dist = Math.hypot(mx, my) || 1;
      const ex = (nx[v] - nx[u]) / eL[e];
      const ey = (ny[v] - ny[u]) / eL[e];
      // Favor radial alignment gently inside the inoculum so Frame 1 reads as organic radiating veins, not wireframe triangles
      const radAlign = Math.abs((mx * ex + my * ey) / dist);
      eActive[e] = 1;
      eD[e] = 0.09 + 0.28 * mMin * (0.45 + 0.55 * radAlign);
      eQAvg[e] = 0.05 * mMin;
      if (eD[e] > nMaxD[u]) nMaxD[u] = eD[e];
      if (eD[e] > nMaxD[v]) nMaxD[v] = eD[e];
    }
  }

  // Organic lobed shapes for the 5 hydrated oat-flake droplets
  for (let f = 0; f < FOODS.length; f++) {
    const fd = FOODS[f];
    fd.lobes = [];
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const wob = 1 + 0.14 * Math.sin(a * 3 + f * 1.9) + 0.08 * Math.cos(a * 5 - f * 1.3) + 0.05 * Math.sin(a * 7 + f);
      fd.lobes.push([Math.cos(a) * fd.r * wob, Math.sin(a) * fd.r * wob]);
    }
  }

  // Pre-diffuse initial smooth chemoattractant halos into the agar before Frame 1
  for (let step = 0; step < 68; step++) {
    stepChemoattractant(true);
  }

  // Seed cytoplasmic shuttle-streaming streaks inside the initial inoculum veins
  gEdge = new Int32Array(NUM_STREAKS);
  gPos = new Float64Array(NUM_STREAKS);
  gLen = new Float64Array(NUM_STREAKS);
  const initEdges = [];
  for (let e = 0; e < E; e++) if (eActive[e]) initEdges.push(e);
  for (let k = 0; k < NUM_STREAKS; k++) {
    gEdge[k] = initEdges[Math.floor(rand() * initEdges.length)];
    gPos[k] = rand();
    gLen[k] = 0.16 + rand() * 0.20;
  }
}

function precomputeAgarLookup() {
  gInDish = new Uint8Array(GSIZE);
  gI0 = new Int32Array(GSIZE);
  gI1 = new Int32Array(GSIZE);
  gI2 = new Int32Array(GSIZE);
  gW0 = new Float32Array(GSIZE);
  gW1 = new Float32Array(GSIZE);
  gW2 = new Float32Array(GSIZE);
  gBaseR = new Float32Array(GSIZE);
  gBaseG = new Float32Array(GSIZE);
  gBaseB = new Float32Array(GSIZE);

  const cellSz = 14;
  const bCols = Math.ceil(W / cellSz);
  const buckets = Array.from({ length: bCols * bCols }, () => []);
  for (let i = 0; i < N; i++) {
    const bx = Math.max(0, Math.min(bCols - 1, (nx[i] / cellSz) | 0));
    const by = Math.max(0, Math.min(bCols - 1, (ny[i] / cellSz) | 0));
    buckets[by * bCols + bx].push(i);
  }

  for (let gy = 0; gy < GN; gy++) {
    const wy = ((gy + 0.5) / GN) * W;
    for (let gx = 0; gx < GN; gx++) {
      const wx = ((gx + 0.5) / GN) * W;
      const idx = gy * GN + gx;
      const r = Math.hypot(wx - CX, wy - CY);

      if (r > DISH_R + 1.5) {
        gInDish[idx] = 0;
        continue;
      }
      gInDish[idx] = 1;
      const rn = r / DISH_R;
      const vignette = Math.max(0, 1 - rn * rn * 0.72);
      const micro = Math.sin(wx * 0.41 + wy * 0.31) * Math.cos(wx * 0.23 - wy * 0.47) * 0.85;
      gBaseR[idx] = 7.5 + 7.5 * vignette + micro;
      gBaseG[idx] = 10.5 + 9.5 * vignette + micro;
      gBaseB[idx] = 13.5 + 11.5 * vignette + micro;

      const bx0 = (wx / cellSz) | 0;
      const by0 = (wy / cellSz) | 0;
      let i0 = 0, i1 = 0, i2 = 0;
      let d0 = 1e9, d1 = 1e9, d2 = 1e9;
      for (let oy = -2; oy <= 2; oy++) {
        const by = by0 + oy;
        if (by < 0 || by >= bCols) continue;
        for (let ox = -2; ox <= 2; ox++) {
          const bx = bx0 + ox;
          if (bx < 0 || bx >= bCols) continue;
          const b = buckets[by * bCols + bx];
          for (let k = 0; k < b.length; k++) {
            const id = b[k];
            const dd = (nx[id] - wx) * (nx[id] - wx) + (ny[id] - wy) * (ny[id] - wy);
            if (dd < d0) {
              d2 = d1; i2 = i1;
              d1 = d0; i1 = i0;
              d0 = dd; i0 = id;
            } else if (dd < d1) {
              d2 = d1; i2 = i1;
              d1 = dd; i1 = id;
            } else if (dd < d2) {
              d2 = dd; i2 = id;
            }
          }
        }
      }
      const w0 = 1 / (d0 + 6.5);
      const w1 = 1 / (d1 + 6.5);
      const w2 = 1 / (d2 + 6.5);
      const wSum = w0 + w1 + w2;
      gI0[idx] = i0; gI1[idx] = i1; gI2[idx] = i2;
      gW0[idx] = w0 / wSum; gW1[idx] = w1 / wSum; gW2[idx] = w2 / wSum;
    }
  }
}

function stepChemoattractant(preseed) {
  cNext.set(nC);
  const diffRate = preseed ? 0.14 : 0.055;
  for (let e = 0; e < E; e++) {
    const u = eA[e];
    const v = eB[e];
    const flux = (nC[v] - nC[u]) * diffRate;
    cNext[u] += flux;
    cNext[v] -= flux;
  }
  for (let i = 0; i < N; i++) {
    let c = cNext[i] * (preseed ? 0.993 : 0.997);
    const fid = nFoodId[i];
    if (fid >= 0) {
      const fd = FOODS[fid];
      c += (fd.reserve * nFoodW[i] - c) * (preseed ? 0.35 : 0.16);
    }
    if (!preseed && nM[i] > 0.25) {
      c *= 1 - 0.0022 * nM[i];
    }
    nC[i] = Math.max(0, Math.min(1.2, c));
  }
}

function stepPhysarum() {
  const tSec = frameCount / 60;
  // 1. Diffuse chemoattractant field across the agar substrate
  stepChemoattractant(false);

  // 2. Detect nutrient island contact & gentle metabolic feeding
  const foodContact = new Float64Array(FOODS.length);
  for (let i = 0; i < N; i++) {
    const fid = nFoodId[i];
    if (fid >= 0 && nM[i] > 0.25) {
      foodContact[fid] += nM[i] * nFoodW[i];
    }
  }
  for (let f = 0; f < FOODS.length; f++) {
    const fd = FOODS[f];
    if (foodContact[f] > 0.32) {
      if (fd.reachedFrame < 0) fd.reachedFrame = frameCount;
      fd.reserve = Math.max(0.38, fd.reserve - 0.00045);
    }
  }

  // 2b. Bud newly colonized agar edges as fine nascent capillaries BEFORE solving Kirchhoff
  for (let e = 0; e < E; e++) {
    if (!eActive[e]) {
      const mMin = Math.min(nM[eA[e]], nM[eB[e]]);
      if (mMin > 0.16) {
        eActive[e] = 1;
        eD[e] = 0.11;
        eQAvg[e] = 0.025;
      }
    }
  }

  // 3. Rhythmic peristaltic shuttle-streaming driving sources S_i (strictly conserved: sum(S_i) === 0)
  nS.fill(0);
  const wPer = 3.05; // ~2.06s physiological shuttle-streaming reversal cycle
  const inocDrive = 1.65 * Math.sin(tSec * wPer) + 0.55 * Math.sin(tSec * wPer * 1.618 + 0.7);

  let activeCount = 0;
  let sumS = 0;
  for (let i = 0; i < N; i++) {
    let hasEdge = false;
    const end = adjOff[i + 1];
    for (let k = adjOff[i]; k < end; k++) {
      if (eActive[adjEd[k]]) { hasEdge = true; break; }
    }
    if (!hasEdge) continue;
    activeCount++;
    let s = 0;

    // Inoculum core peristaltic pump
    const dI = Math.hypot(nx[i] - INOC_X, ny[i] - INOC_Y);
    if (dI < 24) {
      const wI = Math.exp(-(dI * dI) / (2 * 9.5 * 9.5));
      s += inocDrive * wI * 1.65;
    }

    // Engulfed oat droplets act as phase-shifted shuttle-streaming pressure hubs
    const fid = nFoodId[i];
    if (fid >= 0 && foodContact[fid] > 0.25) {
      const fd = FOODS[fid];
      const hubOsc = Math.sin(tSec * wPer * fd.freq + fd.phase)
        + 0.44 * Math.sin(tSec * wPer * 1.618 + fd.phase * 1.7);
      s += (2.85 * hubOsc - 0.55 * inocDrive) * nFoodW[i] * (0.45 + 0.55 * fd.reserve);
    }

    // Active advancing protoplasmic frontier draws cytoplasmic volume from interior arteries
    if (nM[i] > 0.14 && nM[i] < 0.70) {
      const wave = 0.72 + 0.50 * Math.sin(tSec * wPer * 1.2 - nPhase[i] * 2.0);
      s -= 0.068 * wave * (0.70 - nM[i]);
    }

    nS[i] = s;
    sumS += s;
  }

  // Enforce exact Kirchhoff source balance sum_i S_i = 0
  if (activeCount > 0) {
    const corr = sumS / activeCount;
    for (let i = 0; i < N; i++) {
      let hasEdge = false;
      const end = adjOff[i + 1];
      for (let k = adjOff[i]; k < end; k++) {
        if (eActive[adjEd[k]]) { hasEdge = true; break; }
      }
      if (hasEdge) nS[i] -= corr;
    }
  }

  // 4. Solve exact Kirchhoff / Hagen-Poiseuille pressure equation via guaranteed-convergent Gauss-Seidel SOR
  const sorOmega = 1.68;
  const sorIters = 84;
  for (let it = 0; it < sorIters; it++) {
    for (let i = 0; i < N; i++) {
      if (i === anchorNode) {
        nP[i] = 0;
        continue;
      }
      let num = nS[i];
      let den = 0;
      const end = adjOff[i + 1];
      for (let k = adjOff[i]; k < end; k++) {
        const e = adjEd[k];
        if (!eActive[e]) continue;
        const g = eD[e] / eL[e];
        num += g * nP[adjNb[k]];
        den += g;
      }
      if (den > 1e-8) {
        nP[i] += sorOmega * (num / den - nP[i]);
      } else {
        nP[i] = 0;
      }
    }
  }

  // 5. Compute conserved cytoplasmic flux Q_ij and apply sharper superlinear Tero et al. (2007) adaptation
  const dtD = 0.072;
  const mu = 1.92;       // sharper Murray's-law winner-take-all bifurcation -> dramatic arterial pruning!
  const qScale = 0.36;   // higher flux threshold keeps only genuine nutrient-transport highways thick
  const maxD = 4.2;
  const minD = 0.0018;
  nMaxD.fill(0);

  for (let e = 0; e < E; e++) {
    if (!eActive[e]) continue;
    const u = eA[e];
    const v = eB[e];
    const mMax = Math.max(nM[u], nM[v]);

    const q = (eD[e] / eL[e]) * (nP[u] - nP[v]);
    eQ[e] = q;
    const aq = Math.abs(q);
    eQAvg[e] += (aq - eQAvg[e]) * 0.16;

    if (FEEDBACK) {
      // Exact Tero et al. (2007) conductivity feedback: dD/dt = alpha * |Q|^mu / (Q_0^mu + |Q|^mu) - gamma * D
      const qn = Math.pow(eQAvg[e] / qScale, mu);
      const reinforce = 3.65 * (qn / (1 + qn));
      const isFrontier = mMax < 0.74 ? 0.30 : 1.0;
      const decay = 1.08 * isFrontier * eD[e];
      eD[e] = Math.max(minD, Math.min(maxD, eD[e] + dtD * (reinforce - decay)));
    } else {
      // Causal ablation control (FEEDBACK = 0): zero flux-conductivity reinforcement & zero pruning
      eD[e] += dtD * 0.50 * (0.20 - eD[e]);
    }

    if (eD[e] > nMaxD[u]) nMaxD[u] = eD[e];
    if (eD[e] > nMaxD[v]) nMaxD[v] = eD[e];
  }

  // 6. Protoplasmic fan-front foraging (chemotactic when FEEDBACK=1, isotropic when FEEDBACK=0)
  // and genuine biomass retraction from pruned zones so glistening dark agar re-opens between arteries!
  mGrow.fill(0);
  const pulseGate = 0.65 + 0.35 * Math.sin(tSec * wPer * 1.12);
  for (let e = 0; e < E; e++) {
    const u = eA[e];
    const v = eB[e];
    const muVal = nM[u];
    const mvVal = nM[v];
    if (muVal > 0.18 && mvVal < 0.98) {
      const gradC = Math.max(0, nC[v] - nC[u]);
      const chemo = FEEDBACK ? (1 + 32.0 * gradC + 2.6 * nC[v]) : 1.0;
      const dp = Math.max(0, nP[u] - nP[v]);
      const pressBoost = FEEDBACK ? (1 + 0.48 * Math.tanh(dp * 0.10)) : 1.0;
      const rate = 0.062 * pulseGate * chemo * pressBoost * muVal * (1 - mvVal);
      if (rate > mGrow[v]) mGrow[v] = rate;
    }
    if (mvVal > 0.18 && muVal < 0.98) {
      const gradC = Math.max(0, nC[u] - nC[v]);
      const chemo = FEEDBACK ? (1 + 32.0 * gradC + 2.6 * nC[u]) : 1.0;
      const dp = Math.max(0, nP[v] - nP[u]);
      const pressBoost = FEEDBACK ? (1 + 0.48 * Math.tanh(dp * 0.10)) : 1.0;
      const rate = 0.062 * pulseGate * chemo * pressBoost * mvVal * (1 - muVal);
      if (rate > mGrow[u]) mGrow[u] = rate;
    }
  }

  for (let i = 0; i < N; i++) {
    let m = nM[i];
    const supported = !FEEDBACK || nMaxD[i] > 0.065 || m < 0.20;
    if (supported) {
      m = Math.min(1, m + mGrow[i]);
    }
    // Retract peripheral cytoplasm where Tero pruning withdrew hydraulic support -> exposes clean dark agar!
    if (FEEDBACK && m > 0.02 && nMaxD[i] < 0.055 && nFoodId[i] < 0) {
      const dI = Math.hypot(nx[i] - INOC_X, ny[i] - INOC_Y);
      if (dI > 18) {
        m = Math.max(0, m - 0.0145);
      }
    }
    nM[i] = m;
    if (m > nTrail[i]) {
      nTrail[i] += (m - nTrail[i]) * 0.18;
    } else {
      nTrail[i] *= 0.9982;
    }
  }

  // 7. Advect tangent-aligned cytoplasmic shuttle-streaming streaks strictly at real Poiseuille velocity
  for (let k = 0; k < NUM_STREAKS; k++) {
    let e = gEdge[k];
    if (!eActive[e] || eD[e] < 0.045) {
      for (let tries = 0; tries < 14; tries++) {
        const cand = (e + 41 + tries * 137 + frameCount * 3) % E;
        if (eActive[cand] && eD[cand] > 0.18) {
          e = cand;
          gEdge[k] = e;
          gPos[k] = 0.5;
          break;
        }
      }
    }
    const vel = (eQ[e] / (Math.sqrt(eD[e]) + 0.09)) * 0.56;
    let pos = gPos[k] + (vel / Math.max(3.5, eL[e])) * 7.2;
    if (pos >= 1 || pos <= 0) {
      const node = pos >= 1 ? eB[e] : eA[e];
      let bestE = e;
      let bestScore = -1;
      const end = adjOff[node + 1];
      for (let cur = adjOff[node]; cur < end; cur++) {
        const ne = adjEd[cur];
        if (!eActive[ne] || eD[ne] < 0.045) continue;
        const outFlux = (eA[ne] === node) ? eQ[ne] : -eQ[ne];
        const score = Math.max(0, outFlux) * 14 + eD[ne] * 0.18 + (ne !== e ? 0.06 : 0);
        if (score > bestScore) {
          bestScore = score;
          bestE = ne;
        }
      }
      gEdge[k] = bestE;
      gPos[k] = (eA[bestE] === node) ? 0.02 : 0.98;
    } else {
      gPos[k] = pos;
    }
  }
}

function drawAgarAndProtoplasmSheet() {
  const tSec = frameCount / 60;
  agarGfx.loadPixels();
  const pix = agarGfx.pixels;

  for (let idx = 0; idx < GSIZE; idx++) {
    const p4 = idx * 4;
    if (!gInDish[idx]) {
      pix[p4] = 6;
      pix[p4 + 1] = 8;
      pix[p4 + 2] = 11;
      pix[p4 + 3] = 255;
      continue;
    }

    const i0 = gI0[idx], i1 = gI1[idx], i2 = gI2[idx];
    const w0 = gW0[idx], w1 = gW1[idx], w2 = gW2[idx];

    const c = w0 * nC[i0] + w1 * nC[i1] + w2 * nC[i2];
    const m = w0 * nM[i0] + w1 * nM[i1] + w2 * nM[i2];
    const tr = w0 * nTrail[i0] + w1 * nTrail[i1] + w2 * nTrail[i2];
    const md = w0 * nMaxD[i0] + w1 * nMaxD[i1] + w2 * nMaxD[i2];
    const ph = w0 * nPhase[i0] + w1 * nPhase[i1] + w2 * nPhase[i2];

    let r = gBaseR[idx];
    let g = gBaseG[idx];
    let b = gBaseB[idx];

    // 1. Soft diffusing chemoattractant aura around the 5 oat islands
    if (c > 0.015) {
      const ca = Math.min(1, c * 1.05);
      const ca2 = ca * ca;
      r += ca * 26 + ca2 * 22;
      g += ca * 23 + ca2 * 18;
      b += ca * 14 + ca2 * 10;
    }

    // 2. Pearlescent wet extracellular slime-sheath memory left on dark agar after pruning
    const remTrail = Math.max(0, tr - m);
    if (remTrail > 0.015) {
      const ts = Math.min(1, remTrail * 1.05);
      r += ts * 15;
      g += ts * 17;
      b += ts * 19;
    }

    // 3. Velvety translucent ruffled saffron lamellipodium fan-sheet at advancing margins & arterial bed
    if (m > 0.05) {
      const pulse = 0.86 + 0.14 * Math.sin(tSec * 3.05 - ph * 2.2);
      // Ruffled translucent leading edge (0.12 < m < 0.85) glows softly like real Physarum advancing fan!
      const fanCrest = Math.sin(Math.min(1, m) * Math.PI);
      const fanGlow = fanCrest * fanCrest * 0.56;
      const bedGel = Math.min(1, md * 0.35) * Math.min(1, m) * 0.32 + Math.pow(Math.min(1, m), 1.5) * 0.14;
      const glow = (fanGlow + bedGel) * pulse;
      r += glow * 172;
      g += glow * 116;
      b += glow * 18;
    }

    pix[p4] = r > 255 ? 255 : r;
    pix[p4 + 1] = g > 255 ? 255 : g;
    pix[p4 + 2] = b > 255 ? 255 : b;
    pix[p4 + 3] = 255;
  }
  agarGfx.updatePixels();
  image(agarGfx, 0, 0, W, W);
}

function drawPetriGlassRim() {
  // Crisp 400x400 anti-aliased dark-field glass Petri-dish bevel ring
  const ctx = drawingContext;
  ctx.save();
  // Outer matte obsidian surround cleanup
  ctx.strokeStyle = 'rgb(6,8,11)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(CX, CY, DISH_R + 6.5, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle dark inner meniscus shadow
  ctx.strokeStyle = 'rgba(2,4,6,0.72)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(CX, CY, DISH_R - 1.2, 0, Math.PI * 2);
  ctx.stroke();

  // Oblique glass rim gradient highlight (top-left light source)
  const grad = ctx.createLinearGradient(CX - DISH_R, CY - DISH_R, CX + DISH_R, CY + DISH_R);
  grad.addColorStop(0.0, 'rgba(134,154,166,0.58)');
  grad.addColorStop(0.35, 'rgba(72,88,98,0.28)');
  grad.addColorStop(0.75, 'rgba(38,48,56,0.22)');
  grad.addColorStop(1.0, 'rgba(92,108,118,0.40)');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(CX, CY, DISH_R + 1.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawNutrientOats(pass) {
  noStroke();
  for (let f = 0; f < FOODS.length; f++) {
    const fd = FOODS[f];
    const scale = 0.80 + 0.20 * fd.reserve;
    if (pass === 0) {
      // Base submerged agar recess & hydrated pale-ivory oat body
      fill(3, 5, 8, 125);
      beginShape();
      for (let k = 0; k < fd.lobes.length; k++) {
        vertex(fd.x + 2.0 + fd.lobes[k][0] * scale * 1.18, fd.y + 2.4 + fd.lobes[k][1] * scale * 1.18);
      }
      endShape(CLOSE);

      fill(186, 168, 132, 185);
      beginShape();
      for (let k = 0; k < fd.lobes.length; k++) {
        vertex(fd.x + fd.lobes[k][0] * scale, fd.y + fd.lobes[k][1] * scale);
      }
      endShape(CLOSE);

      fill(232, 218, 186, 220);
      beginShape();
      for (let k = 0; k < fd.lobes.length; k++) {
        vertex(fd.x - 0.8 + fd.lobes[k][0] * scale * 0.72, fd.y - 0.8 + fd.lobes[k][1] * scale * 0.72);
      }
      endShape(CLOSE);
    } else if (fd.reachedFrame >= 0) {
      // Subtle translucent golden-ivory top highlight so engulfed metabolic hubs stay legible
      fill(252, 240, 206, 95);
      beginShape();
      for (let k = 0; k < fd.lobes.length; k++) {
        vertex(fd.x - 1.0 + fd.lobes[k][0] * scale * 0.50, fd.y - 1.0 + fd.lobes[k][1] * scale * 0.50);
      }
      endShape(CLOSE);
    }
  }
}

function drawVascularNetwork() {
  const ctx = drawingContext;
  ctx.save();
  // Clip cleanly inside the Petri agar dish
  ctx.beginPath();
  ctx.arc(CX, CY, DISH_R - 2.0, 0, Math.PI * 2);
  ctx.clip();
  ctx.lineCap = 'round';

  // Pass 1: Warm burnt-umber outer ectoplasm sheath (3D cylindrical depth on active tubes)
  for (let e = 0; e < E; e++) {
    const d = eD[e];
    if (!eActive[e] || d < 0.048) continue;
    const u = eA[e];
    const v = eB[e];
    // Smooth emergence above 0.048 prevents nascent frontier triangles from reading as wireframe!
    const vis = Math.min(1, (d - 0.048) / 0.14);
    const rad = 0.40 + 2.65 * Math.pow(d, 0.44);
    const alpha = Math.min(0.66, vis * (0.14 + Math.pow(d, 0.55) * 0.42));
    ctx.strokeStyle = `rgba(138,64,8,${alpha.toFixed(3)})`;
    ctx.lineWidth = rad * 1.85;
    ctx.beginPath();
    ctx.moveTo(nx[u], ny[u]);
    ctx.quadraticCurveTo(eMx[e], eMy[e], nx[v], ny[v]);
    ctx.stroke();
  }

  // Pass 2: Rich saffron-gold protoplasmic endoplasm modulated by real peristaltic flux |Q_e(t)|
  for (let e = 0; e < E; e++) {
    const d = eD[e];
    if (!eActive[e] || d < 0.042) continue;
    const u = eA[e];
    const v = eB[e];
    const vis = Math.min(1, (d - 0.042) / 0.12);
    const rad = 0.32 + 2.05 * Math.pow(d, 0.44);
    const vel = Math.abs(eQ[e]) / (Math.sqrt(d) + 0.09);
    const surge = Math.min(1, vel * 3.4);
    const red = (212 + 43 * surge) | 0;
    const grn = (146 + 86 * surge) | 0;
    const blu = (18 + 114 * surge * surge) | 0;
    const alpha = Math.min(0.96, vis * (0.20 + Math.pow(d, 0.58) * 0.54 + surge * 0.24));
    ctx.strokeStyle = `rgba(${red},${grn},${blu},${alpha.toFixed(3)})`;
    ctx.lineWidth = rad;
    ctx.beginPath();
    ctx.moveTo(nx[u], ny[u]);
    ctx.quadraticCurveTo(eMx[e], eMy[e], nx[v], ny[v]);
    ctx.stroke();
  }

  // Pass 3: Luminous warm honey-ivory inner cytoplasmic stream core on strong arteries
  for (let e = 0; e < E; e++) {
    const d = eD[e];
    if (!eActive[e] || d < 0.34) continue;
    const u = eA[e];
    const v = eB[e];
    const vel = Math.abs(eQ[e]) / (Math.sqrt(d) + 0.09);
    const surge = Math.min(1, vel * 3.8);
    const rad = 0.25 + 0.78 * Math.pow(d, 0.40);
    const alpha = Math.min(0.88, 0.12 + surge * 0.68);
    ctx.strokeStyle = `rgba(255,244,184,${alpha.toFixed(3)})`;
    ctx.lineWidth = rad;
    ctx.beginPath();
    ctx.moveTo(nx[u], ny[u]);
    ctx.quadraticCurveTo(eMx[e], eMy[e], nx[v], ny[v]);
    ctx.stroke();
  }

  // Pass 4: Tangent-aligned bidirectional cytoplasmic shuttle-streaming streaks (zero round dots!)
  for (let k = 0; k < NUM_STREAKS; k++) {
    const e = gEdge[k];
    const d = eD[e];
    if (!eActive[e] || d < 0.14) continue;
    const vel = Math.abs(eQ[e]) / (Math.sqrt(d) + 0.09);
    if (vel < 0.04) continue;
    const t0 = Math.max(0.02, gPos[k] - gLen[k] * 0.5);
    const t1 = Math.min(0.98, gPos[k] + gLen[k] * 0.5);
    const u = eA[e];
    const v = eB[e];
    const o0 = 1 - t0;
    const o1 = 1 - t1;
    const x0 = o0 * o0 * nx[u] + 2 * o0 * t0 * eMx[e] + t0 * t0 * nx[v];
    const y0 = o0 * o0 * ny[u] + 2 * o0 * t0 * eMy[e] + t0 * t0 * ny[v];
    const x1 = o1 * o1 * nx[u] + 2 * o1 * t1 * eMx[e] + t1 * t1 * nx[v];
    const y1 = o1 * o1 * ny[u] + 2 * o1 * t1 * eMy[e] + t1 * t1 * ny[v];
    const alpha = Math.min(0.92, 0.22 + vel * 2.2);
    ctx.strokeStyle = `rgba(255,250,214,${alpha.toFixed(3)})`;
    ctx.lineWidth = Math.min(1.8, 0.55 + Math.pow(d, 0.38) * 0.65);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  ctx.restore();
}

function setup() {
  createCanvas(W, W);
  pixelDensity(1);
  agarGfx = createGraphics(GN, GN);
  agarGfx.pixelDensity(1);
  buildIrregularMesh();
  precomputeAgarLookup();
}

function draw() {
  if (frameCount > 1) {
    stepPhysarum();
  }
  drawAgarAndProtoplasmSheet();
  drawNutrientOats(0);
  drawVascularNetwork();
  drawNutrientOats(1);
  drawPetriGlassRim();
}
