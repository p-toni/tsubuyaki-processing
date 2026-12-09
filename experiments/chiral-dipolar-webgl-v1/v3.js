// Chiralis v3 — World 2 WebGL2/GLSL Chiral Active-Matter micro-law (Local Magnetic Chains + 3D Advected Ferrofluid Relief)
const W = 400;
const N = 64;
const COUPLING = 1;
const V0 = 2.35;
const OMEGA = Math.PI / 60;

let D, F, lastForceSum = 0, lastMaxTorqueDelta = 0, fb, ping = 0, sh;

function initState() {
  D = new Float32Array(N * 4);
  F = new Float64Array(N * 3);
  for (let i = 0; i < N; i++) {
    const sigma = i & 1 ? -1 : 1;
    const ang = ((i & 31) / 32) * 6.283 + (i >> 5) * 0.15;
    const rad = i < 32 ? 42 : 76;
    D.set([Math.cos(ang) * rad + sigma * 10, Math.sin(ang) * rad, ang + (i & 3) * 1.57, sigma], i * 4);
  }
}

function stepPhysics() {
  F.fill(0);
  let sumFx = 0, sumFy = 0, maxTd = 0;
  for (let i = 0; COUPLING && i < N; i++) {
    const o = i * 4, xi = D[o], yi = D[o + 1], ti = D[o + 2], si = D[o + 3], fi = i * 3;
    for (let j = i + 1; j < N; j++) {
      const p = j * 4, dx = D[p] - xi, dy = D[p + 1] - yi, r2 = dx * dx + dy * dy + 1e-4;
      if (r2 > 3600) continue;
      const r = Math.sqrt(r2), tj = D[p + 2], sj = D[p + 3], phi = Math.atan2(dy, dx), same = si * sj, fj = j * 3;
      const dip = 1.6 * Math.cos(2 * phi - ti - tj) + 0.25 * Math.cos(ti - tj) - 0.35;
      const fr = (((same > 0 ? 62 : 30) * dip) / (r2 + 160) - (r < 24 ? 2600 / (r2 * r + 120) : 0)) / r;
      const ft = (72 * (si + sj)) / ((r2 + 180) * r);
      const fx = dx * fr - dy * ft, fy = dy * fr + dx * ft;
      F[fi] += fx; F[fi + 1] += fy;
      F[fj] -= fx; F[fj + 1] -= fy;
      const w = 1 / (r2 + 180);
      const a1 = (same > 0 ? 72 : -42) * Math.sin(tj - ti);
      const a2 = (same > 0 ? 95 : 32) * Math.sin(2 * phi - ti - tj);
      F[fi + 2] += (a1 + a2) * w;
      F[fj + 2] += (a2 - a1) * w;
    }
  }
  for (let i = 0; i < N; i++) {
    const o = i * 4, fi = i * 3, x = D[o], y = D[o + 1], s = D[o + 3];
    const td = Math.max(-0.22, Math.min(0.22, F[fi + 2]));
    sumFx += F[fi]; sumFy += F[fi + 1];
    maxTd = Math.max(maxTd, Math.abs(td));
    const th = D[o + 2] + OMEGA * s + td;
    const cr = Math.hypot(x, y);
    const tp = cr > 145 ? (0.06 * (cr - 145)) / cr : 0;
    let nx = x + V0 * Math.cos(th) - x * tp + Math.max(-2.8, Math.min(2.8, F[fi]));
    let ny = y + V0 * Math.sin(th) - y * tp + Math.max(-2.8, Math.min(2.8, F[fi + 1]));
    const nr = Math.hypot(nx, ny);
    if (nr > 180) { nx *= 180 / nr; ny *= 180 / nr; }
    D[o] = nx; D[o + 1] = ny; D[o + 2] = th;
  }
  lastForceSum = Math.hypot(sumFx, sumFy);
  lastMaxTorqueDelta = maxTd;
}

const FRAG = `precision highp float;
uniform sampler2D uA;
uniform float uM;
uniform vec4 uP[64];
vec3 T(vec2 u) { return texture2D(uA, clamp(u, 0.002, 0.998)).rgb; }
float H(vec2 u) { return dot(T(u), vec3(1.0, 1.0, 0.5)); }

void main() {
  vec2 uv = gl_FragCoord.xy / 400.0;
  vec2 p = (uv - 0.5) * vec2(400.0, -400.0);
  vec2 t = vec2(0.0025, 0.0);
  if (uM < 0.5) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  if (uM < 1.5) {
    vec2 vel = vec2(0.0);
    float addG = 0.0, addB = 0.0;
    for (int k = 0; k < 64; k++) {
      vec4 q = uP[k];
      vec2 d = p - q.xy;
      float r2 = dot(d, d);
      if (r2 < 1200.0) {
        vec2 dir = vec2(cos(q.z), sin(q.z));
        vel += dir * exp(-r2 / 240.0);
        if (r2 < 220.0) {
          vec2 l = vec2(dir.x * d.x + dir.y * d.y, -dir.y * d.x + dir.x * d.y);
          float g = exp(-(l.x * l.x * 0.032 + l.y * l.y * 0.16)) * 0.22;
          if (q.w > 0.0) addG += g; else addB += g;
        }
      }
    }
    vec2 adv = uv - vel * vec2(0.0024, -0.0024);
    vec3 pv = (T(adv) * 0.72 + (T(adv + t) + T(adv - t) + T(adv + t.yx) + T(adv - t.yx)) * 0.07) * 0.962;
    float r = min(1.6, pv.r + addG), b = min(1.6, pv.g + addB);
    gl_FragColor = vec4(r, b, min(1.4, pv.b * 0.94 + sqrt(r * b) * 0.14), 1.0);
    return;
  }
  vec3 tr = T(uv);
  vec2 e = t * 2.0;
  float h = dot(tr, vec3(1.0, 1.0, 0.5));
  vec3 N = normalize(vec3((H(uv - e) - H(uv + e)) * 3.8, (H(uv - e.yx) - H(uv + e.yx)) * 3.8, 0.42));
  vec3 L = normalize(vec3(0.55, 0.72, 0.45)), L2 = normalize(vec3(-0.6, -0.4, 0.68));
  float diff = max(0.0, dot(N, L)), rim = pow(max(0.0, dot(N, L2)), 3.0), spec = pow(max(0.0, dot(reflect(-L, N), vec3(0.0, 0.0, 1.0))), 22.0);
  vec3 bronze = vec3(0.86, 0.54, 0.22), cobalt = vec3(0.14, 0.56, 0.78), ivory = vec3(1.0, 0.94, 0.84);
  vec3 bg = vec3(0.02, 0.024, 0.032) + vec3(0.022, 0.024, 0.03) * exp(-dot(p, p) / 42000.0);
  vec3 mat = (bronze * tr.r + cobalt * tr.g + ivory * tr.b * 0.55) / max(0.05, tr.r + tr.g + tr.b * 0.55);
  vec3 col = mix(bg, mat * (0.24 + 0.88 * diff) + vec3(0.24, 0.52, 0.64) * rim * 0.42 + ivory * spec * 0.55, smoothstep(0.05, 0.34, h));
  for (int k = 0; k < 64; k++) {
    vec4 q = uP[k];
    vec2 d = p - q.xy;
    if (dot(d, d) < 160.0) {
      float c0 = cos(q.z), s0 = sin(q.z);
      vec2 l = vec2(c0 * d.x + s0 * d.y, -s0 * d.x + c0 * d.y);
      float bd = length(vec2(l.x - clamp(l.x, -4.5, 4.5), l.y)) - max(0.65, 1.9 * (1.0 - 0.12 * abs(l.x)));
      if (bd < 2.0) {
        float b0 = smoothstep(1.1, -0.7, bd), rm = exp(-bd * bd * 1.6) * 0.42;
        col = mix(col, mix((q.w > 0.0 ? bronze : cobalt) * 0.95, ivory, smoothstep(0.0, 4.5, l.x) * b0 * 0.82) + ivory * rm * 0.35, min(1.0, b0 * 0.95 + rm));
      }
    }
  }
  gl_FragColor = vec4(col / (1.0 + col * 0.2), 1.0);
}`;

function runPass(mode, srcFb) {
  shader(sh);
  sh.setUniform('uM', mode);
  if (srcFb) sh.setUniform('uA', srcFb);
  if (mode > 0.5) sh.setUniform('uP', D);
  noStroke();
  plane(W, W);
}

function setup() {
  createCanvas(W, W, WEBGL);
  pixelDensity(1);
  initState();
  sh = createFilterShader(FRAG);
  fb = [0, 1].map(() => createFramebuffer({ format: HALF_FLOAT, depth: false }));
  fb[0].begin(); runPass(0); fb[0].end();
}

function draw() {
  if (frameCount > 1) stepPhysics();
  fb[ping = 1 - ping].begin(); runPass(1, fb[1 - ping]); fb[ping].end();
  runPass(2, fb[ping]);
}
