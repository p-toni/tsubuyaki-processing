// Aequorea v1 — Rung 7 WebGL2/GLSL micro-law
// Exact circular-basin Kirchhoff-Routh Lamb-Oseen Biot-Savart medium +
// two veined translucent swimmers + 64 plankton motes + 400x400 GPU HALF_FLOAT Clamped MacCormack silk.
const W = 400, HALF = 200, R = 182, R2 = R * R, MAX_V = 36, SN = 14, NP = 64;
const COUPLING = 1, INTER_WAKE = 1, SENSORY = 1;

let vx, vy, vg, vd, ox, oy, kx, ky, vCount = 0;
let swimmers, plankton, org, fbs = [], ping = 0, sh, vPack, tPack;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const bear = (a, dx, dy) => Math.atan2(Math.cos(a) * dy - Math.sin(a) * dx, Math.cos(a) * dx + Math.sin(a) * dy);
const capRad = (x, y, lim) => {
  const r = Math.hypot(x, y);
  return r > lim ? [(x * lim) / r, (y * lim) / r] : [x, y];
};
const f64 = (n) => new Float64Array(n);

const VERT = `
attribute vec3 aPosition;
attribute vec2 aTexCoord;
varying vec2 vUv;
void main() {
  vUv = aTexCoord;
  gl_Position = vec4(aPosition.xy * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform int uPass;
uniform int uN;
uniform vec4 uV[36];
uniform vec4 uTip[4];
uniform sampler2D uA;
uniform sampler2D uB;
uniform sampler2D uOrg;

vec2 uvOf(vec2 p) {
  return clamp(vec2(0.5 + p.x / 400.0, 0.5 - p.y / 400.0), 0.001, 0.999);
}

vec3 fluidAt(vec2 p) {
  float u = 0.0, v = 0.0, w = 0.0;
  for (int k = 0; k < 36; k++) {
    if (k >= uN) break;
    vec4 q = uV[k];
    float r2 = dot(q.xy, q.xy);
    for (int m = 0; m < 2; m++) {
      if (m == 1 && r2 <= 1e-4) continue;
      float sc = (m == 1) ? (33124.0 / r2) : 1.0;
      float md = q.w * sc;
      vec2 d = p - q.xy * sc;
      float dd = dot(d, d) + md;
      float f = ((m == 1) ? -q.z : q.z) / dd;
      u -= d.y * f;
      v += d.x * f;
      w += (2.0 * f * md) / dd;
    }
  }
  return vec3(u, v, w);
}

vec2 rk2Back(vec2 p, float dt) {
  vec2 v1 = fluidAt(p).xy;
  vec2 mid = p - v1 * (0.5 * dt);
  return p - fluidAt(mid).xy * dt;
}

void main() {
  vec2 p = vec2((vUv.x - 0.5) * 400.0, (0.5 - vUv.y) * 400.0);
  float rad = length(p);

  if (uPass == 0) {
    float a1 = length(p - vec2(-38.0, -34.0));
    float a2 = length(p - vec2(52.0, 44.0));
    float env1 = exp(-pow((a1 - 68.0) / 34.0, 2.0));
    float env2 = exp(-pow((a2 - 58.0) / 30.0, 2.0));
    float m1 = env1 * pow(0.5 + 0.5 * cos((a1 - 68.0) * 0.38 + atan(p.y + 34.0, p.x + 38.0) * 2.0), 3.0);
    float m2 = env2 * pow(0.5 + 0.5 * cos((a2 - 58.0) * 0.42 - atan(p.y - 44.0, p.x - 52.0) * 2.0), 3.0);
    float mask = smoothstep(182.0, 178.0, rad);
    gl_FragColor = vec4(clamp((m1 + 0.85 * m2) * mask, 0.0, 1.0), 0.0, 0.0, 1.0);
    return;
  }

  float dt = 0.34;
  if (uPass == 1) {
    vec2 pb = rk2Back(p, dt);
    gl_FragColor = vec4(texture2D(uA, uvOf(pb)).rgb, 1.0);
    return;
  }

  if (uPass == 2) {
    vec2 pb = rk2Back(p, dt);
    vec2 pf = pb + fluidAt(pb + fluidAt(pb).xy * (0.5 * dt)).xy * dt;
    vec3 phi0 = texture2D(uA, vUv).rgb;
    vec3 phiHat = texture2D(uB, vUv).rgb;
    vec3 phiRev = texture2D(uB, uvOf(pf)).rgb;

    vec2 base = uvOf(pb);
    vec2 tx = vec2(1.0 / 400.0, 0.0);
    vec2 ty = vec2(0.0, 1.0 / 400.0);
    vec3 n0 = texture2D(uA, base - tx).rgb;
    vec3 n1 = texture2D(uA, base + tx).rgb;
    vec3 n2 = texture2D(uA, base - ty).rgb;
    vec3 n3 = texture2D(uA, base + ty).rgb;
    vec3 lo = min(min(n0, n1), min(n2, n3));
    vec3 hi = max(max(n0, n1), max(n2, n3));
    vec3 mc = clamp(phiHat + 0.5 * (phi0 - phiRev), lo, hi);

    float omg = abs(fluidAt(p).z);
    float shear = smoothstep(0.045, 0.28, omg);
    float lum = clamp(mc.g * 0.985 + shear * 0.042 * (0.35 + 0.65 * mc.r), 0.0, 1.0);

    float tip = 0.0;
    for (int i = 0; i < 4; i++) {
      vec4 tp = uTip[i];
      if (tp.z > 0.0) tip += exp(-dot(p - tp.xy, p - tp.xy) / 5.5) * tp.z;
    }
    float dye = clamp(mc.b * 0.994 + tip * 0.26, 0.0, 1.0);
    float mask = smoothstep(182.5, 179.0, rad);
    gl_FragColor = vec4(mc.r * mask, lum * mask, dye * mask, 1.0);
    return;
  }

  vec2 orgUv = vec2(vUv.x, 1.0 - vUv.y);
  vec4 orgC = texture2D(uOrg, orgUv);
  float axR = texture2D(uOrg, orgUv + vec2(1.5 / 400.0, 0.0)).a - texture2D(uOrg, orgUv - vec2(1.5 / 400.0, 0.0)).a;
  float axU = texture2D(uOrg, orgUv + vec2(0.0, 1.5 / 400.0)).a - texture2D(uOrg, orgUv - vec2(0.0, 1.5 / 400.0)).a;
  vec2 refUv = vUv + vec2(axR, -axU) * 0.016 * orgC.a;

  vec3 f = texture2D(uA, refUv).rgb;
  float tx = 1.0 / 400.0;
  float gx = texture2D(uA, refUv + vec2(tx, 0.0)).r - texture2D(uA, refUv - vec2(tx, 0.0)).r;
  float gy = texture2D(uA, refUv + vec2(0.0, tx)).r - texture2D(uA, refUv - vec2(0.0, tx)).r;
  float lineM = smoothstep(0.018, 0.14, length(vec2(gx, gy)) * 3.2);

  float px = texture2D(uA, refUv + vec2(tx, 0.0)).b - texture2D(uA, refUv - vec2(tx, 0.0)).b;
  float py = texture2D(uA, refUv + vec2(0.0, tx)).b - texture2D(uA, refUv - vec2(0.0, tx)).b;
  float lineP = smoothstep(0.012, 0.11, length(vec2(px, py)) * 3.5);

  vec3 bg = vec3(0.024, 0.033, 0.052);
  vec3 col = bg;
  col += vec3(0.11, 0.34, 0.48) * pow(f.r, 1.35) * 0.55;
  col += vec3(0.66, 0.84, 0.90) * lineM * (0.28 + 0.55 * f.r);
  col += vec3(0.16, 0.72, 0.95) * pow(f.g, 1.25) * 0.65;
  col += vec3(0.95, 0.78, 0.46) * (f.b * 0.25 + lineP * 0.62);

  col = mix(col * (1.0 + 0.18 * orgC.a), orgC.rgb, clamp(orgC.a * 0.92, 0.0, 1.0));
  float rim = exp(-pow((rad - 182.0) * 1.15, 2.0));
  col = mix(vec3(0.016, 0.022, 0.034), col, smoothstep(183.5, 181.2, rad));
  col += vec3(0.32, 0.46, 0.58) * rim * 0.55;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

function evalFluid(px, py, skip) {
  let u = 0, v = 0, w = 0;
  for (let k = 0; k < vCount; k++) {
    const gk = vg[k], dk = vd[k], xk = vx[k], yk = vy[k], r2 = xk * xk + yk * yk;
    for (let p = 0; p < 2; p++) {
      if ((p === 0 && k === skip) || (p === 1 && r2 <= 1e-4)) continue;
      const sc = p ? R2 / r2 : 1, md = dk * sc;
      const dx = px - xk * sc, dy = py - yk * sc, d = dx * dx + dy * dy + md, f = ((p ? -1 : 1) * gk) / d;
      u -= dy * f; v += dx * f; w += (2 * f * md) / d;
    }
  }
  return [u, v, w];
}

function updateSpine(H) {
  let x = H.x, y = H.y;
  H.sx[0] = x; H.sy[0] = y;
  for (let i = 1; i < SN; i++) {
    const t = i / (SN - 1);
    const sa = H.ang + (0.07 + 0.34 * t * t) * Math.sin(H.phase - 0.36 * i) + H.steer * t * 0.55;
    H.sx[i] = x -= Math.cos(sa) * H.sl;
    H.sy[i] = y -= Math.sin(sa) * H.sl;
  }
}

function stepVortices() {
  if (!COUPLING || !vCount) return;
  const n = vCount, h = 0.5;
  for (let sub = 0; sub < 2; sub++) {
    for (let k = 0; k < n; k++) { ox[k] = vx[k]; oy[k] = vy[k]; [kx[k], ky[k]] = evalFluid(ox[k], oy[k], k); }
    for (let k = 0; k < n; k++) { vx[k] = ox[k] + kx[k] * h * 0.5; vy[k] = oy[k] + ky[k] * h * 0.5; }
    for (let k = 0; k < n; k++) {
      const [fu, fv] = evalFluid(vx[k], vy[k], k);
      [vx[k], vy[k]] = capRad(ox[k] + fu * h, oy[k] + fv * h, R - 7);
    }
  }
  for (let k = 0; k < n; k++) { vd[k] += 0.42; vg[k] *= 0.9962; }
}

function stepSwimmers() {
  for (let hi = 0; hi < swimmers.length; hi++) {
    const H = swimmers[hi], O = swimmers[1 - hi];
    H.phase += H.freq;
    const tailSin = Math.sin(H.phase - 0.36 * (SN - 1));
    if (!COUPLING) { H.prevSin = tailSin; updateSpine(H); continue; }

    let fx = Math.cos(H.ang + H.bias) * 0.42, fy = Math.sin(H.ang + H.bias) * 0.42;
    if (INTER_WAKE) {
      const dx = O.x - H.x, dy = O.y - H.y, d = Math.hypot(dx, dy) + 1e-6;
      const ux = dx / d, uy = dy / d;
      if (d < 64) {
        const w = 1 - d / 64;
        fx -= ux * w * 3.8; fy -= uy * w * 3.8;
        H.vx -= ux * w * 0.38; H.vy -= uy * w * 0.38;
      } else {
        const cw = clamp((d - 64) / 140, 0, 1.4);
        fx += (ux * 0.72 - uy * 0.68 * (hi ? -1 : 1)) * cw;
        fy += (uy * 0.72 + ux * 0.68 * (hi ? -1 : 1)) * cw;
      }
    }
    const hr = Math.hypot(H.x, H.y);
    if (hr > 106) {
      const w = clamp((hr - 106) / 14, 0, 3.8);
      fx += (-H.x / hr) * w; fy += (-H.y / hr) * w;
    }

    H.steer += (clamp(bear(H.ang, fx, fy) * 0.85, -0.9, 0.9) - H.steer) * 0.11;
    if ((H.prevSin <= 0 && tailSin > 0) || (H.prevSin >= 0 && tailSin < 0)) {
      const sgn = tailSin > 0 ? 1 : -1, gM = H.gBase + 30 * Math.abs(H.steer), t = SN - 1;
      const dx = H.sx[t] - H.sx[t - 1], dy = H.sy[t] - H.sy[t - 1], dl = Math.hypot(dx, dy) + 1e-6;
      let s = vCount < MAX_V ? vCount++ : 0;
      if (s === 0 && vCount === MAX_V) {
        for (let k = 1; k < MAX_V; k++) if (Math.abs(vg[k]) < Math.abs(vg[s])) s = k;
      }
      [vx[s], vy[s]] = capRad(H.sx[t] - (dy / dl) * sgn * 9, H.sy[t] + (dx / dl) * sgn * 9, R - 8);
      vg[s] = sgn * gM; vd[s] = 480;
      H.vx += Math.cos(H.ang) * 0.0068 * gM;
      H.vy += Math.sin(H.ang) * 0.0068 * gM;
      H.om += H.steer * 0.05;
    }
    H.prevSin = tailSin;

    const amb = evalFluid(H.x, H.y, -1), c = Math.cos(H.ang), s = Math.sin(H.ang);
    H.vx += c * 0.092 + amb[0] * (INTER_WAKE ? 0.055 : 0);
    H.vy += s * 0.092 + amb[1] * (INTER_WAKE ? 0.055 : 0);
    H.om = (H.om + H.steer * 0.015 + amb[2] * (INTER_WAKE ? 0.14 : 0)) * 0.82;
    const par = (H.vx * c + H.vy * s) * 0.165;
    H.vx = H.vx * 0.78 + c * par; H.vy = H.vy * 0.78 + s * par;

    const px0 = H.x, py0 = H.y;
    [H.x, H.y] = capRad(H.x + H.vx + amb[0] * 0.25, H.y + H.vy + amb[1] * 0.25, R - 38);
    H.ang += H.om;
    H.pathLen += Math.hypot(H.x - px0, H.y - py0);
    updateSpine(H);
  }
}

function stepPlankton() {
  for (let i = 0; i < NP; i++) {
    const P = plankton[i];
    if (!COUPLING) continue;
    const f = evalFluid(P.x, P.y, -1);
    let vxP = f[0] * 0.34, vyP = f[1] * 0.34;
    if (SENSORY) {
      for (let hi = 0; hi < 2; hi++) {
        const H = swimmers[hi], dx = P.x - H.x, dy = P.y - H.y, d = Math.hypot(dx, dy);
        if (d < 42 && d > 1e-3) {
          const push = Math.pow(1 - d / 42, 1.5) * 2.1;
          vxP += (dx / d) * push; vyP += (dy / d) * push;
        }
      }
    }
    P.vx = P.vx * 0.62 + vxP * 0.38;
    P.vy = P.vy * 0.62 + vyP * 0.38;
    const n = capRad(P.x + P.vx, P.y + P.vy, R - 6);
    P.x = n[0]; P.y = n[1];
  }
}

function drawOrganisms() {
  org.clear();
  org.push();
  org.translate(HALF, HALF);

  org.noFill();
  for (let i = 0; i < NP; i++) {
    const P = plankton[i], sp = Math.hypot(P.vx, P.vy), dx = sp > 0.05 ? P.vx / sp : 1, dy = sp > 0.05 ? P.vy / sp : 0;
    const ln = 2.6 + Math.min(5.5, sp * 2.2);
    org.stroke(250, 238, 206, 155);
    org.strokeWeight(1.15);
    org.line(P.x - dx * ln, P.y - dy * ln, P.x + dx * 1.4, P.y + dy * 1.4);
  }

  for (let hi = 0; hi < swimmers.length; hi++) {
    const H = swimmers[hi], pal = hi === 0 ? [255, 210, 128] : [165, 228, 255];
    const lx = [], ly = [], rx = [], ry = [];
    for (let i = 0; i < SN; i++) {
      const t = i / (SN - 1);
      const ax = i < SN - 1 ? H.sx[i] - H.sx[i + 1] : H.sx[i - 1] - H.sx[i];
      const ay = i < SN - 1 ? H.sy[i] - H.sy[i + 1] : H.sy[i - 1] - H.sy[i];
      const al = Math.hypot(ax, ay) + 1e-6, nx = -ay / al, ny = ax / al;
      const w = (1.6 + 15.5 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 1.05) * (1 - 0.55 * t)) * H.scale;
      lx[i] = H.sx[i] + nx * w; ly[i] = H.sy[i] + ny * w;
      rx[i] = H.sx[i] - nx * w; ry[i] = H.sy[i] - ny * w;
    }

    org.noStroke();
    org.fill(pal[0], pal[1], pal[2], 34);
    org.beginShape();
    for (let i = 0; i < SN; i++) org.vertex(lx[i], ly[i]);
    for (let i = SN - 1; i >= 0; i--) org.vertex(rx[i], ry[i]);
    org.endShape(CLOSE);

    org.noFill();
    org.stroke(pal[0], pal[1], pal[2], 210);
    org.strokeWeight(1.35);
    org.beginShape();
    for (let i = 0; i < SN; i++) org.vertex(lx[i], ly[i]);
    org.endShape();
    org.beginShape();
    for (let i = 0; i < SN; i++) org.vertex(rx[i], ry[i]);
    org.endShape();

    org.strokeWeight(0.8);
    org.stroke(255, 248, 232, 95);
    for (let i = 2; i < SN - 2; i += 2) {
      org.line(lx[i], ly[i], H.sx[i], H.sy[i]);
      org.line(rx[i], ry[i], H.sx[i], H.sy[i]);
    }
    org.stroke(255, 245, 224, 185);
    org.strokeWeight(1.5);
    org.beginShape();
    for (let i = 0; i < SN; i++) org.vertex(H.sx[i], H.sy[i]);
    org.endShape();

    tPack[hi * 8] = lx[SN - 4]; tPack[hi * 8 + 1] = ly[SN - 4]; tPack[hi * 8 + 2] = COUPLING ? 1 : 0; tPack[hi * 8 + 3] = 0;
    tPack[hi * 8 + 4] = rx[SN - 4]; tPack[hi * 8 + 5] = ry[SN - 4]; tPack[hi * 8 + 6] = COUPLING ? 1 : 0; tPack[hi * 8 + 7] = 0;
  }
  org.pop();
}

function setup() {
  createCanvas(W, W, WEBGL);
  pixelDensity(1);
  noStroke();
  [vx, vy, vg, vd, ox, oy, kx, ky] = Array.from({ length: 8 }, () => f64(MAX_V));
  vPack = new Float32Array(MAX_V * 4);
  tPack = new Float32Array(16);

  swimmers = [
    { x: -82, y: -46, ang: 0.42, vx: 0, vy: 0, om: 0, phase: 0.4, freq: 0.165, steer: 0, prevSin: 0, bias: 0.15, sl: 3.5, scale: 1.0, gBase: 148, pathLen: 0, sx: f64(SN), sy: f64(SN) },
    { x: 78, y: 56, ang: -2.58, vx: 0, vy: 0, om: 0, phase: 2.3, freq: 0.185, steer: 0, prevSin: 0, bias: -0.17, sl: 3.2, scale: 0.88, gBase: 132, pathLen: 0, sx: f64(SN), sy: f64(SN) },
  ];
  for (const H of swimmers) { H.prevSin = Math.sin(H.phase - 0.36 * (SN - 1)); updateSpine(H); }

  plankton = Array.from({ length: NP }, (_, i) => {
    const r = Math.sqrt((i + 0.5) / NP) * (R - 14), a = i * 2.39996;
    return { x: r * Math.cos(a), y: r * Math.sin(a), vx: 0, vy: 0 };
  });

  org = createGraphics(W, W);
  org.pixelDensity(1);
  sh = createShader(VERT, FRAG);
  for (let i = 0; i < 3; i++) {
    fbs.push(createFramebuffer({ width: W, height: W, format: HALF_FLOAT, depth: false, textureFiltering: LINEAR }));
  }

  fbs[0].begin();
  shader(sh);
  sh.setUniform('uPass', 0);
  rect(0, 0, 1, 1);
  fbs[0].end();
}

function draw() {
  if (frameCount > 1) {
    stepVortices();
    stepSwimmers();
    stepPlankton();
  }
  drawOrganisms();

  for (let k = 0; k < vCount; k++) {
    vPack[k * 4] = vx[k];
    vPack[k * 4 + 1] = vy[k];
    vPack[k * 4 + 2] = COUPLING ? vg[k] : 0;
    vPack[k * 4 + 3] = vd[k];
  }

  if (frameCount > 1 && COUPLING) {
    const next = 1 - ping;
    fbs[2].begin();
    shader(sh);
    sh.setUniform('uPass', 1);
    sh.setUniform('uN', vCount);
    sh.setUniform('uV', vPack);
    sh.setUniform('uA', fbs[ping]);
    rect(0, 0, 1, 1);
    fbs[2].end();

    fbs[next].begin();
    shader(sh);
    sh.setUniform('uPass', 2);
    sh.setUniform('uN', vCount);
    sh.setUniform('uV', vPack);
    sh.setUniform('uTip', tPack);
    sh.setUniform('uA', fbs[ping]);
    sh.setUniform('uB', fbs[2]);
    rect(0, 0, 1, 1);
    fbs[next].end();
    ping = next;
  }

  shader(sh);
  sh.setUniform('uPass', 3);
  sh.setUniform('uA', fbs[ping]);
  sh.setUniform('uOrg', org);
  rect(0, 0, 1, 1);
}
