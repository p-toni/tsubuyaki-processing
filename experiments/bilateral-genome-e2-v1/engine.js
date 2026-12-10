const G = globalThis.G || [0, 128, 99, 180, 128, 0, 0, 96];
const IMP = globalThis.IMPULSE ?? 1, FRI = globalThis.FRICTION ?? 1;
const PI = Math.PI, DT = 1 / 720, M = Math.min(20, G.length / 8 | 0);
const P = [], A0 = [], L0 = [], R = [], AM = [], PH = [], ZL = [], MT = [], MS = [], UA = Array(80).fill(0), UP = Array(80).fill(0);
let X, Y, VX, VY, fx, fy, tm = 0, cx = 0, totM = 0, sh;
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
const wp = a => ((a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI;

function init() {
  [X, Y, VX, VY, fx, fy] = [0, 1, 2, 3, 4, 5].map(() => new Float64Array(M));
  const wa = new Float64Array(M); let lo = 1e9;
  for (let i = 0; i < M; i++) {
    const o = i * 8, g = k => G[o + k] / 255, p = i ? G[o] % i : 0, a = (g(1) - .5) * 2 * PI, l = g(2) * 34 + 5, r = g(3) * 17 + 3.2;
    P[i] = p; A0[i] = a; L0[i] = l; R[i] = r; AM[i] = (g(4) - .5) * 2.2; PH[i] = g(5) * 2 * PI; ZL[i] = g(6) * 16; MT[i] = g(7);
    totM += (MS[i] = Math.max(.08, (r / 13) ** 2));
    if (i) { wa[i] = (p ? wa[p] : (i > 1 ? wa[1] - A0[1] : 0)) + a; X[i] = X[p] + Math.cos(wa[i]) * l; Y[i] = Y[p] + Math.sin(wa[i]) * l; }
    if (Y[i] - r < lo) lo = Y[i] - r;
  }
  for (let i = 0; i < M; i++) { Y[i] -= lo; cx += MS[i] * X[i]; }
  cx /= totM;
}

function step() {
  for (let s = 12; s--;) {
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
      const k = Math.min(MS[i], MS[p], MS[gp]) * Math.min(la2, lb2), tau = cl(-8500 * k * er - 110 * k * de, -2e6, 2e6);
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

const FRAG = `precision highp float;uniform vec4 uA[20],uP[20];uniform float uX;
vec2 sd(vec3 p){vec3 q=vec3(p.x,p.y,abs(p.z));float d=9.,ma=.36;
for(int i=0;i<20;i++){if(uA[i].w<.001)break;vec3 a=uP[i].xyz,b=uA[i].xyz,pa=q-a,ba=b-a;
float h=clamp(dot(pa,ba)/(dot(ba,ba)+1e-5),0.,1.),c=length(pa-ba*h)-uA[i].w,k=clamp(.5+.5*(c-d)/.014,0.,1.);
d=mix(c,d,k)-.014*k*(1.-k);ma=mix(uP[i].w,ma,k);}return vec2(d,ma);}
void main(){vec2 v=gl_FragCoord.xy/400.-.5;vec3 ro=vec3(.5,.48,2.15),rd=normalize(vec3(-.36,-.12,-1.8)+vec3(1.45,0.,-.28)*v.x+vec3(-.02,1.47,-.09)*v.y),L=normalize(vec3(.4,.84,.46));
vec3 sk=mix(vec3(.92,.9,.85),vec3(.67,.78,.84),smoothstep(-.04,.5,rd.y)),col=sk;float tf=99.;
if(rd.y<-.002){tf=-ro.y/rd.y;vec3 fp=ro+rd*tf;float sh=1.,st=.04;
if(dot(fp.xz,fp.xz)<2.5)for(int i=0;i<6;i++){float h=sd(fp+L*st).x;sh=min(sh,clamp(6.*h/st,0.,1.));st+=clamp(h,.07,.28);}
col=mix(sk,(vec3(.88,.84,.76)-smoothstep(.93,.99,abs(sin((fp.x+uX)*3.14)))*.045)*mix(vec3(.55,.59,.66),vec3(1.),.38+.62*sh),exp(-tf*.12));}
float bb=dot(vec3(.42,-.06,2.15),rd),hh=bb*bb-3.65;
if(hh>0.){float sq=sqrt(hh),t=max(.3,-bb-sq),tm=min(tf,-bb+sq),mv=.36;bool hit=false;
for(int i=0;i<28;i++){vec2 r=sd(ro+rd*t);if(r.x<.0025){hit=true;mv=r.y;break;}t+=r.x;if(t>tm)break;}
if(hit){vec3 p=ro+rd*t;vec2 e=vec2(.004,-.004);
vec3 N=normalize(e.xyy*sd(p+e.xyy).x+e.yyx*sd(p+e.yyx).x+e.yxy*sd(p+e.yxy).x+e.xxx*sd(p+e.xxx).x);
float df=max(dot(N,L),0.),dg=1.-smoothstep(.08,.22,mv),sp=pow(max(dot(N,normalize(L-rd)),0.),mix(16.,64.,dg)),fr=pow(1.-max(dot(N,-rd),0.),2.8),ao=clamp(.58+.42*smoothstep(-.02,.1,sd(p+N*.06).x),.38,1.);
vec3 al=mix(mix(mix(vec3(.05,.04,.04),vec3(.75,.52,.36),smoothstep(.08,.28,mv)),vec3(.93,.64,.6),smoothstep(.54,.7,mv)),vec3(.96,.95,.92),smoothstep(.8,.92,mv));
col=al*(.4+.68*df)*ao+vec3(.35,.5,.62)*(.5+.5*N.y)*.15+vec3(.9,.8,.65)*(max(-N.y,0.)*.15+sp*mix(.18,.95,dg)+fr*.22);}}
gl_FragColor=vec4(col/(1.+col*.05),1.);}`;

function setup() { createCanvas(400, 400, WEBGL); noStroke(); init(); sh = createFilterShader(FRAG); }
function draw() {
  if (frameCount > 1) step();
  const s = 1 / 122;
  for (let i = 0; i < M; i++) {
    const o = i * 4, k = P[i]; UA[o] = (X[i] - cx) * s; UA[o + 1] = Y[i] * s; UA[o + 2] = ZL[i] * s; UA[o + 3] = R[i] * s;
    UP[o] = (X[k] - cx) * s; UP[o + 1] = Y[k] * s; UP[o + 2] = ZL[k] * s; UP[o + 3] = MT[i];
  }
  shader(sh); sh.setUniform('uA', UA); sh.setUniform('uP', UP); sh.setUniform('uX', cx * s); plane(400);
}
