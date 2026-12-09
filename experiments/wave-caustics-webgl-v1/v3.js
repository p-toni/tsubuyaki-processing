// Caustica v3 — World 3 WebGL2/GLSL Wave-Particle Optical Caustics micro-law (High-Memory Faraday Pilot-Wave Cathedral + Unclipped Snell Caustics)
const W = 400, G = 128, M = 6, C2 = 0.36, GAMMA = 0.009, COUPLING = 1, WAVE_FORCE = 1;
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
let H0, H1, H2, B, T = 0, img, sh;

function initState() {
  H0 = new Float32Array(G * G); H1 = new Float32Array(G * G); H2 = new Float32Array(G * G);
  B = new Float32Array(M * 5); T = 0;
  for (let i = 0; i < M; i++) {
    const a = (i / M) * 6.283 + 0.25, r = i & 1 ? 102 : 66;
    B.set([Math.cos(a) * r + (i % 3 - 1) * 8, Math.sin(a) * r, 0, 0, i * 1.05], i * 5);
  }
}

function stepWave(withSources) {
  for (let y = 1; y < G - 1; y++) {
    for (let x = 1, r = y * G; x < G - 1; x++) {
      const i = r + x, c = H1[i];
      const lap = 0.2 * (H1[i + 1] + H1[i - 1] + H1[i + G] + H1[i - G]) +
        0.05 * (H1[i + G + 1] + H1[i + G - 1] + H1[i - G + 1] + H1[i - G - 1]) - c;
      H2[i] = cl((2 - GAMMA) * c - (1 - GAMMA) * H0[i] + C2 * lap - 0.0018 * c, -1.5, 1.5);
    }
  }
  for (let k = 0; k < G; k++) {
    H2[k] = H2[G + k]; H2[(G - 1) * G + k] = H2[(G - 2) * G + k];
    H2[k * G] = H2[k * G + 1]; H2[k * G + G - 1] = H2[k * G + G - 2];
  }
  if (withSources && COUPLING) {
    const env = cl(T / 150, 0.12, 1);
    for (let k = 0; k < M; k++) {
      const o = k * 5, gx = ((B[o] + 200) / 400) * (G - 1), gy = ((B[o + 1] + 200) / 400) * (G - 1);
      const ix = Math.round(gx), iy = Math.round(gy), amp = 0.015 * env * Math.sin(B[o + 4]);
      for (let dy = -4; dy <= 4; dy++) {
        const yy = iy + dy;
        if (yy < 2 || yy >= G - 2) continue;
        for (let dx = -4; dx <= 4; dx++) {
          const xx = ix + dx;
          if (xx < 2 || xx >= G - 2) continue;
          const d2 = (xx - gx) * (xx - gx) + (yy - gy) * (yy - gy);
          H2[yy * G + xx] = cl(H2[yy * G + xx] - amp * Math.exp(-d2 * 0.22), -1.5, 1.5);
        }
      }
    }
  }
  const t = H0; H0 = H1; H1 = H2; H2 = t;
}

function stepPhysics() {
  T++;
  for (let k = 0; k < M; k++) B[k * 5 + 4] += 0.13 + (k % 2) * 0.008;
  stepWave(1);
  if (!COUPLING || !WAVE_FORCE) return;
  const env = cl((T - 45) / 140, 0, 1);
  for (let k = 0; k < M; k++) {
    const o = k * 5, x = B[o], y = B[o + 1];
    const ix = cl(Math.round(((x + 200) / 400) * (G - 1)), 2, G - 3);
    const iy = cl(Math.round(((y + 200) / 400) * (G - 1)), 2, G - 3);
    const i0 = iy * G + ix, imp = (0.35 + 0.65 * Math.max(0, Math.sin(B[o + 4]))) * 4.2 * env;
    let ax = -(H1[i0 + 1] - H1[i0 - 1]) * imp, ay = -(H1[i0 + G] - H1[i0 - G]) * imp;
    for (let j = 0; j < M; j++) {
      if (j === k) continue;
      const dx = x - B[j * 5], dy = y - B[j * 5 + 1], d = Math.hypot(dx, dy) + 1e-6;
      if (d < 42) { const r = ((42 - d) * 0.012 * env) / d; ax += dx * r; ay += dy * r; }
    }
    if (Math.abs(x) > 148) ax -= (x - Math.sign(x) * 148) * 0.025;
    if (Math.abs(y) > 148) ay -= (y - Math.sign(y) * 148) * 0.025;
    let vx = B[o + 2] * 0.968 + ax, vy = B[o + 3] * 0.968 + ay, sp = Math.hypot(vx, vy);
    if (sp > 1.15) { vx *= 1.15 / sp; vy *= 1.15 / sp; }
    B[o + 2] = vx; B[o + 3] = vy;
    B[o] = cl(x + vx, -172, 172); B[o + 1] = cl(y + vy, -172, 172);
  }
}

const FRAG = `precision highp float;
uniform sampler2D uW;
uniform vec4 uB[6];
vec3 S(vec2 u) { return (texture2D(uW, clamp(u, 0.004, 0.996)).rgb - 0.5) * 2.0; }

float caus(vec2 u, float eta) {
  vec2 e = vec2(1.0 / 128.0, 0.0), gR = S(u + e).gb, gL = S(u - e).gb, gU = S(u + e.yx).gb, gD = S(u - e.yx).gb;
  float hxx = (gR.x - gL.x) * 0.5, hyy = (gU.y - gD.y) * 0.5, hxy = (gR.y - gL.y + gU.x - gD.x) * 0.25;
  return 1.0 / (0.45 + 0.55 * max(0.0, (1.0 + eta * hxx) * (1.0 + eta * hyy) - eta * eta * hxy * hxy));
}

void main() {
  vec2 uv = gl_FragCoord.xy / 400.0, tuv = vec2(uv.x, 1.0 - uv.y), p = (uv - 0.5) * vec2(400.0, -400.0);
  vec3 w0 = S(tuv), iv = vec3(1.0, 0.95, 0.84);
  vec2 sl = w0.gb, fp = p + sl * 34.0;
  vec3 cRGB = vec3(caus(tuv + sl * 0.018, 2.2), caus(tuv + sl * 0.015, 2.0), caus(tuv + sl * 0.012, 1.8));
  float gr = 0.5 + 0.5 * sin(fp.x * 0.03 + cos(fp.y * 0.03)) * cos(fp.y * 0.03 - sin(fp.x * 0.03));
  vec3 pool = mix(vec3(0.03, 0.14, 0.18), vec3(0.08, 0.28, 0.33), gr) * (1.0 - 0.32 * dot(p / 200.0, p / 200.0));
  vec3 N = normalize(vec3(-sl.x * 2.2, sl.y * 2.2, 1.0)), L = normalize(vec3(0.45, 0.65, 0.6));
  float sp = pow(max(0.0, dot(reflect(-L, N), vec3(0.0, 0.0, 1.0))), 24.0);
  vec3 web = smoothstep(1.02, 1.95, cRGB);
  vec3 col = pool * (0.48 + 0.45 * cRGB) * (0.82 + 0.28 * smoothstep(-0.4, 0.4, w0.r));
  col += web * vec3(1.0, 0.8, 0.4) * 0.6 + smoothstep(1.15, 2.0, cRGB) * vec3(0.3, 0.8, 0.85) * 0.3 + iv * sp * 0.36;
  for (int k = 0; k < 6; k++) {
    vec4 b = uB[k]; vec2 d = p - b.xy; float r = length(d);
    if (r < 14.0) {
      float sn = max(0.0, sin(b.z)), rad = 5.2 + 0.7 * sn, bd = r - rad;
      float men = exp(-bd * bd * 0.4) * 0.4, body = smoothstep(1.0, -1.2, bd);
      vec3 bN = normalize(vec3(d / max(1.0, rad), sqrt(max(0.05, 1.0 - min(0.95, (r * r) / (rad * rad))))));
      float bSp = pow(max(0.0, dot(reflect(-L, bN), vec3(0.0, 0.0, 1.0))), 20.0);
      vec3 pal = b.w > 0.0 ? vec3(0.98, 0.66, 0.30) : vec3(0.92, 0.44, 0.48);
      col = mix(col, mix(col * 0.4, pal * (0.45 + 0.7 * max(0.0, dot(bN, L))) + iv * bSp * 0.75, 0.88), body) + iv * men * (0.4 + 0.5 * sn);
    }
  }
  gl_FragColor = vec4(col / (1.0 + col * 0.38), 1.0);
}`;

function setup() {
  createCanvas(W, W, WEBGL); pixelDensity(1);
  initState(); img = createImage(G, G); img.loadPixels(); sh = createFilterShader(FRAG);
}

function draw() {
  if (frameCount > 1) stepPhysics();
  const px = img.pixels;
  for (let y = 0; y < G; y++) {
    const r = y * G, ym = y > 0 ? y - 1 : 0, yp = y < G - 1 ? y + 1 : G - 1;
    for (let x = 0; x < G; x++) {
      const i = r + x, xm = x > 0 ? x - 1 : 0, xp = x < G - 1 ? x + 1 : G - 1, p = i * 4;
      px[p] = cl(128 + H1[i] * 260, 0, 255);
      px[p + 1] = cl(128 + (H1[r + xp] - H1[r + xm]) * 640, 0, 255);
      px[p + 2] = cl(128 + (H1[yp * G + x] - H1[ym * G + x]) * 640, 0, 255);
      px[p + 3] = 255;
    }
  }
  img.updatePixels();
  const uB = [];
  for (let k = 0; k < M; k++) uB.push(B[k * 5], B[k * 5 + 1], B[k * 5 + 4], k & 1 ? 1 : -1);
  shader(sh); sh.setUniform('uW', img); sh.setUniform('uB', uB); noStroke(); plane(W, W);
}
