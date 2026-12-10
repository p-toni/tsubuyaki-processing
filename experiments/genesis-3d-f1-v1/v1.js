// Readable Baseline (v1.js) — Ladder F Milestone F1: Genesis3D
// 48x48x48 (384x288 tiled 8x6) self-advecting 3D living continuum in WebGL2/GLSL.
// Unifies coupled reaction-diffusion/dispersion with field-generated 3D velocity advection:
//   u_vel(psi) = chi * Re(psi* grad psi) + eta * Im(psi* grad psi)
// Parameterized strictly by a 40-byte (10-float) genome G = [Du, Dv, Dx, mu, om, al, be, ga, chi, eta].

const GENOME = globalThis.G || [0.16, 1.35, 0.0, 0.92, 1.05, 0.84, 0.0, -1.06, 2.5, 3.0];
const COUPLING = globalThis.COUPLING ?? 1;
const ADVECT = globalThis.ADVECT ?? 1;
const SUBSTEPS = 3;

let fboPair;
let activeIdx = 1;
let volumeShader;

const FRAG_SOURCE = `
precision highp float;
uniform sampler2D uFieldTex;
uniform float uMode;
uniform vec4 uParamA;
uniform vec4 uParamB;
uniform vec2 uAdvectParam;

vec3 fetchVoxel(vec3 voxelCoord) {
  vec3 c = clamp(voxelCoord, 0.0, 47.0);
  float tileX = mod(c.z, 8.0);
  float tileY = floor(c.z / 8.0);
  vec2 uv = (vec2(tileX, tileY) * 48.0 + c.xy + 0.5) / vec2(384.0, 288.0);
  return texture2D(uFieldTex, uv).rgb;
}

vec3 sampleVolumeTrilinear(vec3 worldPos) {
  vec3 q = clamp(worldPos + 0.5, 0.02, 0.98) * 47.0;
  float zSlice = floor(q.z);
  float zFrac = fract(q.z);
  vec3 sliceLo = fetchVoxel(vec3(q.xy, zSlice));
  vec3 sliceHi = fetchVoxel(vec3(q.xy, zSlice + 1.0));
  return mix(sliceLo, sliceHi, zFrac);
}

float evalIsoField(vec3 worldPos) {
  vec3 field = sampleVolumeTrilinear(worldPos);
  float radialEnvelope = smoothstep(0.47, 0.35, length(worldPos));
  float scalarDensity = field.x * 0.48 + length(field.xy) * 0.62;
  return (0.26 - radialEnvelope * scalarDensity) * 0.22;
}

void main() {
  if (uMode < 2.5) {
    vec2 frag = floor(gl_FragCoord.xy);
    vec2 stepUnit = vec2(1.0, 0.0);
    float sliceIndex = floor(frag.x / 48.0) + floor(frag.y / 48.0) * 8.0;
    vec3 voxel = vec3(mod(frag, 48.0), sliceIndex);
    vec3 gridPos = (voxel + 0.5) / 48.0 - 0.5;
    float radiusSq = dot(gridPos, gridPos);
    float spongeTrap = max(0.0, (radiusSq - 0.155) * 30.0);
    float meanDiff = 0.5 * (uParamA.x + uParamA.y);

    if (uMode < 0.5) {
      vec3 offsetA = gridPos + vec3(0.11, 0.05, -0.04);
      vec3 offsetB = gridPos - vec3(0.10, 0.06, -0.05);
      float envA = 1.55 * exp(-dot(offsetA, offsetA) * 34.0);
      float envB = 1.55 * exp(-dot(offsetB, offsetB) * 38.0);
      float phaseA = dot(offsetA, vec3(20.0, 13.0, 15.0));
      float phaseB = dot(offsetB, vec3(18.0, -15.0, 13.0));
      float uInit = envA * cos(phaseA) - envB * cos(phaseB);
      float vInit = envA * sin(phaseA) + envB * sin(phaseB);
      gl_FragColor = vec4(uInit, vInit, min(uInit * uInit + vInit * vInit, 2.0), 1.0);
      return;
    }

    vec3 center = fetchVoxel(voxel);
    vec2 xp = fetchVoxel(voxel + stepUnit.xyy).rg;
    vec2 xm = fetchVoxel(voxel - stepUnit.xyy).rg;
    vec2 yp = fetchVoxel(voxel + stepUnit.yxy).rg;
    vec2 ym = fetchVoxel(voxel - stepUnit.yxy).rg;
    vec2 zp = fetchVoxel(voxel + stepUnit.yyx).rg;
    vec2 zm = fetchVoxel(voxel - stepUnit.yyx).rg;
    vec2 laplacian = xp + xm + yp + ym + zp + zm - 6.0 * center.rg;

    vec3 gradU = 0.5 * vec3(xp.x - xm.x, yp.x - ym.x, zp.x - zm.x);
    vec3 gradV = 0.5 * vec3(xp.y - xm.y, yp.y - ym.y, zp.y - zm.y);
    vec3 chemoFlow = center.x * gradU + center.y * gradV;
    vec3 madelungFlow = center.x * gradV - center.y * gradU;
    vec3 selfVel = clamp(uAdvectParam.x * chemoFlow + uAdvectParam.y * madelungFlow, -1.5, 1.5);

    float U = center.x;
    float W = center.y;
    float magSq = U * U + W * W;

    if (uMode < 1.5) {
      float rhsU = uParamA.x * laplacian.x - uParamA.z * laplacian.y
                 + uParamA.w * U - uParamB.x * W - uParamB.y * U * magSq
                 - spongeTrap * meanDiff * U - dot(selfVel, gradU);
      float nextU = clamp(U + 0.024 * rhsU, -2.4, 2.4);
      gl_FragColor = vec4(nextU, W, center.z, 1.0);
      return;
    }

    float rhsV = uParamA.z * laplacian.x + uParamA.y * laplacian.y
               + uParamB.x * U + uParamB.w * W - uParamB.y * W * magSq
               - spongeTrap * meanDiff * W - dot(selfVel, gradV);
    float nextV = clamp(W + 0.024 * rhsV, -2.4, 2.4);
    float phaseAngle = 0.024 * (uParamB.z * (U * U + nextV * nextV) + radiusSq * 85.0 * max(0.0, uParamA.z));
    float cosTh = cos(phaseAngle);
    float sinTh = sin(phaseAngle);
    float rotU = cosTh * U + sinTh * nextV;
    float rotV = -sinTh * U + cosTh * nextV;
    float smoothedEnergy = mix(center.z, min(rotU * rotU + rotV * rotV, 2.0), 0.03);
    gl_FragColor = vec4(rotU, rotV, smoothedEnergy, 1.0);
    return;
  }

  vec2 uv = gl_FragCoord.xy / 400.0;
  vec3 rayOrigin = vec3(0.0, 0.24, 1.38);
  vec3 rayDir = normalize(vec3((uv.x - 0.5) * 1.12, (uv.y - 0.48) * 1.12 - 0.14, -1.25));
  vec3 sunDir = normalize(vec3(0.32, 0.88, 0.35));

  vec3 skyColor = mix(vec3(0.92, 0.90, 0.86), vec3(0.70, 0.79, 0.84), smoothstep(-0.05, 0.55, rayDir.y));
  vec3 finalColor = skyColor;
  float floorDist = 99.0;

  if (rayDir.y < -0.004) {
    floorDist = (-0.52 - rayOrigin.y) / rayDir.y;
    vec3 floorPos = rayOrigin + rayDir * floorDist;
    vec3 causticGlow = vec3(0.0);
    float shadowAccum = 0.0;
    float bFloor = dot(floorPos, sunDir);
    float discFloor = bFloor * bFloor - dot(floorPos, floorPos) + 0.23;
    if (dot(floorPos.xz, floorPos.xz) < 1.4 && discFloor > 0.0) {
      float rootFloor = sqrt(discFloor);
      float tStart = max(0.02, -bFloor - rootFloor);
      float stepT = (-bFloor + rootFloor - tStart) / 8.0;
      for (int i = 0; i < 8; i++) {
        vec3 samplePos = floorPos + sunDir * (tStart + (float(i) + 0.5) * stepT);
        vec3 q = sampleVolumeTrilinear(samplePos);
        float amp = length(q.xy);
        shadowAccum += smoothstep(0.18, 0.75, q.x * 0.48 + amp * 0.62) * 0.24;
        vec3 causticTint = mix(vec3(0.12, 0.58, 0.82), vec3(0.96, 0.60, 0.20), smoothstep(-0.35, 0.4, q.x));
        causticGlow += causticTint * pow(min(amp * 1.1, 1.0), 2.4) * 0.25;
      }
    }
    vec3 floorShade = vec3(0.89, 0.85, 0.79) * mix(vec3(0.48, 0.54, 0.63), vec3(1.0), 1.0 - min(shadowAccum, 0.72));
    floorShade += causticGlow * exp(-dot(floorPos.xz, floorPos.xz));
    finalColor = mix(skyColor, floorShade, exp(-floorDist * 0.22));
  }

  float bSphere = dot(rayOrigin, rayDir);
  float hSphere = bSphere * bSphere - dot(rayOrigin, rayOrigin) + 0.23;
  if (hSphere > 0.0) {
    float rootSphere = sqrt(hSphere);
    float tMarch = max(0.2, -bSphere - rootSphere);
    float tMax = min(floorDist, -bSphere + rootSphere);
    float prevD = 1.0;
    bool didHit = false;
    for (int i = 0; i < 36; i++) {
      float d = evalIsoField(rayOrigin + rayDir * tMarch);
      if (d < 0.0025) {
        if (i > 0) tMarch -= 0.009 * (0.0025 - d) / max(0.001, prevD - d);
        didHit = true;
        break;
      }
      prevD = d;
      tMarch += max(0.009, d * 0.72);
      if (tMarch > tMax) break;
    }

    if (didHit) {
      vec3 hitPos = rayOrigin + rayDir * tMarch;
      vec3 q = sampleVolumeTrilinear(hitPos);
      vec2 eps = vec2(0.008, -0.008);
      vec3 normal = normalize(
        eps.xyy * evalIsoField(hitPos + eps.xyy) +
        eps.yyx * evalIsoField(hitPos + eps.yyx) +
        eps.yxy * evalIsoField(hitPos + eps.yxy) +
        eps.xxx * evalIsoField(hitPos + eps.xxx)
      );
      float diffuse = max(dot(normal, sunDir), 0.0);
      float spec = pow(max(dot(normal, normalize(sunDir - rayDir)), 0.0), 30.0);
      float fresnel = pow(1.0 - max(dot(normal, -rayDir), 0.0), 2.7);
      float ao = clamp(0.5 + 0.5 * smoothstep(-0.03, 0.07, evalIsoField(hitPos + normal * 0.045)), 0.36, 1.0);

      vec3 ivoryBase = vec3(0.95, 0.92, 0.86);
      vec3 sapphireShade = vec3(0.07, 0.24, 0.42);
      vec3 terracottaShade = vec3(0.84, 0.34, 0.18);
      vec3 albedo = mix(ivoryBase, sapphireShade, pow(clamp(abs(q.y) * 0.95 + max(-q.x, 0.0) * 0.8, 0.0, 0.94), 0.8));
      albedo = mix(albedo, terracottaShade, pow(clamp(q.x * 1.1 + q.z * 0.12, 0.0, 0.9), 0.8));

      finalColor = albedo * (0.36 + 0.72 * diffuse) * ao
                 + vec3(0.88, 0.78, 0.64) * max(-normal.y, 0.0) * 0.25
                 + vec3(0.56, 0.85, 0.96) * fresnel * 0.42
                 + vec3(0.99, 0.86, 0.58) * spec * 0.56;
    }
  }

  gl_FragColor = vec4(finalColor / (1.0 + finalColor * 0.06), 1.0);
}
`;

function dispatchPass(mode) {
  const isSim = mode < 2.5;
  if (isSim) {
    activeIdx = 1 - activeIdx;
    fboPair[activeIdx].begin();
  }
  shader(volumeShader);
  volumeShader.setUniform('uMode', mode);
  volumeShader.setUniform('uFieldTex', fboPair[isSim ? 1 - activeIdx : activeIdx]);
  volumeShader.setUniform('uParamA', GENOME.slice(0, 4));
  volumeShader.setUniform('uParamB', GENOME.slice(4, 8));
  volumeShader.setUniform('uAdvectParam', [ADVECT * GENOME[8], ADVECT * GENOME[9]]);
  plane(isSim ? 384 : 400, isSim ? 288 : 400);
  if (isSim) fboPair[activeIdx].end();
}

function setup() {
  createCanvas(400, 400, WEBGL);
  noStroke();
  volumeShader = createFilterShader(FRAG_SOURCE);
  fboPair = [0, 1].map(() => createFramebuffer({
    width: 384,
    height: 288,
    format: HALF_FLOAT,
    textureFiltering: LINEAR,
  }));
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
