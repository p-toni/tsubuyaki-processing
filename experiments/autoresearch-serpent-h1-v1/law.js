// Ladder H1 — 3D Viscous RFT Sea-Serpent (micro-law)
const IMPULSE = globalThis.IMPULSE ?? 1, ANISO = globalThis.ANISO ?? 1;
const CN = 1 + ANISO * 2.2, S = Math.sin, X = [], Z = [];
let T = 0, cx = 0, cz = 0, sh;

const FRAG = `precision highp float;uniform vec3 P[18];uniform vec2 C;uniform float T;vec3 Q;
float cs(vec2 p){p=sin(p*2.+T*.2+cos(p.yx*2.6-T*.2));return pow(1.-abs(p.x+p.y)*.5,4.);}
float M(vec3 p){float d=9.,S=0.,e;
for(int i=0;i<17;i++){vec3 b=P[i+1]-P[i],q=p-P[i];
float h=clamp(dot(q,b)*51.,0.,1.),s=(float(i)+h)/17.;
q-=b*h;e=length(q)-.11+.09*s;if(e<d){d=e;S=s;Q=q;}}
vec3 f=Q;f.y-=clamp(f.y,0.,(.18-.16*S)*step(.12,S));
e=length(f)-.02;if(e<d){d=e;Q=f;}return d;}
void main(){
vec2 u=gl_FragCoord.xy/400.-.5;vec3 o=vec3(0.,2.6,2.7),r=normalize(vec3(u.x,u.y*.8-.8,-u.y*.6-1.)),L=vec3(.4,.9,.3),J=vec3(.05,.38,.35),G=vec3(.9,.75,.4);
float f=-2.6/r.y,t=1.8,h;vec3 p=o+r*f;vec2 w=p.xz+C,g=fract(w);
vec3 c=(mix(J+.2,G,.6)*(.86+.14*step(.03,min(g.x,g.y)))+cs(w)*.7)*(.4+.6*clamp(M(p+L*.66)*4.+.2,0.,1.));
for(int i=0;i<36;i++)t+=(h=M(p=o+r*t))*.9;
if(h<.01&&t<f){f=t;vec3 N=normalize(Q);float y=max(N.y,0.),F=step(length(Q),.024);
c=mix(mix(G*.8+.2,J*(.5+y),min(y*2.,1.)),G,F)*(.4+.7*max(dot(N,L),0.)+F*.3)+pow(max(dot(N,normalize(L-r)),0.),32.)*.8+cs(p.xz+C)*y*.45;}
gl_FragColor=vec4(mix(J*(1.5+r.y)+.1,c,exp(-f*.14+.25)),1.);}`;

function setup() {
  createCanvas(400, 400, WEBGL); noStroke(); sh = createFilterShader(FRAG);
  for (let i = 0; i < 18; i++) X[i] = (8.5 - i) * 0.112, Z[i] = (i - 8.5) * 0.084;
}

function draw() {
  for (let sub = 0; sub < 36; sub++) {
    T += IMPULSE / 2160;
    const fx = Array(18).fill(0), fz = Array(18).fill(0);
    const A = (i, j, a, b) => (fx[i] += a, fx[j] -= a, fz[i] += b, fz[j] -= b);
    let x1, z1;
    for (let i = 0; i < 17; i++) {
      const x2 = X[i + 1] - X[i], z2 = Z[i + 1] - Z[i], fs = 23000 * (x2 * x2 + z2 * z2 - 0.0196);
      A(i, i + 1, x2 * fs, z2 * fs);
      if (i) {
        const s = i / 17, m = 210 * (Math.min(T, 1) * (0.55 * S(7.6 * s - 6.6 * T) + 0.06 * S(0.5 * T)) * (1 - 0.5 * s * s) - 51 * (z1 * x2 - x1 * z2));
        A(i + 1, i, m * z2, -m * x2);
        A(i - 1, i, m * z1, -m * x1);
      }
      x1 = x2; z1 = z2;
    }
    for (let i = 0; i < 18; i++) {
      const tx = X[i < 17 ? i + 1 : 17] - X[i ? i - 1 : 0], tz = Z[i < 17 ? i + 1 : 17] - Z[i ? i - 1 : 0];
      const p = (fx[i] * tx + fz[i] * tz) / (tx * tx + tz * tz) * (1 - 1 / CN);
      X[i] += (fx[i] / CN + tx * p) / 2160;
      Z[i] += (fz[i] / CN + tz * p) / 2160;
    }
  }
  let sx = 0, sz = 0, U = [];
  for (let i = 0; i < 18; i++) sx += X[i], sz += Z[i], U.push(X[i] - cx, 0.58, Z[i] - cz);
  cx += (sx / 18 - cx) * 0.14; cz += (sz / 18 - cz) * 0.14;
  shader(sh); sh.setUniform('P', U); sh.setUniform('C', [cx, cz]); sh.setUniform('T', T); plane(400, 400);
}
