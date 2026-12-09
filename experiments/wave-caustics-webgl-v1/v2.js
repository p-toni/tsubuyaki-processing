// Caustica v2 — World 3 WebGL2/GLSL Wave-Particle Optical Caustics micro-law (Couder-Fort Walkers + Crystalline Snell Caustics)
const W = 400, G = 128, M = 8, C2 = 0.32, GAMMA = 0.015, COUPLING = 1, WAVE_FORCE = 1;
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
let H0, H1, H2, B, img, sh;

function initState() {
  H0 = new Float32Array(G * G); H1 = new Float32Array(G * G); H2 = new Float32Array(G * G);
  B = new Float32Array(M * 5);
  for (let i = 0; i < M; i++) {
    const a = (i / M) * 6.283 + (i & 1) * 0.22, r = i & 1 ? 108 : 56;
    B.set([Math.cos(a) * r + (i & 1 ? -8 : 8), Math.sin(a) * r, 0, 0, i * 0.85], i * 5);
  }
}

function stepWave(withSources) {
  for (let y = 1; y < G - 1; y++) {
    for (let x = 1, r = y * G; x < G - 1; x++) {
      const i = r + x, c = H1[i];
      const lap = 0.2 * (H1[i + 1] + H1[i - 1] + H1[i + G] + H1[i - G]) +
        0.05 * (H1[i + G + 1] + H1[i + G - 1] + H1[i - G + 1] + H1[i - G - 1]) - c;
      H2[i] = cl((2 - GAMMA) * c - (1 - GAMMA) * H0[i] + C2 * lap - 0.0025 * c, -2, 2);
    }
  }
  for (let k = 0; k < G; k++) {
    H2[k] = H2[G + k]; H2[(G - 1) * G + k] = H2[(G - 2) * G + k];
    H2[k * G] = H2[k * G + 1]; H2[k * G + G - 1] = H2[k * G + G - 2];
  }
  if (withSources && COUPLING) {
    for (let k = 0; k < M; k++) {
      const o = k * 5, gx = ((B[o] + 200) / 400) * (G - 1), gy = ((B[o + 1] + 200) / 400) * (G - 1);
      const ix = Math.round(gx), iy = Math.round(gy), amp = 0.022 * Math.sin(B[o + 4]);
      for (let dy = -4; dy <= 4; dy++) {
        const yy = iy + dy;
        if (yy < 2 || yy >= G - 2) continue;
        for (let dx = -4; dx <= 4; dx++) {
          const xx = ix + dx;
          if (xx < 2 || xx >= G - 2) continue;
          const d2 = (xx - gx) * (xx - gx) + (yy - gy) * (yy - gy);
          H2[yy * G + xx] = cl(H2[yy * G + xx] - amp * Math.exp(-d2 * 0.24), -2, 2);
        }
      }
    }
  }
  const t = H0; H0 = H1; H1 = H2; H2 = t;
}

function stepPhysics() {
  for (let k = 0; k < M; k++) B[k * 5 + 4] += 0.145 + (k % 3) * 0.012;
  stepWave(1); stepWave(1);
  if (!COUPLING || !WAVE_FORCE) return;
  for (let k = 0; k < M; k++) {
    const o = k * 5, x = B[o], y = B[o + 1];
    const ix = cl(Math.round(((x + 200) / 400) * (G - 1)), 2, G - 3);
    const iy = cl(Math.round(((y + 200) / 400) * (G - 1)), 2, G - 3);
    const i0 = iy * G + ix, imp = (0.4 + 0.6 * Math.max(0, Math.sin(B[o + 4]))) * 4.75;
    let ax = -(H1[i0 + 1] - H1[i0 - 1]) * imp, ay = -(H1[i0 + G] - H1[i0 - G]) * imp;
    for (let j = 0; j < M; j++) {
      if (j === k) continue;
      const dx = x - B[j * 5], dy = y - B[j * 5 + 1], d = Math.hypot(dx, dy) + 1e-6;
      if (d < 34) { const r = ((34 - d) * 0.015) / d; ax += dx * r; ay += dy * r; }
    }
    if (Math.abs(x) > 158) ax -= (x - Math.sign(x) * 158) * 0.035;
    if (Math.abs(y) > 158) ay -= (y - Math.sign(y) * 158) * 0.035;
    let vx = B[o + 2] * 0.955 + ax, vy = B[o + 3] * 0.955 + ay, sp = Math.hypot(vx, vy);
    if (sp > 1.55) { vx *= 1.55 / sp; vy *= 1.55 / sp; }
    B[o + 2] = vx; B[o + 3] = vy;
    B[o] = cl(x + vx, -176, 176); B[o + 1] = cl(y + vy, -176, 176);
  }
}

const FRAG = `precision highp float;
uniform sampler2D uW;
uniform vec4 uB[8];
vec3 S(vec2 u) { return (texture2D(uW, clamp(u, 0.004, 0.996)).rgb - 0.5) * 2.0; }

float caus(vec2 u, float eta) {
  vec2 e = vec2(1.0 / 128.0, 0.0), gR = S(u + e).gb, gL = S(u - e).gb, gU = S(u + e.yx).gb, gD = S(u - e.yx).gb;
  float hxx = (gR.x - gL.x) * 0.5, hyy = (gU.y - gD.y) * 0.5, hxy = (gR.y - gL.y + gU.x - gD.x) * 0.25;
  return clamp(1.0 / max(0.32, (1.0 + eta * hxx) * (1.0 + eta * hyy) - eta * eta * hxy * hxy), 0.0, 3.2);
}

void main() {
  vec2 uv = gl_FragCoord.xy / 400.0, tuv = vec2(uv.x, 1.0 - uv.y), p = (uv - 0.5) * vec2(400.0, -400.0);
  vec3 w0 = S(tuv), iv = vec3(1.0, 0.95, 0.84);
  vec2 sl = w0.gb, fp = p + sl * 26.0;
  vec3 cRGB = vec3(caus(tuv + sl * 0.015, 1.85), caus(tuv + sl * 0.013, 1.72), caus(tuv + sl * 0.011, 1.58));
  float gr = 0.5 + 0.5 * sin(fp.x * 0.04 + cos(fp.y * 0.035)) * cos(fp.y * 0.045 - sin(fp.x * 0.028));
  vec3 pool = mix(vec3(0.02, 0.085, 0.115), vec3(0.048, 0.195, 0.235), gr) * (1.0 - 0.36 * dot(p / 200.0, p / 200.0));
  vec3 N = normalize(vec3(-sl.x * 1.6, sl.y * 1.6, 1.0)), L = normalize(vec3(0.45, 0.65, 0.6));
  float sp = pow(max(0.0, dot(reflect(-L, N), vec3(0.0, 0.0, 1.0))), 26.0);
  vec3 col = pool * (0.42 + 0.34 * cRGB) * (0.78 + 0.32 * smoothstep(-0.35, 0.45, w0.r));
  col += pow(max(vec3(0.0), cRGB - 0.92), vec3(1.65)) * vec3(1.0, 0.8, 0.44) * 0.48 + max(vec3(0.0), cRGB - 1.02) * vec3(0.2, 0.72, 0.82) * 0.24 + iv * sp * 0.42;
  for (int k = 0; k < 8; k++) {
    vec4 b = uB[k]; vec2 d = p - b.xy; float r = length(d);
    if (r < 12.0) {
      float sn = max(0.0, sin(b.z)), rad = 4.6 + 0.75 * sn, bd = r - rad;
      float men = exp(-bd * bd * 0.5) * 0.45, body = smoothstep(1.0, -1.2, bd);
      vec3 bN = normalize(vec3(d / max(1.0, rad), sqrt(max(0.05, 1.0 - min(0.95, (r * r) / (rad * rad))))));
      float bSp = pow(max(0.0, dot(reflect(-L, bN), vec3(0.0, 0.0, 1.0))), 22.0);
      vec3 pal = b.w > 0.0 ? vec3(1.0, 0.7, 0.34) : vec3(0.96, 0.48, 0.54);
      col = mix(col, mix(col * 0.45, pal * (0.45 + 0.68 * max(0.0, dot(bN, L))) + iv * bSp * 0.8, 0.85), body) + iv * men * (0.45 + 0.55 * sn);
    }
  }
  gl_FragColor = vec4(col / (1.0 + col * 0.45), 1.0);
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
      px[p] = cl(128 + H1[i] * 210, 0, 255);
      px[p + 1] = cl(128 + (H1[r + xp] - H1[r + xm]) * 380, 0, 255);
      px[p + 2] = cl(128 + (H1[yp * G + x] - H1[ym * G + x]) * 380, 0, 255);
      px[p + 3] = 255;
    }
  }
  img.updatePixels();
  const uB = [];
  for (let k = 0; k < M; k++) uB.push(B[k * 5], B[k * 5 + 1], B[k * 5 + 4], k & 1 ? 1 : -1);
  shader(sh); sh.setUniform('uW', img); sh.setUniform('uB', uB); noStroke(); plane(W, W);
}
