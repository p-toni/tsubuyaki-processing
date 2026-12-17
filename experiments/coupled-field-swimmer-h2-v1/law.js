// Ladder H2 — Pelagios: Unified 3D Coupled Wave-PDE <-> Embodied RFT Swimmer (micro-law Run 0)
const IMPULSE = globalThis.IMPULSE ?? 1, ANISO = globalThis.ANISO ?? 1;
const BODY_TO_FIELD = globalThis.BODY_TO_FIELD ?? 1, FIELD_TO_BODY = globalThis.FIELD_TO_BODY ?? 1;
const DT = 1 / 3240, CN = 1 + ANISO * 3, S = Math.sin;
const P = [...Array(18)].map((_, i) => [(8.5 - i) * 0.125, 0.58, -0.62]);
let [H0, H1, H2] = [0, 1, 2].map(() => new Float32Array(4096)), T = 0, sh, img;

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lin = (a, b, k = 1, l = -1) => a.map((v, j) => v * k + b[j] * l);
const nrm = (a) => lin(a, a, 1 / (Math.hypot(...a) || 1e-9), 0);
const tan = (i) => nrm(lin(P[i < 17 ? i + 1 : 17], P[i ? i - 1 : 0]));
const gi = (v) => Math.max(2, Math.min(61, v * 13.4 + 32 | 0));
const L9 = (H, k) => (4 * (H[k - 1] + H[k + 1] + H[k - 64] + H[k + 64]) + H[k - 65] + H[k - 63] + H[k + 63] + H[k + 65] - 20 * H[k]) / 6;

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
vec3 J=vec3(.06,.38,.39),G=vec3(.96,.76,.38),bg=vec3(.012,.042,.058);
float tf=-ro.y/rd.y,td=tf,sv=1.,ts=.08,t=2.1,d=1.;vec3 p=ro+rd*tf;float fr=length(p.xz);
vec3 wt=Wf(p.xz);float crv=Wf(p.xz+wt.gb*.34).r,ca=pow(max(crv*3.2,0.),1.55)+length(wt.gb)*.32;
for(int i=0;i<10;i++){float hs=M(p+L*ts);sv=min(sv,6.*hs/ts);ts+=clamp(hs,.07,.24);}sv=clamp(sv,.24,1.);
vec3 col=mix(bg,(J*.8*exp(-fr*fr*.22)*(1.+crv*.55)+G*ca*1.2)*sv,smoothstep(2.26,1.8,fr));
for(int i=0;i<44;i++)t+=(d=M(p=ro+rd*t))*.88;
if(d<.004&&t<tf){td=t;vec3 N=normalize(Q);float ny=max(N.y,0.);
col=mix(mix(G*.2+.8,J*(.48+.95*ny)*(.86+.14*sin(S*50.-N.y*8.)),smoothstep(-.3,.3,N.y)),G,F*.84+smoothstep(.3,0.,abs(N.y))*(1.-S)*.68)*(.34+.74*max(dot(N,L),0.)+F*.35)
+pow(max(dot(N,H),0.),36.)*.68+G*max(Wf(p.xz).r*2.2,0.)*ny*.6;}
float tw=(1.-ro.y)/rd.y;
if(tw<td){p=ro+rd*tw;vec3 ws=Wf(p.xz);
col+=smoothstep(1.95,1.45,length(p.xz))*(pow(max(dot(normalize(vec3(-ws.g*2.6,1.,-ws.b*2.6)),H),0.),36.)*min(length(ws.gb)*6.,1.)*.75+J*max(ws.r*1.5,0.)*.45);}
col=mix(bg,col,exp(-max(td-3.,0.)*.1));gl_FragColor=vec4(col/(1.+col*.42),1.);}`;

function setup() {
  createCanvas(400, 400, WEBGL); noStroke(); sh = createFilterShader(FRAG);
  img = createImage(64, 64); img.loadPixels(); img.pixels.fill(128); img.updatePixels();
}

function draw() {
  const prev = P.slice();
  for (let sub = 0; sub < 54; sub++) {
    T += IMPULSE * DT;
    const F = P.map(() => [0, 0, 0]), rm = IMPULSE * (1 - Math.exp(-T)), st = 0.165 + 0.03 * S(0.5 * T);
    const pair = (i, j, v, s) => { F[i] = lin(F[i], v, 1, s); F[j] = lin(F[j], v, 1, -s); };
    let e1, d1, u1;
    for (let i = 0; i < 17; i++) {
      const e2 = lin(P[i + 1], P[i]), d2 = dot(e2, e2), l2 = Math.hypot(...e2), u2 = lin(e2, e2, 1 / l2, 0);
      pair(i, i + 1, e2, 1450 * (1 - 0.125 / l2));
      if (i) {
        const t = nrm(lin(u1, u2, 1, 1)), b = nrm([t[2], 0, -t[0]]), s = i / 17, w = 1 - 0.4 * s * s;
        const M = lin(lin(cr(t, b), b, rm * ((0.34 + 0.44 * S(2.6 * s)) * S(7.2 * s - 8.2 * T) + st) * w, rm * 0.14 * S(3.14 * s) * S(7.2 * s - 4.1 * T + 1)), cr(u1, u2), 6.2 * w, -6.2 * w);
        pair(i + 1, i, cr(M, e2), 1 / d2); pair(i - 1, i, cr(M, e1), 1 / d1);
      }
      e1 = e2; d1 = d2; u1 = u2;
    }
    if (FIELD_TO_BODY) for (let i = 0; i < 18; i++) {
      const k = gi(P[i][2]) * 64 + gi(P[i][0]);
      F[i][0] -= 3.2 * (H1[k + 1] - H1[k - 1]); F[i][1] += 1.4 * H1[k]; F[i][2] -= 3.2 * (H1[k + 64] - H1[k - 64]);
    }
    for (let i = 0; i < 18; i++) {
      const t = tan(i);
      P[i] = lin(lin(P[i], F[i], 1, DT / CN), t, 1, DT * dot(F[i], t) * (1 - 1 / CN));
    }
  }
  if (BODY_TO_FIELD) for (let i = 0; i < 18; i++) {
    const dp = lin(P[i], prev[i]), t = tan(i), lat = (dp[2] * t[0] - dp[0] * t[2]) * 1.4 + dp[1] * 0.7, c = gi(P[i][2]) * 64 + gi(P[i][0]);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) H1[c + dz * 64 + dx] += lat / (1 + dx * dx + dz * dz);
  }
  img.loadPixels();
  const px = img.pixels;
  for (let sub = 0; sub < 2; sub++) {
    for (let k = 65; k < 4031; k++) {
      const l1 = L9(H1, k);
      H2[k] = Math.hypot((k & 63) - 31.5, (k >> 6) - 31.5) < 29.5 ? H1[k] + 0.996 * (H1[k] - H0[k]) + 0.2 * l1 + 0.025 * (l1 - L9(H0, k)) : 0;
      if (sub) px.set([128 - l1 * 1800, 128 + (H1[k + 1] - H1[k - 1]) * 800, 128 + (H1[k + 64] - H1[k - 64]) * 800, 255], k * 4);
    }
    [H0, H1, H2] = [H1, H2, H0];
  }
  img.updatePixels(); shader(sh); sh.setUniform('P', P.flat()); sh.setUniform('W', img); plane(400);
}
