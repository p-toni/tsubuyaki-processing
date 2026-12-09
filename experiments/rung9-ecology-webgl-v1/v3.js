// Glaucus v3 — Rung 9 WebGL2/GLSL micro-law (Obsidian Dual-Tone RefMap + Soft-Rimmed Flexing Rays + Arena-Wide Cohesive Schooling Pods)
const W = 400, R = 182, MV = 20, NP = 72, COUPLING = 1, INTER_WAKE = 1, SENSORY = 1;
let V, P, vp = 0, sw, fb, ping = 0, sh;
const cap = (o, l, x, y = x + 1) => { const r = Math.hypot(o[x], o[y]); if (r > l) { o[x] *= l / r; o[y] *= l / r; } };

const FRAG = `precision highp float;uniform int uN;uniform vec4 uV[20],uS[2];uniform sampler2D uA;
vec3 fld(vec2 p){float u=0.,v=0.,w=0.;for(int k=0;k<20;k++){if(k>=uN)break;vec4 q=uV[k];float r2=max(dot(q.xy,q.xy),1e-4);for(int m=0;m<2;m++){float s=m==1?33124./r2:1.,md=q.w*s;vec2 d=p-q.xy*s;float dd=dot(d,d)+md,f=(m==1?-q.z:q.z)/dd;u-=d.y*f;v+=d.x*f;w+=2.*f*md/dd;}}return vec3(u,v,w);}
void main(){
  vec2 t=vec2(.0025,0.),uv=gl_FragCoord.xy*t.x,p=(uv-.5)*vec2(400.,-400.);float rd=length(p)-182.;
  if(uN==-1){gl_FragColor=vec4(p/200.,0.,1.);return;}
  if(uN>=0){vec3 f=fld(p),pv=texture2D(uA,clamp(uv-fld(p-f.xy*.2).xy*vec2(.001,-.001)*.8,.001,.999)).rgb;gl_FragColor=vec4(mix(pv.rg,p/200.,.001),min(1.,pv.b*.98+smoothstep(.04,.3,abs(f.z))*.04),1.);return;}
  vec3 st=texture2D(uA,uv).rgb;vec2 X=st.rg*200.;float rX=length(X),S=length(texture2D(uA,uv+t).rg-st.rg)+length(texture2D(uA,uv+t.yx).rg-st.rg),bl=exp(-400.*S*S);
  float a=sin(rX*.1+sin(X.x*.04)*cos(X.y*.04)),m=a*a*a*a*bl*smoothstep(200.,40.,rX);
  vec3 c=.01+m*.6*(a>0.?vec3(.1,.6,1.):vec3(1.,.7,.3))+st.b*.3*vec3(.1,.6,1.)+max(0.,S-.01)*16.*bl*vec3(1.,.7,.3);
  for(int i=0;i<2;i++){vec4 s=uS[i];vec2 q=mat2(cos(s.z),-sin(s.z),sin(s.z),cos(s.z))*(p-s.xy);float u=(16.-q.x)/72.;
    if(u>0.&&u<1.){float ww=sin(s.w-5.*u),ay=abs(q.y-u*u*12.*ww),sw=sin(3.14*min(u*2.,1.)),bd=ay-28.*(1.+.2*ww)*sw*sw-3.*(1.-u)*sin(3.14*u);
      if(bd<3.){float ins=smoothstep(2.,-2.,bd),rm=exp(-bd*bd*.4)*.4,sp=exp(-ay*ay*.2)*(1.-u),vn=.5+.5*cos(ay*.7-u*16.+ww);vn*=vn*vn*vn*ins;
        c=mix(c,c*.4+(i==0?vec3(1.,.7,.3):vec3(1.,.4,.6))*(.4+.6*(sp+vn)+rm),min(1.,.7*ins+rm));}}}
  gl_FragColor=vec4(c*smoothstep(1.,0.,rd)+.3*exp(-rd*rd),1.);
}`;

function evalF(px, py) {
  let u = 0, v = 0, w = 0, vc = Math.min(MV, vp) * 4;
  for (let o = 0; o < vc; o += 4) {
    const x = V[o], y = V[o + 1], g = V[o + 2], r2 = x * x + y * y;
    for (let m = 0; m < 2; m++) {
      if (m && r2 < 1e-4) continue;
      const sc = m ? 33124 / r2 : 1, md = V[o + 3] * sc, dx = px - x * sc, dy = py - y * sc, dd = dx * dx + dy * dy + md, f = ((m ? -1 : 1) * g) / dd;
      u -= dy * f; v += dx * f; w += (2 * f * md) / dd;
    }
  }
  return [u, v, w];
}

function initState() {
  V = new Float32Array(MV * 4); P = new Float32Array(NP * 4); vp = 0;
  sw = [-1, 1].map((s, i) => ({ x: 80 * s, y: 50 * s, a: i ? -2.4 : 0.7, vx: 0, vy: 0, ph: i ? 2 : 0.2, st: 0, pS: 0 }));
  for (let o = 0; o < NP * 4; o += 4) { const t = o * 0.02, r = 32 + (o % 24) * 4, c = Math.cos(t), s = Math.sin(t); P.set([c * r, s * r, -s, c], o); }
}

function stepPhysics() {
  for (let o = 0, vc = Math.min(MV, vp) * 4; COUPLING && o < vc; o += 4) {
    const [u, v] = evalF(V[o], V[o + 1]);
    V[o] += u; V[o + 1] += v; cap(V, R - 8, o); V[o + 3] += 0.4; V[o + 2] *= 0.996;
  }
  for (let i = 0; i < 2; i++) {
    const S = sw[i], O = sw[1 - i]; S.ph += 0.15 + i * 0.02; const ts = Math.sin(S.ph);
    if (COUPLING) {
      const c = Math.cos(S.a), s = Math.sin(S.a), wf = Math.hypot(S.x, S.y) > 96 ? 0.02 : 0;
      const dx = O.x - S.x, dy = O.y - S.y, d = Math.hypot(dx, dy) + 1e-6, w = INTER_WAKE * (0.8 - 100 / d) / d, sp = w < 0 ? -w * 12 : 0;
      const fx = -S.x * wf + (dx - dy * 0.5) * w, fy = -S.y * wf + (dy + dx * 0.5) * w;
      S.st += ((c * fy - s * fx) / (Math.hypot(fx, fy) + 1) - S.st) * 0.1;
      if (S.pS * ts < 0) {
        const sg = ts > 0 ? 1 : -1, k0 = (vp++ % MV) * 4;
        V.set([S.x - c * 32 - s * sg * 12, S.y - s * 32 + c * sg * 12, sg * (160 - i * 20), 480], k0);
        cap(V, R - 8, k0); S.vx += c; S.vy += s;
      }
      const ab = evalF(S.x, S.y);
      S.x += (S.vx = S.vx * 0.88 + c * 0.1 - dx * sp) + ab[0] * 0.3;
      S.y += (S.vy = S.vy * 0.88 + s * 0.1 - dy * sp) + ab[1] * 0.3;
      cap(S, R - 50, 'x', 'y'); S.a += 0.01 - i * 0.02 + S.st * 0.08 + ab[2] * 0.3 * INTER_WAKE;
    }
    S.pS = ts;
  }
  for (let o = 0; COUPLING && o < NP * 4; o += 4) {
    const x = P[o], y = P[o + 1], [fu, fv] = evalF(x, y), wb = Math.hypot(x, y) > 130 ? 0.01 : 0;
    let ax = -x * wb + fu * 0.3, ay = -y * wb + fv * 0.3;
    for (let q = 0; q < NP * 4; q += 4) {
      const dx = x - P[q], dy = y - P[q + 1], d = Math.hypot(dx, dy);
      if (d > 0.1 && d < 32) { const f = (d < 16 ? 1.5 / d - 0.1 : -0.002) / d; ax += dx * f + P[q + 2] * 0.002; ay += dy * f + P[q + 3] * 0.002; }
    }
    for (const S of sw) {
      const rx = x - S.x, ry = y - S.y, rd = Math.hypot(rx, ry) + 1e-6;
      if (SENSORY && rd < 64) { const ev = (64 / rd - 1) * 1.5 / rd; ax += rx * ev; ay += ry * ev; }
    }
    P[o] += (P[o + 2] = P[o + 2] * 0.88 + ax); P[o + 1] += (P[o + 3] = P[o + 3] * 0.88 + ay);
    cap(P, 2, o + 2); cap(P, R - 16, o);
  }
}

const U = (a) => { shader(sh); for (const k in a) sh.setUniform(k, a[k]); noStroke(); plane(W, W); };

function setup() {
  createCanvas(W, W, WEBGL); pixelDensity(1);
  initState(); sh = createFilterShader(FRAG);
  fb = [0, 1].map(() => createFramebuffer({ format: HALF_FLOAT, depth: false }));
  fb[0].begin(); U({ uN: -1 }); fb[0].end();
}

function draw() {
  if (frameCount > 1) {
    stepPhysics();
    if (COUPLING) { fb[ping = 1 - ping].begin(); U({ uN: Math.min(MV, vp), uV: V, uA: fb[1 - ping] }); fb[ping].end(); }
  }
  U({ uN: -2, uS: sw.flatMap((S) => [S.x, S.y, S.a, S.ph]), uA: fb[ping] });
  resetShader(); stroke('#def'); strokeWeight(2); beginShape(LINES);
  for (let o = 0; o < NP * 4; o += 4) { vertex(P[o], P[o + 1], 1); vertex(P[o] - P[o + 2] * 3, P[o + 1] - P[o + 3] * 3, 1); }
  endShape();
}
