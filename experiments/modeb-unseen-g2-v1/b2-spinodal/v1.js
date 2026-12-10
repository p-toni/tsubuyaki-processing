// Brief B2 (b2-spinodal) v1 — Readable Multi-Pass Baseline (Attempt 2)
// Conserved 2D Cahn-Hilliard Spinodal Coarsening with Swirling Divergence-Free Active Shear
// Architecture: 4 separate shaders (init, chemical potential, conservative flux step, optical relief)
// and 3 HALF_FLOAT LINEAR framebuffers (phi ping-pong pair + dedicated mu framebuffer).

const CANVAS_SIZE = 400;
const GRID_SIZE = 128;
const KAPPA = 0.90;
const DT = 0.032;
const SUBSTEPS = 14;
const SHEAR_AMP = 0.44;
const MEAN_ORDER = -0.08;

let phiBuffers = [];
let muBuffer;
let ping = 0;

let initShader;
let muShader;
let stepShader;
let renderShader;

const INIT_FRAG = `precision highp float;
uniform float uGrid;
uniform float uMean0;

void main() {
  vec2 uv = gl_FragCoord.xy / uGrid;
  float phi = uMean0;
  for (int i = 1; i <= 12; i++) {
    float fi = float(i);
    float radius = 2.5 + fi * 0.95;
    float angle = fi * 2.3999632;
    float kx = floor(cos(angle) * radius + 0.5);
    float ky = floor(sin(angle) * radius + 0.5);
    float amp = 0.020 - fi * 0.0007;
    phi += amp * sin(6.2831853 * (kx * uv.x + ky * uv.y) + fi * 1.73);
  }
  float hi = floor(phi * 1024.0 + 0.5) / 1024.0;
  float lo = phi - hi;
  gl_FragColor = vec4(hi, 0.0, lo, 1.0);
}`;

const MU_FRAG = `precision highp float;
uniform sampler2D uPhiTex;
uniform float uGrid;
uniform float uKappa;

float readPhi(vec2 uv) {
  vec3 s = texture2D(uPhiTex, fract(uv)).rgb;
  return s.r + s.b;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uGrid;
  float h = 1.0 / uGrid;
  vec2 ex = vec2(h, 0.0);
  vec2 ey = vec2(0.0, h);

  float c = readPhi(uv);
  float card = readPhi(uv - ex) + readPhi(uv + ex) + readPhi(uv - ey) + readPhi(uv + ey);
  float diag = readPhi(uv - ex - ey) + readPhi(uv + ex - ey) + readPhi(uv - ex + ey) + readPhi(uv + ex + ey);
  float lapPhi = (2.0 / 3.0) * card + (1.0 / 6.0) * diag - (10.0 / 3.0) * c;

  float mu = c * c * c - c - uKappa * lapPhi;
  gl_FragColor = vec4(mu, 0.0, 0.0, 1.0);
}`;

const STEP_FRAG = `precision highp float;
uniform sampler2D uPhiTex;
uniform sampler2D uMuTex;
uniform float uGrid;
uniform float uDt;
uniform float uShear;
uniform float uTime;
uniform float uCoupling;

float readPhi(vec2 uv) {
  vec3 s = texture2D(uPhiTex, fract(uv)).rgb;
  return s.r + s.b;
}

float readMu(vec2 uv) {
  return texture2D(uMuTex, fract(uv)).r;
}

float streamPsi(vec2 p, float t) {
  float tau = 6.2831853;
  float wave1 = 0.40 * cos(tau * p.y + 0.34 * t);
  float wave2 = 0.36 * sin(tau * p.x - 0.29 * t);
  float wave3 = 0.34 * sin(tau * (p.x - p.y) - 0.21 * t);
  float wave4 = 0.28 * cos(tau * (p.x + p.y) + 0.17 * t);
  return (uShear / tau) * (wave1 + wave2 + wave3 + wave4);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uGrid;
  float h = 1.0 / uGrid;
  vec2 ex = vec2(h, 0.0);
  vec2 ey = vec2(0.0, h);

  float c = readPhi(uv);
  float m = readMu(uv);
  float cardM = readMu(uv - ex) + readMu(uv + ex) + readMu(uv - ey) + readMu(uv + ey);
  float diagM = readMu(uv - ex - ey) + readMu(uv + ex - ey) + readMu(uv - ex + ey) + readMu(uv + ex + ey);
  float lapMu = (2.0 / 3.0) * cardM + (1.0 / 6.0) * diagM - (10.0 / 3.0) * m;

  float hh = 0.5 * h;
  float psiNE = streamPsi(uv + vec2(hh, hh), uTime);
  float psiSE = streamPsi(uv + vec2(hh, -hh), uTime);
  float psiNW = streamPsi(uv + vec2(-hh, hh), uTime);
  float psiSW = streamPsi(uv + vec2(-hh, -hh), uTime);

  float uEast = (psiNE - psiSE) * uGrid;
  float uWest = (psiNW - psiSW) * uGrid;
  float vNorth = -(psiNE - psiNW) * uGrid;
  float vSouth = -(psiSE - psiSW) * uGrid;

  float fluxE = uEast * 0.5 * (c + readPhi(uv + ex));
  float fluxW = uWest * 0.5 * (c + readPhi(uv - ex));
  float fluxN = vNorth * 0.5 * (c + readPhi(uv + ey));
  float fluxS = vSouth * 0.5 * (c + readPhi(uv - ey));
  float advDiv = (fluxE - fluxW) + (fluxN - fluxS);

  float nextPhi = c + uCoupling * uDt * (lapMu - advDiv);
  float hi = floor(nextPhi * 1024.0 + 0.5) / 1024.0;
  float lo = nextPhi - hi;
  gl_FragColor = vec4(hi, m, lo, 1.0);
}`;

const RENDER_FRAG = `precision highp float;
uniform sampler2D uPhiTex;
uniform sampler2D uMuTex;
uniform float uCanvas;
uniform float uGrid;

float sampleSmoothPhi(vec2 uv) {
  vec2 tex = uv * uGrid - 0.5;
  vec2 f = fract(tex);
  vec2 suv = (floor(tex) + f * f * (3.0 - 2.0 * f) + 0.5) / uGrid;
  vec3 s = texture2D(uPhiTex, fract(suv)).rgb;
  return s.r + s.b;
}

void main() {
  vec2 screenUv = gl_FragCoord.xy / uCanvas;
  vec2 uv = screenUv * 0.96 + 0.02;
  vec2 p = (screenUv - 0.5) * 2.0;

  float h = 1.0 / uGrid;
  vec2 ex = vec2(h, 0.0);
  vec2 ey = vec2(0.0, h);

  float phi = sampleSmoothPhi(uv);
  float mu = texture2D(uMuTex, fract(uv)).r;

  float pE = sampleSmoothPhi(uv + ex);
  float pW = sampleSmoothPhi(uv - ex);
  float pN = sampleSmoothPhi(uv + ey);
  float pS = sampleSmoothPhi(uv - ey);
  float pNE = sampleSmoothPhi(uv + ex + ey);
  float pNW = sampleSmoothPhi(uv - ex + ey);
  float pSE = sampleSmoothPhi(uv + ex - ey);
  float pSW = sampleSmoothPhi(uv - ex - ey);
  vec2 grad = vec2(
    (pE - pW) + 0.35 * (pNE - pNW + pSE - pSW),
    (pN - pS) + 0.35 * (pNE - pSE + pNW - pSW)
  );

  vec3 normal = normalize(vec3(-grad.x * 2.15, -grad.y * 2.15, 0.56));
  vec3 keyLight = normalize(vec3(0.55, 0.68, 0.48));
  vec3 fillLight = normalize(vec3(-0.62, -0.50, 0.60));
  vec3 halfVec = normalize(keyLight + vec3(0.0, 0.0, 1.0));

  float diffKey = max(0.0, dot(normal, keyLight));
  float diffFill = max(0.0, dot(normal, fillLight));
  float glazeSpec = pow(max(0.0, dot(normal, halfVec)), 44.0);
  float copperSheen = pow(max(0.0, dot(normal, halfVec)), 8.0);
  float fresnel = pow(1.0 - max(0.0, normal.z), 2.1);

  float ridgeMask = smoothstep(-0.18, 0.30, phi);
  float crownMask = smoothstep(0.54, 0.98, phi);
  float flankMask = 4.0 * ridgeMask * (1.0 - ridgeMask);
  float activeTip = clamp(abs(mu) * 2.4, 0.0, 1.0);

  vec3 deepSapphire = vec3(0.048, 0.082, 0.158);
  vec3 midSlate = vec3(0.102, 0.168, 0.278);
  float troughBathymetry = smoothstep(-1.02, -0.14, phi) * 0.78 + clamp(0.5 + mu * 1.1, 0.0, 1.0) * 0.22;
  vec3 troughBase = mix(deepSapphire, midSlate, troughBathymetry);

  vec3 darkCopper = vec3(0.62, 0.24, 0.11);
  vec3 burnishedCopper = vec3(0.88, 0.46, 0.22);
  vec3 warmGoldCopper = vec3(0.96, 0.66, 0.39);
  vec3 warmPorcelain = vec3(0.99, 0.93, 0.84);

  vec3 ridgeAlbedo = mix(darkCopper, burnishedCopper, smoothstep(-0.08, 0.42, phi));
  ridgeAlbedo = mix(ridgeAlbedo, warmGoldCopper, smoothstep(0.32, 0.78, phi));
  ridgeAlbedo = mix(ridgeAlbedo, warmPorcelain, crownMask * (0.76 - 0.30 * activeTip));
  ridgeAlbedo = mix(ridgeAlbedo, vec3(0.98, 0.48, 0.20), activeTip * (0.35 + 0.35 * flankMask));

  float gradMag = length(grad);
  float creviceAo = 1.0 - 0.52 * (1.0 - ridgeMask) * smoothstep(0.04, 0.90, gradMag);

  vec3 troughLit = troughBase * (0.64 + 0.60 * diffKey + 0.36 * diffFill) * creviceAo;
  troughLit += vec3(0.20, 0.34, 0.54) * fresnel * 0.28;
  troughLit += vec3(0.58, 0.72, 0.90) * glazeSpec * 0.22;

  vec3 ridgeLit = ridgeAlbedo * (0.28 + 0.88 * diffKey) + vec3(0.38, 0.22, 0.16) * ridgeAlbedo * diffFill * 0.45;
  ridgeLit += vec3(1.0, 0.56, 0.24) * copperSheen * (0.24 + 0.46 * flankMask);
  ridgeLit += vec3(1.0, 0.95, 0.85) * glazeSpec * (0.52 + 0.36 * crownMask);
  ridgeLit += vec3(0.96, 0.66, 0.40) * fresnel * 0.22;

  vec3 col = mix(troughLit, ridgeLit, ridgeMask);
  float rad = length(p);
  float galleryFrame = 0.42 + 0.60 * smoothstep(1.30, 0.50, rad);
  float keySweep = 0.94 + 0.10 * dot(p, vec2(0.55, 0.68));
  col = mix(vec3(0.032, 0.052, 0.098), col * keySweep, clamp(galleryFrame, 0.38, 1.04));
  col = col / (1.0 + col * 0.16);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

function runFullPass(shObj, uniforms) {
  shader(shObj);
  for (const name in uniforms) {
    shObj.setUniform(name, uniforms[name]);
  }
  noStroke();
  plane(CANVAS_SIZE, CANVAS_SIZE);
}

function setup() {
  createCanvas(CANVAS_SIZE, CANVAS_SIZE, WEBGL);
  pixelDensity(1);
  initShader = createFilterShader(INIT_FRAG);
  muShader = createFilterShader(MU_FRAG);
  stepShader = createFilterShader(STEP_FRAG);
  renderShader = createFilterShader(RENDER_FRAG);

  const fbOpts = {
    width: GRID_SIZE,
    height: GRID_SIZE,
    format: HALF_FLOAT,
    depth: false,
    textureFiltering: LINEAR,
    antialias: false,
  };
  phiBuffers = [createFramebuffer(fbOpts), createFramebuffer(fbOpts)];
  muBuffer = createFramebuffer(fbOpts);

  phiBuffers[0].begin();
  runFullPass(initShader, { uGrid: GRID_SIZE, uMean0: MEAN_ORDER });
  phiBuffers[0].end();

  muBuffer.begin();
  runFullPass(muShader, { uPhiTex: phiBuffers[0], uGrid: GRID_SIZE, uKappa: KAPPA });
  muBuffer.end();
}

function draw() {
  const coupling = globalThis.COUPLING ?? 1;
  if (frameCount > 1 && coupling !== 0) {
    const tSec = (frameCount - 1) / 60;
    for (let s = 0; s < SUBSTEPS; s++) {
      muBuffer.begin();
      runFullPass(muShader, {
        uPhiTex: phiBuffers[ping],
        uGrid: GRID_SIZE,
        uKappa: KAPPA,
      });
      muBuffer.end();

      const next = 1 - ping;
      phiBuffers[next].begin();
      runFullPass(stepShader, {
        uPhiTex: phiBuffers[ping],
        uMuTex: muBuffer,
        uGrid: GRID_SIZE,
        uDt: DT,
        uShear: SHEAR_AMP,
        uTime: tSec,
        uCoupling: coupling,
      });
      phiBuffers[next].end();
      ping = next;
    }
  }

  runFullPass(renderShader, {
    uPhiTex: phiBuffers[ping],
    uMuTex: muBuffer,
    uCanvas: CANVAS_SIZE,
    uGrid: GRID_SIZE,
  });
}
