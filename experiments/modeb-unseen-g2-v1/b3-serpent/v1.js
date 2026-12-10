// Readable Baseline (v1.js) — Brief B3: 3D Viscous Resistive Force Theory Undulating Sea-Serpent
// Full expanded multi-subsystem prototype:
//   - N = 16 articulated 3D spine nodes with inextensible link springs + Kelvin-Voigt link damping
//   - Self-equilibrated 3D muscular bending moments driven by traveling curvature wave
//     kappa_target(s, t) = IMPULSE * A(s) * sin(k * s - omega * t)
//   - Exact local Gray & Hancock anisotropic viscous drag:
//     F_drag = -c_par * v_par * t_hat - c_perp * v_perp * n_hat
//     where c_perp = c_par * (1 + ANISO * (ratio - 1))
//   - Auxiliary 24-node passive fluid wake tracer ribbon & per-frame telemetry
//   - Full 3D raymarched tapered capsule + dorsal fin crest + head + eyes + soft shadow +
//     multi-octave refractive caustics + bathymetric seabed parallax grid + volumetric depth fog.

const IMPULSE = globalThis.IMPULSE ?? 1;
const ANISO = globalThis.ANISO ?? 1;

const NUM_NODES = 16;
const NUM_SEGMENTS = NUM_NODES - 1;
const LINK_LENGTH = 0.16;
const SUBSTEPS = 24;
const DT_FRAME = 1 / 60;
const DT_SUB = DT_FRAME / SUBSTEPS;

const K_STRETCH = 24000;
const D_STRETCH = 110;
const K_BEND = 26;
const C_PAR = 4.0;
const DRAG_RATIO = 3.4;
const C_PERP = C_PAR * (1 + ANISO * (DRAG_RATIO - 1));
const WAVE_K = 8.2;
const WAVE_OMEGA = 6.6;

const INIT_ANGLE = -0.38;
const INIT_HEIGHT = 0.56;

const posX = new Float64Array(NUM_NODES);
const posY = new Float64Array(NUM_NODES);
const posZ = new Float64Array(NUM_NODES);
const velX = new Float64Array(NUM_NODES);
const velY = new Float64Array(NUM_NODES);
const velZ = new Float64Array(NUM_NODES);
const forceX = new Float64Array(NUM_NODES);
const forceY = new Float64Array(NUM_NODES);
const forceZ = new Float64Array(NUM_NODES);

// Auxiliary passive wake ribbon (12 trailing samples) for expanded baseline prototype
const WAKE_COUNT = 12;
const wakeX = new Float64Array(WAKE_COUNT);
const wakeY = new Float64Array(WAKE_COUNT);
const wakeZ = new Float64Array(WAKE_COUNT);
const wakeFlat = new Float32Array(WAKE_COUNT * 3);

const spineFlat = new Float32Array(NUM_NODES * 3);
let simTime = 0;
let camX = 0;
let camZ = 0;
let totalDistanceTraveled = 0;
let prevCmX = 0;
let prevCmZ = 0;
let raymarchShader;

function initializeSerpentState() {
  const cosA = Math.cos(INIT_ANGLE);
  const sinA = Math.sin(INIT_ANGLE);
  for (let i = 0; i < NUM_NODES; i++) {
    const offset = (0.5 * NUM_SEGMENTS - i) * LINK_LENGTH;
    posX[i] = offset * cosA;
    posY[i] = INIT_HEIGHT;
    posZ[i] = offset * sinA;
    velX[i] = 0;
    velY[i] = 0;
    velZ[i] = 0;
  }
  for (let i = 0; i < WAKE_COUNT; i++) {
    wakeX[i] = posX[NUM_NODES - 1];
    wakeY[i] = posY[NUM_NODES - 1];
    wakeZ[i] = posZ[NUM_NODES - 1];
  }
  camX = 0;
  camZ = 0;
  prevCmX = 0;
  prevCmZ = 0;
  simTime = 0;
  totalDistanceTraveled = 0;
}

function accumulateStretchForces() {
  for (let i = 0; i < NUM_SEGMENTS; i++) {
    const dx = posX[i + 1] - posX[i];
    const dy = posY[i + 1] - posY[i];
    const dz = posZ[i + 1] - posZ[i];
    const dist = Math.hypot(dx, dy, dz) || 1e-12;
    const stretchError = dist - LINK_LENGTH;
    const ux = dx / dist;
    const uy = dy / dist;
    const uz = dz / dist;
    const relVelDot =
      (velX[i + 1] - velX[i]) * ux +
      (velY[i + 1] - velY[i]) * uy +
      (velZ[i + 1] - velZ[i]) * uz;
    const tension = K_STRETCH * stretchError + D_STRETCH * relVelDot;
    forceX[i] += tension * ux;
    forceY[i] += tension * uy;
    forceZ[i] += tension * uz;
    forceX[i + 1] -= tension * ux;
    forceY[i + 1] -= tension * uy;
    forceZ[i + 1] -= tension * uz;
  }
}

function accumulateMuscularBendingForces(tNow) {
  const uRamp = Math.min(1, tNow / 2.0);
  const ramp = uRamp * uRamp * (3 - 2 * uRamp);
  const steerBias = 0.085 * Math.sin(0.52 * tNow - 0.5);

  for (let i = 1; i < NUM_NODES - 1; i++) {
    const e1x = posX[i] - posX[i - 1];
    const e1y = posY[i] - posY[i - 1];
    const e1z = posZ[i] - posZ[i - 1];
    const e2x = posX[i + 1] - posX[i];
    const e2y = posY[i + 1] - posY[i];
    const e2z = posZ[i + 1] - posZ[i];
    const l1sq = e1x * e1x + e1y * e1y + e1z * e1z || 1e-12;
    const l2sq = e2x * e2x + e2y * e2y + e2z * e2z || 1e-12;
    const l1 = Math.sqrt(l1sq);
    const l2 = Math.sqrt(l2sq);
    const u1x = e1x / l1;
    const u1y = e1y / l1;
    const u1z = e1z / l1;
    const u2x = e2x / l2;
    const u2y = e2y / l2;
    const u2z = e2z / l2;

    let tx = u1x + u2x;
    let ty = u1y + u2y;
    let tz = u1z + u2z;
    const tLen = Math.hypot(tx, ty, tz) || 1e-12;
    tx /= tLen;
    ty /= tLen;
    tz /= tLen;

    let bx = tz;
    let bz = -tx;
    const bLen = Math.hypot(bx, bz) || 1e-12;
    bx /= bLen;
    bz /= bLen;

    const ux = ty * bz;
    const uy = tz * bx - tx * bz;
    const uz = -ty * bx;

    const cx = u1y * u2z - u1z * u2y;
    const cy = u1z * u2x - u1x * u2z;
    const cz = u1x * u2y - u1y * u2x;
    const denom = Math.max(0.25, 1 + u1x * u2x + u1y * u2y + u1z * u2z);
    const kx = (2 * cx) / denom;
    const ky = (2 * cy) / denom;
    const kz = (2 * cz) / denom;

    const kappaH = kx * ux + ky * uy + kz * uz;
    const kappaV = kx * bx + kz * bz;

    const sFrac = i / NUM_SEGMENTS;
    const ampH = (0.36 + 0.56 * sFrac) * ramp;
    const ampV = 0.11 * Math.sin(Math.PI * sFrac) * ramp;
    const targetH = IMPULSE * (ampH * Math.sin(WAVE_K * sFrac - WAVE_OMEGA * tNow) + steerBias * ramp);
    const targetV = IMPULSE * (ampV * Math.sin(WAVE_K * sFrac - WAVE_OMEGA * tNow * 0.5 + 1.0));

    const momentH = K_BEND * (targetH - kappaH);
    const momentV = K_BEND * (targetV - kappaV);
    const mx = momentH * ux + momentV * bx;
    const my = momentH * uy;
    const mz = momentH * uz + momentV * bz;

    const fNextX = (my * e2z - mz * e2y) / l2sq;
    const fNextY = (mz * e2x - mx * e2z) / l2sq;
    const fNextZ = (mx * e2y - my * e2x) / l2sq;

    const fPrevX = (my * e1z - mz * e1y) / l1sq;
    const fPrevY = (mz * e1x - mx * e1z) / l1sq;
    const fPrevZ = (mx * e1y - my * e1x) / l1sq;

    forceX[i + 1] += fNextX;
    forceY[i + 1] += fNextY;
    forceZ[i + 1] += fNextZ;
    forceX[i - 1] += fPrevX;
    forceY[i - 1] += fPrevY;
    forceZ[i - 1] += fPrevZ;
    forceX[i] -= fNextX + fPrevX;
    forceY[i] -= fNextY + fPrevY;
    forceZ[i] -= fNextZ + fPrevZ;
  }
}

function integrateAnisotropicDragStep() {
  const invPar = 1 / (1 + DT_SUB * C_PAR);
  const invPerp = 1 / (1 + DT_SUB * C_PERP);
  for (let i = 0; i < NUM_NODES; i++) {
    let tx, ty, tz;
    if (i === 0) {
      tx = posX[1] - posX[0];
      ty = posY[1] - posY[0];
      tz = posZ[1] - posZ[0];
    } else if (i === NUM_NODES - 1) {
      tx = posX[NUM_NODES - 1] - posX[NUM_NODES - 2];
      ty = posY[NUM_NODES - 1] - posY[NUM_NODES - 2];
      tz = posZ[NUM_NODES - 1] - posZ[NUM_NODES - 2];
    } else {
      tx = posX[i + 1] - posX[i - 1];
      ty = posY[i + 1] - posY[i - 1];
      tz = posZ[i + 1] - posZ[i - 1];
    }
    const tLen = Math.hypot(tx, ty, tz) || 1e-12;
    tx /= tLen;
    ty /= tLen;
    tz /= tLen;

    const wx = velX[i] + DT_SUB * forceX[i];
    const wy = velY[i] + DT_SUB * forceY[i];
    const wz = velZ[i] + DT_SUB * forceZ[i];
    const wPar = wx * tx + wy * ty + wz * tz;

    velX[i] = wPar * tx * invPar + (wx - wPar * tx) * invPerp;
    velY[i] = wPar * ty * invPar + (wy - wPar * ty) * invPerp;
    velZ[i] = wPar * tz * invPar + (wz - wPar * tz) * invPerp;

    posX[i] += DT_SUB * velX[i];
    posY[i] += DT_SUB * velY[i];
    posZ[i] += DT_SUB * velZ[i];
  }
}

function stepPhysicsFrame() {
  for (let s = 0; s < SUBSTEPS; s++) {
    simTime += IMPULSE * DT_SUB;
    forceX.fill(0);
    forceY.fill(0);
    forceZ.fill(0);
    accumulateStretchForces();
    accumulateMuscularBendingForces(simTime);
    integrateAnisotropicDragStep();
  }

  let cmX = 0;
  let cmZ = 0;
  for (let i = 0; i < NUM_NODES; i++) {
    cmX += posX[i];
    cmZ += posZ[i];
  }
  cmX /= NUM_NODES;
  cmZ /= NUM_NODES;
  totalDistanceTraveled += Math.hypot(cmX - prevCmX, cmZ - prevCmZ);
  prevCmX = cmX;
  prevCmZ = cmZ;

  camX += (cmX - camX) * 0.14;
  camZ += (cmZ - camZ) * 0.14;

  if (frameCount % 3 === 0) {
    for (let i = WAKE_COUNT - 1; i > 0; i--) {
      wakeX[i] = wakeX[i - 1];
      wakeY[i] = wakeY[i - 1];
      wakeZ[i] = wakeZ[i - 1];
    }
    wakeX[0] = posX[NUM_NODES - 1];
    wakeY[0] = posY[NUM_NODES - 1];
    wakeZ[0] = posZ[NUM_NODES - 1];
  }

  for (let i = 0; i < NUM_NODES; i++) {
    spineFlat[i * 3] = posX[i] - camX;
    spineFlat[i * 3 + 1] = posY[i];
    spineFlat[i * 3 + 2] = posZ[i] - camZ;
  }
  for (let i = 0; i < WAKE_COUNT; i++) {
    wakeFlat[i * 3] = wakeX[i] - camX;
    wakeFlat[i * 3 + 1] = wakeY[i];
    wakeFlat[i * 3 + 2] = wakeZ[i] - camZ;
  }
}

const FRAG_SOURCE = `
precision highp float;
uniform vec3 uSpine[16];
uniform vec3 uWake[12];
uniform vec2 uCam;
uniform float uTime;

float sminPoly(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

float evalCausticWeb(vec2 worldXZ, float tVal) {
  vec2 q = worldXZ * 1.9;
  float accum = 0.0;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    q = rot * q * 1.17 + vec2(tVal * 0.22, -tVal * 0.16);
    vec2 wave = sin(q + 0.68 * cos(q.yx * 1.28 - tVal * 0.24));
    accum += 1.0 - abs(wave.x + wave.y) * 0.5;
  }
  return pow(clamp(accum * 0.25, 0.0, 1.0), 4.2);
}

float evalSandHeight(vec2 worldXZ) {
  float ridgeA = sin(worldXZ.x * 6.8 + sin(worldXZ.y * 2.2) * 1.35) * 0.012;
  float ridgeB = cos(worldXZ.y * 5.2 - worldXZ.x * 1.8) * 0.006;
  return ridgeA + ridgeB;
}

vec3 evalSandNormal(vec2 worldXZ) {
  vec2 eps = vec2(0.02, 0.0);
  float hx = evalSandHeight(worldXZ + eps.xy) - evalSandHeight(worldXZ - eps.xy);
  float hz = evalSandHeight(worldXZ + eps.yx) - evalSandHeight(worldXZ - eps.yx);
  return normalize(vec3(-hx, 0.04, -hz));
}

// Returns vec4(sdfDist, arcS, finWeight, localLat)
vec4 evalSerpentDetailed(vec3 p) {
  float dMin = 1e5;
  float sBest = 0.0;
  float finBest = 0.0;
  float latBest = 0.0;
  float dRawMin = 1e5;

  for (int i = 0; i < 15; i++) {
    vec3 a = uSpine[i];
    vec3 b = uSpine[i + 1];
    vec3 ba = b - a;
    vec3 pa = p - a;
    float baLenSq = max(dot(ba, ba), 1e-6);
    float h = clamp(dot(pa, ba) / baLenSq, 0.0, 1.0);
    float s = (float(i) + h) / 15.0;
    vec3 delta = pa - ba * h;

    vec3 tang = ba * inversesqrt(baLenSq);
    vec3 latAxis = normalize(vec3(tang.z, 0.0, -tang.x) + vec3(1e-5, 0.0, 0.0));
    vec3 upAxis = cross(tang, latAxis);
    float lx = dot(delta, latAxis);
    float ly = dot(delta, upAxis);
    float lz = dot(delta, tang);

    float headProf = 0.090 * smoothstep(0.0, 0.06, s) * (1.0 - 0.24 * smoothstep(0.075, 0.16, s));
    float bodyProf = 0.096 * pow(max(0.0, 1.0 - s), 0.72) * smoothstep(0.0, 0.065, s);
    float rad = max(headProf, bodyProf) + 0.011 * (1.0 - s);

    float flatHead = mix(1.12, 0.86, smoothstep(0.14, 0.03, s));
    float tallHead = mix(0.92, 1.18, smoothstep(0.14, 0.03, s));
    float dBody = (length(vec3(lx * flatHead, ly * tallHead, lz)) - rad) * 0.85;

    float finHeight = 0.092 * smoothstep(0.07, 0.20, s) * smoothstep(1.0, 0.72, s)
                    * (0.85 + 0.15 * sin(s * 54.0));
    float clampedY = clamp(ly, 0.0, rad + finHeight);
    float finThick = 0.010 + 0.007 * (1.0 - s);
    float dFin = length(vec3(lx, ly - clampedY, lz)) - finThick;

    float dSeg = sminPoly(dBody, dFin, 0.026);
    if (dSeg < dRawMin) {
      dRawMin = dSeg;
      sBest = s;
      finBest = smoothstep(0.012, -0.012, dFin - dBody);
      latBest = lx / max(rad, 0.02);
    }
    dMin = sminPoly(dMin, dSeg, 0.034);
  }
  return vec4(dMin, sBest, finBest, latBest);
}

float evalSerpentShadowSdf(vec3 p) {
  float dMin = 1e5;
  for (int i = 0; i < 15; i++) {
    vec3 a = uSpine[i];
    vec3 b = uSpine[i + 1];
    vec3 ba = b - a;
    vec3 pa = p - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
    float s = (float(i) + h) / 15.0;
    float rad = 0.098 * pow(max(0.0, 1.0 - s), 0.72) * smoothstep(0.0, 0.055, s) + 0.014;
    dMin = min(dMin, length(pa - ba * h) - rad);
  }
  return dMin;
}

vec3 evalSerpentNormal(vec3 p) {
  vec2 e = vec2(0.0045, -0.0045);
  return normalize(
    e.xyy * evalSerpentDetailed(p + e.xyy).x +
    e.yyx * evalSerpentDetailed(p + e.yyx).x +
    e.yxy * evalSerpentDetailed(p + e.yxy).x +
    e.xxx * evalSerpentDetailed(p + e.xxx).x
  );
}

void main() {
  vec2 uv = gl_FragCoord.xy / 400.0 - 0.5;
  vec3 ro = vec3(-0.32, 2.85, 3.25);
  vec3 ta = vec3(0.08, 0.36, -0.05);
  vec3 fwd = normalize(ta - ro);
  vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, fwd);
  vec3 rd = normalize(right * uv.x + up * uv.y + fwd * 1.32);

  vec3 sunDir = normalize(vec3(0.36, 0.88, 0.31));
  vec3 waterDeep = vec3(0.06, 0.31, 0.39);
  vec3 waterBright = vec3(0.30, 0.67, 0.70);
  vec3 bgCol = mix(waterDeep, waterBright, smoothstep(-0.45, 0.25, rd.y));
  vec3 col = bgCol;

  float tFloor = 99.0;
  if (rd.y < -0.01) {
    tFloor = -ro.y / rd.y;
    vec3 fp = ro + rd * tFloor;
    vec2 wp = fp.xz + uCam;
    vec3 sandN = evalSandNormal(wp);
    float sandDiff = max(dot(sandN, sunDir), 0.0);

    float macroPatch = 0.5 + 0.5 * sin(wp.x * 0.44 + cos(wp.y * 0.38) * 1.7);
    float microPatch = 0.5 + 0.5 * cos(wp.x * 0.91 - wp.y * 0.73 + sin(wp.x * 0.31));
    vec3 warmSand = vec3(0.76, 0.71, 0.58);
    vec3 reefSlate = vec3(0.28, 0.48, 0.50);
    vec3 floorBase = mix(reefSlate, warmSand, smoothstep(0.18, 0.85, macroPatch * 0.7 + microPatch * 0.3));

    // Parallax seabed coordinate grid so forward displacement is unmistakable
    vec2 gCell = abs(fract(wp * 0.90 - 0.5) - 0.5) / max(0.014, tFloor * 0.0068);
    float gridMask = 1.0 - smoothstep(0.0, 1.85, min(gCell.x, gCell.y));
    floorBase = mix(floorBase, vec3(0.12, 0.30, 0.34), gridMask * 0.38);

    // Soft cast shadow from 3D serpent
    float shadowVal = 1.0;
    vec2 shadowCenter = sunDir.xz * (0.56 / sunDir.y);
    if (length(fp.xz + shadowCenter) < 2.2) {
      float tSh = 0.06;
      for (int i = 0; i < 16; i++) {
        float hs = evalSerpentShadowSdf(fp + sunDir * tSh);
        shadowVal = min(shadowVal, 6.8 * hs / tSh);
        tSh += clamp(hs, 0.055, 0.20);
        if (shadowVal < 0.05 || tSh > 1.9) break;
      }
      shadowVal = clamp(shadowVal, 0.24, 1.0);
    }

    float caust = evalCausticWeb(wp, uTime);
    vec3 litFloor = floorBase * (0.44 + 0.62 * sandDiff) * mix(0.48, 1.0, shadowVal);
    litFloor += vec3(0.98, 0.94, 0.76) * caust * 0.56 * shadowVal;

    // Subtle wake shimmer on floor from trailing wake nodes
    float wakeGlow = 0.0;
    for (int i = 0; i < 12; i++) {
      float dW = length(fp.xz - uWake[i].xz);
      wakeGlow += exp(-dW * dW * 16.0) * (1.0 - float(i) / 12.0) * 0.035;
    }
    litFloor += vec3(0.55, 0.85, 0.82) * wakeGlow;

    float fogAmt = exp(-max(tFloor - 2.6, 0.0) * 0.16);
    col = mix(bgCol, litFloor, fogAmt);
  }

  // Raymarch 3D sea-serpent inside bounding sphere centered near (0, 0.56, 0)
  vec3 bCenter = vec3(0.0, 0.56, 0.0);
  vec3 oc = ro - bCenter;
  float bDot = dot(oc, rd);
  float disc = bDot * bDot - dot(oc, oc) + 1.85 * 1.85;
  if (disc > 0.0) {
    float sq = sqrt(disc);
    float t = max(0.2, -bDot - sq);
    float tMax = min(tFloor, -bDot + sq);
    vec4 hit = vec4(1.0);
    for (int i = 0; i < 42; i++) {
      hit = evalSerpentDetailed(ro + rd * t);
      if (hit.x < 0.0022 || t > tMax) break;
      t += hit.x;
    }
    if (hit.x < 0.0022 && t < tFloor) {
      vec3 P = ro + rd * t;
      vec3 N = evalSerpentNormal(P);
      float s = hit.y;
      float finW = hit.z;
      float lat = hit.w;

      // Iridescent jade, obsidian, champagne-gold, and pearlescent ivory belly
      float scalePat = 0.5 + 0.5 * sin(s * 96.0 + abs(lat) * 6.0) * cos(N.y * 12.0);
      vec3 obsidianJade = vec3(0.03, 0.16, 0.18);
      vec3 emeraldJade = vec3(0.08, 0.44, 0.37);
      vec3 champagneGold = vec3(0.90, 0.72, 0.38);
      vec3 ivoryBelly = vec3(0.84, 0.88, 0.78);

      vec3 dorsalCol = mix(obsidianJade, emeraldJade, 0.45 + 0.55 * scalePat);
      float flankBand = exp(-pow(N.y - 0.08, 2.0) * 14.0) * smoothstep(0.98, 0.12, s);
      vec3 bodyCol = mix(ivoryBelly, dorsalCol, smoothstep(-0.28, 0.28, N.y));
      bodyCol = mix(bodyCol, champagneGold, flankBand * (0.62 + 0.30 * scalePat));

      // Translucent champagne-gold & jade dorsal fin crest
      vec3 finCol = mix(emeraldJade * 1.25, champagneGold * 1.05, smoothstep(0.2, 0.85, s * 0.5 + 0.35));
      vec3 albedo = mix(bodyCol, finCol, finW * 0.85);

      // Sculpted luminous amber eyes on head
      float eyeMask = exp(-pow((s - 0.052) * 58.0, 2.0) - pow((abs(lat) - 0.62) * 4.5, 2.0) - pow((N.y - 0.32) * 4.0, 2.0));
      albedo = mix(albedo, vec3(1.0, 0.82, 0.32), clamp(eyeMask * 1.2, 0.0, 1.0));

      float diff = max(dot(N, sunDir), 0.0);
      vec3 H = normalize(sunDir - rd);
      float spec = pow(max(dot(N, H), 0.0), 46.0);
      float fres = pow(1.0 - max(dot(N, -rd), 0.0), 3.0);
      float ao = clamp(0.45 + 0.55 * smoothstep(-0.02, 0.06, evalSerpentDetailed(P + N * 0.045).x), 0.35, 1.0);
      float backLight = max(dot(-rd, sunDir), 0.0) * 0.5 + 0.5;
      float sss = finW * (0.28 + 0.45 * backLight);

      // Projected ocean caustics dancing on dorsal scales
      float backCaust = evalCausticWeb(P.xz + uCam + P.y * sunDir.xz / sunDir.y, uTime) * max(N.y, 0.0);

      vec3 lit = albedo * (0.34 + 0.74 * diff) * ao;
      lit += vec3(0.62, 0.78, 0.72) * max(-N.y, 0.0) * 0.24;
      lit += champagneGold * sss * 0.48;
      lit += vec3(1.0, 0.96, 0.86) * spec * 0.72;
      lit += vec3(0.32, 0.82, 0.78) * fres * 0.48;
      lit += vec3(0.95, 0.94, 0.78) * backCaust * 0.36;

      float fogAmt = exp(-max(t - 2.6, 0.0) * 0.16);
      col = mix(bgCol, lit, fogAmt);
    }
  }

  // Subtle soft vignette and gentle filmic tonemapping
  float vig = 1.0 - dot(uv, uv) * 0.32;
  col *= vig;
  col = col / (1.0 + col * 0.12);
  gl_FragColor = vec4(pow(max(col, 0.0), vec3(0.94)), 1.0);
}
`;

function setup() {
  createCanvas(400, 400, WEBGL);
  noStroke();
  raymarchShader = createFilterShader(FRAG_SOURCE);
  initializeSerpentState();
}

function draw() {
  stepPhysicsFrame();
  shader(raymarchShader);
  raymarchShader.setUniform('uSpine', spineFlat);
  raymarchShader.setUniform('uWake', wakeFlat);
  raymarchShader.setUniform('uCam', [camX, camZ]);
  raymarchShader.setUniform('uTime', simTime);
  plane(400, 400);
}
