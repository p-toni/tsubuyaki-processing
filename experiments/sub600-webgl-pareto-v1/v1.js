// Pareto Frontier P1 — Nacre (v1.js readable baseline): Barkley Belousov-Zhabotinsky Excitable Spiral-Wave PDE + Mother-of-Pearl Relief
const W = 400;
const G = 200;
const A = 0.75;
const B = 0.06;
const EPS = 0.025;
const DU = 1.0;
const DT = 0.025;
const SUB = 4;
const COUPLING = 1;

let fbA, fbB, sh;

const FRAG = `
precision highp float;
uniform sampler2D uTex;
uniform float uMode;
uniform float uCoupling;

void main() {
  float res = (uMode < 1.5) ? 200.0 : 400.0;
  vec2 uv = gl_FragCoord.xy / res;
  vec2 g = uv - 0.5;
  vec2 e = vec2(1.0 / 200.0, 0.0);

  if (uMode < 0.5) {
    // Mode 0: Asymmetric double broken-wavefront seed generating counter-rotating spiral pair
    float u0 = (abs(g.x) < 0.22 && g.y > 0.0 && g.y < 0.09) ? 1.0 : 0.0;
    float v0 = (abs(g.x) < 0.24 && g.y <= 0.0 && g.y > -0.10) ? 0.55 : 0.0;
    gl_FragColor = vec4(u0, v0, 0.0, 1.0);
    return;
  }

  vec3 s = texture2D(uTex, uv).rgb;
  vec2 cL = texture2D(uTex, clamp(uv - e, 0.002, 0.998)).rg;
  vec2 cR = texture2D(uTex, clamp(uv + e, 0.002, 0.998)).rg;
  vec2 cD = texture2D(uTex, clamp(uv - e.yx, 0.002, 0.998)).rg;
  vec2 cU = texture2D(uTex, clamp(uv + e.yx, 0.002, 0.998)).rg;

  if (uMode < 1.5) {
    // Mode 1: Barkley Belousov-Zhabotinsky excitable spiral-wave PDE
    float lapU = cL.x + cR.x + cD.x + cU.x - 4.0 * s.x;
    float reac = s.x * (1.0 - s.x) * (s.x - (s.y + 0.06) / 0.75) / 0.025;
    float nu = clamp(s.x + uCoupling * 0.025 * (lapU + reac), 0.0, 1.0);
    float nv = clamp(s.y + uCoupling * 0.025 * (s.x - s.y), 0.0, 1.0);
    gl_FragColor = vec4(nu, nv, mix(s.z, nu, 0.03 * uCoupling), 1.0);
    return;
  }

  // Mode 2: 3D Mother-of-Pearl iridescent specular relief shading
  float hL = cL.x * 0.7 + cL.y * 0.3;
  float hR = cR.x * 0.7 + cR.y * 0.3;
  float hD = cD.x * 0.7 + cD.y * 0.3;
  float hU = cU.x * 0.7 + cU.y * 0.3;
  vec3 n = normalize(vec3((hL - hR) * 4.5, (hD - hU) * 4.5, 0.32));
  vec3 lDir = normalize(vec3(0.55, 0.72, 0.42));
  float diff = max(dot(n, lDir), 0.0);
  float spec = pow(max(dot(n, normalize(lDir + vec3(0.0, 0.0, 1.0))), 0.0), 32.0);
  float fres = pow(1.0 - max(n.z, 0.0), 2.5);

  vec3 deepTeal = vec3(0.018, 0.068, 0.098);
  vec3 jadeMid  = vec3(0.085, 0.340, 0.380);
  vec3 bronze   = vec3(0.860, 0.470, 0.240);
  vec3 pearl    = vec3(0.990, 0.940, 0.850);

  vec3 base = mix(deepTeal, jadeMid, smoothstep(0.02, 0.55, s.y));
  base = mix(base, bronze, smoothstep(0.15, 0.75, s.x));
  base = mix(base, pearl, smoothstep(0.55, 0.98, s.x) * (0.4 + 0.6 * diff));
  vec3 col = base * (0.28 + 0.85 * diff) + vec3(0.32, 0.78, 0.76) * fres * 0.38 + pearl * spec * 0.68;
  col *= 1.0 - 0.32 * dot(g, g);
  gl_FragColor = vec4(col / (1.0 + col * 0.22), 1.0);
}
`;

function runPass(mode, tex) {
  shader(sh);
  sh.setUniform('uMode', mode);
  sh.setUniform('uCoupling', COUPLING);
  if (tex) sh.setUniform('uTex', tex);
  noStroke();
  plane(W, W);
}

function setup() {
  createCanvas(W, W, WEBGL);
  pixelDensity(1);
  sh = createFilterShader(FRAG);
  const cfg = { width: G, height: G, format: HALF_FLOAT, depth: false };
  fbA = createFramebuffer(cfg);
  fbB = createFramebuffer(cfg);
  fbA.begin();
  runPass(0, fbB);
  fbA.end();
}

function draw() {
  for (let i = 0; frameCount > 1 && COUPLING && i < SUB; i++) {
    fbB.begin();
    runPass(1, fbA);
    fbB.end();
    [fbA, fbB] = [fbB, fbA];
  }
  runPass(2, fbA);
}
