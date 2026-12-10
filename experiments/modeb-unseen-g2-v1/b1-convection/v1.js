// B1 — Boussinesq Thermal-Buoyancy Convection Plumes (v1.js readable multi-pass baseline, Attempt 2)
// Genuine 2D incompressible Boussinesq vorticity-streamfunction fluid (T, omega, psi)
// with baroclinic torque (d(omega)/dt += BUOY * dT/dx), RK2 semi-Lagrangian advection,
// iterative Poisson streamfunction solver (lap(psi) = -omega, psi = 0 on vessel boundary),
// and optical Schlieren refraction + backlit 3D amber-obsidian / celadon-ivory mineral relief.

const W = 400;
const G = 144;
const R_VESSEL = 0.445;
const DT = 0.92;
const BUOY = 0.165;
const NU = 0.025;
const KAPPA = 0.012;
const DRAG = 0.011;
const COOL_BG = 0.0010;
const HEAT_RATE = 0.21;
const COOL_RATE = 0.15;
const JACOBI_ITERS = 22;
const COUPLING = globalThis.COUPLING ?? 1;

let fbStateA;
let fbStateB;
let shInit;
let shAdvect;
let shPoisson;
let shDisplay;

const INIT_FRAG = `
precision highp float;

float hearthProfile(float gx) {
  float profile = 0.65 + 0.28 * cos(15.0 * gx + 0.5) + 0.17 * sin(23.0 * gx - 0.8);
  return clamp(profile, 0.25, 1.05);
}

float coldProfile(float gx) {
  float profile = 0.58 + 0.22 * cos(13.0 * gx - 0.7) + 0.14 * sin(19.0 * gx + 0.4);
  return -clamp(profile, 0.20, 0.88);
}

void main() {
  vec2 uv = gl_FragCoord.xy / ${G}.0;
  vec2 g = uv - 0.5;
  float r = length(g);
  float temp = 0.0;
  if (r < ${R_VESSEL}) {
    float botRim = smoothstep(${R_VESSEL} - 0.105, ${R_VESSEL} - 0.012, r);
    float botArc = smoothstep(-0.23, -0.37, g.y);
    float topRim = smoothstep(${R_VESSEL} - 0.085, ${R_VESSEL} - 0.012, r);
    float topArc = smoothstep(0.24, 0.38, g.y);
    float hotSeed = botRim * botArc * hearthProfile(g.x) * 0.92;
    float coldSeed = topRim * topArc * (-coldProfile(g.x)) * 0.72;
    temp = clamp(hotSeed - coldSeed, -1.0, 1.0);
  }
  gl_FragColor = vec4(temp, 0.0, 0.0, 1.0);
}
`;

const ADVECT_FRAG = `
precision highp float;
uniform sampler2D uState;

vec3 sampleState(vec2 uv) {
  return texture2D(uState, clamp(uv, 0.004, 0.996)).rgb;
}

vec2 velocityAt(vec2 uv) {
  vec2 e = vec2(1.0 / ${G}.0, 0.0);
  float psiU = sampleState(uv + e.yx).b;
  float psiD = sampleState(uv - e.yx).b;
  float psiR = sampleState(uv + e).b;
  float psiL = sampleState(uv - e).b;
  vec2 vel = vec2(0.5 * (psiU - psiD), -0.5 * (psiR - psiL));
  float sp = length(vel);
  if (sp > 2.6) {
    vel *= 2.6 / sp;
  }
  return vel;
}

float hearthProfile(float gx) {
  return clamp(0.65 + 0.28 * cos(15.0 * gx + 0.5) + 0.17 * sin(23.0 * gx - 0.8), 0.25, 1.05);
}

float coldProfile(float gx) {
  return -clamp(0.58 + 0.22 * cos(13.0 * gx - 0.7) + 0.14 * sin(19.0 * gx + 0.4), 0.20, 0.88);
}

void main() {
  vec2 uv = gl_FragCoord.xy / ${G}.0;
  vec2 g = uv - 0.5;
  float r = length(g);
  if (r >= ${R_VESSEL}) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  vec2 e = vec2(1.0 / ${G}.0, 0.0);
  vec3 c = sampleState(uv);
  vec3 sL = sampleState(uv - e);
  vec3 sR = sampleState(uv + e);
  vec3 sD = sampleState(uv - e.yx);
  vec3 sU = sampleState(uv + e.yx);

  vec2 v0 = velocityAt(uv);
  vec2 uvMid = uv - (0.5 * ${DT} / ${G}.0) * v0;
  vec2 vm = velocityAt(uvMid);
  vec2 uvDep = uv - (${DT} / ${G}.0) * vm;
  vec3 adv = sampleState(uvDep);

  float lapT = sL.r + sR.r + sD.r + sU.r - 4.0 * c.r;
  float lapW = sL.g + sR.g + sD.g + sU.g - 4.0 * c.g;
  float dTdx = 0.5 * (sR.r - sL.r);

  float tNew = adv.r + ${DT} * (${KAPPA} * lapT - ${COOL_BG} * adv.r);
  float rimBand = smoothstep(${R_VESSEL} - 0.055, ${R_VESSEL} - 0.005, r);
  float heatMask = rimBand * smoothstep(-0.23, -0.37, g.y);
  float coolMask = rimBand * smoothstep(0.24, 0.38, g.y);
  tNew += heatMask * ${HEAT_RATE} * (hearthProfile(g.x) - tNew);
  tNew += coolMask * ${COOL_RATE} * (coldProfile(g.x) - tNew);
  tNew = clamp(tNew, -1.1, 1.1);

  float wNew = adv.g * (1.0 - ${DRAG} * ${DT}) + ${DT} * (${NU} * lapW + ${BUOY} * dTdx);
  wNew = clamp(wNew, -4.0, 4.0);

  gl_FragColor = vec4(tNew, wNew, c.b, 1.0);
}
`;

const POISSON_FRAG = `
precision highp float;
uniform sampler2D uState;

void main() {
  vec2 uv = gl_FragCoord.xy / ${G}.0;
  vec2 g = uv - 0.5;
  vec3 c = texture2D(uState, clamp(uv, 0.004, 0.996)).rgb;
  if (length(g) >= ${R_VESSEL}) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }
  vec2 e = vec2(1.0 / ${G}.0, 0.0);
  float pL = texture2D(uState, clamp(uv - e, 0.004, 0.996)).b;
  float pR = texture2D(uState, clamp(uv + e, 0.004, 0.996)).b;
  float pD = texture2D(uState, clamp(uv - e.yx, 0.004, 0.996)).b;
  float pU = texture2D(uState, clamp(uv + e.yx, 0.004, 0.996)).b;
  float psiNew = 0.25 * (pL + pR + pD + pU + c.g);
  gl_FragColor = vec4(c.r, c.g, psiNew, 1.0);
}
`;

const DISPLAY_FRAG = `
precision highp float;
uniform sampler2D uState;

vec3 sampleState(vec2 uv) {
  return texture2D(uState, clamp(uv, 0.004, 0.996)).rgb;
}

float reliefHeight(vec3 s) {
  return 0.72 * s.r + 0.30 * abs(s.r) + 0.26 * abs(s.g) + 0.012 * s.b;
}

void main() {
  vec2 uv = gl_FragCoord.xy / ${W}.0;
  vec2 g = uv - 0.5;
  float r = length(g);
  vec2 e = vec2(1.5 / ${G}.0, 0.0);
  // Smooth boundary damping prevents any discrete grid-mask stair-stepping along the circular rim
  float edgeSoft = smoothstep(${R_VESSEL} - 0.002, ${R_VESSEL} - 0.028, r);

  vec3 s0 = sampleState(uv);
  vec3 sL = sampleState(uv - e);
  vec3 sR = sampleState(uv + e);
  vec3 sD = sampleState(uv - e.yx);
  vec3 sU = sampleState(uv + e.yx);

  vec2 gradT = vec2(sR.r - sL.r, sU.r - sD.r) * edgeSoft;
  float lapT = (sL.r + sR.r + sD.r + sU.r - 4.0 * s0.r) * edgeSoft;
  float gradMag = length(gradT);

  vec2 refr = g + gradT * 0.06;
  float floorGrain = 0.5 + 0.5 * sin(refr.x * 26.0 + cos(refr.y * 22.0)) * cos(refr.y * 26.0);
  float caustic = smoothstep(0.04, 0.40, gradMag * 1.65 + max(0.0, -lapT) * 2.5);

  float hL = reliefHeight(sL);
  float hR = reliefHeight(sR);
  float hD = reliefHeight(sD);
  float hU = reliefHeight(sU);
  vec3 N = normalize(vec3((hL - hR) * 3.2 * edgeSoft, (hD - hU) * 3.2 * edgeSoft, 0.40));
  vec3 L = normalize(vec3(-0.42, 0.65, 0.62));
  vec3 L2 = normalize(vec3(0.55, -0.45, 0.58));
  float diff = max(0.0, dot(N, L));
  float spec = pow(max(0.0, dot(N, normalize(L + vec3(0.0, 0.0, 1.0)))), 28.0);
  float rimL = pow(max(0.0, dot(N, L2)), 2.5);
  float fres = pow(1.0 - max(N.z, 0.0), 2.3);

  vec3 obsidian = vec3(0.024, 0.031, 0.035) + vec3(0.017, 0.025, 0.026) * max(0.0, 1.0 - r * r * 3.8);
  obsidian += vec3(0.013, 0.016, 0.015) * floorGrain * (0.4 + 0.6 * caustic);

  float hot = max(0.0, s0.r);
  float cold = max(0.0, -s0.r);

  vec3 amberDeep = vec3(0.42, 0.12, 0.025);
  vec3 amberMid = vec3(0.92, 0.48, 0.11);
  vec3 ivoryGold = vec3(1.00, 0.91, 0.68);
  vec3 hotMat = mix(amberDeep, amberMid, smoothstep(0.07, 0.50, hot));
  hotMat = mix(hotMat, ivoryGold, smoothstep(0.46, 0.94, hot) * (0.45 + 0.55 * diff));

  vec3 jadeDeep = vec3(0.05, 0.23, 0.22);
  vec3 celadonMid = vec3(0.38, 0.70, 0.61);
  vec3 celadonIvory = vec3(0.90, 0.96, 0.91);
  vec3 coldMat = mix(jadeDeep, celadonMid, smoothstep(0.07, 0.50, cold));
  coldMat = mix(coldMat, celadonIvory, smoothstep(0.44, 0.88, cold) * (0.45 + 0.55 * diff));

  float hotAlpha = smoothstep(0.045, 0.33, hot);
  float coldAlpha = smoothstep(0.045, 0.35, cold);

  vec3 fluid = obsidian;
  vec3 coldSub = vec3(0.06, 0.17, 0.15) * cold * cold;
  vec3 hotSub = vec3(0.34, 0.10, 0.018) * hot * hot * (0.65 + 0.35 * (1.0 - diff));
  fluid = mix(fluid, coldMat * (0.34 + 0.82 * diff) + coldSub + celadonIvory * rimL * 0.22, coldAlpha);
  fluid = mix(fluid, hotMat * (0.36 + 0.84 * diff) + hotSub + ivoryGold * rimL * 0.20, hotAlpha);

  float frontEnergy = smoothstep(0.03, 0.26, abs(s0.r) + gradMag * 0.85);
  vec3 causticTint = mix(celadonIvory, ivoryGold, smoothstep(-0.12, 0.12, s0.r));
  fluid += causticTint * caustic * 0.45 * frontEnergy;
  fluid += ivoryGold * spec * (0.10 + 0.54 * frontEnergy) * edgeSoft;
  fluid += mix(celadonMid, amberMid, smoothstep(-0.15, 0.15, s0.r)) * fres * 0.30 * frontEnergy;

  float insideMask = smoothstep(${R_VESSEL} + 0.004, ${R_VESSEL} - 0.007, r);
  float meniscus = exp(-pow((r - (${R_VESSEL} - 0.008)) / 0.011, 2.0));
  vec2 rn = g / max(r, 1e-4);
  float rimSpec = max(0.0, dot(vec3(rn, 0.35), L));
  float rimBot = max(0.0, dot(vec3(rn, 0.35), L2));
  vec3 rimGlow = vec3(0.88, 0.72, 0.46) * (0.15 + 0.46 * pow(rimSpec, 3.0)) + vec3(0.45, 0.70, 0.63) * 0.17 * rimBot;

  vec3 frameBg = vec3(0.024, 0.023, 0.022) * (1.0 - 0.25 * r);
  vec3 col = mix(frameBg, fluid, insideMask);
  float bezel = exp(-pow((r - ${R_VESSEL}) / 0.0062, 2.0));
  col += rimGlow * bezel * 0.88 + causticTint * meniscus * insideMask * 0.08;

  col = col / (1.0 + col * 0.26);
  gl_FragColor = vec4(col, 1.0);
}
`;

function drawQuad(sh, tex) {
  shader(sh);
  if (tex) sh.setUniform('uState', tex);
  noStroke();
  plane(W, W);
}

function setup() {
  createCanvas(W, W, WEBGL);
  pixelDensity(1);
  shInit = createFilterShader(INIT_FRAG);
  shAdvect = createFilterShader(ADVECT_FRAG);
  shPoisson = createFilterShader(POISSON_FRAG);
  shDisplay = createFilterShader(DISPLAY_FRAG);

  const cfg = { width: G, height: G, format: FLOAT, textureFiltering: LINEAR, depth: false };
  fbStateA = createFramebuffer(cfg);
  fbStateB = createFramebuffer(cfg);

  fbStateA.begin();
  drawQuad(shInit, null);
  fbStateA.end();
}

function draw() {
  if (frameCount > 1 && COUPLING) {
    fbStateB.begin();
    drawQuad(shAdvect, fbStateA);
    fbStateB.end();
    [fbStateA, fbStateB] = [fbStateB, fbStateA];

    for (let i = 0; i < JACOBI_ITERS; i++) {
      fbStateB.begin();
      drawQuad(shPoisson, fbStateA);
      fbStateB.end();
      [fbStateA, fbStateB] = [fbStateB, fbStateA];
    }
  }
  drawQuad(shDisplay, fbStateA);
}
