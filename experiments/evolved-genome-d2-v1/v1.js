// Readable baseline (v1.js) — Ladder D Milestone D2: Lagomorph
// Generic articulated soft-body Newtonian biomechanics + 3D raymarched smooth-capsule ceramic renderer.
// Contains ZERO hardcoded species anatomy: body plan & gait decode strictly from globalThis.G.

const DEFAULT_GENOME = [
  0, 128, 120, 180, 128, 0,
  0, 134, 150, 145, 128, 0,
  0, 62, 135, 92, 196, 0,
  2, 170, 120, 68, 84, 110,
];

const GENOME = Array.isArray(globalThis.G) ? globalThis.G : DEFAULT_GENOME;
const IMPULSE = typeof globalThis.IMPULSE === 'number' ? globalThis.IMPULSE : 1;
const FRICTION = typeof globalThis.FRICTION === 'number' ? globalThis.FRICTION : 1;

const DT = 1 / 480;
const SUBSTEPS = 8;
const GRAVITY = 540;
const GAIT_OMEGA = 6.2;
const VIEW_SCALE = 135;

let nodes = [];
let posX, posY, velX, velY;
let simTime = 0;
let cameraX = 0;
let groundImpact = 0;
let totalMass = 1;
let displayShader;

function decodeDevelopmentalGenome(rawBytes) {
  const count = Math.min(16, Math.floor(rawBytes.length / 6));
  const out = [];
  for (let i = 0; i < count; i++) {
    const base = i * 6;
    const parent = i === 0 ? -1 : rawBytes[base] % i;
    const restAngle = (rawBytes[base + 1] / 255 - 0.5) * Math.PI * 2;
    const restLength = (rawBytes[base + 2] / 255) * 38 + 6;
    const radius = (rawBytes[base + 3] / 255) * 18 + 4;
    const muscleAmp = (rawBytes[base + 4] / 255 - 0.5) * 2.4;
    const musclePhase = (rawBytes[base + 5] / 255) * Math.PI * 2;
    const mass = Math.max(0.18, Math.pow(radius / 12, 2));
    out.push({ parent, restAngle, restLength, radius, muscleAmp, musclePhase, mass });
  }
  return out;
}

function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

function initializeBodyState() {
  nodes = decodeDevelopmentalGenome(GENOME);
  const count = nodes.length;
  posX = new Float64Array(count);
  posY = new Float64Array(count);
  velX = new Float64Array(count);
  velY = new Float64Array(count);
  const worldAngle = new Float64Array(count);

  let lowestY = Infinity;
  totalMass = 0;
  for (let i = 0; i < count; i++) {
    const node = nodes[i];
    totalMass += node.mass;
    if (i === 0) {
      posX[i] = 0;
      posY[i] = 0;
      worldAngle[i] = 0;
    } else {
      const parentAngle = node.parent === 0
        ? (i === 1 ? 0 : worldAngle[1] - nodes[1].restAngle)
        : worldAngle[node.parent];
      worldAngle[i] = parentAngle + node.restAngle;
      posX[i] = posX[node.parent] + Math.cos(worldAngle[i]) * node.restLength;
      posY[i] = posY[node.parent] + Math.sin(worldAngle[i]) * node.restLength;
    }
    if (posY[i] - node.radius < lowestY) lowestY = posY[i] - node.radius;
  }
  let cmX = 0;
  for (let i = 0; i < count; i++) {
    posY[i] -= lowestY;
    cmX += nodes[i].mass * posX[i];
  }
  cameraX = cmX / totalMass;
  simTime = 0;
  groundImpact = 0;
}

function stepNewtonianPhysics() {
  const count = nodes.length;
  const forceX = new Float64Array(count);
  const forceY = new Float64Array(count);
  let frameNormalSum = 0;

  for (let sub = 0; sub < SUBSTEPS; sub++) {
    simTime += DT;
    forceX.fill(0);
    forceY.fill(0);

    for (let i = 0; i < count; i++) forceY[i] -= GRAVITY * nodes[i].mass;

    for (let i = 1; i < count; i++) {
      const node = nodes[i];
      const p = node.parent;
      const dx = posX[i] - posX[p];
      const dy = posY[i] - posY[p];
      const dist = Math.hypot(dx, dy) + 1e-9;
      const ux = dx / dist;
      const uy = dy / dist;
      const relVel = (velX[i] - velX[p]) * ux + (velY[i] - velY[p]) * uy;
      const minMass = Math.min(node.mass, nodes[p].mass);
      const axialForce = 15000 * minMass * (dist - node.restLength) + 170 * minMass * relVel;
      forceX[i] -= axialForce * ux;
      forceY[i] -= axialForce * uy;
      forceX[p] += axialForce * ux;
      forceY[p] += axialForce * uy;
    }

    const gaitPhase = GAIT_OMEGA * simTime;
    for (let i = 2; i < count; i++) {
      const node = nodes[i];
      const p = node.parent;
      const gp = p > 0 ? nodes[p].parent : 1;
      const restRel = p > 0 ? node.restAngle : node.restAngle - nodes[1].restAngle;

      const ax = p > 0 ? posX[p] - posX[gp] : posX[gp] - posX[p];
      const ay = p > 0 ? posY[p] - posY[gp] : posY[gp] - posY[p];
      const bx = posX[i] - posX[p];
      const by = posY[i] - posY[p];
      const la = Math.hypot(ax, ay) + 1e-9;
      const lb = Math.hypot(bx, by) + 1e-9;

      const target = restRel + IMPULSE * node.muscleAmp * Math.sin(gaitPhase + node.musclePhase);
      const angErr = wrapAngle(Math.atan2(by, bx) - Math.atan2(ay, ax) - target);

      const vbx = velX[i] - velX[p];
      const vby = velY[i] - velY[p];
      const vax = p > 0 ? velX[p] - velX[gp] : velX[gp] - velX[p];
      const vay = p > 0 ? velY[p] - velY[gp] : velY[gp] - velY[p];
      const angRateErr = (bx * vby - by * vbx) / (lb * lb) - (ax * vay - ay * vax) / (la * la);

      const effRadius = Math.sqrt(nodes[p].radius * node.radius);
      const scale = Math.max(0.22, Math.min(1.5, effRadius / 10));
      const kAng = 200000 * scale * scale;
      const cAng = 1900 * scale * scale;
      const torque = Math.max(-2200000, Math.min(2200000, -kAng * angErr - cAng * angRateErr));

      const fbx = (-by / lb) * (torque / lb);
      const fby = (bx / lb) * (torque / lb);
      const rx = posX[gp] - posX[p];
      const ry = posY[gp] - posY[p];
      const lr = Math.hypot(rx, ry) + 1e-9;
      const fgx = (ry / lr) * (torque / lr);
      const fgy = (-rx / lr) * (torque / lr);

      forceX[i] += fbx;
      forceY[i] += fby;
      forceX[gp] += fgx;
      forceY[gp] += fgy;
      forceX[p] -= fbx + fgx;
      forceY[p] -= fby + fgy;
    }

    for (let i = 0; i < count; i++) {
      const r = nodes[i].radius;
      if (posY[i] < r) {
        const pen = r - posY[i];
        const normalForce = Math.max(0, 12000 * nodes[i].mass * pen - 190 * nodes[i].mass * velY[i]);
        forceY[i] += normalForce;
        frameNormalSum += normalForce;
        if (FRICTION) {
          const mu = 2.2;
          const rawFric = -125 * nodes[i].mass * velX[i];
          const maxFric = mu * normalForce;
          forceX[i] += Math.max(-maxFric, Math.min(maxFric, rawFric));
        }
      }
    }

    for (let i = 0; i < count; i++) {
      const invMass = 1 / nodes[i].mass;
      velX[i] += forceX[i] * invMass * DT;
      velY[i] += forceY[i] * invMass * DT;
      if (FRICTION) {
        velX[i] *= 0.9993;
        velY[i] *= 0.9993;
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
  for (let i = 0; i < count; i++) cmX += nodes[i].mass * posX[i];
  cmX /= totalMass;
  cameraX += (cmX - cameraX) * 0.14;
  groundImpact = Math.max(groundImpact * 0.85, Math.min(1, frameNormalSum / 85000));
}

const FRAG_SHADER = `
precision highp float;
uniform vec4 uChild[16];
uniform vec4 uParent[16];
uniform vec4 uCamera;

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdTaperedCapsule3D(vec3 p, vec3 a, float ra, vec3 b, float rb) {
  vec3 pa = p - a;
  vec3 ba = b - a;
  float h = clamp(dot(pa, ba) / (dot(ba, ba) + 0.00001), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}

float bodySdf3D(vec3 p) {
  float d = 10.0;
  for (int i = 0; i < 16; i++) {
    if (uChild[i].w > 0.5) {
      vec3 cb = vec3(uChild[i].xy, 0.0);
      float cd = uParent[i].w < 0.5
        ? length(p - cb) - uChild[i].z
        : sdTaperedCapsule3D(p, vec3(uParent[i].xy, 0.0), uParent[i].z, cb, uChild[i].z);
      d = smin(d, cd, 0.036);
    }
  }
  return d;
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.004, 0.0);
  return normalize(vec3(
    bodySdf3D(p + e.xyy) - bodySdf3D(p - e.xyy),
    bodySdf3D(p + e.yxy) - bodySdf3D(p - e.yxy),
    bodySdf3D(p + e.yyx) - bodySdf3D(p - e.yyx)
  ));
}

float softShadow(vec3 ro, vec3 rd) {
  float res = 1.0;
  float t = 0.04;
  for (int i = 0; i < 10; i++) {
    float h = bodySdf3D(ro + rd * t);
    res = min(res, clamp(5.5 * h / t, 0.0, 1.0));
    t += clamp(h, 0.06, 0.28);
  }
  return res;
}

void main() {
  vec2 uv = gl_FragCoord.xy / 400.0;
  vec3 ro = vec3(0.0, 0.52, 2.35);
  vec3 rd = normalize(vec3((uv.x - 0.5) * 1.48, (uv.y - 0.36) * 1.48 - 0.05, -1.95));
  vec3 keyLight = normalize(vec3(0.45, 0.82, 0.42));

  // Cool misty celadon-slate gallery sky grading into warm sunlit sandstone horizon
  vec3 skyCol = mix(vec3(0.91, 0.89, 0.84), vec3(0.66, 0.76, 0.81), smoothstep(-0.02, 0.55, rd.y));
  vec3 col = skyCol;

  // True 3D perspective sunlit travertine studio floor (y = 0)
  float tFloor = 1e5;
  if (rd.y < -0.002) {
    tFloor = -ro.y / rd.y;
    vec3 fp = ro + rd * tFloor;
    float wx = fp.x + uCamera.x;
    float slab = smoothstep(0.93, 0.99, abs(sin(wx * 3.14159)));
    float crossBand = smoothstep(0.95, 0.995, abs(sin(fp.z * 2.2)));
    float stone = sin(wx * 11.0 + fp.z * 7.0) * 0.015;
    float sh = softShadow(fp + vec3(0.0, 0.01, 0.0), keyLight);
    vec3 floorCol = vec3(0.87, 0.82, 0.74) - (slab * 0.045 + crossBand * 0.025) + stone;
    floorCol *= mix(vec3(0.56, 0.59, 0.65), vec3(1.0, 0.99, 0.96), 0.36 + 0.64 * sh);
    float fog = exp(-tFloor * 0.12);
    col = mix(skyCol, floorCol, fog);
  }

  // True 3D sphere-traced smooth-union sculptural porcelain/terracotta body
  float t = 1.25;
  bool hit = false;
  for (int i = 0; i < 32; i++) {
    vec3 p = ro + rd * t;
    float d = bodySdf3D(p);
    if (d < 0.0025) { hit = true; break; }
    t += d;
    if (t > 3.6 || t > tFloor) break;
  }

  if (hit) {
    vec3 p = ro + rd * t;
    vec3 N = calcNormal(p);
    float diff = max(dot(N, keyLight), 0.0);
    float skyFill = 0.5 + 0.5 * N.y;
    float bounce = max(-N.y, 0.0) * exp(-p.y * 1.4);
    float spec = pow(max(dot(N, normalize(keyLight - rd)), 0.0), 26.0);
    float fres = pow(1.0 - max(dot(N, -rd), 0.0), 3.0);

    // Real 3D backlit subsurface scattering through thin sculpted ears & limbs
    float sss = clamp(1.0 + bodySdf3D(p + keyLight * 0.09) * 11.0, 0.0, 1.0);
    float ao = clamp(0.55 + 0.45 * smoothstep(-0.02, 0.14, bodySdf3D(p + N * 0.08)), 0.35, 1.0);

    vec3 terracotta = vec3(0.62, 0.32, 0.22);
    vec3 ivoryClay = vec3(0.95, 0.86, 0.76);
    vec3 bodyCol = mix(terracotta, ivoryClay, 0.28 + 0.72 * diff) * ao;
    bodyCol += vec3(0.30, 0.46, 0.58) * skyFill * 0.20;
    bodyCol += vec3(0.88, 0.72, 0.52) * bounce * (0.24 + uCamera.y * 0.12);
    bodyCol += vec3(0.98, 0.54, 0.34) * sss * (0.34 + 0.22 * fres);
    bodyCol += vec3(1.0, 0.96, 0.90) * (spec * 0.46 + fres * 0.32);
    col = bodyCol;
  }

  gl_FragColor = vec4(col / (1.0 + col * 0.06), 1.0);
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
  const childArr = new Array(64).fill(0);
  const parentArr = new Array(64).fill(0);
  const invScale = 1 / VIEW_SCALE;
  for (let i = 0; i < nodes.length; i++) {
    const o = i * 4;
    childArr[o] = (posX[i] - cameraX) * invScale;
    childArr[o + 1] = posY[i] * invScale;
    childArr[o + 2] = nodes[i].radius * invScale;
    childArr[o + 3] = 1.0;
    const p = nodes[i].parent;
    if (p >= 0) {
      parentArr[o] = (posX[p] - cameraX) * invScale;
      parentArr[o + 1] = posY[p] * invScale;
      parentArr[o + 2] = nodes[p].radius * invScale;
      parentArr[o + 3] = 1.0;
    }
  }
  shader(displayShader);
  displayShader.setUniform('uChild', childArr);
  displayShader.setUniform('uParent', parentArr);
  displayShader.setUniform('uCamera', [cameraX * invScale, groundImpact, 0, simTime]);
  plane(400);
}
