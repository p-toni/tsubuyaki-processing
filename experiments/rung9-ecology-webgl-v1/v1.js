// Glaucus v1 — Rung 9 WebGL2/GLSL micro-law (Dual-Tone Mineral RefMap + Soft-Rimmed Flexing Rays + 72 Schooling Lanternfish)
const W = 400, R = 182, MV = 20, NP = 72, COUPLING = 1, INTER_WAKE = 1, SENSORY = 1;
let V, P, vp = 0, sw, fb, ping = 0, sh, sP;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const cap = (o, l, x = 'x', y = 'y') => { const r = Math.hypot(o[x], o[y]); if (r > l) { o[x] *= l / r; o[y] *= l / r; } };

const VERT = `attribute vec3 aPosition;attribute vec2 aTexCoord;varying vec2 vUv;void main(){vUv=aTexCoord;gl_Position=vec4(aPosition.xy*2.-1.,0.,1.);}`;

const FRAG = `precision highp float;varying vec2 vUv;uniform int uP,uN;uniform vec4 uV[20],uS[2];uniform sampler2D uA;
vec3 fld(vec2 p){float u=0.,v=0.,w=0.;for(int k=0;k<20;k++){if(k>=uN)break;vec4 q=uV[k];float r2=dot(q.xy,q.xy);for(int m=0;m<2;m++){if(m==1&&r2<1e-4)continue;float s=m==1?33124./r2:1.,md=q.w*s;vec2 d=p-q.xy*s;float dd=dot(d,d)+md,f=(m==1?-q.z:q.z)/dd;u-=d.y*f;v+=d.x*f;w+=2.*f*md/dd;}}return vec3(u,v,w);}
void main(){
  vec2 p=(vUv-.5)*vec2(400.,-400.),t=vec2(.0025,0.);float rad=length(p);
  if(uP==0){gl_FragColor=vec4(p/200.,0.,1.);return;}
  if(uP==1){vec3 f=fld(p),pv=texture2D(uA,clamp(.5+(p-fld(p-f.xy*.18).xy*.36)*vec2(t.x,-t.x),.001,.999)).rgb;gl_FragColor=vec4(mix(pv.rg,p/200.,.002),clamp(pv.b*.985+smoothstep(.04,.28,abs(f.z))*.06,0.,1.),1.);return;}
  vec3 st=texture2D(uA,vUv).rgb;vec2 X=st.rg*200.;float rX=length(X),S=(length(texture2D(uA,vUv+t).rg-st.rg)+length(texture2D(uA,vUv+t.yx).rg-st.rg))*120.,bl=exp(-.024*S*S);
  float ph=rX*.105+.9*sin(X.x*.038)*cos(X.y*.038),env=bl*smoothstep(182.,40.,rX),m=pow(.5+.5*sin(ph),3.)*env,g=pow(.5+.5*sin(ph+2.5),4.)*env;
  vec3 c=.014+m*vec3(.07,.38,.62)+g*vec3(.42,.3,.14)+st.b*(vec3(.08,.56,.92)*(.55+.6*m)+vec3(.9,.7,.35)*(.18*S*bl));
  for(int i=0;i<2;i++){vec4 s=uS[i];vec2 q=mat2(cos(s.z),-sin(s.z),sin(s.z),cos(s.z))*(p-s.xy);float u=(17.-q.x)/74.;
    if(u>0.&&u<1.){float ay=abs(q.y-u*u*12.*sin(s.w-5.*u)),bd=ay-25.*(1.+.2*sin(s.w-4.*u))*pow(sin(3.14*clamp(u/.54,0.,1.)),1.4)-3.5*(1.-u)*sin(3.14*u);
      if(bd<3.){float ins=smoothstep(2.,-3.,bd),rm=exp(-bd*bd*.45)*.45,sp=exp(-ay*ay*.2)*(1.-u),vn=pow(.5+.5*cos(ay*.7-u*16.+sin(s.w)),5.)*ins;
        vec3 pal=vec3(1.,.74-.3*float(i),.32+.3*float(i));c=mix(c,c*.36+pal*(.38+.6*(sp+vn)+rm)+.25*sp,clamp(.72*ins+rm,0.,1.));}}}
  gl_FragColor=vec4(c*smoothstep(183.,181.,rad)+.32*exp(-pow(rad-182.,2.)),1.);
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
  V = new Float32Array(MV * 4); P = new Float32Array(NP * 4); vp = 0;
  sw = [0, 1].map((i) => ({ x: i ? 84 : -84, y: i ? 54 : -54, a: i ? -2.4 : 0.7, vx: 0, vy: 0, om: 0, ph: i ? 2.1 : 0.2, st: 0, pS: 0 }));
  for (let j = 0; j < NP; j++) {
    const th = (j * 6.283) / NP + (j % 3) * 0.12, rr = 34 + (j % 6) * 14;
    P.set([Math.cos(th) * rr, Math.sin(th) * rr, -Math.sin(th) * 0.9, Math.cos(th) * 0.9], j * 4);
  }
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
  for (let j = 0; COUPLING && j < NP; j++) {
    const o = j * 4, x = P[o], y = P[o + 1], [fu, fv] = evalF(x, y);
    let ax = -x * 0.0018 - y * 0.003 + fu * 0.15, ay = -y * 0.0018 + x * 0.003 + fv * 0.15;
    for (let i = 0; i < 2; i++) {
      const rx = x - sw[i].x, ry = y - sw[i].y, rd = Math.hypot(rx, ry) + 1e-6;
      if (SENSORY && rd < 66) { const ev = (66 / rd - 1) * 1.4; ax += (rx / rd) * ev; ay += (ry / rd) * ev; }
    }
    P[o + 2] = P[o + 2] * 0.86 + ax; P[o + 3] = P[o + 3] * 0.86 + ay;
    P[o] += P[o + 2] + fu * 0.45; P[o + 1] += P[o + 3] + fv * 0.45; cap(P, R - 10, o, o + 1);
  }
}

const U = (p, a) => { shader(sh); sh.setUniform('uP', p); for (const k in a) sh.setUniform(k, a[k]); noStroke(); rect(0, 0, 1, 1); };

function setup() {
  createCanvas(W, W, WEBGL); pixelDensity(1);
  const g = drawingContext, fmt = g.getExtension('EXT_color_buffer_float') ? FLOAT : HALF_FLOAT; g.disable(g.DEPTH_TEST);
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
  resetShader(); stroke(255, 240, 200, 210); strokeWeight(1.8);
  beginShape(LINES);
  for (let j = 0; j < NP; j++) { const o = j * 4, x = P[o], y = P[o + 1], l = 5 / (Math.hypot(P[o + 2], P[o + 3]) + 0.6); vertex(x, y); vertex(x - P[o + 2] * l, y - P[o + 3] * l); }
  endShape();
}
