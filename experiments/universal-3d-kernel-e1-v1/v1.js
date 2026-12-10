// Readable baseline (v1.js) — Ladder E Milestone E1: Omnis3D
// One immutable 32x32x32 3D complex/coupled field kernel packed into a 256x128 HALF_FLOAT FBO,
// parameterized solely by an 8-float (32 B) genome G, rendered via trilinear 3D iso-surface
// raymarching with live 3D projected colored floor caustics.

const DEFAULT_GENOME = [0.0, 0.0, 1.35, 0.0, 0.0, 0.0, 2.8, 0.0];
const G = Array.isArray(globalThis.G) ? globalThis.G : DEFAULT_GENOME;
const COUPLING = typeof globalThis.COUPLING === 'number' ? globalThis.COUPLING : 1;

const DT = 0.025;
const SUBSTEPS = 3;

let pingPong = [];
let activeIdx = 1;
let kernelShader;

const FRAG_SHADER = `
precision highp float;
uniform sampler2D uVolume;
uniform float uMode;
uniform vec4 uG1;
uniform vec4 uG2;

// Exact integer voxel lookup in 256x128 (8x4 tiles of 32x32)
vec3 fetchVoxel(vec3 ijk) {
  vec3 c = clamp(ijk, 0.0, 31.0);
  float tx = mod(c.z, 8.0);
  float ty = floor(c.z / 8.0);
  vec2 uv = (vec2(tx, ty) * 32.0 + c.xy + 0.5) / vec2(256.0, 128.0);
  return texture2D(uVolume, uv).rgb;
}

// Smooth zero-bleed trilinear 3D sampling for raymarching inside [-0.5, 0.5]^3
vec3 sampleVolume3D(vec3 p) {
  vec3 q = clamp(p + 0.5, 0.02, 0.98) * 31.0;
  float z0 = floor(q.z);
  float z1 = min(z0 + 1.0, 31.0);
  vec2 uv0 = (vec2(mod(z0, 8.0), floor(z0 / 8.0)) * 32.0 + q.xy + 0.5) / vec2(256.0, 128.0);
  vec2 uv1 = (vec2(mod(z1, 8.0), floor(z1 / 8.0)) * 32.0 + q.xy + 0.5) / vec2(256.0, 128.0);
  return mix(texture2D(uVolume, uv0).rgb, texture2D(uVolume, uv1).rgb, fract(q.z));
}

// 7-point 3D isotropic Laplacian
vec2 laplacian3D(vec3 ijk) {
  vec2 c = fetchVoxel(ijk).rg;
  vec2 sum =
    fetchVoxel(ijk + vec3(1.0, 0.0, 0.0)).rg + fetchVoxel(ijk - vec3(1.0, 0.0, 0.0)).rg +
    fetchVoxel(ijk + vec3(0.0, 1.0, 0.0)).rg + fetchVoxel(ijk - vec3(0.0, 1.0, 0.0)).rg +
    fetchVoxel(ijk + vec3(0.0, 0.0, 1.0)).rg + fetchVoxel(ijk - vec3(0.0, 0.0, 1.0)).rg;
  return sum - 6.0 * c;
}

// Sculptural 3D iso-surface proxy carving open arches & glass/porcelain ribbons (smooth radial envelope -> zero sliced rim!)
float isoField(vec3 p) {
  vec3 q = sampleVolume3D(p);
  float env = smoothstep(0.46, 0.34, length(p));
  float val = env * (q.x * 0.66 + length(q.xy) * 0.46);
  return (0.22 - val) * 0.24;
}

vec3 calcNormal3D(vec3 p) {
  vec2 e = vec2(0.012, -0.012);
  return normalize(
    e.xyy * isoField(p + e.xyy) +
    e.yyx * isoField(p + e.yyx) +
    e.yxy * isoField(p + e.yxy) +
    e.xxx * isoField(p + e.xxx)
  );
}

void main() {
  // Simulation passes (m = 0 init, m = 1 symplectic U, m = 2 symplectic V + unitary phase)
  if (uMode < 2.5) {
    vec2 fc = floor(gl_FragCoord.xy);
    vec2 xy = mod(fc, 32.0);
    float z = floor(fc.x / 32.0) + floor(fc.y / 32.0) * 8.0;
    vec3 ijk = vec3(xy, z);
    vec3 g = (ijk + 0.5) / 32.0 - 0.5;
    float r2 = dot(g, g);
    float trap = max(0.0, (r2 - 0.145) * 28.0);
    float dampMean = 0.5 * (uG1.x + uG1.y);

    if (uMode < 0.5) {
      vec3 A = g + vec3(0.10, 0.05, -0.04);
      vec3 B = g - vec3(0.09, 0.06, -0.05);
      float ea = 1.55 * exp(-dot(A, A) * 34.0);
      float eb = 1.55 * exp(-dot(B, B) * 38.0);
      float pa = A.x * 16.0 + A.y * 10.0 + A.z * 12.0;
      float pb = B.x * 14.0 - B.y * 12.0 + B.z * 10.0;
      float U = ea * cos(pa) - eb * cos(pb);
      float V = ea * sin(pa) + eb * sin(pb);
      gl_FragColor = vec4(U, V, clamp(U * U + V * V, 0.0, 2.0), 1.0);
      return;
    }

    vec3 cur = fetchVoxel(ijk);
    vec2 lp = laplacian3D(ijk);
    float U = cur.x;
    float V = cur.y;
    float M = cur.z;
    float k = U * U + V * V;

    if (uMode < 1.5) {
      float nu = clamp(U + ${DT} * (uG1.x * lp.x - uG1.z * lp.y + uG1.w * U - uG2.x * V - uG2.y * U * k - trap * dampMean * U), -2.4, 2.4);
      gl_FragColor = vec4(nu, V, M, 1.0);
      return;
    }

    float v1 = clamp(V + ${DT} * (uG1.z * lp.x + uG1.y * lp.y + uG2.x * U + uG2.w * V - uG2.y * V * k - trap * dampMean * V), -2.4, 2.4);
    float theta = ${DT} * (uG2.z * (U * U + v1 * v1) + trap * uG1.z);
    float cs = cos(theta);
    float sn = sin(theta);
    float ur = cs * U + sn * v1;
    float vr = -sn * U + cs * v1;
    gl_FragColor = vec4(ur, vr, mix(M, clamp(ur * ur + vr * vr, 0.0, 2.0), 0.03), 1.0);
    return;
  }

  // Display pass (m = 3): 3D iso-surface raymarching + sunlit floor + live 3D colored caustics
  vec2 uv = gl_FragCoord.xy / 400.0;
  vec3 ro = vec3(0.0, 0.24, 1.38);
  vec3 rd = normalize(vec3((uv.x - 0.5) * 1.12, (uv.y - 0.48) * 1.12 - 0.14, -1.25));
  vec3 lightDir = normalize(vec3(0.32, 0.88, 0.35));

  vec3 skyCol = mix(vec3(0.92, 0.90, 0.86), vec3(0.70, 0.79, 0.84), smoothstep(-0.05, 0.55, rd.y));
  vec3 col = skyCol;

  float tFloor = 99.0;
  if (rd.y < -0.004) {
    tFloor = (-0.52 - ro.y) / rd.y;
    vec3 fp = ro + rd * tFloor;
    float shadowAcc = 0.0;
    vec3 causticGlow = vec3(0.0);
    if (dot(fp.xz, fp.xz) < 1.35) {
      float b = dot(fp, lightDir);
      float disc = b * b - dot(fp, fp) + 0.22;
      if (disc > 0.0) {
        float sq = sqrt(disc);
        float t0 = max(0.02, -b - sq);
        float t1 = -b + sq;
        float dt = (t1 - t0) / 8.0;
        for (int i = 0; i < 8; i++) {
          vec3 sp = fp + lightDir * (t0 + (float(i) + 0.5) * dt);
          vec3 q = sampleVolume3D(sp);
          float amp = length(q.xy);
          float dens = smoothstep(0.16, 0.75, q.x * 0.66 + amp * 0.46);
          shadowAcc += dens * 0.24;
          float gradFocus = pow(min(amp * 1.1, 1.0), 2.4);
          vec3 tint = mix(vec3(0.12, 0.58, 0.82), vec3(0.96, 0.60, 0.20), smoothstep(-0.35, 0.40, q.x));
          causticGlow += tint * gradFocus * 0.24;
        }
      }
    }
    float grain = sin(fp.x * 16.0 + fp.z * 12.0) * 0.01;
    vec3 floorCol = vec3(0.89, 0.85, 0.79) + grain;
    floorCol *= mix(vec3(0.54, 0.59, 0.66), vec3(1.0, 0.99, 0.96), 1.0 - clamp(shadowAcc, 0.0, 0.68));
    floorCol += causticGlow * exp(-dot(fp.xz, fp.xz) * 1.1) * 0.72;
    col = mix(skyCol, floorCol, exp(-tFloor * 0.22));
  }

  // Raymarch floating 3D sculpture inside bounding sphere |p| < 0.46
  float bSphere = dot(ro, rd);
  float hSphere = bSphere * bSphere - dot(ro, ro) + 0.215;
  if (hSphere > 0.0) {
    float sq = sqrt(hSphere);
    float t = max(0.2, -bSphere - sq);
    float tMax = min(tFloor, -bSphere + sq);
    bool hit = false;
    float prevD = 1.0;
    for (int i = 0; i < 28; i++) {
      vec3 p = ro + rd * t;
      float d = isoField(p);
      if (d < 0.004) {
        if (i > 0) t -= 0.012 * (0.004 - d) / max(0.001, prevD - d);
        hit = true;
        break;
      }
      prevD = d;
      t += max(0.014, d * 0.85);
      if (t > tMax) break;
    }

    if (hit) {
      vec3 p = ro + rd * t;
      vec3 N = calcNormal3D(p);
      vec3 q = sampleVolume3D(p);
      float amp = length(q.xy);

      float diff = max(dot(N, lightDir), 0.0);
      float spec = pow(max(dot(N, normalize(lightDir - rd)), 0.0), 28.0);
      float fres = pow(1.0 - max(dot(N, -rd), 0.0), 2.8);
      float bounce = max(-N.y, 0.0) * 0.26;
      float ao = clamp(0.48 + 0.52 * smoothstep(-0.04, 0.08, isoField(p + N * 0.05)), 0.35, 1.0);

      vec3 ivory = vec3(0.95, 0.92, 0.86);
      vec3 prussian = vec3(0.08, 0.25, 0.41);
      vec3 copper = vec3(0.84, 0.34, 0.18);
      vec3 gold = vec3(0.99, 0.85, 0.56);

      vec3 alb = mix(ivory, prussian, pow(clamp(abs(q.y) * 0.95 + max(-q.x, 0.0) * 0.8, 0.0, 0.94), 0.8));
      alb = mix(alb, copper, pow(clamp(q.x * 1.1 + q.z * 0.15, 0.0, 0.90), 0.82));
      alb = mix(alb, gold, clamp((amp - 0.65) * 0.5, 0.0, 0.38));

      vec3 surfCol = alb * (0.36 + 0.72 * diff) * ao;
      surfCol += vec3(0.88, 0.78, 0.64) * bounce;
      surfCol += vec3(0.58, 0.84, 0.94) * fres * 0.38 + gold * spec * 0.52;
      col = surfCol;
    }
  }

  gl_FragColor = vec4(col / (1.0 + col * 0.06), 1.0);
}
`;

function dispatchPass(mode, toBuffer = mode < 2.5) {
  if (toBuffer) {
    activeIdx = 1 - activeIdx;
    pingPong[activeIdx].begin();
  }
  shader(kernelShader);
  kernelShader.setUniform('uMode', mode);
  kernelShader.setUniform('uVolume', pingPong[toBuffer ? 1 - activeIdx : activeIdx]);
  kernelShader.setUniform('uG1', G.slice(0, 4));
  kernelShader.setUniform('uG2', G.slice(4));
  plane(toBuffer ? 256 : 400, toBuffer ? 128 : 400);
  if (toBuffer) pingPong[activeIdx].end();
}

function setup() {
  createCanvas(400, 400, WEBGL);
  noStroke();
  kernelShader = createFilterShader(FRAG_SHADER);
  pingPong = [0, 1].map(() => createFramebuffer({ width: 256, height: 128, format: HALF_FLOAT, textureFiltering: LINEAR }));
  dispatchPass(0);
}

function draw() {
  if (frameCount > 1 && COUPLING) {
    for (let s = 0; s < SUBSTEPS; s++) {
      dispatchPass(1);
      dispatchPass(2);
    }
  }
  dispatchPass(3);
}
