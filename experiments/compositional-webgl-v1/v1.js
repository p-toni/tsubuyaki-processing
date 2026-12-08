// Mobula v1 — Rung 8 Compositional WebGL2/GLSL micro-law (Kirchhoff-Routh + Band-Limited Obsidian RefMap + Flexing Ray SDF)
const W = 400, R = 182, MV = 20, COUPLING = 1, INTER_WAKE = 1;
let V, vp = 0, sw, fb = [], ping = 0, sh, sP, sC;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const cap = (o, l) => { const r = Math.hypot(o.x, o.y); if (r > l) { o.x *= l / r; o.y *= l / r; } };

const VERT = `attribute vec3 aPosition;attribute vec2 aTexCoord;varying vec2 vUv;void main(){vUv=aTexCoord;gl_Position=vec4(aPosition.xy*2.-1.,0.,1.);}`;

const FRAG = `precision highp float;varying vec2 vUv;uniform int uP,uN;uniform vec4 uV[20],uS[2];uniform vec2 uC;uniform sampler2D uA;
vec3 fld(vec2 p){float u=0.,v=0.,w=0.;for(int k=0;k<20;k++){if(k>=uN)break;vec4 q=uV[k];float r2=dot(q.xy,q.xy);for(int m=0;m<2;m++){if(m==1&&r2<1e-4)continue;float s=m==1?33124./r2:1.,md=q.w*s;vec2 d=p-q.xy*s;float dd=dot(d,d)+md,f=(m==1?-q.z:q.z)/dd;u-=d.y*f;v+=d.x*f;w+=2.*f*md/dd;}}return vec3(u,v,w);}
void main(){
  vec2 p=(vUv-.5)*vec2(400.,-400.),t=vec2(.0025,0.);float rad=length(p);
  if(uP==0){gl_FragColor=vec4(p/200.,0.,1.);return;}
  if(uP==1){vec3 f=fld(p),pv=texture2D(uA,clamp(.5+(p-fld(p-f.xy*.18).xy*.36)*vec2(.0025,-.0025),.001,.999)).rgb;gl_FragColor=vec4(mix(pv.rg,p/200.,.0018),clamp(pv.b*.983+smoothstep(.04,.28,abs(f.z))*.055,0.,1.),1.);return;}
  vec3 st=texture2D(uA,vUv).rgb;vec2 X=st.rg*200.;float S=(length(texture2D(uA,vUv+t).rg-st.rg)+length(texture2D(uA,vUv+t.yx).rg-st.rg))*120.;
  float m=pow(.5+.5*sin(length(X)*.115+.7*sin(2.*atan(X.y,X.x))),3.)*exp(-.028*S*S)*smoothstep(176.,45.,length(X));
  float ft=smoothstep(.7,2.5,log(max(1.,S)))*(.22+.95*st.b)*exp(-.012*S*S);
  vec3 c=vec3(.008,.02,.045)+m*vec3(.06,.28,.48)+st.b*vec3(.08,.55,.95)*(.55+.7*m)+ft*vec3(.42,.86,1.)*.42;
  c/=1.+c*.25;
  for(int i=0;i<2;i++){vec4 s=uS[i];float cr=i==0?uC.x:uC.y;vec2 q=mat2(cos(s.z),-sin(s.z),sin(s.z),cos(s.z))*(p-s.xy);
    float u=(18.-q.x)/78.,uc=clamp(u,0.,1.),y=q.y-uc*uc*(11.*sin(s.w-5.2*uc)+16.*cr),ay=abs(y);
    float uw=clamp((uc-.03-.0022*ay*ay)/.48,0.,1.),ww=28.*(1.+.2*sin(s.w-.07*ay))*pow(sin(3.1416*uw),1.35);
    float wt=(6.5*exp(-pow((uc-.18)/.16,2.))+2.4*pow(1.-uc,1.4))*smoothstep(0.,.04,uc)*smoothstep(1.,.92,uc);
    float bd=max(ay-max(ww,wt),max(-u*78.,(u-1.)*78.));
    if(bd<3.5){float ins=smoothstep(1.6,-2.2,bd),rm=exp(-bd*bd*.38),spn=exp(-ay*ay*.22)*smoothstep(1.,.04,uc),vn=pow(.5+.5*cos(ay*.85-uc*18.+.7*sin(s.w)),6.)*smoothstep(1.,-9.,bd);
      vec3 pal=i==0?vec3(1.,.76,.34):vec3(1.,.42,.62),bc=pal*(.22+.55*spn+.48*vn+.95*rm)+vec3(1.,.95,.88)*(.35*spn*smoothstep(.55,.05,uc)+.45*rm);
      c=mix(c,c*.45+bc,clamp(.52*ins+.85*rm,0.,1.));}}
  gl_FragColor=vec4(clamp(c*smoothstep(183.,181.,rad)+.45*exp(-pow(rad-182.,2.)),0.,1.),1.);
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
  sw = [0, 1].map((i) => ({ x: i ? 80 : -80, y: i ? 52 : -52, a: i ? -2.42 : 0.72, vx: 0, vy: 0, om: 0, ph: i ? 2.1 : 0.2, st: 0, pS: 0 }));
}

function stepPhysics() {
  for (let k = 0, vc = Math.min(MV, vp); COUPLING && k < vc; k++) {
    const o = k * 4, [u, v] = evalF(V[o], V[o + 1]);
    V[o] += u; V[o + 1] += v;
    const vr = Math.hypot(V[o], V[o + 1]); if (vr > R - 7) { V[o] *= (R - 7) / vr; V[o + 1] *= (R - 7) / vr; }
    V[o + 3] += 0.42; V[o + 2] *= 0.996;
  }
  for (let i = 0; i < 2; i++) {
    const S = sw[i], O = sw[1 - i]; S.ph += 0.145 + i * 0.018; const ts = Math.sin(S.ph - 3.6);
    if (COUPLING) {
      const c = Math.cos(S.a), s = Math.sin(S.a), hr = Math.hypot(S.x, S.y) + 1e-6, wf = hr > 100 ? clamp((hr - 100) / 14, 0, 3.8) / hr : 0;
      const dx = O.x - S.x, dy = O.y - S.y, d = Math.hypot(dx, dy) + 1e-6, w = INTER_WAKE * clamp(0.8 - 102 / d, -4.8, 0.8) / d, sp = INTER_WAKE * clamp(76 / d - 1, 0, 9);
      const fx = c - s * (0.14 - i * 0.3) - S.x * wf + (dx - dy * 0.5) * w, fy = s + c * (0.14 - i * 0.3) - S.y * wf + (dy + dx * 0.5) * w;
      S.st += (clamp((c * fy - s * fx) / (Math.hypot(fx, fy) + 1), -0.9, 0.9) - S.st) * 0.11;
      if (S.pS * ts < 0) {
        const sg = ts > 0 ? 1 : -1, gM = 152 - i * 16 + 30 * Math.abs(S.st), ta = S.a + S.st * 0.45, k0 = (vp++ % MV) * 4;
        const vp0 = { x: S.x - Math.cos(ta) * 32 - Math.sin(ta) * sg * 12, y: S.y - Math.sin(ta) * 32 + Math.cos(ta) * sg * 12 };
        cap(vp0, R - 8); V.set([vp0.x, vp0.y, sg * gM, 480], k0);
        S.vx += c * 0.0068 * gM; S.vy += s * 0.0068 * gM; S.om += S.st * 0.048;
      }
      const ab = evalF(S.x, S.y), pr = ((S.vx += c * 0.09 + ab[0] * 0.055 * INTER_WAKE - dx * sp * 0.5) * c + (S.vy += s * 0.09 + ab[1] * 0.055 * INTER_WAKE - dy * sp * 0.5) * s) * 0.165;
      S.vx = S.vx * 0.78 + c * pr; S.vy = S.vy * 0.78 + s * pr;
      S.om = (S.om + S.st * 0.015 + ab[2] * 0.14 * INTER_WAKE) * 0.82;
      S.x += S.vx + ab[0] * 0.25; S.y += S.vy + ab[1] * 0.25; cap(S, R - 46); S.a += S.om;
    }
    S.pS = ts;
  }
}

const U = (p, a) => { shader(sh); sh.setUniform('uP', p); for (const k in a) sh.setUniform(k, a[k]); rect(0, 0, 1, 1); };

function setup() {
  createCanvas(W, W, WEBGL); pixelDensity(1); noStroke(); drawingContext.disable(drawingContext.DEPTH_TEST);
  const fmt = drawingContext.getExtension('EXT_color_buffer_float') && drawingContext.getExtension('OES_texture_float_linear') ? FLOAT : HALF_FLOAT;
  initState(); sP = new Float32Array(8); sC = new Float32Array(2);
  sh = createShader(VERT, FRAG);
  for (let i = 0; i < 2; i++) fb.push(createFramebuffer({ width: W, height: W, format: fmt, depth: false, textureFiltering: LINEAR }));
  fb[0].begin(); U(0, {}); fb[0].end();
}

function draw() {
  if (frameCount > 1) stepPhysics();
  for (let i = 0; i < 2; i++) { sP.set([sw[i].x, sw[i].y, sw[i].a, sw[i].ph], i * 4); sC[i] = sw[i].st; }
  if (frameCount > 1 && COUPLING) {
    const nx = 1 - ping; fb[nx].begin(); U(1, { uN: Math.min(MV, vp), uV: V, uA: fb[ping] }); fb[nx].end(); ping = nx;
  }
  U(2, { uS: sP, uC: sC, uA: fb[ping] });
}
