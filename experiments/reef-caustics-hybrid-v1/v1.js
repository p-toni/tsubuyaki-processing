// Ladder C World C2 — Atoll (v1.js): FormalGen Hybrid of Anisotropic Coral Morphogenesis + 2D Shallow-Water Wave Caustics
const W = 400, GW = 160;
const DU = 0.96, DV = 0.48, F0 = 0.036, K0 = 0.060, DT = 0.22, SUB = 8;
const C2 = 0.36, GAMMA = 0.012, BETA_F = 0.062, DRAG = 0.045, RESTORE = 0.0022;
const COUPLING = 1, REEF_WAVE = 1;

let rdA, rdB, wvA, wvB, sh;

const FRAG = `
precision highp float;
uniform sampler2D uRD, uWV;
uniform float uMode, uT, uC, uRW;
uniform vec2 uPx;

vec3 lap9(sampler2D tex, vec2 uv, vec2 px) {
  vec3 c = texture2D(tex, uv).rgb;
  vec3 s = 0.2 * (
    texture2D(tex, clamp(uv + vec2(px.x, 0.0), 0.002, 0.998)).rgb +
    texture2D(tex, clamp(uv - vec2(px.x, 0.0), 0.002, 0.998)).rgb +
    texture2D(tex, clamp(uv + vec2(0.0, px.y), 0.002, 0.998)).rgb +
    texture2D(tex, clamp(uv - vec2(0.0, px.y), 0.002, 0.998)).rgb
  ) + 0.05 * (
    texture2D(tex, clamp(uv + px, 0.002, 0.998)).rgb +
    texture2D(tex, clamp(uv - px, 0.002, 0.998)).rgb +
    texture2D(tex, clamp(uv + vec2(px.x, -px.y), 0.002, 0.998)).rgb +
    texture2D(tex, clamp(uv + vec2(-px.x, px.y), 0.002, 0.998)).rgb
  );
  return s - c;
}

void main() {
  if (uMode < 0.5) {
    // Mode 0: Init RD coral seeds
    vec2 uv = gl_FragCoord.xy * uPx;
    vec2 g = uv - 0.5;
    float s = max(max(1.0 - length(g - vec2(-0.18, -0.10)) / 0.042,
                      1.0 - length(g - vec2( 0.22, -0.05)) / 0.042),
                      1.0 - length(g - vec2(-0.02,  0.20)) / 0.042);
    s = clamp(s, 0.0, 1.0);
    float u = 1.0 - 0.5 * s;
    float v = s > 0.0 ? 0.25 + 0.35 * s : 0.0;
    gl_FragColor = vec4(u, v, v * 0.2, 1.0);
    return;
  }

  if (uMode < 1.5) {
    // Mode 1: Step RD coral PDE (modulated by live wave slope from uWV)
    vec2 uv = gl_FragCoord.xy * uPx;
    vec3 st = texture2D(uRD, uv).rgb;
    vec3 lp = lap9(uRD, uv, uPx);
    float slope = texture2D(uWV, uv).b;
    float fEff = ${F0} + uRW * ${BETA_F} * min(slope * 4.0, 0.25);
    float uvv = st.r * st.g * st.g;
    float nu = clamp(st.r + uC * ${DT} * (${DU} * lp.r - uvv + fEff * (1.0 - st.r)), 0.0, 1.0);
    float nv = clamp(st.g + uC * ${DT} * (${DV} * lp.g + uvv - (fEff + ${K0}) * st.g), 0.0, 1.0);
    float age = clamp(st.b + uC * 0.00055 * smoothstep(0.18, 0.45, nv), 0.0, 1.0);
    gl_FragColor = vec4(nu, nv, age, 1.0);
    return;
  }

  if (uMode < 2.5) {
    // Mode 2: Step 2D Shallow-Water Wave PDE (refracted & damped by living coral reef uRD)
    vec2 uv = gl_FragCoord.xy * uPx;
    vec3 w = texture2D(uWV, uv).rgb;
    float c = w.r, p = w.g;
    float lap = lap9(uWV, uv, uPx).r;
    float vCoral = texture2D(uRD, uv).g;
    float reef = smoothstep(0.15, 0.55, vCoral);
    float c2eff = ${C2} * (1.0 - uRW * 0.62 * reef);
    float gEff = ${GAMMA} + uRW * ${DRAG} * reef;

    vec2 g = uv - 0.5;
    float ramp = min(1.0, uT / 2.2);
    float src = 0.0;
    src += 0.055 * ramp * sin(uT * 9.5 + 0.0) * exp(-dot(g - vec2(-0.36, -0.34), g - vec2(-0.36, -0.34)) / 0.0014);
    src += 0.055 * ramp * sin(uT * 9.5 + 2.1) * exp(-dot(g - vec2( 0.36, -0.28), g - vec2( 0.36, -0.28)) / 0.0014);
    src += 0.055 * ramp * sin(uT * 9.5 + 4.2) * exp(-dot(g - vec2( 0.05,  0.38), g - vec2( 0.05,  0.38)) / 0.0014);
    float hn = (2.0 - gEff) * c - (1.0 - gEff) * p + c2eff * lap - ${RESTORE} * c + uC * src;

    float hx = texture2D(uWV, clamp(uv + vec2(uPx.x, 0.0), 0.002, 0.998)).r - texture2D(uWV, clamp(uv - vec2(uPx.x, 0.0), 0.002, 0.998)).r;
    float hy = texture2D(uWV, clamp(uv + vec2(0.0, uPx.y), 0.002, 0.998)).r - texture2D(uWV, clamp(uv - vec2(0.0, uPx.y), 0.002, 0.998)).r;
    float sl = length(vec2(hx, hy)) * 0.5;
    gl_FragColor = vec4(clamp(hn, -2.5, 2.5), c, sl, 1.0);
    return;
  }

  // Mode 3: Sunlit Shallow Coral Reef Lagoon + Live Refracted Snell Optical Caustics
  vec2 uv = gl_FragCoord.xy / 400.0;
  vec2 pxR = vec2(1.0 / 400.0);
  vec2 pxW = vec2(1.0 / 160.0);

  vec3 rd = texture2D(uRD, uv).rgb;
  float v = rd.g, age = rd.b;

  // Wave surface normal & Snell refraction optical caustic convergence
  float hL = texture2D(uWV, uv - vec2(pxW.x, 0.0)).r;
  float hR = texture2D(uWV, uv + vec2(pxW.x, 0.0)).r;
  float hD = texture2D(uWV, uv - vec2(0.0, pxW.y)).r;
  float hU = texture2D(uWV, uv + vec2(0.0, pxW.y)).r;
  float hC = texture2D(uWV, uv).r;
  vec2 wGrad = vec2(hR - hL, hU - hD);
  float wLap = (hL + hR + hD + hU) - 4.0 * hC;

  // Chromatically dispersed optical caustic webs refracted onto floor & shallow reef
  float caustR = pow(clamp(1.0 / (1.0 + 3.4 * wLap) - 0.84, 0.0, 1.6), 1.75);
  float caustG = pow(clamp(1.0 / (1.0 + 3.8 * wLap) - 0.84, 0.0, 1.6), 1.75);
  float caustB = pow(clamp(1.0 / (1.0 + 4.3 * wLap) - 0.84, 0.0, 1.6), 1.75);
  vec3 caust = vec3(caustR * 1.15, caustG * 0.98, caustB * 0.68);

  // Subtle Snell distortion of seabed lookup underneath capillary waves
  vec2 uvRef = clamp(uv + wGrad * 0.012, 0.002, 0.998);
  vec3 rdRef = texture2D(uRD, uvRef).rgb;
  float vRef = rdRef.g;

  // Coral 3D heightfield normal & soft underwater drop shadow
  float vL = texture2D(uRD, uvRef - vec2(pxR.x * 1.5, 0.0)).g;
  float vR = texture2D(uRD, uvRef + vec2(pxR.x * 1.5, 0.0)).g;
  float vD = texture2D(uRD, uvRef - vec2(0.0, pxR.y * 1.5)).g;
  float vU = texture2D(uRD, uvRef + vec2(0.0, pxR.y * 1.5)).g;
  vec3 nCoral = normalize(vec3((vL - vR) * 5.2, (vD - vU) * 5.2, 0.34));
  vec3 lDir = normalize(vec3(0.45, 0.65, 0.62));
  float diff = max(dot(nCoral, lDir), 0.0);
  float spec = pow(max(dot(nCoral, normalize(lDir + vec3(0.0, 0.0, 1.0))), 0.0), 30.0);
  float vShd = texture2D(uRD, clamp(uvRef + vec2(0.012, 0.015), 0.0, 1.0)).g;
  float dropShd = 1.0 - 0.48 * smoothstep(0.14, 0.42, vShd) * (1.0 - smoothstep(0.14, 0.36, vRef));

  // Deep prussian-teal lagoon floor + sunlit mineral coral stratification
  float rad = length(uv - 0.5);
  vec3 seabed = mix(vec3(0.032, 0.145, 0.185), vec3(0.012, 0.055, 0.088), smoothstep(0.05, 0.68, rad)) * dropShd;
  seabed += caust * vec3(0.62, 0.84, 0.78) * 0.68 * dropShd;

  vec3 cRim = vec3(0.76, 0.24, 0.18);
  vec3 cMid = vec3(0.92, 0.56, 0.30);
  vec3 cOld = vec3(0.95, 0.89, 0.76);
  vec3 coralAlb = mix(mix(cRim, cMid, smoothstep(0.16, 0.42, vRef)), cOld, smoothstep(0.15, 0.78, rdRef.b));
  vec3 coralCol = coralAlb * (0.32 + 0.82 * diff) + vec3(1.0, 0.92, 0.78) * spec * 0.42;
  coralCol += caust * vec3(1.0, 0.88, 0.60) * 0.52;

  float mask = smoothstep(0.14, 0.34, vRef);
  vec3 col = mix(seabed, coralCol, mask);

  // Glossy water-surface Fresnel glints from live capillary wave slopes
  vec3 nWat = normalize(vec3(-wGrad * 4.5, 1.0));
  float wSpec = pow(max(dot(nWat, normalize(lDir + vec3(0.0, 0.0, 1.0))), 0.0), 48.0);
  col += vec3(0.96, 0.94, 0.84) * wSpec * 0.34;

  col = col / (1.0 + col * 0.35);
  gl_FragColor = vec4(pow(max(col, 0.0), vec3(0.95)), 1.0);
}
`;

function setup() {
  createCanvas(W, W, WEBGL);
  pixelDensity(1);
  noStroke();
  rdA = createFramebuffer({ width: W, height: W, format: FLOAT, textureFiltering: LINEAR });
  rdB = createFramebuffer({ width: W, height: W, format: FLOAT, textureFiltering: LINEAR });
  wvA = createFramebuffer({ width: GW, height: GW, format: FLOAT, textureFiltering: LINEAR });
  wvB = createFramebuffer({ width: GW, height: GW, format: FLOAT, textureFiltering: LINEAR });
  sh = createFilterShader(FRAG);

  rdA.begin();
  sh.setUniform('uMode', 0);
  sh.setUniform('uPx', [1 / W, 1 / W]);
  filter(sh);
  rdA.end();

  wvA.begin(); clear(); wvA.end();
  wvB.begin(); clear(); wvB.end();
}

function draw() {
  // Step 2D shallow-water wave PDE (2 substeps/frame)
  for (let s = 0; s < 2; s++) {
    wvB.begin();
    sh.setUniform('uMode', 2);
    sh.setUniform('uRD', rdA);
    sh.setUniform('uWV', wvA);
    sh.setUniform('uPx', [1 / GW, 1 / GW]);
    sh.setUniform('uT', (frameCount + s * 0.5) / 60);
    sh.setUniform('uC', COUPLING);
    sh.setUniform('uRW', REEF_WAVE);
    filter(sh);
    wvB.end();
    [wvA, wvB] = [wvB, wvA];
  }

  // Step Gray-Scott coral reef morphogenesis (SUB substeps/frame)
  for (let s = 0; s < SUB; s++) {
    rdB.begin();
    sh.setUniform('uMode', 1);
    sh.setUniform('uRD', rdA);
    sh.setUniform('uWV', wvA);
    sh.setUniform('uPx', [1 / W, 1 / W]);
    sh.setUniform('uC', COUPLING);
    sh.setUniform('uRW', REEF_WAVE);
    filter(sh);
    rdB.end();
    [rdA, rdB] = [rdB, rdA];
  }

  // Composite sunlit shallow lagoon + coral + refracted caustics
  sh.setUniform('uMode', 3);
  sh.setUniform('uRD', rdA);
  sh.setUniform('uWV', wvA);
  filter(sh);
}
