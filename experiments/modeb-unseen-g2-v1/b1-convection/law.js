// B1 — Boussinesq Thermal-Buoyancy Convection Plumes (law.js unified single-kernel micro-law)
const W = 400, G = 144, R_VESSEL = 0.445, DT = 0.92, BUOY = 0.165, NU = 0.025, KAPPA = 0.012, DRAG = 0.011, COOL_BG = 0.001, HEAT_RATE = 0.21, COOL_RATE = 0.15, JACOBI = 22;
const COUPLING = globalThis.COUPLING ?? 1;
let fb, ping = 0, sh;

const FRAG = `precision highp float;
uniform sampler2D uS;
uniform float uM;
vec3 T(vec2 u) { return texture2D(uS, clamp(u, 0.004, 0.996)).rgb; }
float H(vec3 s) { return 0.72 * s.r + 0.30 * abs(s.r) + 0.26 * abs(s.g) + 0.012 * s.b; }
vec2 V(vec2 u) {
  vec2 e = vec2(1.0 / ${G}.0, 0.0);
  vec2 v = 0.5 * vec2(T(u + e.yx).b - T(u - e.yx).b, T(u - e).b - T(u + e).b);
  return v * min(1.0, 2.6 / max(length(v), 1e-4));
}
void main() {
  vec2 uv = gl_FragCoord.xy / (uM < 2.5 ? ${G}.0 : ${W}.0), g = uv - 0.5;
  float r = length(g), R = ${R_VESSEL};
  vec2 e = vec2((uM > 2.5 ? 1.5 : 1.0) / ${G}.0, 0.0);
  float bA = smoothstep(-0.23, -0.37, g.y), tA = smoothstep(0.24, 0.38, g.y);
  float hP = clamp(0.65 + 0.28 * cos(15.0 * g.x + 0.5) + 0.17 * sin(23.0 * g.x - 0.8), 0.25, 1.05);
  float cP = -clamp(0.58 + 0.22 * cos(13.0 * g.x - 0.7) + 0.14 * sin(19.0 * g.x + 0.4), 0.20, 0.88);
  if (uM < 0.5) {
    float s0 = r < R ? clamp(smoothstep(R - 0.105, R - 0.012, r) * bA * hP * 0.92 + smoothstep(R - 0.085, R - 0.012, r) * tA * cP * 0.72, -1.0, 1.0) : 0.0;
    gl_FragColor = vec4(s0, 0.0, 0.0, 1.0);
    return;
  }
  vec3 c = T(uv), sL = T(uv - e), sR = T(uv + e), sD = T(uv - e.yx), sU = T(uv + e.yx);
  if (uM < 2.5) {
    if (r >= R) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
    if (uM > 1.5) { gl_FragColor = vec4(c.rg, 0.25 * (sL.b + sR.b + sD.b + sU.b + c.g), 1.0); return; }
    vec2 v0 = V(uv), vm = V(uv - (0.5 * ${DT} / ${G}.0) * v0);
    vec3 adv = T(uv - (${DT} / ${G}.0) * vm);
    vec2 lap = sL.rg + sR.rg + sD.rg + sU.rg - 4.0 * c.rg;
    float rim = smoothstep(R - 0.055, R - 0.005, r);
    float tN = adv.r + ${DT} * (${KAPPA} * lap.x - ${COOL_BG} * adv.r);
    tN += rim * (bA * ${HEAT_RATE} * (hP - tN) + tA * ${COOL_RATE} * (cP - tN));
    float wN = adv.g * (1.0 - ${DRAG} * ${DT}) + ${DT} * (${NU} * lap.y + ${BUOY} * 0.5 * (sR.r - sL.r));
    gl_FragColor = vec4(clamp(tN, -1.1, 1.1), clamp(wN, -4.0, 4.0), c.b, 1.0);
    return;
  }
  float es = smoothstep(R - 0.002, R - 0.028, r);
  vec2 gT = vec2(sR.r - sL.r, sU.r - sD.r) * es, rf = g + gT * 0.06;
  float gM = length(gT), lapT = (sL.r + sR.r + sD.r + sU.r - 4.0 * c.r) * es;
  float caus = smoothstep(0.04, 0.40, gM * 1.65 + max(0.0, -lapT) * 2.5);
  vec3 N = normalize(vec3((H(sL) - H(sR)) * 3.2 * es, (H(sD) - H(sU)) * 3.2 * es, 0.40));
  vec3 L = normalize(vec3(-0.42, 0.65, 0.62)), L2 = normalize(vec3(0.55, -0.45, 0.58));
  float df = max(0.0, dot(N, L)), sp = pow(max(0.0, dot(N, normalize(L + vec3(0.0, 0.0, 1.0)))), 28.0);
  float rl = pow(max(0.0, dot(N, L2)), 2.5), fr = pow(1.0 - max(N.z, 0.0), 2.3);
  vec3 ivG = vec3(1.0, 0.91, 0.68), ivC = vec3(0.90, 0.96, 0.91), amb = vec3(0.92, 0.48, 0.11), cel = vec3(0.38, 0.70, 0.61);
  vec3 obs = vec3(0.024, 0.031, 0.035) + vec3(0.017, 0.025, 0.026) * max(0.0, 1.0 - r * r * 3.8) + 0.015 * (0.5 + 0.5 * sin(rf.x * 26.0 + cos(rf.y * 22.0)) * cos(rf.y * 26.0)) * (0.4 + 0.6 * caus);
  float a = abs(c.r), sw = smoothstep(-0.12, 0.12, c.r), fe = smoothstep(0.03, 0.26, a + gM * 0.85);
  vec3 mid = mix(cel, amb, sw), hi = mix(ivC, ivG, sw), deep = mix(cel * 0.28, amb * vec3(0.45, 0.25, 0.22), sw);
  vec3 mat = mix(mix(deep, mid, smoothstep(0.07, 0.50, a)), hi, smoothstep(0.45, 0.92, a) * (0.45 + 0.55 * df));
  vec3 sub = mix(cel * 0.22, amb * vec3(0.38, 0.22, 0.15) * (1.0 - 0.35 * df), sw) * a * a;
  vec3 fl = mix(obs, mat * (0.35 + 0.83 * df) + sub + hi * rl * 0.21, smoothstep(0.045, 0.34, a));
  fl += hi * caus * 0.45 * fe + ivG * sp * (0.10 + 0.54 * fe) * es + mid * fr * 0.30 * fe;
  float inM = smoothstep(R + 0.004, R - 0.007, r), bez = exp(-pow((r - R) / 0.0062, 2.0));
  vec3 rN = vec3(g / max(r, 1e-4), 0.35);
  vec3 rG = ivG * (0.14 + 0.46 * pow(max(0.0, dot(rN, L)), 3.0)) * 0.88 + cel * 0.22 * max(0.0, dot(rN, L2));
  vec3 col = mix(vec3(0.024, 0.023, 0.022) * (1.0 - 0.25 * r), fl, inM) + rG * bez * 0.88 + hi * exp(-pow((r - (R - 0.008)) / 0.011, 2.0)) * inM * 0.08;
  gl_FragColor = vec4(col / (1.0 + col * 0.26), 1.0);
}`;

function run(m) {
  const off = m < 2.5;
  if (off) fb[ping = 1 - ping].begin();
  shader(sh); sh.setUniform('uM', m); sh.setUniform('uS', fb[off ? 1 - ping : ping]);
  noStroke(); plane(W, W);
  if (off) fb[ping].end();
}

function setup() {
  createCanvas(W, W, WEBGL); pixelDensity(1);
  sh = createFilterShader(FRAG);
  fb = [0, 1].map(() => createFramebuffer({ width: G, height: G, format: FLOAT, textureFiltering: LINEAR, depth: false }));
  run(0);
}

function draw() {
  if (frameCount > 1 && COUPLING) {
    run(1);
    for (let i = 0; i < JACOBI; i++) run(2);
  }
  run(3);
}
