// Readable baseline (v1.js) for Ladder D Milestone D1: Unimorph
// One immutable 2-component universal complex/coupled field PDE driven by an 8-float (32 B) genome G:
//   G = [Du, Dv, Dx, mu, om, al, be, ga]
// Zero equation-switching branches across Quantum BEC, CGLE Spiral Turbulence,
// Turing Coral Morphogenesis, and Dispersive Optical Wave Caustics.

const CANVAS_SIZE = 400;
const GRID_SIZE = 200;
const DT = 0.025;
const SUBSTEPS = 3;
const COUPLING = typeof globalThis.COUPLING === 'number' ? globalThis.COUPLING : 1;
const GENOME = Array.isArray(globalThis.G) ? globalThis.G : [0.0, 0.0, 0.85, 0.0, 0.0, 0.0, 1.55, 0.0];

let fbos = [];
let ping = 1;
let fieldShader = null;

const VERT_AND_FRAG_UNIFIED = `
precision highp float;
uniform sampler2D uField;
uniform float uMode;
uniform vec4 uG0; // Du, Dv, Dx, mu
uniform vec4 uG1; // om, al, be, ga

vec3 sampleState(vec2 uv) {
  return texture2D(uField, uv).rgb;
}

vec2 laplacian9(vec2 uv, vec2 texel) {
  vec2 c = sampleState(uv).rg;
  vec2 orth = sampleState(uv + vec2(texel.x, 0.0)).rg
            + sampleState(uv - vec2(texel.x, 0.0)).rg
            + sampleState(uv + vec2(0.0, texel.y)).rg
            + sampleState(uv - vec2(0.0, texel.y)).rg;
  vec2 diag = sampleState(uv + texel).rg
            + sampleState(uv - texel).rg
            + sampleState(uv + vec2(texel.x, -texel.y)).rg
            + sampleState(uv + vec2(-texel.x, texel.y)).rg;
  return 0.8 * orth + 0.2 * diag - 4.0 * c;
}

float heightVal(vec2 uv) {
  vec2 q = sampleState(uv).rg;
  float rho = sqrt(dot(q, q) + 0.001);
  return 0.55 * q.x + 0.45 * rho;
}

void main() {
  float res = (uMode < 2.5) ? 200.0 : 400.0;
  vec2 uv = gl_FragCoord.xy / res;
  vec2 g = uv - 0.5;
  float r2 = dot(g, g);
  vec2 texel = vec2(1.0 / 200.0);

  if (uMode < 0.5) {
    // Universal broken-symmetry twin-wavepacket initial seed (identical across all 4 universes)
    vec2 a = g + vec2(0.11, 0.06);
    vec2 b = g - vec2(0.10, 0.08);
    float envA = exp(-dot(a, a) * 75.0);
    float envB = exp(-dot(b, b) * 90.0);
    float u0 = envA * cos(a.x * 22.0 + a.y * 9.0) - envB * cos(b.x * 18.0 - b.y * 14.0);
    float v0 = envA * sin(a.x * 22.0 + a.y * 9.0) + envB * sin(b.x * 18.0 - b.y * 14.0);
    float e0 = clamp(u0 * u0 + v0 * v0, 0.0, 2.0);
    gl_FragColor = vec4(u0, v0, e0, 1.0);
    return;
  }

  vec3 st = sampleState(uv);
  float u = st.x;
  float v = st.y;
  float mem = st.z;
  vec2 lap = laplacian9(uv, texel);
  float trap = max(0.0, (r2 - 0.15) * 40.0);

  if (uMode < 1.5) {
    // Symplectic Split-Step Pass 1: update u
    float amp2 = u * u + v * v;
    float du = uG0.x * lap.x - uG0.z * lap.y + uG0.w * u - uG1.x * v - uG1.y * u * amp2 - trap * uG0.x * u;
    float uNext = clamp(u + 0.025 * du, -2.5, 2.5);
    gl_FragColor = vec4(uNext, v, mem, 1.0);
    return;
  }

  if (uMode < 2.5) {
    // Symplectic Split-Step Pass 2: update v + exact unitary phase rotation
    float amp2 = u * u + v * v;
    float dv = uG0.z * lap.x + uG0.y * lap.y + uG1.x * u + uG1.w * v - uG1.y * v * amp2 - trap * uG0.y * v;
    float v1 = clamp(v + 0.025 * dv, -2.5, 2.5);
    float theta = 0.025 * (uG1.z * (u * u + v1 * v1) + trap * uG0.z);
    float cs = cos(theta);
    float sn = sin(theta);
    float uRot = cs * u + sn * v1;
    float vRot = -sn * u + cs * v1;
    float memNext = mix(mem, clamp(uRot * uRot + vRot * vRot, 0.0, 2.0), 0.04);
    gl_FragColor = vec4(uRot, vRot, memNext, 1.0);
    return;
  }

  // Unified 3D Porcelain-Mineral & Snell Optical Caustics Display (zero per-world branches)
  float hC = heightVal(uv);
  float hL = heightVal(uv - vec2(texel.x, 0.0));
  float hR = heightVal(uv + vec2(texel.x, 0.0));
  float hD = heightVal(uv - vec2(0.0, texel.y));
  float hU = heightVal(uv + vec2(0.0, texel.y));
  float lapH = (hL + hR + hD + hU - 4.0 * hC) * 14.0;

  vec3 N = normalize(vec3(hL - hR, hD - hU, 0.26));
  vec3 L = normalize(vec3(0.48, 0.68, 0.55));
  float diff = max(dot(N, L), 0.0);
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(N, H), 0.0), 18.0);
  float fres = pow(1.0 - max(N.z, 0.0), 2.5);

  float rho = sqrt(u * u + v * v + 0.0004);
  float warmMask = clamp(u * 1.15 + 0.22 * rho, 0.0, 1.0);
  float coolMask = clamp(-u * 1.1 + abs(v) * 0.72, 0.0, 1.0);

  vec3 ivory = vec3(0.95, 0.93, 0.88);
  vec3 prussian = vec3(0.08, 0.28, 0.40);
  vec3 terracotta = vec3(0.83, 0.36, 0.21);
  vec3 gold = vec3(0.98, 0.84, 0.58);

  vec3 albedo = mix(ivory, prussian, clamp(coolMask * 0.88 + mem * 0.14, 0.0, 0.92));
  albedo = mix(albedo, terracotta, warmMask * 0.86);
  albedo = mix(albedo, gold, clamp((rho - 0.55) * 0.55, 0.0, 0.42));

  vec3 caust = max(exp(-lapH * vec3(2.8, 3.4, 4.2)) - 1.08, 0.0) * 0.38;
  vec3 lit = albedo * (0.76 + 0.37 * diff) + gold * spec * 0.36 + vec3(0.68, 0.86, 0.90) * fres * 0.20 + caust;

  float basin = smoothstep(0.220, 0.198, r2);
  float rimShadow = exp(-pow((sqrt(r2) - 0.452) * 55.0, 2.0)) * 0.09;
  vec3 surround = vec3(0.88, 0.86, 0.81) - rimShadow;
  vec3 finalCol = mix(surround, lit, basin);
  gl_FragColor = vec4(finalCol / (1.0 + finalCol * 0.08), 1.0);
}
`;

function renderPass(mode) {
  const isFbo = mode < 2.5;
  if (isFbo) {
    ping = 1 - ping;
    fbos[ping].begin();
  }
  shader(fieldShader);
  fieldShader.setUniform('uMode', mode);
  fieldShader.setUniform('uField', fbos[isFbo ? 1 - ping : ping]);
  fieldShader.setUniform('uG0', [GENOME[0], GENOME[1], GENOME[2], GENOME[3]]);
  fieldShader.setUniform('uG1', [GENOME[4], GENOME[5], GENOME[6], GENOME[7]]);
  plane(CANVAS_SIZE, CANVAS_SIZE);
  if (isFbo) {
    fbos[ping].end();
  }
}

function setup() {
  createCanvas(CANVAS_SIZE, CANVAS_SIZE, WEBGL);
  noStroke();
  fieldShader = createFilterShader(VERT_AND_FRAG_UNIFIED);
  fbos = [0, 1].map(() => createFramebuffer({ width: GRID_SIZE, height: GRID_SIZE, format: HALF_FLOAT }));
  renderPass(0);
}

function draw() {
  if (frameCount > 1 && COUPLING) {
    for (let s = 0; s < SUBSTEPS; s++) {
      renderPass(1);
      renderPass(2);
    }
  }
  renderPass(3);
}
