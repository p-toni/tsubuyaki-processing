// Readable Baseline (v1.js) — Ladder F Milestone F2: Phyla
// Immutable ZERO-ANATOMY 720 Hz Newtonian 3D bilateral multi-material soft-body engine.
// Upgrades Bilateria with:
//   1. Tapered organic capsules via packed uP[i].w = floor(MT*60) + clamp(R_parent*s, 0, 0.95)
//   2. Pre-smin 3D RGB albedo blending across a generic 5-stop biological pigment ramp
//      (obsidian -> warm fawn -> botanical emerald -> rose-blush -> snowy ivory) eliminating false collar rings
//   3. Velvet rim shading for matte fur/skin vs razor-sharp specular catchlights on glossy obsidian eyes/nose.

const GENOME = globalThis.G || [0, 128, 99, 180, 128, 0, 0, 64];
const IMPULSE = globalThis.IMPULSE ?? 1;
const FRICTION = globalThis.FRICTION ?? 1;
const PI = Math.PI;
const DT = 1 / 720;
const SUBSTEPS = 12;
const GRAVITY = 540;
let OMEGA = 5.2; // decoded from node-0 phase byte G[5]: 3.5 + musclePhase[0] * 0.9
const DAMPING = 0.9993;
const NODE_COUNT = Math.min(20, (GENOME.length / 8) | 0);

const parentIdx = [];
const restAngle = [];
const restLength = [];
const nodeRadius = [];
const muscleAmp = [];
const musclePhase = [];
const lateralZ = [];
const pigmentMat = [];
const nodeMass = [];

const uniformA = Array(80).fill(0);
const uniformP = Array(80).fill(0);

let posX, posY, velX, velY, forceX, forceY;
let simTime = 0;
let cameraX = 0;
let totalMass = 0;
let bodyShader;

function clampVal(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function wrapAngle(a) {
  return (((a + PI) % (2 * PI)) + 2 * PI) % (2 * PI) - PI;
}

function initOrganism() {
  posX = new Float64Array(NODE_COUNT);
  posY = new Float64Array(NODE_COUNT);
  velX = new Float64Array(NODE_COUNT);
  velY = new Float64Array(NODE_COUNT);
  forceX = new Float64Array(NODE_COUNT);
  forceY = new Float64Array(NODE_COUNT);

  const worldAngle = new Float64Array(NODE_COUNT);
  let lowestY = Infinity;

  for (let i = 0; i < NODE_COUNT; i++) {
    const off = i * 8;
    const p = i ? GENOME[off] % i : 0;
    const a = (GENOME[off + 1] / 255 - 0.5) * 2 * PI;
    const l = (GENOME[off + 2] / 255) * 34 + 5;
    const r = (GENOME[off + 3] / 255) * 17 + 3.2;
    parentIdx[i] = p;
    restAngle[i] = a;
    restLength[i] = l;
    nodeRadius[i] = r;
    muscleAmp[i] = (GENOME[off + 4] / 255 - 0.5) * 2.2;
    musclePhase[i] = (GENOME[off + 5] / 255) * 2 * PI;
    lateralZ[i] = (GENOME[off + 6] / 255) * 16;
    pigmentMat[i] = GENOME[off + 7] / 255;

    const m = Math.max(0.08, (r / 13) ** 2);
    nodeMass[i] = m;
    totalMass += m;

    if (i > 0) {
      const baseAngle = p ? worldAngle[p] : (i > 1 ? worldAngle[1] - restAngle[1] : 0);
      worldAngle[i] = baseAngle + a;
      posX[i] = posX[p] + Math.cos(worldAngle[i]) * l;
      posY[i] = posY[p] + Math.sin(worldAngle[i]) * l;
    }
    if (posY[i] - r < lowestY) lowestY = posY[i] - r;
  }

  for (let i = 0; i < NODE_COUNT; i++) {
    posY[i] -= lowestY;
    cameraX += nodeMass[i] * posX[i];
  }
  cameraX /= totalMass;
  OMEGA = 3.5 + musclePhase[0] * 0.9;
}

function stepBiomechanics() {
  for (let step = 0; step < SUBSTEPS; step++) {
    simTime += DT;
    forceX.fill(0);
    forceY.fill(0);

    for (let i = 0; i < NODE_COUNT; i++) {
      forceY[i] -= GRAVITY * nodeMass[i];
    }

    for (let i = 1; i < NODE_COUNT; i++) {
      const p = parentIdx[i];
      const dx = posX[i] - posX[p];
      const dy = posY[i] - posY[p];
      const dist = Math.hypot(dx, dy) + 1e-9;
      const ux = dx / dist;
      const uy = dy / dist;
      const relVel = (velX[i] - velX[p]) * ux + (velY[i] - velY[p]) * uy;
      const springForce = Math.min(nodeMass[i], nodeMass[p]) * (15000 * (dist - restLength[i]) + 170 * relVel);
      forceX[i] -= springForce * ux;
      forceY[i] -= springForce * uy;
      forceX[p] += springForce * ux;
      forceY[p] += springForce * uy;
    }

    for (let i = 2; i < NODE_COUNT; i++) {
      const p = parentIdx[i];
      const gp = p ? parentIdx[p] : 1;
      const sign = p ? 1 : -1;
      const ax = sign * (posX[p] - posX[gp]);
      const ay = sign * (posY[p] - posY[gp]);
      const bx = posX[i] - posX[p];
      const by = posY[i] - posY[p];
      const la2 = ax * ax + ay * ay + 1e-9;
      const lb2 = bx * bx + by * by + 1e-9;

      const baseTarget = p ? restAngle[i] : restAngle[i] - restAngle[1];
      const targetAngle = baseTarget + IMPULSE * muscleAmp[i] * Math.sin(OMEGA * simTime + musclePhase[i]);
      const angErr = wrapAngle(Math.atan2(by, bx) - Math.atan2(ay, ax) - targetAngle);
      const angVel = (bx * (velY[i] - velY[p]) - by * (velX[i] - velX[p])) / lb2
                   - sign * (ax * (velY[p] - velY[gp]) - ay * (velX[p] - velX[gp])) / la2;

      const kScale = Math.min(nodeMass[i], nodeMass[p], nodeMass[gp]) * Math.min(la2, lb2);
      const torque = clampVal(-8500 * kScale * angErr - 110 * kScale * angVel, -2e6, 2e6);

      const fbx = -by * torque / lb2;
      const fby = bx * torque / lb2;
      const fgx = -sign * ay * torque / la2;
      const fgy = sign * ax * torque / la2;
      forceX[i] += fbx;
      forceY[i] += fby;
      forceX[gp] += fgx;
      forceY[gp] += fgy;
      forceX[p] -= fbx + fgx;
      forceY[p] -= fby + fgy;
    }

    for (let i = 0; i < NODE_COUNT; i++) {
      const r = nodeRadius[i];
      if (posY[i] < r) {
        const normalN = Math.max(0, nodeMass[i] * (12000 * (r - posY[i]) - 190 * velY[i]));
        forceY[i] += normalN;
        if (FRICTION) {
          forceX[i] += clampVal(-125 * nodeMass[i] * velX[i], -2.2 * normalN, 2.2 * normalN);
        }
      }
      const invM = DT / nodeMass[i];
      velX[i] += forceX[i] * invM;
      velY[i] += forceY[i] * invM;
      if (FRICTION) {
        velX[i] *= DAMPING;
        velY[i] *= DAMPING;
      }
      posX[i] += velX[i] * DT;
      posY[i] += velY[i] * DT;
      if (posY[i] < 0) {
        posY[i] = 0;
        if (velY[i] < 0) velY[i] = 0;
      }
    }
  }

  let cmX = 0;
  for (let i = 0; i < NODE_COUNT; i++) cmX += nodeMass[i] * posX[i];
  cameraX += (cmX / totalMass - cameraX) * 0.14;
}

const FRAG_SOURCE = `
precision highp float;
uniform vec4 uA[20];
uniform vec4 uP[20];
uniform float uX;

vec3 bioPalette(float m) {
  vec3 c0 = vec3(0.04, 0.04, 0.05);
  vec3 c1 = vec3(0.76, 0.53, 0.37);
  vec3 c2 = vec3(0.24, 0.64, 0.31);
  vec3 c3 = vec3(0.92, 0.64, 0.62);
  vec3 c4 = vec3(0.96, 0.95, 0.91);
  vec3 c = mix(c0, c1, smoothstep(0.05, 0.22, m));
  c = mix(c, c2, smoothstep(0.34, 0.50, m));
  c = mix(c, c3, smoothstep(0.60, 0.74, m));
  return mix(c, c4, smoothstep(0.82, 0.94, m));
}

vec4 evalBodySDF(vec3 p) {
  vec3 q = vec3(p.x, p.y, abs(p.z));
  float dist = 9.0;
  vec3 albedo = vec3(0.76, 0.53, 0.37);
  for (int i = 0; i < 20; i++) {
    if (uA[i].w < 0.001) break;
    vec3 a = uP[i].xyz;
    vec3 b = uA[i].xyz;
    vec3 pa = q - a;
    vec3 ba = b - a;
    float h = clamp(dot(pa, ba) / (dot(ba, ba) + 1e-5), 0.0, 1.0);
    float mv = floor(uP[i].w) / 60.0;
    float rParent = fract(uP[i].w);
    float radius = mix(min(rParent, uA[i].w * 1.55), uA[i].w, h);
    float capDist = length(pa - ba * h) - radius;
    float k = clamp(0.5 + 0.5 * (capDist - dist) / 0.020, 0.0, 1.0);
    dist = mix(capDist, dist, k) - 0.020 * k * (1.0 - k);
    albedo = mix(bioPalette(mv), albedo, k);
  }
  return vec4(dist, albedo);
}

void main() {
  vec2 uv = gl_FragCoord.xy / 400.0 - 0.5;
  vec3 rayOrigin = vec3(0.50, 0.48, 2.15);
  vec3 rayDir = normalize(vec3(-0.36, -0.12, -1.80) + vec3(1.45, 0.0, -0.28) * uv.x + vec3(-0.02, 1.47, -0.09) * uv.y);
  vec3 sunDir = normalize(vec3(0.40, 0.84, 0.46));

  vec3 skyColor = mix(vec3(0.92, 0.90, 0.85), vec3(0.67, 0.78, 0.84), smoothstep(-0.04, 0.50, rayDir.y));
  vec3 color = skyColor;
  float floorT = 99.0;

  if (rayDir.y < -0.002) {
    floorT = -rayOrigin.y / rayDir.y;
    vec3 fp = rayOrigin + rayDir * floorT;
    float shadow = 1.0;
    float stepT = 0.04;
    if (dot(fp.xz, fp.xz) < 2.5) {
      for (int i = 0; i < 6; i++) {
        float h = evalBodySDF(fp + sunDir * stepT).x;
        shadow = min(shadow, clamp(6.0 * h / stepT, 0.0, 1.0));
        stepT += clamp(h, 0.07, 0.28);
      }
    }
    vec3 floorTile = vec3(0.88, 0.84, 0.76) - smoothstep(0.93, 0.99, abs(sin((fp.x + uX) * 3.14))) * 0.042;
    color = mix(skyColor, floorTile * mix(vec3(0.55, 0.59, 0.66), vec3(1.0), 0.38 + 0.62 * shadow), exp(-floorT * 0.12));
  }

  float bb = dot(vec3(0.42, -0.06, 2.15), rayDir);
  float hh = bb * bb - 3.65;
  if (hh > 0.0) {
    float sq = sqrt(hh);
    float t = max(0.3, -bb - sq);
    float tMax = min(floorT, -bb + sq);
    vec4 hitData = vec4(1.0);
    for (int i = 0; i < 28; i++) {
      hitData = evalBodySDF(rayOrigin + rayDir * t);
      if (hitData.x < 0.0025) break;
      t += hitData.x;
      if (t > tMax) break;
    }
    if (hitData.x < 0.0025) {
      vec3 p = rayOrigin + rayDir * t;
      vec2 e = vec2(0.004, -0.004);
      vec3 normal = normalize(
        e.xyy * evalBodySDF(p + e.xyy).x +
        e.yyx * evalBodySDF(p + e.yyx).x +
        e.yxy * evalBodySDF(p + e.yxy).x +
        e.xxx * evalBodySDF(p + e.xxx).x
      );
      vec3 al = hitData.yzw;
      float isGloss = 1.0 - smoothstep(0.18, 0.42, dot(al, vec3(1.0)));
      float wrapDiff = max(dot(normal, sunDir) * 0.78 + 0.22, 0.0);
      float spec = pow(max(dot(normal, normalize(sunDir - rayDir)), 0.0), mix(14.0, 72.0, isGloss));
      float velvetRim = pow(1.0 - max(dot(normal, -rayDir), 0.0), 3.0);
      float ao = 0.55 + 0.45 * smoothstep(-0.02, 0.10, evalBodySDF(p + normal * 0.06).x);

      color = al * (0.34 + 0.72 * wrapDiff) * ao
            + vec3(0.40, 0.54, 0.66) * (0.5 + 0.5 * normal.y) * 0.14
            + mix(al * 0.55 + 0.35, vec3(1.0), isGloss) * velvetRim * mix(0.28, 0.12, isGloss)
            + vec3(1.0, 0.98, 0.94) * spec * mix(0.07, 1.05, isGloss);
    }
  }

  gl_FragColor = vec4(color / (1.0 + color * 0.05), 1.0);
}
`;

function setup() {
  createCanvas(400, 400, WEBGL);
  noStroke();
  initOrganism();
  bodyShader = createFilterShader(FRAG_SOURCE);
}

function draw() {
  if (frameCount > 1) stepBiomechanics();
  const s = 1 / 122;
  for (let i = 0; i < NODE_COUNT; i++) {
    const o = i * 4;
    const k = parentIdx[i];
    uniformA[o] = (posX[i] - cameraX) * s;
    uniformA[o + 1] = posY[i] * s;
    uniformA[o + 2] = lateralZ[i] * s;
    uniformA[o + 3] = nodeRadius[i] * s;
    uniformP[o] = (posX[k] - cameraX) * s;
    uniformP[o + 1] = posY[k] * s;
    uniformP[o + 2] = lateralZ[k] * s;
    uniformP[o + 3] = Math.floor(pigmentMat[i] * 60) + Math.min(0.95, nodeRadius[k] * s);
  }
  shader(bodyShader);
  bodyShader.setUniform('uA', uniformA);
  bodyShader.setUniform('uP', uniformP);
  bodyShader.setUniform('uX', cameraX * s);
  plane(400);
}
