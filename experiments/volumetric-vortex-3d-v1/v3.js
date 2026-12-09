// Ladder C World C1 — Vortica (v3.js): 3D Biot-Savart Leapfrogging Vortex Rings + Smooth Volumetric Glass Raymarching
const W = 400, N = 28, M = N * 2, CORE2 = 0.30, DT = 0.0205, SUB = 2;
const G = [1, 1], COUPLING = 1, INTER_RING = 1;
let P, T, sh, U, c0z = 0;

function initState() {
  P = new Float64Array(M * 3);
  T = new Float64Array(M * 3);
  U = new Array((N + 1) * 6).fill(0);
  const c0 = Math.cos(0.13), s0 = Math.sin(0.13), c1 = Math.cos(-0.11), s1 = Math.sin(-0.11);
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    const r0 = 1.06 + 0.025 * Math.sin(3 * a), y0 = r0 * sa, z0 = 0.015 * Math.cos(3 * a);
    P[k * 3] = r0 * ca; P[k * 3 + 1] = y0 * c0 - z0 * s0; P[k * 3 + 2] = y0 * s0 + z0 * c0 + 0.28;
    const r1 = 0.72 + 0.02 * Math.cos(2 * a + 0.5), x1 = r1 * ca, z1 = 0.015 * Math.sin(2 * a), o = (N + k) * 3;
    P[o] = x1 * c1 + z1 * s1 + 0.05; P[o + 1] = r1 * sa - 0.04; P[o + 2] = -x1 * s1 + z1 * c1 - 0.28;
  }
  c0z = 0;
  for (let i = 0; i < M; i++) c0z += P[i * 3 + 2] / M;
}

function velAt(px, py, pz, ringIdx, S) {
  if (!COUPLING) return [0, 0, 0];
  let ux = 0, uy = 0, uz = 0, inv = 1 / (4 * Math.PI);
  for (let r = 0; r < 2; r++) {
    if (ringIdx >= 0 && !INTER_RING && r !== ringIdx) continue;
    const off = r * N, g = G[r] * inv;
    for (let k = 0; k < N; k++) {
      const i = (off + k) * 3, ip = (off + ((k + 1) % N)) * 3, im = (off + ((k + N - 1) % N)) * 3;
      const dx = 0.5 * (S[ip] - S[im]), dy = 0.5 * (S[ip + 1] - S[im + 1]), dz = 0.5 * (S[ip + 2] - S[im + 2]);
      const rx = px - S[i], ry = py - S[i + 1], rz = pz - S[i + 2];
      const r2 = rx * rx + ry * ry + rz * rz + CORE2, f = g / (r2 * Math.sqrt(r2));
      ux += f * (dy * rz - dz * ry); uy += f * (dz * rx - dx * rz); uz += f * (dx * ry - dy * rx);
    }
  }
  return [ux, uy, uz];
}

function evalVel3D(px, py, pz, r) { return velAt(px, py, pz, r, P); }

function stepPhysics() {
  if (!COUPLING) return;
  const dt = DT / SUB;
  for (let s = 0; s < SUB; s++) {
    for (const [src, dst, h] of [[P, T, 0.5 * dt], [T, P, dt]]) {
      for (let i = 0; i < M; i++) {
        const o = i * 3, v = velAt(src[o], src[o + 1], src[o + 2], i < N ? 0 : 1, src);
        dst[o] = P[o] + h * v[0]; dst[o + 1] = P[o + 1] + h * v[1]; dst[o + 2] = P[o + 2] + h * v[2];
      }
    }
  }
}

const FRAG = `
precision highp float;
uniform vec3 uP[58], uC;

float sdSeg(vec3 p, vec3 a, vec3 b) {
  vec3 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0));
}

vec3 mapR(vec3 p) {
  float d0 = 9.0, d1 = 9.0;
  for (int k = 0; k < 28; k++) {
    d0 = min(d0, sdSeg(p, uP[k], uP[k + 1]));
    d1 = min(d1, sdSeg(p, uP[29 + k], uP[30 + k]));
  }
  float h = clamp(0.5 + 0.5 * (d1 - d0) / 0.14, 0.0, 1.0);
  return vec3(mix(d1, d0, h) - 0.14 * h * (1.0 - h) - 0.068, d0, d1);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 200.0) / 200.0;
  vec3 ro = vec3(2.25, 1.15, 2.50), fw = normalize(-ro);
  vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0))), up = cross(rt, fw);
  vec3 rd = normalize(fw * 1.72 + rt * uv.x + up * uv.y);

  vec3 bg = mix(vec3(0.022, 0.055, 0.108), vec3(0.005, 0.012, 0.028), smoothstep(0.0, 1.35, length(uv)));
  bg += vec3(0.03, 0.07, 0.11) * exp(-abs(uv.x * 0.7 - uv.y * 0.5 + 0.15) * 3.0) * 0.45;

  vec3 acc = vec3(0.0), lD = normalize(vec3(0.55, 0.85, 0.40));
  vec3 cW = vec3(1.0, 0.48, 0.10), cG = vec3(1.0, 0.88, 0.55), cT = vec3(0.05, 0.68, 0.90), cA = vec3(0.58, 0.98, 0.98);
  float T = 1.0, t = 0.7, hit = 0.0, ph = uC.z * 1.6;

  for (int i = 0; i < 52; i++) {
    vec3 p = ro + rd * t;
    float rl = length(p);
    if (rl > 5.0) break;
    if (rl > 2.35) { t += rl - 2.25; continue; }

    vec3 m = mapR(p), q = p + 0.14 * sin(3.1 * p.yzx - vec3(0.0, 0.0, ph)) + 0.06 * cos(5.8 * p.zxy + ph * 0.7);
    float sw = 0.55 + 0.45 * sin(q.x * 7.0 + sin(q.y * 6.0 - q.z * 5.0));
    float d0 = max(m.y - 0.032, 0.0), d1 = max(m.z - 0.032, 0.0);
    float v0 = exp(-d0 * 5.2) * (0.45 + 0.95 * sw), v1 = exp(-d1 * 5.2) * (0.45 + 0.95 * (1.0 - sw * 0.6));
    float k0 = exp(-d0 * 30.0), k1 = exp(-d1 * 30.0);

    float stp = clamp(m.x * 0.52, 0.03, 0.16);
    float shd = clamp(mapR(p + lD * 0.22).x * 3.2 + 0.48, 0.36, 1.15);
    vec3 emit = (cW * v0 + cT * v1) * 0.46 * shd + cG * k0 * 1.5 + cA * k1 * 1.35;
    acc += T * emit * stp * 2.35;
    T *= exp(-((v0 + v1) * 0.75 + (k0 + k1) * 1.75) * stp * 1.05);

    if (hit < 0.5 && m.x < 0.012) {
      hit = 1.0;
      vec2 e = vec2(0.014, -0.014);
      vec3 n = normalize(e.xyy * mapR(p + e.xyy).x + e.yyx * mapR(p + e.yyx).x + e.yxy * mapR(p + e.yxy).x + e.xxx * mapR(p + e.xxx).x);
      float fr = pow(1.0 - max(dot(n, -rd), 0.0), 3.4), sp = pow(max(dot(n, normalize(lD - rd)), 0.0), 56.0);
      acc += T * (mix(cA, cG, smoothstep(-0.08, 0.08, m.z - m.y)) * fr * 1.2 + vec3(1.0, 0.97, 0.92) * sp * 1.5) * 0.58;
      T *= 0.62;
      t += 0.06;
      continue;
    }
    if (T < 0.03) break;
    t += stp;
  }

  vec3 col = acc + T * bg;
  gl_FragColor = vec4(col / (1.0 + col * 0.48), 1.0);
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
  for (let i = 0; i < M; i++) { cx += P[i * 3]; cy += P[i * 3 + 1]; cz += P[i * 3 + 2]; }
  cx /= M; cy /= M; cz /= M;
  for (let r = 0; r < 2; r++) {
    for (let k = 0; k <= N; k++) {
      const s = (r * N + (k % N)) * 3, o = (r * (N + 1) + k) * 3;
      U[o] = P[s] - cx; U[o + 1] = P[s + 1] - cy; U[o + 2] = P[s + 2] - cz;
    }
  }
  sh.setUniform('uP', U);
  sh.setUniform('uC', [cx, cy, cz - c0z]);
  filter(sh);
}
