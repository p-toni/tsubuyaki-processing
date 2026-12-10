// Brief B3 — 3D Viscous Resistive Force Theory Undulating Sea-Serpent (micro-law)
// Overdamped Gray & Hancock RFT (C_perp = C_par * (1 + ANISO * (ratio - 1))):
// 17 inextensible links + self-equilibrated 3D traveling muscular curvature wave
// rendered via seamless tapered capsule + dorsal fin SDF raymarching over sunlit caustics.
const IMPULSE = globalThis.IMPULSE ?? 1, ANISO = globalThis.ANISO ?? 1;
const N = 18, L0 = 0.14, DT = 1 / 2160, CN = 1 + ANISO * 2.2, S = Math.sin;
const P = Array.from({ length: N }, (_, i) => [(8.5 - i) * 0.112, 0.58, (8.5 - i) * -0.084]), C = [0, 0];
let T = 0, sh;

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lin = (a, b, k = 1, l = -1) => [a[0] * k + b[0] * l, a[1] * k + b[1] * l, a[2] * k + b[2] * l];
const nrm = (a) => lin(a, a, 1 / Math.sqrt(dot(a, a)), 0);
const add = (a, b, s) => { for (let j = 0; j < 3; j++) a[j] += b[j] * s; };

const FRAG = `precision highp float;uniform vec3 P[18];uniform vec2 C;uniform float T;
float sm(float a,float b){float h=max(.04-abs(a-b),0.)/.04;return min(a,b)-h*h*.01;}
float cs(vec2 p){vec2 q=p*2.+T*.2,r=vec2(q.x-q.y,q.x+q.y)*.9-T*.2;q=sin(q+.7*cos(q.yx*1.3));r=sin(r+.7*cos(r.yx*1.3));
return pow(max(0.,1.-.25*(abs(q.x+q.y)+abs(r.x+r.y))),4.);}
vec3 M(vec3 p){float d=99.,sb=0.,rb=0.;vec3 qb;
for(int i=0;i<17;i++){vec3 a=P[i],ba=P[i+1]-a,pa=p-a;
float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.),s=(float(i)+h)/17.;vec3 q=pa-ba*h;
float r=(.11-.09*s)*sqrt(min(s*11.+.22,1.)),db=length(q)-r;
if(db<d){d=db;sb=s;rb=r;qb=q;}}
float k=smoothstep(.1,.24,sb),df=length(qb-vec3(0.,clamp(qb.y,0.,(rb+.07*(1.-sb))*k),0.))-.018;
return vec3(sm(d,df),sb,smoothstep(.01,-.01,df-d));}
void main(){
vec2 u=gl_FragCoord.xy/400.-.5;vec3 ro=vec3(0.,2.62,2.72),rd=normalize(vec3(u.x,u.y*.8-.78,-u.y*.6-1.04)),L=vec3(.36,.88,.31);
vec3 J=vec3(.05,.37,.35),G=vec3(.93,.76,.42),W=vec3(.96,.94,.84),bg=mix(J*.8,J*1.7+.2,smoothstep(-.4,.2,rd.y));
float tf=-ro.y/rd.y,td=tf,sv=1.,ts=.06;vec3 fp=ro+rd*tf;vec2 w=fp.xz+C,gc=abs(fract(w-.5)-.5)/(tf*.007+.01);
vec3 fl=mix(J+.2,G*.6+.35,.5+.5*sin(w.x*.4+cos(w.y*.4)*1.6))*(.9+.1*cos(w.x*6.+sin(w.y*2.)));
for(int i=0;i<12;i++){float hs=M(fp+L*ts).x;sv=min(sv,6.*hs/ts);ts+=clamp(hs,.06,.2);}sv=clamp(sv,.24,1.);
vec3 col=mix(fl,J*.7,smoothstep(1.5,0.,min(gc.x,gc.y))*.2)*mix(.45,1.,sv)+W*cs(w)*.7*sv;
float bd=2.04*rd.y+2.72*rd.z,dc=bd*bd-8.14;
if(dc>0.){float sq=sqrt(dc),t=-bd-sq,tm=min(tf,-bd+sq);vec3 h=vec3(1.);
for(int i=0;i<46;i++){h=M(ro+rd*t);if(h.x<.002||t>tm)break;t+=h.x*.85;}
if(h.x<.002&&t<tf){td=t;vec3 p=ro+rd*t;vec2 e=vec2(.005,-.005);
vec3 N=normalize(e.xyy*M(p+e.xyy).x+e.yyx*M(p+e.yyx).x+e.yxy*M(p+e.yxy).x+e.xxx*M(p+e.xxx).x);
float s=h.y,ny=max(N.y,0.),sc=.85+.15*sin(s*50.-N.y*8.);
vec3 al=mix(W*.9,J*(.35+.9*ny)*sc,smoothstep(-.3,.3,N.y));
al=mix(al,G,smoothstep(.3,0.,abs(N.y-.06))*(1.-s)*.75);
al=mix(al,mix(J*1.4,G,.35+s*.5),h.z*.85);
col=al*(.35+.75*max(dot(N,L),0.))*clamp(M(p+N*.05).x*12.+.5,.4,1.)+G*h.z*.4+(J+.35)*pow(1.-max(dot(N,-rd),0.),3.)*.5
+W*(max(-N.y,0.)*.2+pow(max(dot(N,normalize(L-rd)),0.),40.)*.8+cs(p.xz+C+p.y*L.xz)*ny*.45);}}
col=mix(bg,col,exp(-td*.14+.25));gl_FragColor=vec4(col/(1.+col*.12),1.);}`;

function stepRFT() {
  for (let sub = 0; sub < 36; sub++) {
    T += IMPULSE * DT;
    const F = P.map(() => [0, 0, 0]), rm = IMPULSE * (1 - Math.exp(-T)), st = 0.065 * S(0.5 * T - 0.5);
    const pair = (i, j, v, s) => { add(F[i], v, s); add(F[j], v, -s); };
    let e1, d1, u1;
    for (let i = 0; i < N - 1; i++) {
      const e2 = lin(P[i + 1], P[i]), d2 = dot(e2, e2), l2 = Math.sqrt(d2), u2 = nrm(e2);
      pair(i, i + 1, e2, 900 * (l2 - L0) / l2);
      if (i) {
        const t = nrm(lin(u1, u2, 1, 1)), b = nrm([t[2], 0, -t[0]]), u = cr(t, b), k = cr(u1, u2), s = i / 17, w = 1 - 0.5 * s * s;
        const M = lin(u, b,
          4.8 * w * (rm * ((0.3 + 0.48 * S(2.6 * s)) * w * S(7.6 * s - 6.6 * T) + st * w) - dot(k, u)),
          4.8 * w * (rm * 0.14 * S(3.14 * s) * S(7.6 * s - 3.3 * T + 1) - dot(k, b)));
        pair(i + 1, i, cr(M, e2), 1 / d2);
        pair(i - 1, i, cr(M, e1), 1 / d1);
      }
      e1 = e2; d1 = d2; u1 = u2;
    }
    for (let i = 0; i < N; i++) {
      const t = nrm(lin(P[i < 17 ? i + 1 : 17], P[i ? i - 1 : 0]));
      add(P[i], t, DT * dot(F[i], t) * (1 - 1 / CN));
      add(P[i], F[i], DT / CN);
    }
  }
  for (let k = 0; k < 2; k++) C[k] += (P.reduce((a, p) => a + p[k * 2], 0) / N - C[k]) * 0.14;
}

function setup() { createCanvas(400, 400, WEBGL); noStroke(); sh = createFilterShader(FRAG); }

function draw() {
  stepRFT(); shader(sh);
  sh.setUniform('P', P.flatMap((p) => [p[0] - C[0], p[1], p[2] - C[1]]));
  sh.setUniform('C', C); sh.setUniform('T', T); plane(400, 400);
}
