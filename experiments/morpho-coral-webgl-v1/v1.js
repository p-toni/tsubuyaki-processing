// Lichena v1 — World 1 WebGL2/GLSL Morphogenetic Coral-Lichen Lab Study (Normalized Anisotropic Gray-Scott + Mineral Stratification)
const W = 400;
const G = 200;
const DU = 0.96;
const DV = 0.48;
const F0 = 0.037;
const K0 = 0.060;
const DT = 1.0;
const ANI = 0.36;
const SUB = 9;
const COUPLING = 1;

let fb = [];
let ping = 0;
let sh;

const FRAG = `precision highp float;
uniform sampler2D uA;
uniform float uMode, uC, uDu, uDv, uF0, uK0, uDt, uAni;

void main() {
  vec2 uv = gl_FragCoord.xy / (uMode < 1.5 ? 200.0 : 400.0);
  vec2 p = (uv - 0.5) * 2.0;
  vec2 e = vec2(1.0 / 200.0, 0.0);

  if (uMode < 0.5) {
    float v = 0.0;
    float d0 = length(p - vec2(-0.22, -0.14));
    float d1 = length(p - vec2(0.24, -0.06));
    float d2 = length(p - vec2(-0.04, 0.24));
    v = max(v, 0.35 * smoothstep(0.085, 0.04, d0));
    v = max(v, 0.35 * smoothstep(0.085, 0.04, d1));
    v = max(v, 0.35 * smoothstep(0.085, 0.04, d2));
    float u = clamp(1.0 - 1.4 * v, 0.45, 1.0);
    gl_FragColor = vec4(u, v, v * 0.2, 1.0);
    return;
  }

  if (uMode < 1.5) {
    vec4 st = texture2D(uA, uv);
    vec2 cL = texture2D(uA, clamp(uv - e.xy, 0.002, 0.998)).rg;
    vec2 cR = texture2D(uA, clamp(uv + e.xy, 0.002, 0.998)).rg;
    vec2 cD = texture2D(uA, clamp(uv - e.yx, 0.002, 0.998)).rg;
    vec2 cU = texture2D(uA, clamp(uv + e.yx, 0.002, 0.998)).rg;
    vec2 cPP = texture2D(uA, clamp(uv + e.xx, 0.002, 0.998)).rg;
    vec2 cMM = texture2D(uA, clamp(uv - e.xx, 0.002, 0.998)).rg;
    vec2 cPM = texture2D(uA, clamp(uv + vec2(e.x, -e.x), 0.002, 0.998)).rg;
    vec2 cMP = texture2D(uA, clamp(uv + vec2(-e.x, e.x), 0.002, 0.998)).rg;

    float r = length(p);
    float ang = atan(p.y, p.x) + 1.2 * r;
    vec2 dir = vec2(cos(ang), sin(ang));
    float wE = 0.2 * (1.0 + uAni * (dir.x * dir.x - 0.5));
    float wN = 0.2 * (1.0 + uAni * (dir.y * dir.y - 0.5));
    float wD1 = 0.05 * (1.0 + uAni * dir.x * dir.y);
    float wD2 = 0.05 * (1.0 - uAni * dir.x * dir.y);
    vec2 lap = wE * (cR + cL) + wN * (cU + cD) + wD1 * (cPP + cMM) + wD2 * (cPM + cMP) - st.rg;

    float F = uF0 - 0.007 * r * r;
    float K = uK0 + 0.0014 * sin(p.x * 3.1) * cos(p.y * 3.1);
    float uvv = st.r * st.g * st.g;
    float du = uDu * lap.x - uvv + F * (1.0 - st.r);
    float dv = uDv * lap.y + uvv - (F + K) * st.g;
    float nu = clamp(st.r + uC * uDt * du, 0.0, 1.0);
    float nv = clamp(st.g + uC * uDt * dv, 0.0, 1.0);
    float age = mix(st.b, nv, 0.0018 * uC);
    gl_FragColor = vec4(nu, nv, age, 1.0);
    return;
  }

  vec4 st = texture2D(uA, uv);
  float v = st.g;
  float age = st.b;
  float gx = texture2D(uA, clamp(uv + e.xy, 0.002, 0.998)).g - texture2D(uA, clamp(uv - e.xy, 0.002, 0.998)).g;
  float gy = texture2D(uA, clamp(uv + e.yx, 0.002, 0.998)).g - texture2D(uA, clamp(uv - e.yx, 0.002, 0.998)).g;
  vec3 N = normalize(vec3(-gx * 10.0, -gy * 10.0, 0.30));
  vec3 L = normalize(vec3(0.55, 0.70, 0.45));
  vec3 L2 = normalize(vec3(-0.60, -0.45, 0.65));
  float diff = max(0.0, dot(N, L));
  float rim = pow(max(0.0, dot(N, L2)), 3.0);
  float spec = pow(max(0.0, dot(reflect(-L, N), vec3(0.0, 0.0, 1.0))), 20.0);

  float r = length(p);
  float grain = 0.025 + 0.008 * sin(p.x * 16.0 + cos(p.y * 12.0)) * exp(-r * r);
  vec3 bg = vec3(grain * 0.85, grain * 0.96, grain * 1.15) * (1.0 - 0.35 * r * r);

  float body = smoothstep(0.05, 0.22, v);
  float core = smoothstep(0.06, 0.26, age);
  float fresh = clamp((v - age) * 4.5, 0.0, 1.0);
  vec3 verdigris = vec3(0.10, 0.58, 0.54);
  vec3 ochre = vec3(0.80, 0.52, 0.24);
  vec3 coral = vec3(1.0, 0.48, 0.28);
  vec3 ivory = vec3(1.0, 0.94, 0.80);

  vec3 albedo = mix(verdigris, ochre, core * 0.72);
  albedo = mix(albedo, coral, clamp(fresh * 0.95, 0.0, 1.0));
  albedo = mix(albedo, ivory, smoothstep(0.45, 1.0, fresh) * 0.78);

  float halo = smoothstep(0.04, 0.38, 1.0 - st.r) * (1.0 - body);
  bg = bg * (1.0 - 0.5 * halo) + vec3(0.03, 0.14, 0.16) * halo * 0.55;

  vec3 lit = albedo * (0.20 + 0.88 * diff) + vec3(0.18, 0.54, 0.50) * rim * 0.45 + ivory * spec * 0.42;
  vec3 col = mix(bg, lit, body) + coral * fresh * body * 0.22;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

function runPass(uniforms) {
  shader(sh);
  for (const key in uniforms) sh.setUniform(key, uniforms[key]);
  noStroke();
  plane(W, W);
}

function setup() {
  createCanvas(W, W, WEBGL);
  pixelDensity(1);
  sh = createFilterShader(FRAG);
  fb = [0, 1].map(() => createFramebuffer({ width: G, height: G, format: HALF_FLOAT, depth: false }));
  fb[0].begin();
  runPass({ uMode: 0, uC: COUPLING, uDu: DU, uDv: DV, uF0: F0, uK0: K0, uDt: DT, uAni: ANI });
  fb[0].end();
}

function draw() {
  if (frameCount > 1 && COUPLING) {
    for (let s = 0; s < SUB; s++) {
      const next = 1 - ping;
      fb[next].begin();
      runPass({
        uA: fb[ping],
        uMode: 1,
        uC: COUPLING,
        uDu: DU,
        uDv: DV,
        uF0: F0,
        uK0: K0,
        uDt: DT,
        uAni: ANI,
      });
      fb[next].end();
      ping = next;
    }
  }
  runPass({ uA: fb[ping], uMode: 2 });
}
