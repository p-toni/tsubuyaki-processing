// Physarum Plasmodium — V1: Peristaltic Vascular Self-Organization
// Complete amorphous living organism (Physarum polycephalum) on circular wet nutrient agar.
// Zero scripted vein paths: an irregular planar mesh supports diffusing nutrient chemotaxis,
// rhythmic peristaltic shuttle-streaming pressure waves, conserved Kirchhoff / Hagen-Poiseuille
// cytoplasmic flow (Q_ij = D_ij/L_ij * (p_i - p_j)), and Tero et al. (2007) two-way conductivity
// reinforcement (dD/dt = alpha * |Q|^mu / (1 + |Q|^mu) - gamma * D) that self-assembles and
// prunes an adaptive golden arterial network across 12 seconds.

const W = 400;
const CX = 200;
const CY = 200;
const DISH_R = 182;
const FEEDBACK = 1; // Causal ablation switch: 1 = intact Tero flux feedback + chemotaxis, 0 = severed feedback

// Deterministic PRNG (Mulberry32) so mesh geometry & organic textures are 100% reproducible
let rngState = 133791;
function rand() {
  rngState = (rngState + 0x6D2B79F5) | 0;
  let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// Irregular planar triangulation inside circular Petri dish
const H_STEP = 9.4;
let N = 0;
let E = 0;
let nx, ny;          // node world positions
let nM, nC, nP, nS;  // biomass M in [0,1], chemoattractant C, hydrostatic pressure p, net source S
let nTrail;          // translucent extracellular slime trail memory
let nPhase;          // spatial peristaltic wave phase offset
let nDegree;         // incident edge count
let nFoodId;         // -1 or index of nutrient droplet
let nFoodW;          // Gaussian weight for nutrient droplet
let anchorNode = 0;  // pressure gauge anchor inside inoculum

let eA, eB;          // edge endpoints
let eL;              // Euclidean edge length
let eD;              // Hagen-Poiseuille hydraulic conductivity D_ij
let eQ;              // signed instantaneous cytoplasmic flux Q_ij
let eQAvg;           // smoothed |Q_ij| magnitude for physiological adaptation
let eMx, eMy;        // organic quadratic curve midpoint control point
let eActive;         // whether edge has ever been colonized (0 or 1)

// Peristaltic shuttle-streaming cytoplasmic granules advected along real edge flux Q_ij
const NUM_GRANULES = 420;
let gEdge, gPos, gSize, gPhase;
let adjOff, adjNb, adjEd; // CSR adjacency for fast in-place Gauss-Seidel SOR & granule routing

// Five asymmetric oat-flake nutrient islands inside circular agar dish
const INOC_X = 152;
const INOC_Y = 232;
const FOODS = [
  { x: 108, y: 142, r: 9.2, phase: 1.05, freq: 1.00, reserve: 1.0, reachedFrame: -1, lobes: [] },
  { x: 224, y: 156, r: 8.6, phase: 2.35, freq: 1.08, reserve: 1.0, reachedFrame: -1, lobes: [] },
  { x: 264, y: 274, r: 9.0, phase: 3.65, freq: 0.94, reserve: 1.0, reachedFrame: -1, lobes: [] },
  { x: 318, y: 186, r: 8.8, phase: 4.90, freq: 1.05, reserve: 1.0, reachedFrame: -1, lobes: [] },
  { x: 194, y: 84,  r: 8.4, phase: 5.75, freq: 0.97, reserve: 1.0, reachedFrame: -1, lobes: [] },
];

// Continuous wet-agar & translucent protoplasmic fan-sheet pixel buffer (120x120 -> bilinear 400x400)
const GN = 120;
const GSIZE = GN * GN;
let agarGfx;
let gInDish;         // 0 = outside, 1 = inside agar, 2 = glass rim
let gRimLit;         // precomputed glass-rim directional specular shading
let gI0, gI1, gI2;   // nearest 3 mesh nodes per agar pixel
let gW0, gW1, gW2;   // normalized smooth interpolation weights per agar pixel
let gBaseR, gBaseG, gBaseB; // precomputed dark-field agar background

// Scratch buffers for diffusion and biomass growth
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
      // Organic jitter (< 0.34 * H guarantees strictly crossing-free planar triangulation)
      const jAng = rand() * Math.PI * 2;
      const jRad = (0.12 + 0.22 * rand()) * H_STEP;
      x += Math.cos(jAng) * jRad;
      y += Math.sin(jAng) * jRad;
      const dist = Math.hypot(x - CX, y - CY);
      if (dist <= DISH_R - 7.5) {
        gridIdx[r * cols + c] = tmpX.length;
        tmpX.push(x);
        tmpY.push(y);
      }
    }
  }

  N = tmpX.length;
  nx = Float64Array.from(tmpX);
  ny = Float64Array.from(tmpY);

  // Build guaranteed crossing-free planar triangulation edges from triangular lattice connectivity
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

  cNext = new Float64Array(N);
  mGrow = new Float64Array(N);

  for (let e = 0; e < E; e++) {
    const u = eA[e];
    const v = eB[e];
    const dx = nx[v] - nx[u];
    const dy = ny[v] - ny[u];
    eL[e] = Math.hypot(dx, dy);
    // Slight organic perpendicular bend per vascular segment
    const bend = (rand() - 0.5) * 0.28;
    eMx[e] = 0.5 * (nx[u] + nx[v]) - dy * bend;
    eMy[e] = 0.5 * (ny[u] + ny[v]) + dx * bend;
    nDegree[u]++;
    nDegree[v]++;
  }

  // Build compact CSR adjacency table for cache-friendly Gauss-Seidel SOR & granule routing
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

  // Assign spatial peristaltic wave phases, anchor node, and nutrient food nodes
  let bestAnchorDist = 1e9;
  for (let i = 0; i < N; i++) {
    const dxI = nx[i] - INOC_X;
    const dyI = ny[i] - INOC_Y;
    const dI = Math.hypot(dxI, dyI);
    if (dI < bestAnchorDist) {
      bestAnchorDist = dI;
      anchorNode = i;
    }
    nPhase[i] = (nx[i] - CX) * 0.017 + (ny[i] - CY) * 0.012;

    // Compact initial inoculum colony at Frame 1 with softly scalloped natural edge
    const ang = Math.atan2(dyI, dxI);
    const scallopedR = 23 + 3.8 * Math.sin(ang * 5 + 0.6) + 2.4 * Math.cos(ang * 3 - 0.9);
    if (dI < scallopedR) {
      const t = 1 - dI / scallopedR;
      nM[i] = Math.min(1, 0.38 + 0.72 * Math.pow(t, 0.55));
      nTrail[i] = nM[i] * 0.5;
    }

    // Bind nutrient droplets to nearby agar mesh nodes
    for (let f = 0; f < FOODS.length; f++) {
      const fd = FOODS[f];
      const df = Math.hypot(nx[i] - fd.x, ny[i] - fd.y);
      if (df < fd.r + 7.5) {
        const w = Math.exp(-(df * df) / (2 * 6.5 * 6.5));
        if (w > nFoodW[i]) {
          nFoodId[i] = f;
          nFoodW[i] = w;
        }
      }
    }
  }

  // Initialize fine lacy micro-veins strictly on the single connected inoculum component
  for (let e = 0; e < E; e++) {
    const u = eA[e];
    const v = eB[e];
    const mMin = Math.min(nM[u], nM[v]);
    if (mMin > 0.12) {
      eActive[e] = 1;
      eD[e] = 0.24 + 0.22 * mMin;
      eQAvg[e] = 0.08 * mMin;
    }
  }

  // Pre-seed organic lobed shape geometry for the 5 pale oat-flake droplets
  for (let f = 0; f < FOODS.length; f++) {
    const fd = FOODS[f];
    fd.lobes = [];
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * Math.PI * 2;
      const wob = 1 + 0.14 * Math.sin(a * 3 + f * 1.9) + 0.09 * Math.cos(a * 5 - f * 1.3);
      fd.lobes.push([Math.cos(a) * fd.r * wob, Math.sin(a) * fd.r * wob]);
    }
  }

  // Pre-diffuse initial smooth chemoattractant halos into the wet agar before Frame 1
  for (let step = 0; step < 52; step++) {
    stepChemoattractant(true);
  }

  // Seed cytoplasmic shuttle-streaming granules inside the initial inoculum veins
  gEdge = new Int32Array(NUM_GRANULES);
  gPos = new Float64Array(NUM_GRANULES);
  gSize = new Float64Array(NUM_GRANULES);
  gPhase = new Float64Array(NUM_GRANULES);
  const initEdges = [];
  for (let e = 0; e < E; e++) if (eActive[e]) initEdges.push(e);
  for (let k = 0; k < NUM_GRANULES; k++) {
    gEdge[k] = initEdges[Math.floor(rand() * initEdges.length)];
    gPos[k] = rand();
    gSize[k] = 0.85 + rand() * 1.3;
    gPhase[k] = rand() * Math.PI * 2;
  }
}

function precomputeAgarLookup() {
  gInDish = new Uint8Array(GSIZE);
  gRimLit = new Float32Array(GSIZE);
  gI0 = new Int32Array(GSIZE);
  gI1 = new Int32Array(GSIZE);
  gI2 = new Int32Array(GSIZE);
  gW0 = new Float32Array(GSIZE);
  gW1 = new Float32Array(GSIZE);
  gW2 = new Float32Array(GSIZE);
  gBaseR = new Float32Array(GSIZE);
  gBaseG = new Float32Array(GSIZE);
  gBaseB = new Float32Array(GSIZE);

  // Spatial bucket grid for fast nearest-3 lookup during setup()
  const cellSz = 16;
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
      const dx = wx - CX;
      const dy = wy - CY;
      const r = Math.hypot(dx, dy);

      if (r > DISH_R + 5.0) {
        gInDish[idx] = 0;
        continue;
      }
      if (r > DISH_R - 1.5) {
        gInDish[idx] = 2;
        const rimT = 1 - Math.abs(r - (DISH_R + 1.5)) / 3.5;
        const dir = (-dx * 0.65 - dy * 0.76) / (r || 1);
        gRimLit[idx] = Math.max(0, rimT) * (0.45 + 0.55 * dir);
        continue;
      }

      gInDish[idx] = 1;
      // Soft dark-field microscopy condenser illumination inside wet nutrient agar
      const rn = r / DISH_R;
      const vignette = Math.max(0, 1 - rn * rn * 0.68);
      const subtleGrain = (Math.sin(wx * 0.37 + wy * 0.29) * Math.cos(wx * 0.19 - wy * 0.43)) * 1.1;
      gBaseR[idx] = 9 + 8.5 * vignette + subtleGrain;
      gBaseG[idx] = 12.5 + 10.5 * vignette + subtleGrain;
      gBaseB[idx] = 16 + 12.5 * vignette + subtleGrain;

      // Find nearest 3 irregular mesh nodes using local spatial buckets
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
      const w0 = 1 / (d0 + 9.0);
      const w1 = 1 / (d1 + 9.0);
      const w2 = 1 / (d2 + 9.0);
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
    let c = cNext[i] * (preseed ? 0.992 : 0.9965);
    const fid = nFoodId[i];
    if (fid >= 0) {
      const fd = FOODS[fid];
      c += (fd.reserve * nFoodW[i] - c) * (preseed ? 0.35 : 0.16);
    }
    if (!preseed && nM[i] > 0.25) {
      // Gentle local metabolic uptake of chemoattractant where protoplasm feeds
      c *= 1 - 0.0025 * nM[i];
    }
    nC[i] = Math.max(0, Math.min(1.2, c));
  }
}

function stepPhysarum() {
  const tSec = frameCount / 60;
  // 1. Diffuse chemoattractant field across the agar substrate
  stepChemoattractant(false);

  // 2. Detect nutrient island contact & update gentle metabolic consumption
  const foodContact = new Float64Array(FOODS.length);
  for (let i = 0; i < N; i++) {
    const fid = nFoodId[i];
    if (fid >= 0 && nM[i] > 0.25) {
      foodContact[fid] += nM[i] * nFoodW[i];
    }
  }
  for (let f = 0; f < FOODS.length; f++) {
    const fd = FOODS[f];
    if (foodContact[f] > 0.35) {
      if (fd.reachedFrame < 0) fd.reachedFrame = frameCount;
      fd.reserve = Math.max(0.35, fd.reserve - 0.0005);
    }
  }

  // 2b. Bud newly colonized agar edges into fine nascent micro-capillaries BEFORE solving Kirchhoff
  for (let e = 0; e < E; e++) {
    if (!eActive[e]) {
      const mMin = Math.min(nM[eA[e]], nM[eB[e]]);
      if (mMin > 0.16) {
        eActive[e] = 1;
        eD[e] = 0.20;
        eQAvg[e] = 0.035;
      }
    }
  }

  // 3. Rhythmic peristaltic shuttle-streaming driving sources S_i (strictly conserved: sum(S_i) === 0!)
  nS.fill(0);
  // Physiological shuttle-streaming angular frequency (~2.15s period -> ~5.6 full shuttle cycles in 12s)
  const wPer = 2.92;
  const inocDrive = 1.45 * Math.sin(tSec * wPer) + 0.52 * Math.sin(tSec * wPer * 1.618 + 0.8);

  let activeCount = 0;
  let sumS = 0;
  for (let i = 0; i < N; i++) {
    // Node must have at least one active incident edge to carry Kirchhoff current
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
      const wI = Math.exp(-(dI * dI) / (2 * 10 * 10));
      s += inocDrive * wI * 1.45;
    }

    // Contacted nutrient hubs act as strong phase-shifted shuttle-streaming pressure hubs
    const fid = nFoodId[i];
    if (fid >= 0 && foodContact[fid] > 0.25) {
      const fd = FOODS[fid];
      const hubOsc = Math.sin(tSec * wPer * fd.freq + fd.phase)
        + 0.45 * Math.sin(tSec * wPer * 1.618 + fd.phase * 1.7);
      s += (2.35 * hubOsc - 0.48 * inocDrive) * nFoodW[i] * (0.45 + 0.55 * fd.reserve);
    }

    // Expanding living fan-front draws cytoplasmic volume forward from interior hubs
    if (nM[i] > 0.14 && nM[i] < 0.72) {
      const wave = 0.7 + 0.55 * Math.sin(tSec * wPer * 1.25 - nPhase[i] * 2.2);
      s -= 0.08 * wave * (0.72 - nM[i]);
    }

    nS[i] = s;
    sumS += s;
  }

  // Enforce exact global mass conservation sum_i S_i = 0 across the connected vascular component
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

  // 4. Solve exact Kirchhoff / Hagen-Poiseuille pressure equation: sum_j (D_ij/L_ij)(p_i - p_j) = S_i
  // Using guaranteed-convergent in-place Gauss-Seidel SOR (0 < sorOmega < 2 on SPD graph Laplacian)
  const sorOmega = 1.66;
  const sorIters = 80;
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

  // 5. Compute instantaneous conserved cytoplasmic flux Q_ij and apply Tero et al. (2007) adaptation!
  const dtD = 0.055;
  const mu = 1.55;
  const qScale = 0.14;
  const maxD = 4.6;
  const minD = 0.0025;
  const nodeMaxD = new Float64Array(N);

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
      // Exact Tero, Kobayashi & Nakagaki (2007) Hagen-Poiseuille reinforcement vs metabolic decay:
      // dD/dt = alpha * |Q|^mu / (Q_0^mu + |Q|^mu) - gamma * D
      const qn = Math.pow(eQAvg[e] / qScale, mu);
      const reinforce = 3.65 * (qn / (1 + qn));
      // Mild metabolic decay prunes dead-end loops while active foraging frontier keeps budding tips alive
      const isFrontier = mMax < 0.78 ? 0.35 : 1.0;
      const decay = 0.58 * isFrontier * eD[e];
      eD[e] = Math.max(minD, Math.min(maxD, eD[e] + dtD * (reinforce - decay)));
    } else {
      // Causal ablation control (FEEDBACK = 0): zero flux-conductivity reinforcement & zero pruning
      // All colonized tubes relax smoothly toward a uniform unspecialized baseline conductivity
      eD[e] += dtD * 0.55 * (0.28 - eD[e]);
    }

    if (eD[e] > nodeMaxD[u]) nodeMaxD[u] = eD[e];
    if (eD[e] > nodeMaxD[v]) nodeMaxD[v] = eD[e];
  }

  // 6. Protoplasmic frontier expansion (chemotactic when FEEDBACK=1, isotropic when FEEDBACK=0)
  // and natural retraction of pruned peripheral cytoplasm (leaving translucent wet slime trail!)
  mGrow.fill(0);
  const pulseGate = 0.65 + 0.35 * Math.sin(tSec * wPer * 1.15);
  for (let e = 0; e < E; e++) {
    const u = eA[e];
    const v = eB[e];
    const muVal = nM[u];
    const mvVal = nM[v];
    if (muVal > 0.18 && mvVal < 0.98) {
      const gradC = Math.max(0, nC[v] - nC[u]);
      const chemo = FEEDBACK ? (1 + 18.0 * gradC + 1.8 * nC[v]) : 1.0;
      const dp = Math.max(0, nP[u] - nP[v]);
      const pressBoost = FEEDBACK ? (1 + 0.45 * Math.tanh(dp * 0.12)) : 1.0;
      const rate = 0.036 * pulseGate * chemo * pressBoost * muVal * (1 - mvVal);
      if (rate > mGrow[v]) mGrow[v] = rate;
    }
    if (mvVal > 0.18 && muVal < 0.98) {
      const gradC = Math.max(0, nC[u] - nC[v]);
      const chemo = FEEDBACK ? (1 + 18.0 * gradC + 1.8 * nC[u]) : 1.0;
      const dp = Math.max(0, nP[v] - nP[u]);
      const pressBoost = FEEDBACK ? (1 + 0.45 * Math.tanh(dp * 0.12)) : 1.0;
      const rate = 0.036 * pulseGate * chemo * pressBoost * mvVal * (1 - muVal);
      if (rate > mGrow[u]) mGrow[u] = rate;
    }
  }

  for (let i = 0; i < N; i++) {
    let m = nM[i];
    // Add growth only if not already strongly pruned back
    const supported = nodeMaxD[i] > 0.085 || m < 0.18;
    if (supported) {
      m = Math.min(1, m + mGrow[i]);
    }
    // In intact Physarum, biomass retracts gently from pruned capillaries after foraging passes,
    // revealing dark agar & glistening slime trails between sculpted golden arterial trunks!
    if (FEEDBACK && m > 0.04 && nodeMaxD[i] < 0.075 && nFoodId[i] < 0) {
      const dI = Math.hypot(nx[i] - INOC_X, ny[i] - INOC_Y);
      if (dI > 18) {
        m = Math.max(0, m - 0.0065);
      }
    }
    nM[i] = m;
    if (m > nTrail[i]) {
      nTrail[i] += (m - nTrail[i]) * 0.18;
    } else {
      nTrail[i] *= 0.9985;
    }
  }

  // 7. Advect microscopic luminous cytoplasmic granules strictly at real Poiseuille velocity v_e!
  for (let k = 0; k < NUM_GRANULES; k++) {
    let e = gEdge[k];
    if (!eActive[e] || eD[e] < 0.03) {
      for (let tries = 0; tries < 10; tries++) {
        const cand = (e + 37 + tries * 113 + frameCount) % E;
        if (eActive[cand] && eD[cand] > 0.14) {
          e = cand;
          gEdge[k] = e;
          gPos[k] = 0.5;
          break;
        }
      }
    }
    const vel = (eQ[e] / (Math.sqrt(eD[e]) + 0.08)) * 0.52;
    let pos = gPos[k] + vel / Math.max(4, eL[e]) * 6.5;
    if (pos >= 1 || pos <= 0) {
      const node = pos >= 1 ? eB[e] : eA[e];
      let bestE = e;
      let bestScore = -1;
      const end = adjOff[node + 1];
      for (let cur = adjOff[node]; cur < end; cur++) {
        const ne = adjEd[cur];
        if (!eActive[ne] || eD[ne] < 0.035) continue;
        const outFlux = (eA[ne] === node) ? eQ[ne] : -eQ[ne];
        const score = Math.max(0, outFlux) * 12 + eD[ne] * 0.15 + (ne !== e ? 0.05 : 0);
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
    const kind = gInDish[idx];
    if (kind === 0) {
      pix[p4] = 7;
      pix[p4 + 1] = 9;
      pix[p4 + 2] = 12;
      pix[p4 + 3] = 255;
      continue;
    }
    if (kind === 2) {
      const lit = gRimLit[idx];
      pix[p4] = 20 + lit * 88;
      pix[p4 + 1] = 26 + lit * 98;
      pix[p4 + 2] = 32 + lit * 104;
      pix[p4 + 3] = 255;
      continue;
    }

    const i0 = gI0[idx], i1 = gI1[idx], i2 = gI2[idx];
    const w0 = gW0[idx], w1 = gW1[idx], w2 = gW2[idx];

    const c = w0 * nC[i0] + w1 * nC[i1] + w2 * nC[i2];
    const m = w0 * nM[i0] + w1 * nM[i1] + w2 * nM[i2];
    const tr = w0 * nTrail[i0] + w1 * nTrail[i1] + w2 * nTrail[i2];
    const ph = w0 * nPhase[i0] + w1 * nPhase[i1] + w2 * nPhase[i2];

    let r = gBaseR[idx];
    let g = gBaseG[idx];
    let b = gBaseB[idx];

    // 1. Subtle warm diffusing chemoattractant aura in the translucent wet agar
    if (c > 0.02) {
      const ca = Math.min(1, c * 0.95);
      const ca2 = ca * ca;
      r += ca * 26 + ca2 * 18;
      g += ca * 23 + ca2 * 15;
      b += ca * 14 + ca2 * 8;
    }

    // 2. Glistening translucent extracellular slime-sheath memory left after retraction
    const remTrail = Math.max(0, tr - m);
    if (remTrail > 0.02) {
      const ts = Math.min(1, remTrail * 1.15);
      r += ts * 16;
      g += ts * 18;
      b += ts * 19;
    }

    // 3. Translucent living protoplasmic lamellipodium & advancing ruffled saffron fan-sheet
    if (m > 0.04) {
      const pulse = 0.88 + 0.12 * Math.sin(tSec * 2.82 - ph * 2.1);
      // Edge-brightened fan front: biological advancing margin has dense bright ruffled protoplasm!
      const fanEdge = Math.sin(Math.min(1, m) * Math.PI) * 0.58;
      const bodyGel = Math.pow(Math.min(1, m), 1.35) * 0.36;
      const glow = (bodyGel + fanEdge * 0.42) * pulse;
      r += glow * 152;
      g += glow * 102;
      b += glow * 16;
    }

    pix[p4] = r > 255 ? 255 : r;
    pix[p4 + 1] = g > 255 ? 255 : g;
    pix[p4 + 2] = b > 255 ? 255 : b;
    pix[p4 + 3] = 255;
  }
  agarGfx.updatePixels();
  image(agarGfx, 0, 0, W, W);
}

function drawNutrientOats() {
  noStroke();
  for (let f = 0; f < FOODS.length; f++) {
    const fd = FOODS[f];
    const scale = 0.78 + 0.22 * fd.reserve;
    // Soft submerged agar recess shadow
    fill(4, 6, 9, 105);
    beginShape();
    for (let k = 0; k < fd.lobes.length; k++) {
      vertex(fd.x + 2.0 + fd.lobes[k][0] * scale * 1.15, fd.y + 2.5 + fd.lobes[k][1] * scale * 1.15);
    }
    endShape(CLOSE);

    // Outer hydrated oat edge
    fill(198, 182, 146, 175);
    beginShape();
    for (let k = 0; k < fd.lobes.length; k++) {
      vertex(fd.x + fd.lobes[k][0] * scale, fd.y + fd.lobes[k][1] * scale);
    }
    endShape(CLOSE);

    // Warm ivory nutrient core
    fill(236, 224, 194, 215);
    beginShape();
    for (let k = 0; k < fd.lobes.length; k++) {
      vertex(fd.x - 0.8 + fd.lobes[k][0] * scale * 0.68, fd.y - 0.8 + fd.lobes[k][1] * scale * 0.68);
    }
    endShape(CLOSE);
  }
}

function drawVascularNetwork() {
  noFill();
  const ctx = drawingContext;
  ctx.lineCap = 'round';

  // Pass 1: Warm deep burnt-amber outer ectoplasm sheath (subsurface cylindrical volume)
  for (let e = 0; e < E; e++) {
    const d = eD[e];
    if (!eActive[e] || d < 0.022) continue;
    const u = eA[e];
    const v = eB[e];
    // Hagen-Poiseuille radius scaling: D ~ r^4 => r ~ D^0.40
    const rad = 0.55 + 2.65 * Math.pow(d, 0.42);
    const alpha = Math.min(0.62, Math.pow(d * 2.2, 0.72) * 0.46);
    ctx.strokeStyle = `rgba(148,74,10,${alpha.toFixed(3)})`;
    ctx.lineWidth = rad * 1.75;
    ctx.beginPath();
    ctx.moveTo(nx[u], ny[u]);
    ctx.quadraticCurveTo(eMx[e], eMy[e], nx[v], ny[v]);
    ctx.stroke();
  }

  // Pass 2: Luminous golden-saffron endoplasm body brightened by real shuttle-streaming flux |Q|!
  for (let e = 0; e < E; e++) {
    const d = eD[e];
    if (!eActive[e] || d < 0.022) continue;
    const u = eA[e];
    const v = eB[e];
    const rad = 0.42 + 2.15 * Math.pow(d, 0.42);
    const vel = Math.abs(eQ[e]) / (Math.sqrt(d) + 0.09);
    const surge = Math.min(1, vel * 3.8);
    const red = (224 + 31 * surge) | 0;
    const grn = (164 + 66 * surge) | 0;
    const blu = (26 + 98 * surge * surge) | 0;
    const alpha = Math.min(0.95, 0.16 + Math.pow(d * 1.6, 0.68) * 0.62 + surge * 0.22);
    ctx.strokeStyle = `rgba(${red},${grn},${blu},${alpha.toFixed(3)})`;
    ctx.lineWidth = rad;
    ctx.beginPath();
    ctx.moveTo(nx[u], ny[u]);
    ctx.quadraticCurveTo(eMx[e], eMy[e], nx[v], ny[v]);
    ctx.stroke();
  }

  // Pass 3: Specular sunlit endoplasm highlight along thickened active arteries
  for (let e = 0; e < E; e++) {
    const d = eD[e];
    if (!eActive[e] || d < 0.28) continue;
    const u = eA[e];
    const v = eB[e];
    const vel = Math.abs(eQ[e]) / (Math.sqrt(d) + 0.09);
    const surge = Math.min(1, vel * 4.2);
    const rad = 0.28 + 0.72 * Math.pow(d, 0.38);
    const alpha = Math.min(0.82, 0.18 + surge * 0.56);
    ctx.strokeStyle = `rgba(255,244,186,${alpha.toFixed(3)})`;
    ctx.lineWidth = rad;
    ctx.beginPath();
    ctx.moveTo(nx[u], ny[u]);
    ctx.quadraticCurveTo(eMx[e], eMy[e], nx[v], ny[v]);
    ctx.stroke();
  }

  // Pass 4: Luminous cytoplasmic shuttle-streaming droplets flowing along quadratic vessel paths
  noStroke();
  for (let k = 0; k < NUM_GRANULES; k++) {
    const e = gEdge[k];
    const d = eD[e];
    if (!eActive[e] || d < 0.08) continue;
    const t = gPos[k];
    const omt = 1 - t;
    const u = eA[e];
    const v = eB[e];
    const gx = omt * omt * nx[u] + 2 * omt * t * eMx[e] + t * t * nx[v];
    const gy = omt * omt * ny[u] + 2 * omt * t * eMy[e] + t * t * ny[v];
    const vel = Math.abs(eQ[e]) / (Math.sqrt(d) + 0.09);
    const bright = Math.min(1, 0.25 + vel * 4.5);
    const sz = gSize[k] * Math.min(1.5, 0.55 + Math.pow(d, 0.35) * 0.7);
    fill(255, 246, 198, 70 + 165 * bright);
    circle(gx, gy, sz);
  }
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
  drawNutrientOats();
  drawVascularNetwork();
}
