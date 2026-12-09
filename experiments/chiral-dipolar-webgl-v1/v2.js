// Chiralis v2 — World 2 WebGL2/GLSL Chiral Active-Matter micro-law (Anisotropic Magnetic Dipole Chains + Odd-Viscosity Braids)
const W = 400;
const N = 64;
const COUPLING = 1;
const V0 = 2.2;
const OMEGA = Math.PI / 60;

let D, F, lastForceSum = 0, lastMaxTorqueDelta = 0, fb, ping = 0, sh;

function initState() {
  D = new Float32Array(N * 4);
  F = new Float64Array(N * 3);
  for (let i = 0; i < N; i++) {
    const sigma = i & 1 ? -1 : 1;
    const ang = ((i & 31) / 32) * 6.283 + (i >> 5) * 0.12;
    const rad = i < 32 ? 52 : 90;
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
      if (r2 > 14400) continue;
      const r = Math.sqrt(r2), tj = D[p + 2], sj = D[p + 3], phi = Math.atan2(dy, dx), same = si * sj, fj = j * 3;
      // Anisotropic magnetic dipole radial force (head-to-tail attractive, side-by-side repulsive) + steric core
      const dip = 1.45 * Math.cos(2 * phi - ti - tj) + 0.35 * Math.cos(ti - tj) - 0.1;
      const fr = (((same > 0 ? 52 : 24) * dip) / (r2 + 280) - (r < 26 ? 2400 / (r2 * r + 140) : 0)) / r;
      // Exact Newton-3rd-law odd-viscosity chiral transverse force
      const ft = (38 * (si + sj)) / ((r2 + 340) * r);
      const fx = dx * fr - dy * ft, fy = dy * fr + dx * ft;
      F[fi] += fx; F[fi + 1] += fy;
      F[fj] -= fx; F[fj + 1] -= fy;
      const w = 1 / (r2 + 240);
      const a1 = (same > 0 ? 110 : -28) * Math.sin(tj - ti);
      const a2 = (same > 0 ? 68 : 26) * Math.sin(2 * phi - ti - tj);
      F[fi + 2] += (a1 + a2) * w;
      F[fj + 2] += (a2 - a1) * w;
    }
  }
  for (let i = 0; i < N; i++) {
    const o = i * 4, fi = i * 3, x = D[o], y = D[o + 1], s = D[o + 3];
    const td = Math.max(-0.18, Math.min(0.18, F[fi + 2]));
    sumFx += F[fi]; sumFy += F[fi + 1];
    maxTd = Math.max(maxTd, Math.abs(td));
    const th = D[o + 2] + OMEGA * s + td;
    const cr = Math.hypot(x, y);
    const tp = cr > 145 ? (0.05 * (cr - 145)) / cr : 0;
    let nx = x + V0 * Math.cos(th) - x * tp + Math.max(-2.6, Math.min(2.6, F[fi]));
    let ny = y + V0 * Math.sin(th) - y * tp + Math.max(-2.6, Math.min(2.6, F[fi + 1]));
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

void main() {
  vec2 uv = gl_FragCoord.xy / 400.0;
  vec2 p = (uv - 0.5) * vec2(400.0, -400.0);
  vec2 t = vec2(0.0025, 0.0);
  if (uM < 0.5) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }
  if (uM < 1.5) {
    vec3 pv = (
      texture2D(uA, uv).rgb * 0.72 +
      (texture2D(uA, clamp(uv + t, 0.001, 0.999)).rgb +
       texture2D(uA, clamp(uv - t, 0.001, 0.999)).rgb +
       texture2D(uA, clamp(uv + t.yx, 0.001, 0.999)).rgb +
       texture2D(uA, clamp(uv - t.yx, 0.001, 0.999)).rgb) * 0.07
    ) * 0.968;
    float addG = 0.0, addB = 0.0;
    for (int k = 0; k < 64; k++) {
      vec4 q = uP[k];
      vec2 d = p - q.xy;
      if (dot(d, d) < 140.0) {
        float c = cos(q.z), s = sin(q.z);
        vec2 l = vec2(c * d.x + s * d.y, -s * d.x + c * d.y);
        float g = exp(-(l.x * l.x * 0.05 + l.y * l.y * 0.36)) * 0.26;
        if (q.w > 0.0) addG += g; else addB += g;
      }
    }
    float r = min(1.8, pv.r + addG);
    float b = min(1.8, pv.g + addB);
    gl_FragColor = vec4(r, b, min(1.5, pv.b * 0.95 + sqrt(r * b) * 0.16), 1.0);
    return;
  }
  vec3 tr = texture2D(uA, uv).rgb;
  vec3 gd = vec3(1.0, 0.60, 0.20);
  vec3 cb = vec3(0.14, 0.64, 0.98);
  vec3 pr = vec3(1.0, 0.94, 0.84);
  vec3 col = vec3(0.012, 0.015, 0.022) + vec3(0.014, 0.016, 0.024) * exp(-dot(p, p) / 38000.0);
  col += gd * pow(tr.r, 1.15) * 0.78 + cb * pow(tr.g, 1.15) * 0.78 + pr * tr.b * 0.50;
  for (int k = 0; k < 64; k++) {
    vec4 q = uP[k];
    vec2 d = p - q.xy;
    if (dot(d, d) < 160.0) {
      float c0 = cos(q.z), s0 = sin(q.z);
      vec2 l = vec2(c0 * d.x + s0 * d.y, -s0 * d.x + c0 * d.y);
      float bd = length(vec2(l.x - clamp(l.x, -4.5, 4.5), l.y)) - max(0.7, 2.0 * (1.0 - 0.12 * abs(l.x)));
      if (bd < 2.2) {
        float b0 = smoothstep(1.2, -0.8, bd);
        float rm = exp(-bd * bd * 1.4) * 0.45;
        vec3 base = (q.w > 0.0 ? gd : cb) * 0.85;
        col = mix(col, mix(base, pr, smoothstep(0.0, 4.8, l.x) * b0 * 0.78) + pr * rm * 0.40, min(1.0, b0 * 0.95 + rm));
      }
    }
  }
  gl_FragColor = vec4(col / (1.0 + col * 0.25), 1.0);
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
  fb[0].begin();
  runPass(0);
  fb[0].end();
}

function draw() {
  if (frameCount > 1) stepPhysics();
  const next = 1 - ping;
  fb[next].begin();
  runPass(1, fb[ping]);
  fb[next].end();
  ping = next;
  runPass(2, fb[ping]);
}
