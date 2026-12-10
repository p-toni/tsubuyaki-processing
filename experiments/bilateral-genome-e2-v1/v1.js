// Readable baseline (v1.js) — Ladder E Milestone E2: Bilateria
// Generic 3D bilateral multi-material Newtonian soft-body engine (<= 20 nodes, 8 bytes/node).
// Contains ZERO hardcoded species anatomy: body plan, bilateral ±z depth, pigment/gloss,
// and gait muscles decode strictly from globalThis.G.

const DEFAULT_GENOME = [
  0, 128, 99, 180, 128, 0, 0, 96,
  0, 132, 120, 145, 128, 0, 60, 240,
];

const GENOME = Array.isArray(globalThis.G) ? globalThis.G : DEFAULT_GENOME;
const IMPULSE = typeof globalThis.IMPULSE === 'number' ? globalThis.IMPULSE : 1;
const FRICTION = typeof globalThis.FRICTION === 'number' ? globalThis.FRICTION : 1;

const DT = 1 / 480;
const SUBSTEPS = 8;
const GRAVITY = 540;
const GAIT_OMEGA = 6.2;
const DAMP = 0.9993;
const VIEW_SCALE = 122;

let nodes = [];
let posX, posY, velX, velY;
let simTime = 0;
let cameraX = 0;
let totalMass = 1;
let displayShader;

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

function wrapAngle(a) {
  return (((a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
}

function decodeBilateralGenome(rawBytes) {
  const count = Math.min(20, Math.floor(rawBytes.length / 8));
  const out = [];
  for (let i = 0; i < count; i++) {
    const o = i * 8;
    const parent = i === 0 ? -1 : rawBytes[o] % i;
    const restAngle = (rawBytes[o + 1] / 255 - 0.5) * Math.PI * 2;
    const restLength = (rawBytes[o + 2] / 255) * 34 + 5;
    const radius = (rawBytes[o + 3] / 255) * 17 + 3.2;
    const muscleAmp = (rawBytes[o + 4] / 255 - 0.5) * 2.2;
    const musclePhase = (rawBytes[o + 5] / 255) * Math.PI * 2;
    const zLateral = (rawBytes[o + 6] / 255) * 16;
    const pigmentMat = rawBytes[o + 7] / 255;
    const mass = Math.max(0.22, Math.pow(radius / 12, 2));
    out.push({ parent, restAngle, restLength, radius, muscleAmp, musclePhase, zLateral, pigmentMat, mass });
  }
  return out;
}

function initializeBodyState() {
  nodes = decodeBilateralGenome(GENOME);
  const count = nodes.length;
  posX = new Float64Array(count);
  posY = new Float64Array(count);
  velX = new Float64Array(count);
  velY = new Float64Array(count);
  const worldAngle = new Float64Array(count);

  let lowestY = Infinity;
  totalMass = 0;
  for (let i = 0; i < count; i++) {
    const n = nodes[i];
    totalMass += n.mass;
    if (i > 0) {
      const base = n.parent > 0 ? worldAngle[n.parent] : (i > 1 ? worldAngle[1] - nodes[1].restAngle : 0);
      worldAngle[i] = base + n.restAngle;
      posX[i] = posX[n.parent] + Math.cos(worldAngle[i]) * n.restLength;
      posY[i] = posY[n.parent] + Math.sin(worldAngle[i]) * n.restLength;
    }
    if (posY[i] - n.radius < lowestY) lowestY = posY[i] - n.radius;
  }
  let cmX = 0;
  for (let i = 0; i < count; i++) {
    posY[i] -= lowestY;
    cmX += nodes[i].mass * posX[i];
  }
  cameraX = cmX / totalMass;
  simTime = 0;
}

function stepNewtonianPhysics() {
  const count = nodes.length;
  const forceX = new Float64Array(count);
  const forceY = new Float64Array(count);

  for (let sub = 0; sub < SUBSTEPS; sub++) {
    simTime += DT;
    forceX.fill(0);
    forceY.fill(0);

    for (let i = 0; i < count; i++) forceY[i] -= GRAVITY * nodes[i].mass;

    for (let i = 1; i < count; i++) {
      const n = nodes[i], p = n.parent;
      const dx = posX[i] - posX[p], dy = posY[i] - posY[p];
      const dist = Math.hypot(dx, dy) + 1e-9;
      const ux = dx / dist, uy = dy / dist;
      const rv = (velX[i] - velX[p]) * ux + (velY[i] - velY[p]) * uy;
      const mm = Math.min(n.mass, nodes[p].mass);
      const f = mm * (15000 * (dist - n.restLength) + 170 * rv);
      forceX[i] -= f * ux; forceY[i] -= f * uy;
      forceX[p] += f * ux; forceY[p] += f * uy;
    }

    const gaitPhase = GAIT_OMEGA * simTime;
    for (let i = 2; i < count; i++) {
      const n = nodes[i], p = n.parent;
      const gp = p > 0 ? nodes[p].parent : 1;
      const sg = p > 0 ? 1 : -1;
      const ax = sg * (posX[p] - posX[gp]), ay = sg * (posY[p] - posY[gp]);
      const bx = posX[i] - posX[p], by = posY[i] - posY[p];
      const la2 = ax * ax + ay * ay + 1e-9, lb2 = bx * bx + by * by + 1e-9;
      const restRel = p > 0 ? n.restAngle : n.restAngle - nodes[1].restAngle;
      const err = wrapAngle(Math.atan2(by, bx) - Math.atan2(ay, ax) - (restRel + IMPULSE * n.muscleAmp * Math.sin(gaitPhase + n.musclePhase)));
      const dErr = (bx * (velY[i] - velY[p]) - by * (velX[i] - velX[p])) / lb2 - sg * (ax * (velY[p] - velY[gp]) - ay * (velX[p] - velX[gp])) / la2;
      const sc = clamp(Math.sqrt(nodes[p].radius * n.radius) / 10, 0.20, 1.5);
      const lScale = clamp(Math.sqrt(lb2) / 16, 0.35, 1.2);
      const k = sc * sc * lScale;
      const tau = clamp(-200000 * k * err - 2000 * k * dErr, -2200000, 2200000);
      const fbx = -by * tau / lb2, fby = bx * tau / lb2;
      const fgx = -sg * ay * tau / la2, fgy = sg * ax * tau / la2;
      forceX[i] += fbx; forceY[i] += fby;
      forceX[gp] += fgx; forceY[gp] += fgy;
      forceX[p] -= fbx + fgx; forceY[p] -= fby + fgy;
    }

    for (let i = 0; i < count; i++) {
      const r = nodes[i].radius;
      if (posY[i] < r) {
        const N = Math.max(0, nodes[i].mass * (12000 * (r - posY[i]) - 190 * velY[i]));
        forceY[i] += N;
        if (FRICTION) forceX[i] += clamp(-125 * nodes[i].mass * velX[i], -2.2 * N, 2.2 * N);
      }
      const invM = DT / nodes[i].mass;
      velX[i] += forceX[i] * invM;
      velY[i] += forceY[i] * invM;
      if (FRICTION) { velX[i] *= DAMP; velY[i] *= DAMP; }
      posX[i] += velX[i] * DT;
      posY[i] += velY[i] * DT;
      if (posY[i] < 0) { posY[i] = 0; if (velY[i] < 0) velY[i] = 0; }
    }
  }

  let cmX = 0;
  for (let i = 0; i < count; i++) cmX += nodes[i].mass * posX[i];
  cameraX += (cmX / totalMass - cameraX) * 0.14;
}

const FRAG_SHADER = `
precision highp float;
uniform vec4 uChild[20];
uniform vec4 uParent[20];
uniform float uMat[20];
uniform float uCamX;

// Bilateral 3D SDF via q.z = abs(p.z) + sharp per-node pigment blending
vec2 mapBilateral(vec3 p) {
  vec3 q = vec3(p.x, p.y, abs(p.z));
  float d = 9.0;
  float matAcc = 0.0;
  float wAcc = 0.0001;
  for (int i = 0; i < 20; i++) {
    if (uChild[i].w < 0.001) break;
    vec3 b = uChild[i].xyz;
    float cd;
    if (uParent[i].w < 0.0) {
      cd = length(q - b) - uChild[i].w;
    } else {
      vec3 a = uParent[i].xyz;
      vec3 pa = q - a;
      vec3 ba = b - a;
      float h = clamp(dot(pa, ba) / (dot(ba, ba) + 0.00001), 0.0, 1.0);
      cd = length(pa - ba * h) - mix(uParent[i].w, uChild[i].w, h);
    }
    float k = clamp(0.5 + 0.5 * (cd - d) / 0.015, 0.0, 1.0);
    d = mix(cd, d, k) - 0.015 * k * (1.0 - k);
    float w = exp(-max(cd, 0.0) * 140.0) * (cd < 0.025 ? 1.0 : 0.02);
    matAcc += uMat[i] * w;
    wAcc += w;
  }
  return vec2(d, matAcc / wAcc);
}

vec3 pigmentPalette(float m) {
  vec3 obsidian = vec3(0.06, 0.05, 0.05);
  vec3 fawn = vec3(0.74, 0.50, 0.35);
  vec3 rose = vec3(0.92, 0.63, 0.58);
  vec3 ivory = vec3(0.96, 0.95, 0.92);
  vec3 c = mix(obsidian, fawn, smoothstep(0.08, 0.28, m));
  c = mix(c, rose, smoothstep(0.52, 0.70, m));
  c = mix(c, ivory, smoothstep(0.78, 0.92, m));
  return c;
}

void main() {
  vec2 uv = gl_FragCoord.xy / 400.0;
  // Subtle 3/4 gallery camera revealing bilateral ±z depth (both ears, eyes, paws)
  vec3 ro = vec3(0.46, 0.48, 2.15);
  vec3 target = vec3(0.08, 0.36, 0.0);
  vec3 fw = normalize(target - ro);
  vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(rt, fw);
  vec3 rd = normalize(fw * 1.85 + rt * (uv.x - 0.5) * 1.48 + up * (uv.y - 0.5) * 1.48);
  vec3 lightDir = normalize(vec3(0.42, 0.84, 0.46));

  vec3 skyCol = mix(vec3(0.92, 0.90, 0.85), vec3(0.66, 0.77, 0.83), smoothstep(-0.04, 0.52, rd.y));
  vec3 col = skyCol;
  float tFloor = 99.0;

  if (rd.y < -0.002) {
    tFloor = -ro.y / rd.y;
    vec3 fp = ro + rd * tFloor;
    float wx = fp.x + uCamX;
    float sh = 1.0;
    float st = 0.04;
    if (abs(fp.x) < 1.5 && abs(fp.z) < 1.5) {
      for (int i = 0; i < 6; i++) {
        float h = mapBilateral(fp + lightDir * st).x;
        sh = min(sh, clamp(6.0 * h / st, 0.0, 1.0));
        st += clamp(h, 0.07, 0.28);
      }
    }
    vec3 floorCol = (vec3(0.87, 0.83, 0.75) - smoothstep(0.93, 0.99, abs(sin(wx * 3.1416))) * 0.048 + sin(wx * 10.0 + fp.z * 7.0) * 0.012);
    floorCol *= mix(vec3(0.55, 0.59, 0.66), vec3(1.0), 0.38 + 0.62 * sh);
    col = mix(skyCol, floorCol, exp(-tFloor * 0.12));
  }

  vec3 oc = ro - vec3(0.08, 0.48, 0.0);
  float bb = dot(oc, rd);
  float hh = bb * bb - dot(oc, oc) + 1.05;
  if (hh > 0.0) {
    float sq = sqrt(hh);
    float t = max(0.3, -bb - sq);
    float tm = min(tFloor, -bb + sq);
    bool hit = false;
    float matVal = 0.36;
    for (int i = 0; i < 26; i++) {
      vec2 res = mapBilateral(ro + rd * t);
      if (res.x < 0.0025) { hit = true; matVal = res.y; break; }
      t += res.x;
      if (t > tm) break;
    }
    if (hit) {
      vec3 p = ro + rd * t;
      vec2 e = vec2(0.004, -0.004);
      vec3 N = normalize(
        e.xyy * mapBilateral(p + e.xyy).x +
        e.yyx * mapBilateral(p + e.yyx).x +
        e.yxy * mapBilateral(p + e.yxy).x +
        e.xxx * mapBilateral(p + e.xxx).x
      );
      float diff = max(dot(N, lightDir), 0.0);
      float isDarkGloss = 1.0 - smoothstep(0.08, 0.22, matVal);
      float isRose = smoothstep(0.54, 0.68, matVal) * (1.0 - smoothstep(0.76, 0.88, matVal));
      float specPow = mix(16.0, 64.0, isDarkGloss);
      float specAmt = mix(0.18, 0.95, isDarkGloss);
      float spec = pow(max(dot(N, normalize(lightDir - rd)), 0.0), specPow);
      float fres = pow(1.0 - max(dot(N, -rd), 0.0), 2.8);
      float ao = clamp(0.58 + 0.42 * smoothstep(-0.02, 0.10, mapBilateral(p + N * 0.06).x), 0.38, 1.0);
      vec3 alb = pigmentPalette(matVal);
      col = alb * (0.38 + 0.68 * diff) * ao
        + vec3(0.32, 0.48, 0.60) * (0.5 + 0.5 * N.y) * 0.15
        + vec3(0.88, 0.74, 0.56) * max(-N.y, 0.0) * exp(-p.y * 1.4) * 0.18
        + vec3(0.98, 0.52, 0.42) * isRose * (0.20 + 0.24 * fres)
        + vec3(1.0, 0.98, 0.94) * (spec * specAmt + fres * mix(0.24, 0.10, isDarkGloss));
    }
  }

  gl_FragColor = vec4(col / (1.0 + col * 0.05), 1.0);
}
`;

function setup() {
  createCanvas(400, 400, WEBGL);
  noStroke();
  initializeBodyState();
  displayShader = createFilterShader(FRAG_SHADER);
}

function draw() {
  if (frameCount > 1) stepNewtonianPhysics();
  const cArr = new Array(80).fill(0);
  const pArr = new Array(80).fill(0);
  const mArr = new Array(20).fill(0);
  const s = 1 / VIEW_SCALE;
  for (let i = 0; i < nodes.length; i++) {
    const o = i * 4, k = nodes[i].parent;
    cArr[o] = (posX[i] - cameraX) * s;
    cArr[o + 1] = posY[i] * s;
    cArr[o + 2] = nodes[i].zLateral * s;
    cArr[o + 3] = nodes[i].radius * s;
    mArr[i] = nodes[i].pigmentMat;
    if (k >= 0) {
      pArr[o] = (posX[k] - cameraX) * s;
      pArr[o + 1] = posY[k] * s;
      pArr[o + 2] = nodes[k].zLateral * s;
      pArr[o + 3] = nodes[k].radius * s;
    } else {
      pArr[o + 3] = -1.0;
    }
  }
  shader(displayShader);
  displayShader.setUniform('uChild', cArr);
  displayShader.setUniform('uParent', pArr);
  displayShader.setUniform('uMat', mArr);
  displayShader.setUniform('uCamX', cameraX * s);
  plane(400);
}
