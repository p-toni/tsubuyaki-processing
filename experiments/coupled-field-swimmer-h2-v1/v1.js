// Ladder H2 — Pelagios: Unified 3D Coupled Wave-PDE <-> Embodied RFT Swimmer (Readable Lab Prototype v1.js)
// Bidirectional physics inside a dark sunlit circular tidal pool:
//   1. Articulated 18-node 3D elastic rod propelled by overdamped Gray & Hancock Resistive Force Theory
//      with self-equilibrated 3D traveling muscular yaw + vertical pitch waves (exact Newton's 3rd Law).
//   2. Live 64x64 2D damped wave PDE (CFL-stable c^2 = 0.22 < 0.5) driven causally by the swimming body's
//      hydrodynamic lateral dipole + vertical heave wakes (BODY_TO_FIELD switch).
//   3. Live wave-slope & heave-buoyancy hydrodynamic feedback from the PDE back onto every spine node
//      (FIELD_TO_BODY switch), deflecting and pitching the serpent across its own reflected wakes.
//   4. 3D raymarched jade-and-gold serpent with smooth-min dorsal fin, 10-step raymarched cast shadow,
//      live Snell optical caustics and surface ripple glints computed solely from the live PDE texture W.

const IMPULSE = globalThis.IMPULSE ?? 1;
const ANISO = globalThis.ANISO ?? 1;
const BODY_TO_FIELD = globalThis.BODY_TO_FIELD ?? 1;
const FIELD_TO_BODY = globalThis.FIELD_TO_BODY ?? 1;

const NUM_NODES = 18;
const LINK_REST_LEN = 0.12;
const SUBSTEPS = 36;
const DT = 1 / (60 * SUBSTEPS);
const DRAG_ANISOTROPY = 1 + ANISO * 2.2;
const WAVE_GRID = 64;
const DOMAIN_HALF = 2.35;
const DOMAIN_SPAN = DOMAIN_HALF * 2;
const WAVE_C2 = 0.22;
const WAVE_DAMP = 0.015;
const POOL_CELL_RADIUS = 29.5;

const spinePos = Array.from({ length: NUM_NODES }, (_, idx) => [
  (8.5 - idx) * LINK_REST_LEN,
  0.58,
  -0.72,
]);
const prevSpinePos = spinePos.map((p) => p.slice());

let wavePrev = new Float32Array(WAVE_GRID * WAVE_GRID);
let waveCurr = new Float32Array(WAVE_GRID * WAVE_GRID);
let waveNext = new Float32Array(WAVE_GRID * WAVE_GRID);
let simTime = 0;
let shaderProg;
let waveTex;

function vecDot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function vecCross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function vecLinComb(a, b, ka = 1, kb = -1) {
  return [
    a[0] * ka + b[0] * kb,
    a[1] * ka + b[1] * kb,
    a[2] * ka + b[2] * kb,
  ];
}

function vecNorm(a) {
  const len = Math.sqrt(vecDot(a, a)) || 1e-9;
  return [a[0] / len, a[1] / len, a[2] / len];
}

function vecAddScaled(target, delta, scale) {
  target[0] += delta[0] * scale;
  target[1] += delta[1] * scale;
  target[2] += delta[2] * scale;
}

function worldToGridCoord(coord) {
  return ((coord + DOMAIN_HALF) / DOMAIN_SPAN) * (WAVE_GRID - 1);
}

function sampleWaveHeightAndGrad(worldX, worldZ) {
  const gx = Math.max(1, Math.min(WAVE_GRID - 2, Math.round(worldToGridCoord(worldX))));
  const gz = Math.max(1, Math.min(WAVE_GRID - 2, Math.round(worldToGridCoord(worldZ))));
  const idx = gz * WAVE_GRID + gx;
  const h = waveCurr[idx];
  const dhdx = (waveCurr[idx + 1] - waveCurr[idx - 1]) * 0.5;
  const dhdz = (waveCurr[idx + WAVE_GRID] - waveCurr[idx - WAVE_GRID]) * 0.5;
  return [h, dhdx, dhdz];
}

function injectBodyWakesIntoWaveField() {
  if (!BODY_TO_FIELD || !IMPULSE) return;
  for (let i = 0; i < NUM_NODES; i++) {
    const dx = spinePos[i][0] - prevSpinePos[i][0];
    const dy = spinePos[i][1] - prevSpinePos[i][1];
    const dz = spinePos[i][2] - prevSpinePos[i][2];
    const nextIdx = Math.min(NUM_NODES - 1, i + 1);
    const prevIdx = Math.max(0, i - 1);
    let tx = spinePos[nextIdx][0] - spinePos[prevIdx][0];
    let tz = spinePos[nextIdx][2] - spinePos[prevIdx][2];
    const tLen = Math.hypot(tx, tz) || 1;
    tx /= tLen;
    tz /= tLen;
    const nx = -tz;
    const nz = tx;
    const lateralVel = dx * nx + dz * nz;
    const cx = Math.round(worldToGridCoord(spinePos[i][0]));
    const cz = Math.round(worldToGridCoord(spinePos[i][2]));
    const heaveSource = dy * 2.6;
    const dipoleStrength = lateralVel * 4.2;
    const ox = Math.round(nx);
    const oz = Math.round(nz);
    const addAt = (x, z, val) => {
      if (x <= 1 || x >= WAVE_GRID - 2 || z <= 1 || z >= WAVE_GRID - 2) return;
      const r2 = (x - 31.5) * (x - 31.5) + (z - 31.5) * (z - 31.5);
      if (r2 >= POOL_CELL_RADIUS * POOL_CELL_RADIUS) return;
      waveCurr[z * WAVE_GRID + x] += val;
    };
    addAt(cx, cz, heaveSource);
    addAt(cx + ox, cz + oz, dipoleStrength);
    addAt(cx - ox, cz - oz, -dipoleStrength);
  }
}

function stepWavePDE() {
  for (let sub = 0; sub < 2; sub++) {
    for (let z = 1; z < WAVE_GRID - 1; z++) {
      for (let x = 1; x < WAVE_GRID - 1; x++) {
        const idx = z * WAVE_GRID + x;
        const dx = x - 31.5;
        const dz = z - 31.5;
        if (dx * dx + dz * dz >= POOL_CELL_RADIUS * POOL_CELL_RADIUS) {
          waveNext[idx] = 0;
          continue;
        }
        const lap =
          waveCurr[idx - 1] +
          waveCurr[idx + 1] +
          waveCurr[idx - WAVE_GRID] +
          waveCurr[idx + WAVE_GRID] -
          4 * waveCurr[idx];
        const val = (2 - WAVE_DAMP) * waveCurr[idx] - (1 - WAVE_DAMP) * wavePrev[idx] + WAVE_C2 * lap;
        waveNext[idx] = Math.max(-2.5, Math.min(2.5, val));
      }
    }
    const tmp = wavePrev;
    wavePrev = waveCurr;
    waveCurr = waveNext;
    waveNext = tmp;
  }
}

function uploadWaveTexture() {
  waveTex.loadPixels();
  const px = waveTex.pixels;
  for (let z = 0; z < WAVE_GRID; z++) {
    for (let x = 0; x < WAVE_GRID; x++) {
      const idx = z * WAVE_GRID + x;
      const h = waveCurr[idx];
      const xm = x > 0 ? idx - 1 : idx;
      const xp = x < WAVE_GRID - 1 ? idx + 1 : idx;
      const zm = z > 0 ? idx - WAVE_GRID : idx;
      const zp = z < WAVE_GRID - 1 ? idx + WAVE_GRID : idx;
      const gx = waveCurr[xp] - waveCurr[xm];
      const gz = waveCurr[zp] - waveCurr[zm];
      const lap = waveCurr[xm] + waveCurr[xp] + waveCurr[zm] + waveCurr[zp] - 4 * h;
      const o = idx * 4;
      px[o] = Math.max(0, Math.min(255, Math.round(128 + h * 127)));
      px[o + 1] = Math.max(0, Math.min(255, Math.round(128 + gx * 260)));
      px[o + 2] = Math.max(0, Math.min(255, Math.round(128 + gz * 260)));
      px[o + 3] = Math.max(0, Math.min(255, Math.round(128 - lap * 420)));
    }
  }
  waveTex.updatePixels();
}

function stepCoupledPhysics() {
  for (let i = 0; i < NUM_NODES; i++) {
    prevSpinePos[i][0] = spinePos[i][0];
    prevSpinePos[i][1] = spinePos[i][1];
    prevSpinePos[i][2] = spinePos[i][2];
  }
  for (let sub = 0; sub < SUBSTEPS; sub++) {
    simTime += IMPULSE * DT;
    const forces = spinePos.map(() => [0, 0, 0]);
    const ramp = IMPULSE * (1 - Math.exp(-simTime));
    const steerBias = 0.25 + 0.05 * Math.sin(0.4 * simTime);
    const applyPair = (i, j, v, s) => {
      vecAddScaled(forces[i], v, s);
      vecAddScaled(forces[j], v, -s);
    };

    let prevEdge, prevDist2, prevUnit;
    for (let i = 0; i < NUM_NODES - 1; i++) {
      const edge = vecLinComb(spinePos[i + 1], spinePos[i]);
      const dist2 = vecDot(edge, edge);
      const len = Math.sqrt(dist2);
      const unit = vecLinComb(edge, edge, 1 / len, 0);
      applyPair(i, i + 1, edge, 950 * (len - LINK_REST_LEN) / len);

      if (i > 0) {
        const tangent = vecNorm(vecLinComb(prevUnit, unit, 1, 1));
        const binormal = vecNorm([tangent[2], 0, -tangent[0]]);
        const upAxis = vecCross(tangent, binormal);
        const curvature = vecCross(prevUnit, unit);
        const s = i / (NUM_NODES - 1);
        const taper = 1 - 0.45 * s * s;
        const yawTarget =
          ramp * ((0.32 + 0.46 * Math.sin(2.6 * s)) * taper * Math.sin(7.6 * s - 6.8 * simTime) + steerBias * taper);
        const pitchTarget =
          ramp * 0.22 * Math.sin(3.14 * s) * Math.sin(7.6 * s - 3.4 * simTime + 1.0);
        const moment = vecLinComb(
          vecLinComb(upAxis, binormal, yawTarget, pitchTarget),
          curvature,
          4.2 * taper,
          -4.2 * taper
        );
        applyPair(i + 1, i, vecCross(moment, edge), 1 / dist2);
        applyPair(i - 1, i, vecCross(moment, prevEdge), 1 / prevDist2);
      }
      prevEdge = edge;
      prevDist2 = dist2;
      prevUnit = unit;
    }

    if (FIELD_TO_BODY && IMPULSE) {
      for (let i = 0; i < NUM_NODES; i++) {
        const [h, gx, gz] = sampleWaveHeightAndGrad(spinePos[i][0], spinePos[i][2]);
        forces[i][0] -= 4.5 * gx;
        forces[i][1] += 2.6 * h;
        forces[i][2] -= 4.5 * gz;
      }
    }

    for (let i = 0; i < NUM_NODES; i++) {
      const t = vecNorm(
        vecLinComb(spinePos[i < NUM_NODES - 1 ? i + 1 : NUM_NODES - 1], spinePos[i > 0 ? i - 1 : 0])
      );
      vecAddScaled(spinePos[i], t, DT * vecDot(forces[i], t) * (1 - 1 / DRAG_ANISOTROPY));
      vecAddScaled(spinePos[i], forces[i], DT / DRAG_ANISOTROPY);
    }
  }
  injectBodyWakesIntoWaveField();
  stepWavePDE();
  uploadWaveTexture();
}

const FRAG_SHADER = `
precision highp float;
uniform vec3 P[18];
uniform sampler2D W;
uniform float T;

float smin(float a, float b) {
  float h = max(0.04 - abs(a - b), 0.0) / 0.04;
  return min(a, b) - h * h * 0.01;
}

vec3 mapSerpent(vec3 p) {
  float d = 99.0;
  float sb = 0.0;
  float rb = 0.0;
  vec3 qb = vec3(0.0);
  for (int i = 0; i < 17; i++) {
    vec3 a = P[i];
    vec3 ba = P[i + 1] - a;
    vec3 pa = p - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    float s = (float(i) + h) / 17.0;
    vec3 q = pa - ba * h;
    float r = (0.105 - 0.085 * s) * sqrt(min(s * 11.0 + 0.22, 1.0));
    float db = length(q) - r;
    if (db < d) { d = db; sb = s; rb = r; qb = q; }
  }
  float k = smoothstep(0.10, 0.24, sb);
  float df = length(qb - vec3(0.0, clamp(qb.y, 0.0, (rb + 0.068 * (1.0 - sb)) * k), 0.0)) - 0.017;
  return vec3(smin(d, df), sb, smoothstep(0.01, -0.01, df - d));
}

void main() {
  vec2 uv = gl_FragCoord.xy / 400.0 - 0.5;
  vec3 ro = vec3(0.0, 3.3, 2.9);
  vec3 rd = normalize(vec3(uv.x, uv.y * 0.66 - 0.85, -uv.y * 0.75 - 0.76));
  vec3 L = normalize(vec3(0.36, 0.88, 0.31));
  vec3 J = vec3(0.05, 0.36, 0.34);
  vec3 G = vec3(0.94, 0.77, 0.44);
  vec3 Wc = vec3(0.96, 0.92, 0.82);

  float tf = -ro.y / rd.y;
  float td = tf;
  vec3 fp = ro + rd * tf;
  float fr = length(fp.xz);
  float inPool = smoothstep(2.24, 2.12, fr);
  vec2 wuv = clamp(fp.xz / 4.7 + 0.5, 0.01, 0.99);
  vec4 wt = texture2D(W, wuv) - 0.5;
  vec4 wr = texture2D(W, clamp(wuv + wt.gb * 0.03, 0.01, 0.99)) - 0.5;
  float caust = pow(max(wr.a * 2.4, 0.0), 1.5) * 0.85 + pow(max(wt.a * 2.0, 0.0), 1.8) * 0.45 + length(wt.gb) * 0.35;

  float sv = 1.0;
  float ts = 0.08;
  for (int i = 0; i < 10; i++) {
    float hs = mapSerpent(fp + L * ts).x;
    sv = min(sv, 6.0 * hs / ts);
    ts += clamp(hs, 0.07, 0.24);
  }
  sv = clamp(sv, 0.22, 1.0);

  vec3 stone = vec3(0.03, 0.09, 0.11) + J * (0.35 * exp(-fr * fr * 0.22));
  vec3 rim = vec3(0.14, 0.20, 0.21) * smoothstep(0.16, 0.0, abs(fr - 2.18));
  vec3 col = mix(vec3(0.015, 0.04, 0.055), stone * mix(0.42, 1.0, sv) + G * caust * sv * 0.72, inPool) + rim;

  float t = 1.9;
  vec3 h = vec3(1.0);
  for (int i = 0; i < 42; i++) {
    h = mapSerpent(ro + rd * t);
    if (h.x < 0.0025 || t > tf) break;
    t += h.x * 0.88;
  }
  if (h.x < 0.0025 && t < tf) {
    td = t;
    vec3 p = ro + rd * t;
    vec2 e = vec2(0.005, -0.005);
    vec3 N = normalize(
      e.xyy * mapSerpent(p + e.xyy).x +
      e.yyx * mapSerpent(p + e.yyx).x +
      e.yxy * mapSerpent(p + e.yxy).x +
      e.xxx * mapSerpent(p + e.xxx).x
    );
    float s = h.y;
    float ny = max(N.y, 0.0);
    float sc = 0.86 + 0.14 * sin(s * 50.0 - N.y * 8.0);
    vec3 al = mix(Wc * 0.85, J * (0.4 + 0.95 * ny) * sc, smoothstep(-0.3, 0.3, N.y));
    al = mix(al, G, smoothstep(0.3, 0.0, abs(N.y - 0.06)) * (1.0 - s) * 0.72);
    al = mix(al, mix(J * 1.4, G, 0.35 + s * 0.5), h.z * 0.88);
    vec4 bw = texture2D(W, clamp(p.xz / 4.7 + 0.5, 0.01, 0.99)) - 0.5;
    float bCaust = max(bw.a * 2.2, 0.0) * ny * 0.55;
    col = al * (0.34 + 0.72 * max(dot(N, L), 0.0)) +
          G * h.z * 0.34 +
          (J + 0.25) * pow(1.0 - max(dot(N, -rd), 0.0), 3.0) * 0.42 +
          Wc * (pow(max(dot(N, normalize(L - rd)), 0.0), 36.0) * 0.65 + bCaust);
  }

  // Translucent water surface glints at y = 0.96 driven solely by live wave-PDE slope
  float tw = (0.96 - ro.y) / rd.y;
  if (tw > 0.0 && tw < td) {
    vec3 wp = ro + rd * tw;
    float wpr = length(wp.xz);
    if (wpr < 2.18) {
      vec4 ws = texture2D(W, clamp(wp.xz / 4.7 + 0.5, 0.01, 0.99)) - 0.5;
      vec3 wn = normalize(vec3(-ws.g * 1.8, 1.0, -ws.b * 1.8));
      float spec = pow(max(dot(wn, normalize(L - rd)), 0.0), 42.0) * min(length(ws.gb) * 5.0, 1.0);
      col += Wc * spec * 0.55 + J * max(ws.r, 0.0) * 0.25;
    }
  }

  col = mix(vec3(0.015, 0.05, 0.065), col, exp(-max(td - 2.6, 0.0) * 0.14));
  gl_FragColor = vec4(col / (1.0 + col * 0.32), 1.0);
}
`;

function setup() {
  createCanvas(400, 400, WEBGL);
  noStroke();
  shaderProg = createFilterShader(FRAG_SHADER);
  waveTex = createImage(WAVE_GRID, WAVE_GRID);
  uploadWaveTexture();
}

function draw() {
  stepCoupledPhysics();
  shader(shaderProg);
  shaderProg.setUniform('P', spinePos.flat());
  shaderProg.setUniform('W', waveTex);
  shaderProg.setUniform('T', simTime);
  plane(400, 400);
}
