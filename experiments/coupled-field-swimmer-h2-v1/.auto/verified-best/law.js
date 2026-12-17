// Ladder H2 — Pelagios: Unified 3D Coupled Wave-PDE <-> Embodied RFT Swimmer (micro-law)
const IMPULSE = globalThis.IMPULSE ?? 1, ANISO = globalThis.ANISO ?? 1;
const BODY_TO_FIELD = globalThis.BODY_TO_FIELD ?? 1, FIELD_TO_BODY = globalThis.FIELD_TO_BODY ?? 1;
const DT = 1 / 3240, R = DT / (1 + ANISO * 3), S = Math.sin;
const P = [...Array(18)].map((_, i) => [(8.5 - i) * 0.125, 0.58, -0.62]);
let [H0, H1, H2] = [0, 1, 2].map(() => new Float32Array(4096)), T = 0, sh, img;

const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lin = (a, b, k = 1, l = -1) => a.map((v, j) => v * k + b[j] * l);
const nrm = (a) => lin(a, a, 1 / Math.hypot(...a), 0);
const L5 = (H, k) => H[k - 1] + H[k + 1] + H[k - 64] + H[k + 64] - 4 * H[k];

const FRAG = `precision highp float;uniform vec3 P[18];uniform sampler2D W;
float S,F;vec3 Q;
vec3 Wf(vec2 p){return texture2D(W,p/4.7+.5).rgb-.5;}
float M(vec3 p){float d=9.;
for(int i=0;i<17;i++){vec3 b=P[i+1]-P[i],q=p-P[i];
float h=clamp(dot(q,b)*64.,0.,1.),s=(float(i)+h)/17.,e=length(q-=b*h)-.112+.088*s;
if(e<d){d=e;S=s;Q=q;}}
vec3 fq=Q;fq.y-=clamp(Q.y,0.,(.182-.158*S)*smoothstep(.1,.24,S));
float df=length(fq)-.018,k=max(.04-abs(d-df),0.);
F=smoothstep(.01,-.01,df-d);if(df<d)Q=fq;return min(d,df)-k*k*6.25;}
void main(){
vec2 u=gl_FragCoord.xy/400.-.5;vec3 ro=vec3(0,3.7,3),rd=normalize(vec3(u.x,u.y*.62-.84,-u.y*.78-.68)),L=vec3(.36,.88,.31),H=normalize(L-rd);
vec3 J=vec3(.06,.38,.39),G=vec3(.96,.76,.38),bg=J*.12;
float td=-ro.y/rd.y,sv=1.,ts=.08,t=2.1,d=1.;vec3 p=ro+rd*td;float fr=dot(p.xz,p.xz);
vec3 wt=Wf(p.xz);float crv=Wf(p.xz+wt.gb*.34).r;
for(int i=0;i<10;i++){d=M(p+L*ts);sv=min(sv,6.*d/ts);ts+=clamp(d,.07,.24);}
vec3 col=mix(bg,(J*.8*exp(-fr*.22)*(1.+crv*.55)+G*(pow(max(crv*3.6,0.),1.5)+length(wt.gb)*.38))*max(sv,.24),smoothstep(5.1,3.24,fr));
for(int i=0;i<44;i++)t+=(d=M(p=ro+rd*t))*.88;
if(d<.004&&t<td){td=t;vec3 N=normalize(Q);float ny=max(N.y,0.);
col=mix(mix(G*.2+.8,J*(.48+.95*ny)*(.86+.14*sin(S*50.-N.y*8.)),smoothstep(-.3,.3,N.y)),G,F*.84+smoothstep(.3,0.,abs(N.y))*(1.-S)*.68)*(.34+.74*max(dot(N,L),0.)+F*.35)
+pow(max(dot(N,H),0.),36.)*.68+G*max(Wf(p.xz).r,0.)*ny*1.3;}
if((t=(1.-ro.y)/rd.y)<td){p=ro+rd*t;wt=Wf(p.xz);
col+=smoothstep(3.8,2.1,dot(p.xz,p.xz))*(pow(max(dot(normalize(vec3(-wt.g,.385,-wt.b)),H),0.),36.)*min(length(wt.gb)*4.5,.75)+J*max(wt.r,0.)*.68);}
col=mix(bg,col,exp((3.-td)*.1));gl_FragColor=vec4(col/(1.+col*.42),1.);}`;

function setup() {
  createCanvas(400, 400, WEBGL); noStroke(); sh = createFilterShader(FRAG);
  img = createImage(64, 64); img.loadPixels(); img.pixels.fill(128);
}

function draw() {
  for (let sub = 0; sub < 54; sub++) {
    T += IMPULSE * DT;
    const F = P.map(() => [0, 0, 0]), rm = IMPULSE * (1 - Math.exp(-T));
    const pair = (i, j, v, s) => { F[i] = lin(F[i], v, 1, s); F[j] = lin(F[j], v, 1, -s); };
    let l1, u1;
    for (let i = 0; i < 17; i++) {
      const e2 = lin(P[i + 1], P[i]), l2 = Math.hypot(...e2), u2 = nrm(e2);
      pair(i, i + 1, u2, 1450 * (l2 - 0.125));
      if (i) {
        const t = nrm(lin(u1, u2, 1, 1)), b = nrm([t[2], 0, -t[0]]), s = i / 17, w = 1 - 0.4 * s * s, a = 7.2 * s - 4.1 * T;
        const M = lin(lin(cr(t, b), b, ((0.34 + 0.44 * S(2.6 * s)) * S(a - 4.1 * T) + 0.165 + 0.03 * S(0.5 * T)) * w, 0.14 * S(3.14 * s) * S(a + 1)), cr(u1, u2), rm);
        pair(i + 1, i, cr(M, u2), 6.2 * w / l2); pair(i - 1, i, cr(M, u1), 6.2 * w / l1);
      }
      l1 = l2; u1 = u2;
    }
    for (let i = 0; i < 18; i++) {
      const k = (P[i][2] * 13.4 + 32 | 0) * 64 + (P[i][0] * 13.4 + 32 | 0), t = nrm(lin(P[i + 1] || P[17], P[i - 1] || P[0]));
      let f = F[i];
      if (FIELD_TO_BODY) f = lin(f, [H1[k + 1] - H1[k - 1], -0.44 * H1[k], H1[k + 64] - H1[k - 64]], 1, -3.2);
      const dp = lin(f, t, 1, 3 * ANISO * (f[0] * t[0] + f[1] * t[1] + f[2] * t[2]));
      P[i] = lin(P[i], dp, 1, R);
      if (BODY_TO_FIELD) for (const d of [0, 0, -64, -1, 1, 64]) H1[k + d] += (cr(dp, t)[1] * 0.95 + dp[1] * 0.5) * R;
    }
  }
  for (let sub = 0; sub < 2; sub++) {
    for (let k = 65; k < 4031; k++) {
      const l1 = L5(H1, k);
      H2[k] = Math.hypot((k & 63) - 31.5, (k >> 6) - 31.5) < 29.5 ? H1[k] + 0.996 * (H1[k] - H0[k]) + 0.228 * l1 - 0.028 * L5(H0, k) : 0;
      if (sub) img.pixels.set([128 - l1 * 1800, 128 + (H1[k + 1] - H1[k - 1]) * 800, 128 + (H1[k + 64] - H1[k - 64]) * 800, 255], k * 4);
    }
    [H0, H1, H2] = [H1, H2, H0];
  }
  img.updatePixels(); shader(sh); sh.setUniform('P', P.flat()); sh.setUniform('W', img); plane(400);
}
