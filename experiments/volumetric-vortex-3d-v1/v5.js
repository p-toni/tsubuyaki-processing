// Ladder C World C1 — Vortica (v5.js, Retry #2): Exact 3D Biot-Savart Leapfrogging Rings + C-Infinity Sculpted Glass & Caustic Floor
const W = 400, N = 28, M = N * 2, CORE2 = 0.30, DT = 0.0205, SUB = 2;
const G = [1, 1], COUPLING = 1, INTER_RING = 1;
let P, T, sh, U, c0z = 0;

function initState() {
  P = new Float64Array(M * 3); T = new Float64Array(M * 3); U = new Array((N + 1) * 6).fill(0);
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

float sdS(vec3 p, vec3 a, vec3 b) {
  vec3 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0));
}

vec3 mapG(vec3 p) {
  float s0 = 0.0, s1 = 0.0;
  for (int i = 0; i < 28; i++) {
    s0 += exp(-22.0 * sdS(p, uP[i], uP[i + 1]));
    s1 += exp(-22.0 * sdS(p, uP[29 + i], uP[30 + i]));
  }
  float d0 = -log(max(s0, 1e-12)) / 22.0 - 0.125;
  float d1 = -log(max(s1, 1e-12)) / 22.0 - 0.115;
  float h = clamp(0.5 + 0.5 * (d1 - d0) / 0.14, 0.0, 1.0);
  return vec3(mix(d1, d0, h) - 0.14 * h * (1.0 - h), d0, d1);
}

void main() {
  vec2 uv = vec2(gl_FragCoord.x - 200.0, 200.0 - gl_FragCoord.y) / 200.0;
  vec3 ro = vec3(2.48, 0.78, 1.58), fw = normalize(vec3(0.0, -0.1, 0.0) - ro);
  vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0))), rd = normalize(fw * 1.65 + rt * uv.x + cross(rt, fw) * uv.y);
  vec3 lD = normalize(vec3(0.42, 0.88, 0.24));

  vec3 col = mix(vec3(0.86, 0.89, 0.90), vec3(0.62, 0.73, 0.78), clamp(uv.y * 0.6 + 0.45, 0.0, 1.0));
  float tF = (-1.42 - ro.y) / min(rd.y, -1e-4), tMax = 6.5;
  if (rd.y < -0.005 && tF > 0.0 && tF < 12.0) {
    tMax = min(tMax, tF);
    vec3 fp = ro + rd * tF, sp = mapG(fp + lD * 1.45);
    float fd = exp(-dot(fp.xz, fp.xz) * 0.13);
    vec3 flr = mix(vec3(0.75, 0.80, 0.82), vec3(0.94, 0.92, 0.87), fd);
    vec3 cst = vec3(0.98, 0.56, 0.20) * exp(-max(sp.y, 0.0) * 6.0) + vec3(0.08, 0.66, 0.78) * exp(-max(sp.z, 0.0) * 6.0);
    col = mix(col, flr * (0.58 + 0.42 * smoothstep(-0.05, 0.48, min(sp.y, sp.z))) + cst * 0.55 * fd, smoothstep(10.0, 2.2, tF));
  }

  float t = 0.5;
  for (int i = 0; i < 60; i++) {
    vec3 p = ro + rd * t;
    if (t > tMax) break;
    float rl = length(p);
    if (rl > 2.35) { t += rl - 2.25; continue; }
    vec3 m = mapG(p);
    if (m.x < 0.003) {
      vec2 e = vec2(0.008, -0.008);
      vec3 n = normalize(e.xyy * mapG(p + e.xyy).x + e.yyx * mapG(p + e.yyx).x + e.yxy * mapG(p + e.yxy).x + e.xxx * mapG(p + e.xxx).x);
      float ndv = max(dot(n, -rd), 0.0), fr = pow(1.0 - ndv, 3.0);
      float sss = clamp(mapG(p + lD * 0.24).x * 3.8 + 0.45, 0.28, 1.15);
      float bd = 0.5 + 0.5 * sin(p.x * 6.5 + cos(p.y * 5.8 - p.z * 6.2 + uC.z * 2.6) * 1.9);
      float k = smoothstep(-0.08, 0.08, m.z - m.y);
      vec3 cHi = mix(vec3(0.46, 0.88, 0.88), vec3(1.0, 0.78, 0.42), k);
      vec3 alb = mix(mix(vec3(0.05, 0.44, 0.60), vec3(0.84, 0.30, 0.10), k), cHi, bd * 0.74);
      vec3 sCol = alb * (0.28 + 0.88 * max(dot(n, lD), 0.0) * sss + 0.36 * max(dot(n, -lD), 0.0))
                + cHi * sss * (1.0 - ndv) * 0.35 + vec3(0.92, 0.94, 0.92) * fr * 0.58
                + vec3(1.0, 0.98, 0.94) * pow(max(dot(n, normalize(lD - rd)), 0.0), 64.0) * 1.15;
      col = mix(sCol, col, 0.06 + 0.14 * fr);
      break;
    }
    t += clamp(m.x * 0.72, 0.015, 0.22);
  }
  gl_FragColor = vec4(pow(max(col / (1.0 + col * 0.22), 0.0), vec3(0.95)), 1.0);
}
`;

function setup() {
  createCanvas(W, W, WEBGL); pixelDensity(1); noStroke(); initState(); sh = createFilterShader(FRAG);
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
  sh.setUniform('uP', U); sh.setUniform('uC', [cx, cy, cz - c0z]); filter(sh);
}
