// Chiralis v1 — World 2 WebGL2/GLSL Chiral Active-Matter Lab Study (Bipolar Self-Assembling Dipoles + Odd-Viscosity Gears)
const W = 400;
const N = 64;
const COUPLING = 1;
const V0 = 1.6;
const OMEGA = 0.085;
const KAPPA = 0.005;

let D;
let FX;
let FY;
let TW;
let lastForceSum = 0;
let lastMaxTorqueDelta = 0;
let fb = [];
let ping = 0;
let sh;

function initState() {
  D = new Float32Array(N * 4);
  FX = new Float64Array(N);
  FY = new Float64Array(N);
  TW = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const sigma = i % 2 === 0 ? 1 : -1;
    const ring = i < 32 ? 0 : 1;
    const idx = i % 32;
    const ang = (idx / 32) * Math.PI * 2 + ring * 0.1;
    const rad = ring ? 118 : 66;
    const ox = sigma * 14;
    const x = Math.cos(ang) * rad + ox;
    const y = Math.sin(ang) * rad;
    // Alternating initial angles so uncoupled control has near-zero local polar order
    const th = ang + (i % 4) * 1.57;
    D.set([x, y, th, sigma], i * 4);
  }
}

function stepPhysics() {
  FX.fill(0);
  FY.fill(0);
  TW.fill(0);
  let sumFx = 0;
  let sumFy = 0;

  if (COUPLING) {
    for (let i = 0; i < N; i++) {
      const oi = i * 4;
      const xi = D[oi], yi = D[oi + 1], ti = D[oi + 2], si = D[oi + 3];
      for (let j = i + 1; j < N; j++) {
        const oj = j * 4;
        const dx = D[oj] - xi;
        const dy = D[oj + 1] - yi;
        const r2 = dx * dx + dy * dy + 1e-4;
        if (r2 > 11000) continue;
        const r = Math.sqrt(r2);
        const ux = dx / r;
        const uy = dy / r;
        const tj = D[oj + 2];
        const sj = D[oj + 3];
        const phi = Math.atan2(dy, dx);
        const same = si * sj; // +1 same chirality, -1 opposite

        // Exact Newton-3rd-law radial force (steric repulsion + dipolar head-to-tail attraction)
        const rep = r < 24 ? 1800 / (r2 * r + 120) : 0;
        const dipMod = 1.0 + 0.55 * Math.cos(ti - tj) + 0.35 * Math.cos(2 * phi - ti - tj);
        const att = (same > 0 ? 64 : 28) * dipMod / (r2 + 260);
        const fr = att - rep;

        // Exact Newton-3rd-law odd-viscosity chiral transverse force: (si + sj) is symmetric in (i, j)
        const ft = 36 * (si + sj) / (r2 + 320);

        const fx = ux * fr - uy * ft;
        const fy = uy * fr + ux * ft;
        FX[i] += fx;
        FY[i] += fy;
        FX[j] -= fx;
        FY[j] -= fy;

        // Pairwise dipolar alignment + head-to-tail chain torque
        const w = 1 / (r2 + 220);
        const al = same > 0 ? 115 : -24;
        const ch = same > 0 ? 55 : 22;
        TW[i] += (al * Math.sin(tj - ti) + ch * Math.sin(2 * phi - ti - tj)) * w;
        TW[j] += (al * Math.sin(ti - tj) + ch * Math.sin(2 * phi - ti - tj)) * w;
      }
    }
  }

  let maxTd = 0;
  for (let i = 0; i < N; i++) {
    sumFx += FX[i];
    sumFy += FY[i];
    const oi = i * 4;
    const x = D[oi], y = D[oi + 1], th = D[oi + 2], s = D[oi + 3];
    const td = Math.max(-0.22, Math.min(0.22, TW[i]));
    if (Math.abs(td) > maxTd) maxTd = Math.abs(td);
    const nth = th + OMEGA * s + td;
    const nx = x + V0 * Math.cos(nth) - KAPPA * x + Math.max(-2.6, Math.min(2.6, FX[i]));
    const ny = y + V0 * Math.sin(nth) - KAPPA * y + Math.max(-2.6, Math.min(2.6, FY[i]));
    const nr = Math.hypot(nx, ny);
    const sc = nr > 180 ? 180 / nr : 1;
    D[oi] = nx * sc;
    D[oi + 1] = ny * sc;
    D[oi + 2] = nth;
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
  vec2 t = vec2(1.0 / 400.0, 0.0);

  if (uM < 0.5) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  if (uM < 1.5) {
    vec3 prev = (
      texture2D(uA, uv).rgb * 0.64 +
      (texture2D(uA, clamp(uv + t, 0.001, 0.999)).rgb +
       texture2D(uA, clamp(uv - t, 0.001, 0.999)).rgb +
       texture2D(uA, clamp(uv + t.yx, 0.001, 0.999)).rgb +
       texture2D(uA, clamp(uv - t.yx, 0.001, 0.999)).rgb) * 0.09
    ) * 0.958;
    float addG = 0.0;
    float addB = 0.0;
    for (int k = 0; k < 64; k++) {
      vec4 q = uP[k];
      vec2 d = p - q.xy;
      float r2 = dot(d, d);
      if (r2 < 140.0) {
        float c = cos(q.z), s = sin(q.z);
        vec2 l = vec2(c * d.x + s * d.y, -s * d.x + c * d.y);
        float g = exp(-(l.x * l.x * 0.055 + l.y * l.y * 0.34)) * 0.24;
        if (q.w > 0.0) addG += g; else addB += g;
      }
    }
    float r = min(1.8, prev.r + addG);
    float b = min(1.8, prev.g + addB);
    float x = min(1.5, prev.b * 0.94 + sqrt(r * b) * 0.14);
    gl_FragColor = vec4(r, b, x, 1.0);
    return;
  }

  vec3 tr = texture2D(uA, uv).rgb;
  float rad = length(p);
  vec3 bg = vec3(0.012, 0.015, 0.022) + vec3(0.014, 0.016, 0.024) * exp(-rad * rad / 36000.0);
  vec3 gold = vec3(1.0, 0.60, 0.20);
  vec3 cobalt = vec3(0.14, 0.64, 0.98);
  vec3 pearl = vec3(1.0, 0.94, 0.84);

  vec3 col = bg + gold * pow(tr.r, 1.15) * 0.72 + cobalt * pow(tr.g, 1.15) * 0.72 + pearl * tr.b * 0.45;

  for (int k = 0; k < 64; k++) {
    vec4 q = uP[k];
    vec2 d = p - q.xy;
    if (dot(d, d) < 160.0) {
      float c = cos(q.z), s = sin(q.z);
      vec2 l = vec2(c * d.x + s * d.y, -s * d.x + c * d.y);
      float lx = clamp(l.x, -4.5, 4.5);
      float w = 2.0 * (1.0 - 0.12 * abs(l.x));
      float bd = length(vec2(l.x - lx, l.y)) - max(0.7, w);
      if (bd < 2.2) {
        float body = smoothstep(1.2, -0.8, bd);
        float head = smoothstep(0.0, 4.8, l.x) * body;
        float rim = exp(-bd * bd * 1.4) * 0.45;
        vec3 base = q.w > 0.0 ? gold : cobalt;
        vec3 spCol = mix(base * 0.85, pearl, head * 0.78) + pearl * rim * 0.4;
        col = mix(col, spCol, clamp(body * 0.95 + rim, 0.0, 1.0));
      }
    }
  }
  col = col / (1.0 + col * 0.25);
  gl_FragColor = vec4(col, 1.0);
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
  if (frameCount > 1) {
    stepPhysics();
  }
  const next = 1 - ping;
  fb[next].begin();
  runPass(1, fb[ping]);
  fb[next].end();
  ping = next;
  runPass(2, fb[ping]);
}
