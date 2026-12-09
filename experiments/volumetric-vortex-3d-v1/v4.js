// Ladder C World C1 — Vortica (v4.js): 3D Biot-Savart Leapfrogging Vortex Rings + 3D Volumetric Ink-in-Water Raymarching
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

vec4 fld(vec3 p, out vec3 v) {
  v = vec3(0.0);
  float w0 = 0.0, w1 = 0.0;
  for (int k = 0; k < 28; k++) {
    vec3 r0 = p - 0.5 * (uP[k] + uP[k + 1]), s0 = uP[k + 1] - uP[k];
    float q0 = dot(r0, r0) + 0.14;
    v += cross(s0, r0) / (q0 * sqrt(q0));
    w0 += exp(-dot(r0, r0) * 9.8);
    vec3 r1 = p - 0.5 * (uP[29 + k] + uP[30 + k]), s1 = uP[30 + k] - uP[29 + k];
    float q1 = dot(r1, r1) + 0.14;
    v += cross(s1, r1) / (q1 * sqrt(q1));
    w1 += exp(-dot(r1, r1) * 9.8);
  }
  v *= 0.08;
  return vec4(w0, w1, 0.0, 0.0);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 200.0) / 200.0;
  vec3 ro = vec3(2.15, 1.05, 2.35), fw = normalize(-ro);
  vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0))), up = cross(rt, fw);
  vec3 rd = normalize(fw * 1.65 + rt * uv.x + up * uv.y);

  float vg = smoothstep(0.0, 1.45, length(uv));
  vec3 bg = mix(vec3(0.052, 0.112, 0.162), vec3(0.012, 0.028, 0.054), vg)
          + vec3(0.05, 0.08, 0.10) * smoothstep(-0.6, 1.1, uv.y) * (1.0 - 0.5 * vg);

  vec3 acc = vec3(0.0), lD = normalize(vec3(0.45, 0.88, 0.35));
  float T = 1.0, t = 0.75, dz = uC.z;

  for (int i = 0; i < 66; i++) {
    vec3 p = ro + rd * t;
    float rl = length(p);
    if (rl > 4.6) break;
    if (rl > 2.35) { t += rl - 2.25; continue; }

    vec3 v1, v2;
    vec4 w = fld(p, v1);
    float sw = min(0.36 + 0.42 * dz, 1.42);
    vec3 q = p - v1 * sw;
    vec4 u = fld(q, v2);
    vec3 q2 = q - v2 * (sw * 0.62);

    float fA = sin(q2.x * 5.2 + cos(q2.y * 4.8 - q2.z * 4.5 + dz * 1.1) * 1.8);
    float fB = cos(q2.z * 6.4 - sin(q2.x * 5.0 + q2.y * 5.4) * 1.7);
    float r0 = pow(0.5 + 0.5 * sin(fA * 3.1 + w.x * 2.5), 2.5);
    float r1 = pow(0.5 + 0.5 * cos(fB * 3.1 - w.y * 2.5), 2.5);

    float d0 = smoothstep(0.24, 2.25, w.x + u.x * 0.7) * (0.24 + 0.96 * r0) + smoothstep(1.4, 3.5, w.x) * 0.8;
    float d1 = smoothstep(0.24, 2.25, w.y + u.y * 0.7) * (0.24 + 0.96 * r1) + smoothstep(1.4, 3.5, w.y) * 0.8;
    float dn = (d0 + d1) * smoothstep(2.25, 1.45, rl);

    if (dn > 0.008) {
      vec3 vl;
      vec4 lw = fld(p + lD * 0.24, vl);
      float occ = exp(-(lw.x + lw.y) * 0.24);
      float spd = clamp(length(v1) * 0.75, 0.0, 1.3);
      float rim = pow(clamp(1.0 - abs(dot(normalize(v1 + 1e-4), rd)), 0.0, 1.0), 2.0);
      vec3 c0 = mix(vec3(0.84, 0.29, 0.09), vec3(1.0, 0.84, 0.48), clamp(r0 * 0.65 + spd * 0.35, 0.0, 1.0));
      vec3 c1 = mix(vec3(0.05, 0.48, 0.68), vec3(0.78, 0.97, 0.95), clamp(r1 * 0.65 + spd * 0.35, 0.0, 1.0));
      vec3 lit = ((c0 * d0 + c1 * d1) / (d0 + d1 + 1e-4)) * (0.38 + 0.98 * occ) + vec3(0.98, 0.94, 0.86) * rim * spd * 0.25 * occ;
      float al = 1.0 - exp(-dn * 0.054 * 2.8);
      acc += T * lit * al;
      T *= 1.0 - al;
      if (T < 0.02) break;
      t += 0.054;
    } else {
      t += 0.088;
    }
  }

  vec3 col = acc + T * bg;
  gl_FragColor = vec4(pow(max(col / (1.0 + col * 0.32), 0.0), vec3(0.95)), 1.0);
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
