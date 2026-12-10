const G = globalThis.G || [0, 128, 99, 180, 128, 0, 0, 128, 99, 140, 128, 0];
const IMP = globalThis.IMPULSE ?? 1, FRI = globalThis.FRICTION ?? 1;
const PI = Math.PI, DT = 1 / 480, SUB = 8, M = Math.min(16, G.length / 6 | 0);
const P = [], A0 = [], L0 = [], R = [], AM = [], PH = [], MS = [], UA = Array(64).fill(0), UP = Array(64).fill(0);
let X, Y, VX, VY, fx, fy, tm = 0, cx = 0, totM = 0, sh;
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
const wp = a => ((a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI;

function init() {
  [X, Y, VX, VY, fx, fy] = [0, 1, 2, 3, 4, 5].map(() => new Float64Array(M));
  const wa = new Float64Array(M); let lo = 1e9;
  for (let i = 0; i < M; i++) {
    const o = i * 6, p = i ? G[o] % i : -1, a = (G[o + 1] / 255 - .5) * 2 * PI, l = G[o + 2] / 255 * 38 + 6, r = G[o + 3] / 255 * 18 + 4;
    P[i] = p; A0[i] = a; L0[i] = l; R[i] = r; AM[i] = (G[o + 4] / 255 - .5) * 2.4; PH[i] = G[o + 5] / 255 * 2 * PI;
    totM += (MS[i] = Math.max(.18, (r / 12) ** 2));
    if (i) { wa[i] = (p ? wa[p] : (i > 1 ? wa[1] - A0[1] : 0)) + a; X[i] = X[p] + Math.cos(wa[i]) * l; Y[i] = Y[p] + Math.sin(wa[i]) * l; }
    if (Y[i] - r < lo) lo = Y[i] - r;
  }
  for (let i = 0; i < M; i++) { Y[i] -= lo; cx += MS[i] * X[i]; }
  cx /= totM;
}

function step() {
  for (let s = SUB; s--;) {
    tm += DT; fx.fill(0); fy.fill(0);
    for (let i = 0; i < M; i++) fy[i] -= 540 * MS[i];
    for (let i = 1; i < M; i++) {
      const p = P[i], dx = X[i] - X[p], dy = Y[i] - Y[p], d = Math.hypot(dx, dy) + 1e-9, ux = dx / d, uy = dy / d;
      const f = Math.min(MS[i], MS[p]) * (15e3 * (d - L0[i]) + 170 * ((VX[i] - VX[p]) * ux + (VY[i] - VY[p]) * uy));
      fx[i] -= f * ux; fy[i] -= f * uy; fx[p] += f * ux; fy[p] += f * uy;
    }
    for (let i = 2; i < M; i++) {
      const p = P[i], gp = p ? P[p] : 1, sg = p ? 1 : -1;
      const ax = sg * (X[p] - X[gp]), ay = sg * (Y[p] - Y[gp]), bx = X[i] - X[p], by = Y[i] - Y[p];
      const la2 = ax * ax + ay * ay + 1e-9, lb2 = bx * bx + by * by + 1e-9;
      const er = wp(Math.atan2(by, bx) - Math.atan2(ay, ax) - ((p ? A0[i] : A0[i] - A0[1]) + IMP * AM[i] * Math.sin(6.2 * tm + PH[i])));
      const de = (bx * (VY[i] - VY[p]) - by * (VX[i] - VX[p])) / lb2 - sg * (ax * (VY[p] - VY[gp]) - ay * (VX[p] - VX[gp])) / la2;
      const k = cl(Math.sqrt(R[p] * R[i]) / 10, .22, 1.5) ** 2;
      const tau = cl(-2e5 * k * er - 1900 * k * de, -22e5, 22e5);
      const fbx = -by * tau / lb2, fby = bx * tau / lb2, fgx = -sg * ay * tau / la2, fgy = sg * ax * tau / la2;
      fx[i] += fbx; fy[i] += fby; fx[gp] += fgx; fy[gp] += fgy; fx[p] -= fbx + fgx; fy[p] -= fby + fgy;
    }
    for (let i = 0; i < M; i++) {
      if (Y[i] < R[i]) {
        const N = Math.max(0, MS[i] * (12e3 * (R[i] - Y[i]) - 190 * VY[i])); fy[i] += N;
        if (FRI) fx[i] += cl(-125 * MS[i] * VX[i], -2.2 * N, 2.2 * N);
      }
      const im = DT / MS[i]; VX[i] += fx[i] * im; VY[i] += fy[i] * im;
      if (FRI) { VX[i] *= .9993; VY[i] *= .9993; }
      X[i] += VX[i] * DT; Y[i] += VY[i] * DT; if (Y[i] < 0) { Y[i] = 0; if (VY[i] < 0) VY[i] = 0; }
    }
  }
  let mx = 0; for (let i = 0; i < M; i++) mx += MS[i] * X[i];
  cx += (mx / totM - cx) * .14;
}

const FRAG = `precision highp float;uniform vec4 uA[16],uP[16];uniform float uX;
float sd(vec3 p){float d=9.;for(int i=0;i<16;i++){if(uA[i].w<.5)break;
vec3 a=vec3(uP[i].xy,0.),b=vec3(uA[i].xy,0.),pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/(dot(ba,ba)+1e-5),0.,1.);
float c=uP[i].w<.5?length(p-b)-uA[i].z:length(pa-ba*h)-mix(uP[i].z,uA[i].z,h),k=clamp(.5+.5*(c-d)/.034,0.,1.);
d=mix(c,d,k)-.034*k*(1.-k);}return d;}
void main(){vec2 v=gl_FragCoord.xy/400.;vec3 ro=vec3(0.,.54,2.45),rd=normalize(vec3((v.x-.5)*1.5,(v.y-.36)*1.5-.05,-1.95)),L=normalize(vec3(.45,.82,.42));
vec3 sk=mix(vec3(.91,.89,.84),vec3(.66,.76,.81),smoothstep(-.02,.55,rd.y)),col=sk;float tf=99.;
if(rd.y<-.002){tf=-ro.y/rd.y;vec3 fp=ro+rd*tf;float wx=fp.x+uX,sh=1.,st=.05;
if(abs(fp.x)<1.5&&abs(fp.z)<1.5)for(int i=0;i<6;i++){float h=sd(fp+L*st);sh=min(sh,clamp(5.5*h/st,0.,1.));st+=clamp(h,.08,.3);}
vec3 fc=(vec3(.87,.82,.74)-smoothstep(.93,.99,abs(sin(wx*3.14)))*.05+sin(wx*11.+fp.z*7.)*.014)*mix(vec3(.56,.59,.65),vec3(1.),.38+.62*sh);
col=mix(sk,fc,exp(-tf*.12));}
vec3 oc=ro-vec3(0.,.58,0.);float bb=dot(oc,rd),hh=bb*bb-dot(oc,oc)+1.1,t=1.2;bool hit=false;
if(hh>0.){float sq=sqrt(hh),tm=min(tf,-bb+sq);t=max(.5,-bb-sq);
for(int i=0;i<22;i++){float d=sd(ro+rd*t);if(d<.003){hit=true;break;}t+=d;if(t>tm)break;}}
if(hit){vec3 p=ro+rd*t;vec2 e=vec2(.004,-.004);
vec3 N=normalize(e.xyy*sd(p+e.xyy)+e.yyx*sd(p+e.yyx)+e.yxy*sd(p+e.yxy)+e.xxx*sd(p+e.xxx));
float df=max(dot(N,L),0.),sp=pow(max(dot(N,normalize(L-rd)),0.),26.),fr=pow(1.-max(dot(N,-rd),0.),3.);
float sss=clamp(1.+sd(p+L*.09)*11.,0.,1.),ao=clamp(.55+.45*smoothstep(-.02,.14,sd(p+N*.08)),.35,1.);
col=mix(vec3(.6,.3,.2),vec3(.95,.86,.76),.28+.72*df)*ao+vec3(.3,.46,.58)*(.5+.5*N.y)*.2
+vec3(.88,.72,.52)*max(-N.y,0.)*exp(-p.y*1.4)*.25+vec3(.98,.54,.34)*sss*(.34+.22*fr)+vec3(1.,.96,.9)*(sp*.46+fr*.32);}
gl_FragColor=vec4(col/(1.+col*.06),1.);}`;

function setup() { createCanvas(400, 400, WEBGL); noStroke(); init(); sh = createFilterShader(FRAG); }
function draw() {
  if (frameCount > 1) step();
  const s = 1 / 135;
  for (let i = 0; i < M; i++) {
    const o = i * 4, k = P[i]; UA[o] = (X[i] - cx) * s; UA[o + 1] = Y[i] * s; UA[o + 2] = R[i] * s; UA[o + 3] = 1;
    if (k >= 0) { UP[o] = (X[k] - cx) * s; UP[o + 1] = Y[k] * s; UP[o + 2] = R[k] * s; UP[o + 3] = 1; }
  }
  shader(sh); sh.setUniform('uA', UA); sh.setUniform('uP', UP); sh.setUniform('uX', cx * s); plane(400);
}
