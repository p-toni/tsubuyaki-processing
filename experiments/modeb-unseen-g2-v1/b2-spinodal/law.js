// Brief B2 (b2-spinodal) — Conserved Cahn-Hilliard Spinodal Coarsening with Active Shear micro-law
const W = 400, G = 128, KAPPA = 0.9, DT = 0.032, SUB = 14, SHEAR = 0.44, MEAN0 = -0.08;
let fb, sh;

const FRAG = `precision highp float;
uniform sampler2D uA;
uniform float uM, uT, uC;
const float G = float(${G}), H = 1.0 / G, TAU = 6.2831853;

float P(vec2 u) { vec3 s = texture2D(uA, fract(u)).rgb; return s.r + s.b; }
float M(vec2 u) { return texture2D(uA, fract(u)).g; }
float PS(vec2 u) { vec2 t = u * G - 0.5, f = fract(t); return P((floor(t) + f * f * (3.0 - 2.0 * f) + 0.5) * H); }

float L9(vec2 u, bool isMu) {
  vec2 ex = vec2(H, 0.0), ey = vec2(0.0, H);
  float c = isMu ? M(u) : P(u);
  float cr = isMu ? (M(u-ex)+M(u+ex)+M(u-ey)+M(u+ey)) : (P(u-ex)+P(u+ex)+P(u-ey)+P(u+ey));
  float dg = isMu ? (M(u-ex-ey)+M(u+ex-ey)+M(u-ex+ey)+M(u+ex+ey)) : (P(u-ex-ey)+P(u+ex-ey)+P(u-ex+ey)+P(u+ex+ey));
  return (2.0 * cr + 0.5 * dg - 10.0 * c) / 3.0;
}

float psi(vec2 p) {
  return (float(${SHEAR}) / TAU) * (
    0.4 * cos(TAU * p.y + 0.34 * uT) + 0.36 * sin(TAU * p.x - 0.29 * uT) +
    0.34 * sin(TAU * (p.x - p.y) - 0.21 * uT) + 0.28 * cos(TAU * (p.x + p.y) + 0.17 * uT)
  );
}

void main() {
  if (uM < 0.5) {
    vec2 u = gl_FragCoord.xy / G;
    float v = float(${MEAN0});
    for (int i = 1; i <= 12; i++) {
      float f = float(i), r = 2.5 + f * 0.95, a = f * 2.3999632;
      v += (0.02 - f * 0.0007) * sin(TAU * (floor(cos(a) * r + 0.5) * u.x + floor(sin(a) * r + 0.5) * u.y) + f * 1.73);
    }
    float hi = floor(v * 1024.0 + 0.5) / 1024.0;
    gl_FragColor = vec4(hi, 0.0, v - hi, 1.0);
    return;
  }

  if (uM < 1.5) {
    vec2 u = gl_FragCoord.xy / G;
    vec3 s = texture2D(uA, fract(u)).rgb;
    float c = s.r + s.b;
    gl_FragColor = vec4(s.r, c * c * c - c - float(${KAPPA}) * L9(u, false), s.b, 1.0);
    return;
  }

  if (uM < 2.5) {
    vec2 u = gl_FragCoord.xy / G, ex = vec2(H, 0.0), ey = vec2(0.0, H), d = vec2(0.5 * H);
    float c = P(u), m = M(u);
    float pNE = psi(u + d), pSE = psi(u + vec2(d.x, -d.y)), pNW = psi(u + vec2(-d.x, d.y)), pSW = psi(u - d);
    float adv = ((pNE - pSE) * (c + P(u + ex)) - (pNW - pSW) * (c + P(u - ex))
               - (pNE - pNW) * (c + P(u + ey)) + (pSE - pSW) * (c + P(u - ey))) * 0.5 * G;
    float v = c + uC * float(${DT}) * (L9(u, true) - adv);
    float hi = floor(v * 1024.0 + 0.5) / 1024.0;
    gl_FragColor = vec4(hi, m, v - hi, 1.0);
    return;
  }

  vec2 sc = gl_FragCoord.xy / float(${W}), u = sc * 0.96 + 0.02, p = (sc - 0.5) * 2.0;
  vec2 ex = vec2(H, 0.0), ey = vec2(0.0, H);
  float phi = PS(u), mu = M(u);
  float pE = PS(u + ex), pW = PS(u - ex), pN = PS(u + ey), pS = PS(u - ey);
  float pNE = PS(u + ex + ey), pNW = PS(u - ex + ey), pSE = PS(u + ex - ey), pSW = PS(u - ex - ey);
  vec2 g = vec2((pE - pW) + 0.35 * (pNE - pNW + pSE - pSW), (pN - pS) + 0.35 * (pNE - pSE + pNW - pSW));
  vec3 N = normalize(vec3(-g * 2.15, 0.56)), L1 = normalize(vec3(0.55, 0.68, 0.48)), L2 = normalize(vec3(-0.62, -0.5, 0.6));
  vec3 H1 = normalize(L1 + vec3(0.0, 0.0, 1.0));
  float d1 = max(0.0, dot(N, L1)), d2 = max(0.0, dot(N, L2)), nh = max(0.0, dot(N, H1));
  float sp = pow(nh, 44.0), shn = pow(nh, 8.0), rim = pow(1.0 - max(0.0, N.z), 2.1);

  float rm = smoothstep(-0.18, 0.3, phi), cr = smoothstep(0.54, 0.98, phi), fl = 4.0 * rm * (1.0 - rm), tip = clamp(abs(mu) * 2.4, 0.0, 1.0);
  vec3 tr = mix(vec3(0.048, 0.082, 0.158), vec3(0.102, 0.168, 0.278), smoothstep(-1.02, -0.14, phi) * 0.78 + clamp(0.5 + mu * 1.1, 0.0, 1.0) * 0.22);
  vec3 rg = mix(mix(vec3(0.62, 0.24, 0.11), vec3(0.88, 0.46, 0.22), smoothstep(-0.08, 0.42, phi)), vec3(0.96, 0.66, 0.39), smoothstep(0.32, 0.78, phi));
  rg = mix(mix(rg, vec3(0.99, 0.93, 0.84), cr * (0.76 - 0.3 * tip)), vec3(0.98, 0.48, 0.2), tip * (0.35 + 0.35 * fl));

  float ao = 1.0 - 0.52 * (1.0 - rm) * smoothstep(0.04, 0.9, length(g));
  vec3 tLit = tr * (0.64 + 0.6 * d1 + 0.36 * d2) * ao + vec3(0.2, 0.34, 0.54) * rim * 0.28 + vec3(0.58, 0.72, 0.9) * sp * 0.22;
  vec3 rLit = rg * (0.28 + 0.88 * d1 + vec3(0.38, 0.22, 0.16) * d2 * 0.45)
            + vec3(1.0, 0.56, 0.24) * shn * (0.24 + 0.46 * fl)
            + vec3(1.0, 0.95, 0.85) * sp * (0.52 + 0.36 * cr) + vec3(0.96, 0.66, 0.4) * rim * 0.22;

  float fr = clamp(0.42 + 0.6 * smoothstep(1.3, 0.5, length(p)), 0.38, 1.04);
  vec3 col = mix(vec3(0.032, 0.052, 0.098), mix(tLit, rLit, rm) * (0.94 + 0.1 * dot(p, vec2(0.55, 0.68))), fr);
  gl_FragColor = vec4(clamp(col / (1.0 + col * 0.16), 0.0, 1.0), 1.0);
}`;

const pass = (m, src, t = 0, c = 1) => {
  shader(sh);
  sh.setUniform('uM', m);
  sh.setUniform('uT', t);
  sh.setUniform('uC', c);
  if (src) sh.setUniform('uA', src);
  noStroke();
  plane(W, W);
};

function setup() {
  createCanvas(W, W, WEBGL);
  pixelDensity(1);
  sh = createFilterShader(FRAG);
  const o = { width: G, height: G, format: HALF_FLOAT, depth: false, textureFiltering: LINEAR, antialias: false };
  fb = [createFramebuffer(o), createFramebuffer(o)];
  fb[0].begin(); pass(0); fb[0].end();
}

function draw() {
  const c = globalThis.COUPLING ?? 1;
  if (frameCount > 1 && c) {
    const t = (frameCount - 1) / 60;
    for (let s = 0; s < SUB; s++) {
      fb[1].begin(); pass(1, fb[0], t, c); fb[1].end();
      fb[0].begin(); pass(2, fb[1], t, c); fb[0].end();
    }
  }
  pass(3, fb[0]);
}
