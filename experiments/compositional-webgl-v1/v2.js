// Mobula v2 — Rung 8 Compositional WebGL2/GLSL micro-law (Kirchhoff-Routh + Band-Limited Obsidian RefMap + Flexing Manta SDF)
const W = 400, R = 182, MV = 20, COUPLING = 1, INTER_WAKE = 1;
let V, vp = 0, sw, fb, ping = 0, sh, sP;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const cap = (o, l, x = 'x', y = 'y') => { const r = Math.hypot(o[x], o[y]); if (r > l) { o[x] *= l / r; o[y] *= l / r; } };

const VERT = `attribute vec3 aPosition;attribute vec2 aTexCoord;varying vec2 vUv;void main(){vUv=aTexCoord;gl_Position=vec4(aPosition.xy*2.-1.,0.,1.);}`;

const FRAG = `precision highp float;varying vec2 vUv;uniform int uP,uN;uniform vec4 uV[20],uS[2];uniform sampler2D uA;
vec3 fld(vec2 p){float u=0.,v=0.,w=0.;for(int k=0;k<20;k++){if(k>=uN)break;vec4 q=uV[k];float r2=dot(q.xy,q.xy);for(int m=0;m<2;m++){if(m==1&&r2<1e-4)continue;float s=m==1?33124./r2:1.,md=q.w*s;vec2 d=p-q.xy*s;float dd=dot(d,d)+md,f=(m==1?-q.z:q.z)/dd;u-=d.y*f;v+=d.x*f;w+=2.*f*md/dd;}}return vec3(u,v,w);}
void main(){
  vec2 p=(vUv-.5)*vec2(400.,-400.),t=vec2(.0025,0.);float rad=length(p);
  if(uP==0){gl_FragColor=vec4(p/200.,0.,1.);return;}
  if(uP==1){vec3 f=fld(p),pv=texture2D(uA,clamp(.5+(p-fld(p-f.xy*.18).xy*.36)*vec2(t.x,-t.x),.001,.999)).rgb;gl_FragColor=vec4(mix(pv.rg,p/200.,.002),clamp(pv.b*.985+smoothstep(.04,.28,abs(f.z))*.06,0.,1.),1.);return;}
  vec3 st=texture2D(uA,vUv).rgb;vec2 X=st.rg*200.;float rX=length(X),S=(length(texture2D(uA,vUv+t).rg-st.rg)+length(texture2D(uA,vUv+t.yx).rg-st.rg))*120.,bl=exp(-.025*S*S);
  float m=pow(.5+.5*sin(rX*.12+.7*sin(2.*atan(X.y,X.x))),3.)*bl*smoothstep(182.,45.,rX);
  vec3 c=(.03+.45*m+st.b*(.55+.7*m+.15*S*bl))*vec3(.1,.6,1.);
  for(int i=0;i<2;i++){vec4 s=uS[i];vec2 q=mat2(cos(s.z),-sin(s.z),sin(s.z),cos(s.z))*(p-s.xy);float u=(16.-q.x)/70.;
    if(u>0.&&u<1.){float ay=abs(q.y-u*u*12.*sin(s.w-5.*u)),bd=ay-25.*(1.+.2*sin(s.w-4.*u))*pow(sin(3.14*clamp(u/.56,0.,1.)),1.5)-4.*(1.-u)*sin(3.14*u);
      if(bd<3.){float ins=smoothstep(1.5,-2.,bd),rm=exp(-bd*bd*.4),sp=exp(-ay*ay*.2)*(1.-u),vn=pow(.5+.5*cos(ay*.7-u*16.+sin(s.w)),5.)*ins;
        c=mix(c,c*.4+vec3(1.,.7-.3*float(i),.3+.3*float(i))*(.4+.6*(sp+vn)+rm)+.4*(rm+sp),clamp(.7*ins+.9*rm,0.,1.));}}}
  gl_FragColor=vec4(c*smoothstep(183.,182.,rad)+.4*exp(-pow(rad-182.,2.)),1.);
}`;

function evalF(px, py) {
  let u = 0, v = 0, w = 0, vc = Math.min(MV, vp);
  for (let k = 0; k < vc; k++) {
    const o = k * 4, x = V[o], y = V[o + 1], g = V[o + 2], r2 = x * x + y * y;
    for (let m = 0; m < 2; m++) {
      if (m && r2 < 1e-4) continue;
      const sc = m ? (R * R) / r2 : 1, md = V[o + 3] * sc, dx = px - x * sc, dy = py - y * sc, dd = dx * dx + dy * dy + md, f = ((m ? -1 : 1) * g) / dd;
      u -= dy * f; v += dx * f; w += (2 * f * md) / dd;
    }
  }
  return [u, v, w];
}

function initState() {
  V = new Float32Array(MV * 4); vp = 0;
  sw = [0, 1].map((i) => ({ x: i ? 80 : -80, y: i ? 52 : -52, a: i ? -2.4 : 0.7, vx: 0, vy: 0, om: 0, ph: i ? 2.1 : 0.2, st: 0, pS: 0 }));
}

function stepPhysics() {
  for (let k = 0, vc = Math.min(MV, vp); COUPLING && k < vc; k++) {
    const o = k * 4, [u, v] = evalF(V[o], V[o + 1]);
    V[o] += u; V[o + 1] += v; cap(V, R - 8, o, o + 1); V[o + 3] += 0.42; V[o + 2] *= 0.996;
  }
  for (let i = 0; i < 2; i++) {
    const S = sw[i], O = sw[1 - i]; S.ph += 0.15 + i * 0.02; const ts = Math.sin(S.ph - 3.6);
    if (COUPLING) {
      const c = Math.cos(S.a), s = Math.sin(S.a), b = 0.15 - i * 0.3, hr = Math.hypot(S.x, S.y) + 1e-6, wf = clamp((hr - 96) / 14, 0, 3.8) / hr;
      const dx = O.x - S.x, dy = O.y - S.y, d = Math.hypot(dx, dy) + 1e-6, w = INTER_WAKE * clamp(0.8 - 100 / d, -4.8, 0.8) / d, sp = w < 0 ? -w * 12 : 0;
      const fx = c - s * b - S.x * wf + (dx - dy * 0.5) * w, fy = s + c * b - S.y * wf + (dy + dx * 0.5) * w;
      S.st += (clamp((c * fy - s * fx) / (Math.hypot(fx, fy) + 1), -0.9, 0.9) - S.st) * 0.1;
      if (S.pS * ts < 0) {
        const sg = ts > 0 ? 1 : -1, gM = 152 - i * 16 + 30 * Math.abs(S.st), k0 = (vp++ % MV) * 4;
        V.set([S.x - c * 32 - s * sg * 12, S.y - s * 32 + c * sg * 12, sg * gM, 480], k0);
        cap(V, R - 8, k0, k0 + 1); S.vx += c * 0.007 * gM; S.vy += s * 0.007 * gM; S.om += S.st * 0.05;
      }
      const ab = evalF(S.x, S.y);
      S.vx = S.vx * 0.86 + c * 0.12 + ab[0] * 0.06 * INTER_WAKE - dx * sp;
      S.vy = S.vy * 0.86 + s * 0.12 + ab[1] * 0.06 * INTER_WAKE - dy * sp;
      S.om = (S.om + S.st * 0.015 + ab[2] * 0.15 * INTER_WAKE) * 0.82;
      S.x += S.vx + ab[0] * 0.25; S.y += S.vy + ab[1] * 0.25; cap(S, R - 50); S.a += S.om;
    }
    S.pS = ts;
  }
}

const U = (p, a) => { shader(sh); sh.setUniform('uP', p); for (const k in a) sh.setUniform(k, a[k]); rect(0, 0, 1, 1); };

function setup() {
  createCanvas(W, W, WEBGL); pixelDensity(1);
  const fmt = drawingContext.getExtension('EXT_color_buffer_float') ? FLOAT : HALF_FLOAT;
  initState(); sP = new Float32Array(8); sh = createShader(VERT, FRAG);
  fb = [0, 1].map(() => createFramebuffer({ format: fmt, depth: false, textureFiltering: LINEAR }));
  fb[0].begin(); U(0, {}); fb[0].end();
}

function draw() {
  if (frameCount > 1) {
    stepPhysics();
    if (COUPLING) { const nx = 1 - ping; fb[nx].begin(); U(1, { uN: Math.min(MV, vp), uV: V, uA: fb[ping] }); fb[nx].end(); ping = nx; }
  }
  sw.map((S, i) => sP.set([S.x, S.y, S.a, S.ph], i * 4));
  U(2, { uS: sP, uA: fb[ping] });
}
