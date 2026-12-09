// Ladder C World C1 — Vortica (v2.js): 3D Biot-Savart Leapfrogging Vortex Rings + Volumetric Silk-Glass Raymarching
const W = 400, N = 28, M = N * 2, CORE2 = 0.30, DT = 0.022, SUB = 2;
const G = [1, 1], COUPLING = 1, INTER_RING = 1;
let X, Y, Z, TX, TY, TZ, VX, VY, VZ, sh, flatP, c0z = 0;

function initState() {
  X = new Float64Array(M); Y = new Float64Array(M); Z = new Float64Array(M);
  TX = new Float64Array(M); TY = new Float64Array(M); TZ = new Float64Array(M);
  VX = new Float64Array(M); VY = new Float64Array(M); VZ = new Float64Array(M);
  flatP = new Array((N + 1) * 6).fill(0);
  const c0 = Math.cos(0.13), s0 = Math.sin(0.13), c1 = Math.cos(-0.11), s1 = Math.sin(-0.11);
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    const r0 = 1.06 + 0.025 * Math.sin(3 * a), y0 = r0 * sa, z0 = 0.015 * Math.cos(3 * a);
    X[k] = r0 * ca; Y[k] = y0 * c0 - z0 * s0; Z[k] = y0 * s0 + z0 * c0 + 0.28;
    const r1 = 0.72 + 0.02 * Math.cos(2 * a + 0.5), x1 = r1 * ca, z1 = 0.015 * Math.sin(2 * a);
    X[N + k] = x1 * c1 + z1 * s1 + 0.05; Y[N + k] = r1 * sa - 0.04; Z[N + k] = -x1 * s1 + z1 * c1 - 0.28;
  }
  c0z = 0;
  for (let i = 0; i < M; i++) c0z += Z[i] / M;
}

function evalVel3DAt(px, py, pz, ringIdx, sx, sy, sz) {
  if (!COUPLING) return [0, 0, 0];
  let ux = 0, uy = 0, uz = 0, inv = 1 / (4 * Math.PI);
  for (let r = 0; r < 2; r++) {
    if (ringIdx >= 0 && !INTER_RING && r !== ringIdx) continue;
    const off = r * N, g = G[r] * inv;
    for (let k = 0; k < N; k++) {
      const i = off + k, ip = off + ((k + 1) % N), im = off + ((k + N - 1) % N);
      const dx = 0.5 * (sx[ip] - sx[im]), dy = 0.5 * (sy[ip] - sy[im]), dz = 0.5 * (sz[ip] - sz[im]);
      const rx = px - sx[i], ry = py - sy[i], rz = pz - sz[i];
      const r2 = rx * rx + ry * ry + rz * rz + CORE2, f = g / (r2 * Math.sqrt(r2));
      ux += f * (dy * rz - dz * ry); uy += f * (dz * rx - dx * rz); uz += f * (dx * ry - dy * rx);
    }
  }
  return [ux, uy, uz];
}

function evalVel3D(px, py, pz, ringIdx) { return evalVel3DAt(px, py, pz, ringIdx, X, Y, Z); }

function stepPhysics() {
  if (!COUPLING) return;
  const dt = DT / SUB;
  for (let s = 0; s < SUB; s++) {
    for (let i = 0; i < M; i++) {
      const v = evalVel3DAt(X[i], Y[i], Z[i], i < N ? 0 : 1, X, Y, Z);
      TX[i] = X[i] + 0.5 * dt * v[0]; TY[i] = Y[i] + 0.5 * dt * v[1]; TZ[i] = Z[i] + 0.5 * dt * v[2];
    }
    for (let i = 0; i < M; i++) {
      const v = evalVel3DAt(TX[i], TY[i], TZ[i], i < N ? 0 : 1, TX, TY, TZ);
      VX[i] = v[0]; VY[i] = v[1]; VZ[i] = v[2];
    }
    for (let i = 0; i < M; i++) { X[i] += dt * VX[i]; Y[i] += dt * VY[i]; Z[i] += dt * VZ[i]; }
  }
}

const FRAG = `
precision highp float;
uniform vec3 uP[58];
uniform vec3 uC;

float sdSeg(vec3 p, vec3 a, vec3 b) {
  vec3 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0));
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

vec3 mapR(vec3 p) {
  float d0 = 9.0, d1 = 9.0;
  for (int k = 0; k < 28; k++) {
    d0 = smin(d0, sdSeg(p, uP[k], uP[k + 1]), 0.055);
    d1 = smin(d1, sdSeg(p, uP[29 + k], uP[30 + k]), 0.055);
  }
  return vec3(smin(d0, d1, 0.14) - 0.072, d0, d1);
}

vec3 nrm(vec3 p) {
  vec2 e = vec2(0.015, -0.015);
  return normalize(e.xyy * mapR(p + e.xyy).x + e.yyx * mapR(p + e.yyx).x + e.yxy * mapR(p + e.yxy).x + e.xxx * mapR(p + e.xxx).x);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 200.0) / 200.0;
  vec3 ro = vec3(2.25, 1.15, 2.50), fw = normalize(-ro);
  vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0))), up = cross(rt, fw);
  vec3 rd = normalize(fw * 1.72 + rt * uv.x + up * uv.y);

  // Deep abyssal mineral backdrop with volumetric light shaft
  float v = length(uv);
  vec3 bg = mix(vec3(0.025, 0.055, 0.105), vec3(0.006, 0.014, 0.032), smoothstep(0.0, 1.3, v));
  bg += vec3(0.035, 0.075, 0.11) * exp(-abs(uv.x * 0.7 - uv.y * 0.5 + 0.15) * 3.0) * 0.45;

  vec3 acc = vec3(0.0), lDir = normalize(vec3(0.55, 0.85, 0.40));
  float T = 1.0, t = 0.7, hit = 0.0, ph = uC.z * 1.6;
  vec3 cWarm = vec3(1.00, 0.50, 0.14), cGold = vec3(1.00, 0.88, 0.62);
  vec3 cTeal = vec3(0.08, 0.72, 0.86), cAqua = vec3(0.62, 0.98, 0.98);

  for (int i = 0; i < 50; i++) {
    vec3 p = ro + rd * t;
    float rl = length(p);
    if (rl > 5.2) break;
    if (rl > 2.35) { t += rl - 2.25; continue; }

    vec3 m = mapR(p);
    // Volumetric curl-warped silk dye cloud around each vortex filament
    vec3 q = p + 0.14 * sin(3.1 * p.yzx - vec3(0.0, 0.0, ph)) + 0.06 * cos(5.8 * p.zxy + ph * 0.7);
    float sw = 0.55 + 0.45 * sin(q.x * 7.0 + sin(q.y * 6.0 - q.z * 5.0));
    float d0 = max(m.y - 0.04, 0.0), d1 = max(m.z - 0.04, 0.0);
    float veil0 = exp(-d0 * 5.2) * (0.45 + 0.95 * sw);
    float veil1 = exp(-d1 * 5.2) * (0.45 + 0.95 * (1.0 - sw * 0.6));
    float core0 = exp(-d0 * 28.0), core1 = exp(-d1 * 28.0);
    // 3D depth-cued marine dust motes drifting past as rings propel forward
    vec3 mp = fract((p + uC) * 1.45) - 0.5;
    float mote = exp(-dot(mp, mp) * 240.0) * exp(-rl * 0.65);

    float stp = clamp(m.x * 0.52, 0.032, 0.19);
    float shd = clamp(mapR(p + lDir * 0.22).x * 3.2 + 0.45, 0.35, 1.15);
    vec3 emit = (cWarm * veil0 * 0.42 + cTeal * veil1 * 0.44) * shd
              + cGold * core0 * 1.35 + cAqua * core1 * 1.25
              + vec3(0.75, 0.88, 0.98) * mote * 0.85;
    float dens = (veil0 + veil1) * 0.78 + (core0 + core1) * 1.85;
    acc += T * emit * stp * 2.4;
    T *= exp(-dens * stp * 1.1);

    if (hit < 0.5 && m.x < 0.014) {
      hit = 1.0;
      vec3 n = nrm(p), h = normalize(lDir - rd);
      float fres = pow(1.0 - max(dot(n, -rd), 0.0), 3.4);
      float spec = pow(max(dot(n, h), 0.0), 54.0);
      float k = smoothstep(-0.08, 0.08, m.z - m.y);
      vec3 glass = mix(cAqua, cGold, k) * fres * 1.15 + vec3(1.0, 0.97, 0.92) * spec * 1.45;
      acc += T * glass * 0.55;
      T *= 0.62;
      t += 0.06;
      continue;
    }
    if (T < 0.03) break;
    t += stp;
  }

  vec3 col = acc + T * bg;
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  gl_FragColor = vec4(col, 1.0);
}
`;

function setup() {
  createCanvas(W, W, WEBGL);
  pixelDensity(1);
  noStroke();
  initState();
  sh = createFilterShader(FRAG);
}

function draw() {
  stepPhysics();
  let cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < M; i++) { cx += X[i]; cy += Y[i]; cz += Z[i]; }
  cx /= M; cy /= M; cz /= M;
  for (let r = 0; r < 2; r++) {
    for (let k = 0; k <= N; k++) {
      const idx = r * N + (k % N), o = (r * (N + 1) + k) * 3;
      flatP[o] = X[idx] - cx; flatP[o + 1] = Y[idx] - cy; flatP[o + 2] = Z[idx] - cz;
    }
  }
  sh.setUniform('uP', flatP);
  sh.setUniform('uC', [cx, cy, cz - c0z]);
  filter(sh);
}
