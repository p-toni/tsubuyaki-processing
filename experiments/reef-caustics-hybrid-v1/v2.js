// Ladder C World C2 — Atoll (v2.js): FormalGen Hybrid of Anisotropic Coral Morphogenesis + Sunlit Shallow-Water Caustics
const W = 400, G = 180;
const DU = 0.96, DV = 0.48, F0 = 0.0365, K0 = 0.060, DT = 1.0, SUB = 9;
const C2 = 0.36, GAMMA = 0.015, BETA_F = 0.028, DRAG = 0.048, RESTORE = 0.0025;
const COUPLING = 1, REEF_WAVE = 1;
let rdA, rdB, wvA, wvB, sh;

const FRAG = `precision highp float;
uniform sampler2D uRD, uWV;
uniform float uM, uT, uC, uRW;
uniform vec2 uP;

vec3 lp9(sampler2D tx, vec2 uv, vec2 p) {
  vec2 a = vec2(p.x, 0.0), b = vec2(0.0, p.y);
  return 0.2 * (texture2D(tx, clamp(uv + a, 0.004, 0.996)).rgb + texture2D(tx, clamp(uv - a, 0.004, 0.996)).rgb
              + texture2D(tx, clamp(uv + b, 0.004, 0.996)).rgb + texture2D(tx, clamp(uv - b, 0.004, 0.996)).rgb)
       + 0.05 * (texture2D(tx, clamp(uv + p, 0.004, 0.996)).rgb + texture2D(tx, clamp(uv - p, 0.004, 0.996)).rgb
               + texture2D(tx, clamp(uv + a - b, 0.004, 0.996)).rgb + texture2D(tx, clamp(uv - a + b, 0.004, 0.996)).rgb)
       - texture2D(tx, uv).rgb;
}

void main() {
  vec2 uv = gl_FragCoord.xy * uP, g = uv - 0.5;
  if (uM < 0.5) {
    float v = max(max(smoothstep(0.055, 0.02, length(g - vec2(-0.14, -0.09))),
                      smoothstep(0.055, 0.02, length(g - vec2( 0.16, -0.04)))),
                      smoothstep(0.055, 0.02, length(g - vec2(-0.02,  0.15)))) * 0.36;
    gl_FragColor = vec4(clamp(1.0 - 1.4 * v, 0.45, 1.0), v, v * 0.2, 1.0);
    return;
  }
  if (uM < 1.5) {
    vec3 st = texture2D(uRD, uv).rgb, lp = lp9(uRD, uv, uP);
    float fe = 0.0365 + uRW * 0.028 * min(texture2D(uWV, uv).b * 4.0, 0.25) - 0.01 * dot(g, g);
    float ke = 0.06 + 0.0014 * sin(g.x * 6.2) * cos(g.y * 6.2), uvv = st.r * st.g * st.g;
    float nu = clamp(st.r + uC * (0.96 * lp.r - uvv + fe * (1.0 - st.r)), 0.0, 1.0);
    float nv = clamp(st.g + uC * (0.48 * lp.g + uvv - (fe + ke) * st.g), 0.0, 1.0);
    gl_FragColor = vec4(nu, nv, mix(st.b, nv, 0.0018 * uC), 1.0);
    return;
  }
  if (uM < 2.5) {
    vec3 w = texture2D(uWV, uv).rgb;
    float c = w.r, lp = lp9(uWV, uv, uP).r, rf = smoothstep(0.08, 0.32, texture2D(uRD, uv).g);
    float c2 = 0.36 * (1.0 - uRW * 0.62 * rf), gm = 0.015 + uRW * 0.048 * rf;
    float rmp = min(1.0, uT / 2.2), src = 0.03 * rmp * (
      sin(uT * 4.2) * exp(-dot(g - vec2(-0.36, -0.34), g - vec2(-0.36, -0.34)) / 0.0048) +
      sin(uT * 4.2 + 2.1) * exp(-dot(g - vec2( 0.36, -0.28), g - vec2( 0.36, -0.28)) / 0.0048) +
      sin(uT * 4.2 + 4.2) * exp(-dot(g - vec2( 0.04,  0.38), g - vec2( 0.04,  0.38)) / 0.0048));
    float hn = (2.0 - gm) * c - (1.0 - gm) * w.g + c2 * lp - 0.0025 * c + uC * src;
    float hx = texture2D(uWV, clamp(uv + vec2(uP.x, 0.0), 0.004, 0.996)).r - texture2D(uWV, clamp(uv - vec2(uP.x, 0.0), 0.004, 0.996)).r;
    float hy = texture2D(uWV, clamp(uv + vec2(0.0, uP.y), 0.004, 0.996)).r - texture2D(uWV, clamp(uv - vec2(0.0, uP.y), 0.004, 0.996)).r;
    gl_FragColor = vec4(clamp(hn, -1.6, 1.6), c, length(vec2(hx, hy)) * 0.5, 1.0);
    return;
  }

  vec2 pw = vec2(2.0 / 180.0), pr = vec2(1.0 / 180.0);
  float hL = texture2D(uWV, uv - vec2(pw.x, 0.0)).r, hR = texture2D(uWV, uv + vec2(pw.x, 0.0)).r;
  float hD = texture2D(uWV, uv - vec2(0.0, pw.y)).r, hU = texture2D(uWV, uv + vec2(0.0, pw.y)).r;
  vec2 wg = vec2(hR - hL, hU - hD);
  float wl = hL + hR + hD + hU - 4.0 * texture2D(uWV, uv).r;

  vec3 cst = max(exp(-wl * vec3(4.2, 4.8, 5.4)) - 1.04, 0.0) * vec3(1.15, 0.96, 0.65);
  vec2 ur = clamp(uv + wg * 0.012, 0.004, 0.996);
  vec3 rr = texture2D(uRD, ur).rgb;
  float v = rr.g, vL = texture2D(uRD, ur - vec2(pr.x, 0.0)).g, vR = texture2D(uRD, ur + vec2(pr.x, 0.0)).g;
  float vD = texture2D(uRD, ur - vec2(0.0, pr.y)).g, vU = texture2D(uRD, ur + vec2(0.0, pr.y)).g;

  vec3 nC = normalize(vec3((vL - vR) * 10.5, (vD - vU) * 10.5, 0.28)), lD = normalize(vec3(0.5, 0.7, 0.52));
  float df = max(dot(nC, lD), 0.0), sp = pow(max(dot(nC, normalize(lD + vec3(0.0, 0.0, 1.0))), 0.0), 26.0);
  float bd = smoothstep(0.05, 0.22, v), cr = smoothstep(0.06, 0.26, rr.b), fr = clamp((v - rr.b) * 4.2, 0.0, 1.0);
  float shd = 1.0 - 0.45 * smoothstep(0.08, 0.24, texture2D(uRD, clamp(ur + vec2(0.012, 0.014), 0.0, 1.0)).g) * (1.0 - bd);

  vec3 bed = mix(vec3(0.025, 0.135, 0.175), vec3(0.01, 0.042, 0.068), smoothstep(0.05, 0.72, length(g))) * shd + cst * vec3(0.55, 0.85, 0.82) * 0.72 * shd;
  vec3 alb = mix(mix(vec3(0.1, 0.58, 0.54), vec3(0.84, 0.52, 0.24), cr * 0.76), vec3(0.98, 0.46, 0.26), fr * 0.9);
  alb = mix(alb, vec3(1.0, 0.94, 0.8), smoothstep(0.42, 1.0, fr) * 0.75);
  vec3 cor = alb * (0.24 + 0.86 * df) + vec3(1.0, 0.94, 0.82) * sp * 0.44 + cst * vec3(1.0, 0.88, 0.58) * 0.55;
  vec3 col = mix(bed, cor, bd) + vec3(0.96, 0.94, 0.84) * pow(max(dot(normalize(vec3(-wg * 5.0, 1.0)), normalize(lD + vec3(0.0, 0.0, 1.0))), 0.0), 42.0) * 0.34;
  gl_FragColor = vec4(pow(max(col / (1.0 + col * 0.3), 0.0), vec3(0.95)), 1.0);
}`;

const pass = (m, px, t) => {
  shader(sh); sh.setUniform('uM', m); sh.setUniform('uRD', m ? rdA : rdB); sh.setUniform('uWV', wvA);
  sh.setUniform('uP', [px, px]); sh.setUniform('uT', t); sh.setUniform('uC', COUPLING); sh.setUniform('uRW', REEF_WAVE);
  noStroke(); plane(W, W);
};

function setup() {
  createCanvas(W, W, WEBGL); pixelDensity(1); sh = createFilterShader(FRAG);
  const o = { width: G, height: G, format: HALF_FLOAT, depth: false };
  [rdA, rdB, wvA, wvB] = [0, 1, 2, 3].map(() => createFramebuffer(o));
  rdA.begin(); pass(0, 1 / G, 0); rdA.end();
  wvA.begin(); clear(); wvA.end(); wvB.begin(); clear(); wvB.end();
}

function draw() {
  for (let s = 0; frameCount > 1 && s < 2; s++) {
    wvB.begin(); pass(2, 1 / G, (frameCount + s * 0.5) / 60); wvB.end();
    [wvA, wvB] = [wvB, wvA];
  }
  for (let s = 0; frameCount > 1 && COUPLING && s < SUB; s++) {
    rdB.begin(); pass(1, 1 / G, frameCount / 60); rdB.end();
    [rdA, rdB] = [rdB, rdA];
  }
  pass(3, 1 / W, frameCount / 60);
}
