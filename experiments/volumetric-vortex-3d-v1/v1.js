// Ladder C World C1 — Vortica (v1.js): 3D Biot-Savart Leapfrogging Vortex Rings + Volumetric Glass Raymarching
const W = 400;
const N = 24;
const M = N * 2;
const G = [1.0, 1.0];
const CORE2 = 0.28;
const DT = 0.024;
const SUB = 2;
const COUPLING = 1;
const INTER_RING = 1;

let X, Y, Z, TX, TY, TZ, VX, VY, VZ;
let sh, flatP;

function initState() {
  X = new Float64Array(M);
  Y = new Float64Array(M);
  Z = new Float64Array(M);
  TX = new Float64Array(M);
  TY = new Float64Array(M);
  TZ = new Float64Array(M);
  VX = new Float64Array(M);
  VY = new Float64Array(M);
  VZ = new Float64Array(M);
  flatP = new Array(50 * 3).fill(0);

  // Ring 0 (front, larger, amber-coral, tilted +8 deg about X, gentle m=3 Kelvin wave)
  const c0 = Math.cos(0.14), s0 = Math.sin(0.14);
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2;
    const rad = 1.05 + 0.03 * Math.sin(3 * a);
    const lx = rad * Math.cos(a);
    const ly = rad * Math.sin(a);
    const lz = 0.02 * Math.cos(3 * a);
    X[k] = lx;
    Y[k] = ly * c0 - lz * s0;
    Z[k] = ly * s0 + lz * c0 + 0.29;
  }

  // Ring 1 (rear, smaller & faster, cerulean-jade, tilted -7 deg about Y, offset to leapfrog & braid cleanly)
  const c1 = Math.cos(-0.12), s1 = Math.sin(-0.12);
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2;
    const rad = 0.74 + 0.025 * Math.cos(2 * a + 0.5);
    const lx = rad * Math.cos(a);
    const ly = rad * Math.sin(a);
    const lz = 0.02 * Math.sin(2 * a);
    const i = N + k;
    X[i] = lx * c1 + lz * s1 + 0.06;
    Y[i] = ly - 0.05;
    Z[i] = -lx * s1 + lz * c1 - 0.29;
  }
}

function evalVel3DAt(px, py, pz, ringIdx, sxA, syA, szA) {
  if (!COUPLING) return [0, 0, 0];
  let ux = 0, uy = 0, uz = 0;
  const inv4pi = 1 / (4 * Math.PI);
  for (let r = 0; r < 2; r++) {
    if (ringIdx >= 0 && !INTER_RING && r !== ringIdx) continue;
    const off = r * N;
    const g = G[r] * inv4pi;
    for (let k = 0; k < N; k++) {
      const i = off + k;
      const ip = off + ((k + 1) % N);
      const im = off + ((k + N - 1) % N);
      const dlx = 0.5 * (sxA[ip] - sxA[im]);
      const dly = 0.5 * (syA[ip] - syA[im]);
      const dlz = 0.5 * (szA[ip] - szA[im]);
      const rx = px - sxA[i];
      const ry = py - syA[i];
      const rz = pz - szA[i];
      const r2 = rx * rx + ry * ry + rz * rz + CORE2;
      const fac = g / (r2 * Math.sqrt(r2));
      ux += fac * (dly * rz - dlz * ry);
      uy += fac * (dlz * rx - dlx * rz);
      uz += fac * (dlx * ry - dly * rx);
    }
  }
  return [ux, uy, uz];
}

function evalVel3D(px, py, pz, ringIdx) {
  return evalVel3DAt(px, py, pz, ringIdx, X, Y, Z);
}

function stepPhysics() {
  if (!COUPLING) return;
  const dt = DT / SUB;
  for (let s = 0; s < SUB; s++) {
    for (let i = 0; i < M; i++) {
      const v = evalVel3DAt(X[i], Y[i], Z[i], i < N ? 0 : 1, X, Y, Z);
      TX[i] = X[i] + 0.5 * dt * v[0];
      TY[i] = Y[i] + 0.5 * dt * v[1];
      TZ[i] = Z[i] + 0.5 * dt * v[2];
    }
    for (let i = 0; i < M; i++) {
      const v = evalVel3DAt(TX[i], TY[i], TZ[i], i < N ? 0 : 1, TX, TY, TZ);
      VX[i] = v[0];
      VY[i] = v[1];
      VZ[i] = v[2];
    }
    for (let i = 0; i < M; i++) {
      X[i] += dt * VX[i];
      Y[i] += dt * VY[i];
      Z[i] += dt * VZ[i];
    }
  }
}

const FRAG = `
precision highp float;
uniform vec3 uP[50];
uniform float uT;

vec2 sdSeg(vec3 p, vec3 a, vec3 b) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return vec2(length(pa - ba * h), length(ba));
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

// Returns vec4(sdf, dRing0, dRing1, stretchGlow)
vec4 mapScene(vec3 p) {
  float d0 = 9.0, d1 = 9.0, s0 = 0.0, s1 = 0.0;
  for (int k = 0; k < 24; k++) {
    vec2 r0 = sdSeg(p, uP[k], uP[k + 1]);
    float rad0 = 0.095 / clamp(sqrt(r0.y * 3.6), 0.65, 1.45);
    float sd0 = r0.x - rad0;
    if (sd0 < d0) { d0 = sd0; s0 = r0.y; }

    vec2 r1 = sdSeg(p, uP[25 + k], uP[26 + k]);
    float rad1 = 0.088 / clamp(sqrt(r1.y * 4.0), 0.65, 1.45);
    float sd1 = r1.x - rad1;
    if (sd1 < d1) { d1 = sd1; s1 = r1.y; }
  }
  float d = smin(d0, d1, 0.14);
  float st = (d0 < d1) ? s0 : s1;
  return vec4(d, d0, d1, st);
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.012, -0.012);
  return normalize(
    e.xyy * mapScene(p + e.xyy).x +
    e.yyx * mapScene(p + e.yyx).x +
    e.yxy * mapScene(p + e.yxy).x +
    e.xxx * mapScene(p + e.xxx).x
  );
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 200.0) / 200.0;

  // Fixed oblique 3/4 3D perspective camera (zero fake motion when COUPLING=0)
  vec3 ro = vec3(2.35, 1.25, 2.65);
  vec3 fwd = normalize(-ro);
  vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, fwd);
  vec3 rd = normalize(fwd * 1.75 + right * uv.x + up * uv.y);

  // Abyssal indigo-slate volumetric studio backdrop
  float radBg = length(uv);
  vec3 bg = mix(vec3(0.035, 0.062, 0.105), vec3(0.010, 0.018, 0.034), smoothstep(0.0, 1.25, radBg));
  // Subtle perspective depth grid / caustic horizon shimmer
  float planeT = (-1.65 - ro.y) / min(rd.y, -0.001);
  if (rd.y < -0.02 && planeT > 0.0 && planeT < 16.0) {
    vec3 gp = ro + rd * planeT;
    float fade = exp(-dot(gp.xz, gp.xz) * 0.14);
    float caust = 0.5 + 0.5 * sin(gp.x * 2.4 + cos(gp.z * 2.1 + uT * 0.6));
    bg += vec3(0.04, 0.09, 0.13) * fade * (0.35 + 0.65 * caust);
  }

  vec3 acc = vec3(0.0);
  float T = 1.0;
  float t = 0.6;
  bool hit = false;
  vec3 hitP = vec3(0.0);
  vec4 hitM = vec4(0.0);

  vec3 colAmber = vec3(0.98, 0.58, 0.22);
  vec3 colCoral = vec3(1.00, 0.84, 0.56);
  vec3 colJade  = vec3(0.14, 0.78, 0.84);
  vec3 colAqua  = vec3(0.58, 0.96, 0.95);

  for (int i = 0; i < 48; i++) {
    vec3 p = ro + rd * t;
    float rlen = length(p);
    if (rlen > 5.5) break;
    if (rlen > 2.45) {
      t += rlen - 2.35;
      continue;
    }
    vec4 m = mapScene(p);
    float stepD = clamp(m.x * 0.58, 0.035, 0.22);

    // Beer-Lambert volumetric glow & translucent vortex sheath
    float w0 = exp(-max(m.y, 0.0) * 8.5);
    float w1 = exp(-max(m.z, 0.0) * 8.5);
    float core0 = exp(-max(m.y + 0.02, 0.0) * 26.0);
    float core1 = exp(-max(m.z + 0.02, 0.0) * 26.0);
    vec3 emit = colAmber * w0 * 0.34 + colCoral * core0 * 0.75
              + colJade  * w1 * 0.36 + colAqua  * core1 * 0.70;
    float dens = (w0 + w1) * 0.85 + (core0 + core1) * 1.6;
    acc += T * emit * stepD * 2.3;
    T *= exp(-dens * stepD * 1.15);

    if (!hit && m.x < 0.012) {
      hit = true;
      hitP = p;
      hitM = m;
      // Add crisp glass surface Fresnel & specular, then continue semi-transparently through volume
      vec3 n = calcNormal(p);
      vec3 lDir = normalize(vec3(0.55, 0.82, 0.45));
      vec3 hDir = normalize(lDir - rd);
      float ndv = max(dot(n, -rd), 0.0);
      float fres = pow(1.0 - ndv, 3.2);
      float diff = max(dot(n, lDir), 0.0);
      float spec = pow(max(dot(n, hDir), 0.0), 42.0);
      float mixRing = smoothstep(-0.08, 0.08, m.z - m.y);
      vec3 baseCol = mix(colJade, colAmber, mixRing);
      vec3 rimCol  = mix(colAqua, colCoral, mixRing);
      float stretchBoost = clamp(m.w * 2.6, 0.75, 1.65);
      vec3 surf = baseCol * (0.18 + 0.55 * diff) * stretchBoost
                + rimCol * fres * 0.95
                + vec3(1.0, 0.96, 0.90) * spec * 1.15;
      acc += T * surf * 0.62;
      T *= 0.48;
      t += 0.08;
      continue;
    }
    if (T < 0.04) break;
    t += stepD;
  }

  vec3 col = acc + T * bg;
  // Soft filmic tone-map (unclipped highlights)
  col = col / (1.0 + col * 0.48);
  col = pow(max(col, 0.0), vec3(0.95));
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
  // Translate camera reference strictly with exact physical centroid
  let cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < M; i++) { cx += X[i]; cy += Y[i]; cz += Z[i]; }
  cx /= M; cy /= M; cz /= M;
  for (let r = 0; r < 2; r++) {
    for (let k = 0; k <= N; k++) {
      const idx = r * N + (k % N);
      const out = (r * (N + 1) + k) * 3;
      flatP[out] = X[idx] - cx;
      flatP[out + 1] = Y[idx] - cy;
      flatP[out + 2] = Z[idx] - cz;
    }
  }
  sh.setUniform('uP', flatP);
  sh.setUniform('uT', COUPLING ? frameCount / 60 : 0);
  filter(sh);
}
