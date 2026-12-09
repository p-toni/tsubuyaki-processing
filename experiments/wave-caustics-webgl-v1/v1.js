// Caustica v1 — World 3 WebGL2/GLSL Wave-Particle Optical Caustics Lab Study (Couder-Fort Pilot-Wave Walkers + Snell Jacobian Caustics)
const W = 400;
const G = 128;
const M = 14;
const C2 = 0.32;
const GAMMA = 0.022;
const COUPLING = 1;
const WAVE_FORCE = 1;

let H0;
let H1;
let H2;
let B;
let img;
let sh;

function initState() {
  H0 = new Float32Array(G * G);
  H1 = new Float32Array(G * G);
  H2 = new Float32Array(G * G);
  // Walker state per droplet: [x, y, vx, vy, phase] in world coords [-200, 200]
  B = new Float32Array(M * 5);
  for (let i = 0; i < M; i++) {
    const ring = i < 6 ? 0 : 1;
    const count = ring ? 8 : 6;
    const idx = ring ? i - 6 : i;
    const ang = (idx / count) * Math.PI * 2 + ring * 0.42 + (i % 3) * 0.08;
    const rad = ring ? 116 : 54;
    const x = Math.cos(ang) * rad + (ring ? -6 : 8);
    const y = Math.sin(ang) * rad + (i % 2 ? 5 : -5);
    const ph = i * 0.65;
    B.set([x, y, 0, 0, ph], i * 5);
  }
}

function stepWave(withSources) {
  for (let y = 1; y < G - 1; y++) {
    const row = y * G;
    for (let x = 1; x < G - 1; x++) {
      const i = row + x;
      const c = H1[i];
      // Exact 9-point isotropic Laplacian (CFL-stable for C2 <= 0.45)
      const lap =
        0.2 * (H1[i + 1] + H1[i - 1] + H1[i + G] + H1[i - G]) +
        0.05 * (H1[i + G + 1] + H1[i + G - 1] + H1[i - G + 1] + H1[i - G - 1]) -
        c;
      H2[i] = (2 - GAMMA) * c - (1 - GAMMA) * H0[i] + C2 * lap - 0.004 * c;
    }
  }
  // Reflective zero-flux (Neumann) stone basin boundaries
  for (let k = 0; k < G; k++) {
    H2[k] = H2[G + k];
    H2[(G - 1) * G + k] = H2[(G - 2) * G + k];
    H2[k * G] = H2[k * G + 1];
    H2[k * G + G - 1] = H2[k * G + G - 2];
  }

  if (withSources && COUPLING) {
    for (let k = 0; k < M; k++) {
      const o = k * 5;
      const pulse = Math.sin(B[o + 4]);
      const gx = ((B[o] + 200) / 400) * (G - 1);
      const gy = ((B[o + 1] + 200) / 400) * (G - 1);
      const ix = Math.round(gx);
      const iy = Math.round(gy);
      const amp = 0.075 * pulse;
      for (let dy = -3; dy <= 3; dy++) {
        const yy = iy + dy;
        if (yy < 2 || yy >= G - 2) continue;
        for (let dx = -3; dx <= 3; dx++) {
          const xx = ix + dx;
          if (xx < 2 || xx >= G - 2) continue;
          const d2 = (xx - gx) * (xx - gx) + (yy - gy) * (yy - gy);
          H2[yy * G + xx] -= amp * Math.exp(-d2 * 0.42);
        }
      }
    }
  }

  // Clamp extreme amplitude safety bound & rotate ping-pong buffers
  for (let i = 0; i < G * G; i++) {
    const v = H2[i];
    H2[i] = v > 3 ? 3 : v < -3 ? -3 : v;
  }
  const tmp = H0;
  H0 = H1;
  H1 = H2;
  H2 = tmp;
}

function sampleGrad(wx, wy) {
  const gx = Math.max(1, Math.min(G - 3, ((wx + 200) / 400) * (G - 1)));
  const gy = Math.max(1, Math.min(G - 3, ((wy + 200) / 400) * (G - 1)));
  const x0 = gx | 0;
  const y0 = gy | 0;
  const fx = gx - x0;
  const fy = gy - y0;
  const gradAt = (ix, iy) => {
    const i = iy * G + ix;
    return [(H1[i + 1] - H1[i - 1]) * 0.5, (H1[i + G] - H1[i - G]) * 0.5];
  };
  const g00 = gradAt(x0, y0);
  const g10 = gradAt(x0 + 1, y0);
  const g01 = gradAt(x0, y0 + 1);
  const g11 = gradAt(x0 + 1, y0 + 1);
  const hx = (g00[0] * (1 - fx) + g10[0] * fx) * (1 - fy) + (g01[0] * (1 - fx) + g11[0] * fx) * fy;
  const hy = (g00[1] * (1 - fx) + g10[1] * fx) * (1 - fy) + (g01[1] * (1 - fx) + g11[1] * fx) * fy;
  return [hx, hy];
}

function stepPhysics() {
  for (let k = 0; k < M; k++) {
    B[k * 5 + 4] += 0.24 + (k % 3) * 0.015;
  }
  stepWave(1);
  stepWave(1);

  if (COUPLING && WAVE_FORCE) {
    for (let k = 0; k < M; k++) {
      const o = k * 5;
      const x = B[o];
      const y = B[o + 1];
      const [hx, hy] = sampleGrad(x, y);
      // Pilot-wave slope kick proportional to bounce impact + gentle neighbor steric cushion
      const impact = 0.35 + 0.65 * Math.max(0, Math.sin(B[o + 4]));
      let ax = -hx * 7.5 * impact;
      let ay = -hy * 7.5 * impact;
      for (let j = 0; j < M; j++) {
        if (j === k) continue;
        const dx = x - B[j * 5];
        const dy = y - B[j * 5 + 1];
        const d = Math.hypot(dx, dy) + 1e-6;
        if (d < 26) {
          const rep = (26 - d) * 0.018 / d;
          ax += dx * rep;
          ay += dy * rep;
        }
      }
      // Soft basin margin reflection force near stone rim
      if (x > 168) ax -= (x - 168) * 0.04;
      if (x < -168) ax -= (x + 168) * 0.04;
      if (y > 168) ay -= (y - 168) * 0.04;
      if (y < -168) ay -= (y + 168) * 0.04;

      let vx = B[o + 2] * 0.94 + ax;
      let vy = B[o + 3] * 0.94 + ay;
      const sp = Math.hypot(vx, vy);
      if (sp > 2.4) { vx *= 2.4 / sp; vy *= 2.4 / sp; }
      B[o + 2] = vx;
      B[o + 3] = vy;
      B[o] = Math.max(-182, Math.min(182, x + vx));
      B[o + 1] = Math.max(-182, Math.min(182, y + vy));
    }
  }
}

function packWaveTexture() {
  const px = img.pixels;
  for (let y = 0; y < G; y++) {
    const row = y * G;
    const ym = y > 0 ? y - 1 : 0;
    const yp = y < G - 1 ? y + 1 : G - 1;
    for (let x = 0; x < G; x++) {
      const xm = x > 0 ? x - 1 : 0;
      const xp = x < G - 1 ? x + 1 : G - 1;
      const i = row + x;
      const h = H1[i];
      const hx = (H1[row + xp] - H1[row + xm]) * 0.5;
      const hy = (H1[yp * G + x] - H1[ym * G + x]) * 0.5;
      const p = i * 4;
      px[p] = Math.max(0, Math.min(255, 128 + h * 180));
      px[p + 1] = Math.max(0, Math.min(255, 128 + hx * 520));
      px[p + 2] = Math.max(0, Math.min(255, 128 + hy * 520));
      px[p + 3] = 255;
    }
  }
  img.updatePixels();
}

const FRAG = `precision highp float;
uniform sampler2D uW;
uniform vec4 uB[14];

vec3 S(vec2 u) { return (texture2D(uW, clamp(u, 0.004, 0.996)).rgb - 0.5) * 2.0; }

float causticAt(vec2 u, vec2 e, float eta) {
  vec2 gR = S(u + e).gb;
  vec2 gL = S(u - e).gb;
  vec2 gU = S(u + e.yx).gb;
  vec2 gD = S(u - e.yx).gb;
  float hxx = (gR.x - gL.x) * 0.5;
  float hyy = (gU.y - gD.y) * 0.5;
  float hxy = (gR.y - gL.y + gU.x - gD.x) * 0.25;
  float jac = (1.0 + eta * hxx) * (1.0 + eta * hyy) - eta * eta * hxy * hxy;
  return clamp(1.0 / max(0.16, jac), 0.0, 5.5);
}

void main() {
  vec2 uv = gl_FragCoord.xy / 400.0;
  vec2 tuv = vec2(uv.x, 1.0 - uv.y);
  vec2 p = (uv - 0.5) * vec2(400.0, -400.0);
  vec2 e = vec2(1.0 / 128.0, 0.0);

  vec3 w0 = S(tuv);
  vec2 sl = w0.gb;
  // Subtle chromatic dispersion across R, G, B refraction focal lengths
  float cR = causticAt(tuv + sl * 0.016, e, 2.35);
  float cG = causticAt(tuv + sl * 0.014, e, 2.20);
  float cB = causticAt(tuv + sl * 0.012, e, 2.05);

  // Dark basalt-slate sunlit tidepool floor refracted by surface slope
  vec2 fp = p + sl * 24.0;
  float grain = 0.5 + 0.5 * sin(fp.x * 0.045 + cos(fp.y * 0.038)) * cos(fp.y * 0.052 - sin(fp.x * 0.03));
  float vig = 1.0 - 0.35 * dot(p / 200.0, p / 200.0);
  vec3 floorCol = mix(vec3(0.018, 0.055, 0.072), vec3(0.035, 0.115, 0.138), grain) * vig;

  // Optical caustic sunlight: deep teal troughs -> warm golden-champagne focal webs
  vec3 cRGB = vec3(cR, cG, cB);
  vec3 web = pow(max(vec3(0.0), cRGB - 0.85), vec3(1.55));
  vec3 sunTint = vec3(1.0, 0.82, 0.46);
  vec3 aquaTint = vec3(0.22, 0.72, 0.82);

  // Water surface Fresnel specular reflection
  vec3 N = normalize(vec3(-sl.x * 1.8, sl.y * 1.8, 1.0));
  vec3 L = normalize(vec3(0.45, 0.65, 0.60));
  float spec = pow(max(0.0, dot(reflect(-L, N), vec3(0.0, 0.0, 1.0))), 28.0);
  float trough = smoothstep(-0.35, 0.45, w0.r);

  vec3 col = floorCol * (0.45 + 0.75 * cRGB * 0.55) * (0.75 + 0.35 * trough);
  col += web * sunTint * 0.58 + max(vec3(0.0), cRGB - 1.05) * aquaTint * 0.22;
  col += vec3(1.0, 0.94, 0.82) * spec * 0.48;

  // Render 14 bouncing translucent pilot-wave walkers on the water surface
  for (int k = 0; k < 14; k++) {
    vec4 b = uB[k];
    vec2 d = p - b.xy;
    float r = length(d);
    if (r < 12.0) {
      float rad = 4.2 + 0.8 * max(0.0, sin(b.z));
      float bd = r - rad;
      float meniscus = exp(-bd * bd * 0.55) * 0.48;
      float body = smoothstep(1.0, -1.2, bd);
      vec3 bN = normalize(vec3(d / max(1.0, rad), sqrt(max(0.05, 1.0 - min(0.95, (r * r) / (rad * rad))))));
      float bDiff = max(0.0, dot(bN, L));
      float bSpec = pow(max(0.0, dot(reflect(-L, bN), vec3(0.0, 0.0, 1.0))), 24.0);
      vec3 pal = b.w > 0.0 ? vec3(1.0, 0.72, 0.36) : vec3(0.98, 0.48, 0.52);
      vec3 dropCol = mix(col * 0.55, pal * (0.45 + 0.7 * bDiff) + vec3(1.0, 0.96, 0.88) * bSpec * 0.85, 0.82);
      col = mix(col, dropCol, body) + vec3(1.0, 0.92, 0.76) * meniscus * (0.45 + 0.55 * max(0.0, sin(b.z)));
    }
  }

  col = col / (1.0 + col * 0.22);
  gl_FragColor = vec4(col, 1.0);
}`;

function setup() {
  createCanvas(W, W, WEBGL);
  pixelDensity(1);
  initState();
  img = createImage(G, G);
  img.loadPixels();
  sh = createFilterShader(FRAG);
}

function draw() {
  if (frameCount > 1) {
    stepPhysics();
  }
  packWaveTexture();
  const uB = [];
  for (let k = 0; k < M; k++) {
    const o = k * 5;
    uB.push(B[o], B[o + 1], B[o + 4], k % 2 ? 1 : -1);
  }
  shader(sh);
  sh.setUniform('uW', img);
  sh.setUniform('uB', uB);
  noStroke();
  plane(W, W);
}
