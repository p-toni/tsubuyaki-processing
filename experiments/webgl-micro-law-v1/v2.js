// Aequorea v2 — Rung 7 WebGL2/GLSL micro-law (Kirchhoff-Routh + Lagrangian Reference-Map FTLE)
const W = 400, R = 182, MV = 20, COUPLING = 1, INTER_WAKE = 1;
let V, vp = 0, sw, fb = [], ping = 0, sh, sP;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const cap = (o, l) => { const r = Math.hypot(o.x, o.y); if (r > l) { o.x *= l / r; o.y *= l / r; } };

const VERT = `attribute vec3 aPosition;attribute vec2 aTexCoord;varying vec2 vUv;void main(){vUv=aTexCoord;gl_Position=vec4(aPosition.xy*2.-1.,0.,1.);}`;

const FRAG = `precision highp float;varying vec2 vUv;uniform int uP,uN;uniform vec4 uV[20],uS[2];uniform sampler2D uA;
vec3 fld(vec2 p){float u=0.,v=0.,w=0.;for(int k=0;k<20;k++){if(k>=uN)break;vec4 q=uV[k];float r2=dot(q.xy,q.xy);for(int m=0;m<2;m++){if(m==1&&r2<1e-4)continue;float s=m==1?33124./r2:1.,md=q.w*s;vec2 d=p-q.xy*s;float dd=dot(d,d)+md,f=(m==1?-q.z:q.z)/dd;u-=d.y*f;v+=d.x*f;w+=2.*f*md/dd;}}return vec3(u,v,w);}
void main(){
  vec2 p=(vUv-.5)*vec2(400.,-400.),t=vec2(.0025,0.);float rad=length(p);
  if(uP==0){gl_FragColor=vec4(p/200.,0.,1.);return;}
  if(uP==1){vec3 f=fld(p),pv=texture2D(uA,clamp(.5+(p-fld(p-f.xy*.18).xy*.36)*vec2(.0025,-.0025),.001,.999)).rgb;gl_FragColor=vec4(pv.rg,clamp(pv.b*.987+smoothstep(.04,.26,abs(f.z))*.045,0.,1.),1.);return;}
  vec3 st=texture2D(uA,vUv).rgb;vec2 X=st.rg*200.;float S=(length(texture2D(uA,vUv+t).rg-st.rg)+length(texture2D(uA,vUv+t.yx).rg-st.rg))*140.;
  float m=pow(.5+.5*sin(length(X)*.14+sin(2.*atan(X.y,X.x))),2.)*smoothstep(160.,40.,length(X))/(1.+.16*min(10.,S));
  vec3 c=.02+m*vec3(.2,.55,.8)*(1.+.5*m)+st.b*vec3(.16,.76,1.)*.7+smoothstep(.65,2.4,log(max(1.,S)))*vec3(1.,.8,.45)*(.4+.5*m);
  for(int i=0;i<2;i++){vec4 s=uS[i];vec2 q=mat2(cos(s.z),-sin(s.z),sin(s.z),cos(s.z))*(p-s.xy);float u=clamp(-q.x/36.,0.,1.),bd=abs(q.y-u*u*3.*sin(s.w-4.*u))-13.*sin(3.14*sqrt(u))*(1.-.5*u);
    if(q.x<0.&&q.x>-36.&&bd<3.){float rm=exp(-bd*bd);c=mix(c,vec3(1.-.4*float(i),.8,.5+.5*float(i))*(.4+.85*rm+.2*cos(u*32.)),clamp(.5*smoothstep(1.,-2.,bd)+.85*rm,0.,1.));}}
  gl_FragColor=vec4(clamp(c*smoothstep(183.,181.,rad)+.5*exp(-pow(rad-182.,2.)),0.,1.),1.);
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

function stepPhysics() {
  for (let k = 0, vc = Math.min(MV, vp); COUPLING && k < vc; k++) {
    const o = k * 4, [u, v] = evalF(V[o], V[o + 1]);
    V[o] += u; V[o + 1] += v;
    const vr = Math.hypot(V[o], V[o + 1]); if (vr > R - 7) { V[o] *= (R - 7) / vr; V[o + 1] *= (R - 7) / vr; }
    V[o + 3] += 0.42; V[o + 2] *= 0.996;
  }
  for (let i = 0; i < 2; i++) {
    const S = sw[i], O = sw[1 - i]; S.ph += 0.165 + i * 0.02; const ts = Math.sin(S.ph - 4.2);
    if (COUPLING) {
      const c = Math.cos(S.a), s = Math.sin(S.a), hr = Math.hypot(S.x, S.y) + 1e-6, wf = hr > 106 ? clamp((hr - 106) / 14, 0, 3.8) / hr : 0;
      const dx = O.x - S.x, dy = O.y - S.y, d = Math.hypot(dx, dy) + 1e-6, w = INTER_WAKE * clamp(0.8 - 88 / d, -4.8, 0.8) / d, sp = INTER_WAKE * clamp(58 / d - 1, 0, 9);
      const fx = c - s * (0.15 - i * 0.32) - S.x * wf + (dx - dy * 0.5) * w, fy = s + c * (0.15 - i * 0.32) - S.y * wf + (dy + dx * 0.5) * w;
      S.st += (clamp((c * fy - s * fx) / (Math.hypot(fx, fy) + 1), -0.9, 0.9) - S.st) * 0.11;
      if (S.pS * ts < 0) {
        const sg = ts > 0 ? 1 : -1, gM = 148 - i * 16 + 30 * Math.abs(S.st), ta = S.a + S.st * 0.45, k0 = (vp++ % MV) * 4;
        const vp0 = { x: S.x - Math.cos(ta) * (36 - i * 4) - Math.sin(ta) * sg * 9, y: S.y - Math.sin(ta) * (36 - i * 4) + Math.cos(ta) * sg * 9 };
        cap(vp0, R - 8); V.set([vp0.x, vp0.y, sg * gM, 480], k0);
        S.vx += c * 0.0068 * gM; S.vy += s * 0.0068 * gM; S.om += S.st * 0.05;
      }
      const ab = evalF(S.x, S.y), pr = ((S.vx += c * 0.092 + ab[0] * 0.055 * INTER_WAKE - dx * sp * 0.5) * c + (S.vy += s * 0.092 + ab[1] * 0.055 * INTER_WAKE - dy * sp * 0.5) * s) * 0.165;
      S.vx = S.vx * 0.78 + c * pr; S.vy = S.vy * 0.78 + s * pr;
      S.om = (S.om + S.st * 0.015 + ab[2] * 0.14 * INTER_WAKE) * 0.82;
      S.x += S.vx + ab[0] * 0.25; S.y += S.vy + ab[1] * 0.25; cap(S, R - 38); S.a += S.om;
    }
    S.pS = ts;
  }
}

const U = (p, a) => { shader(sh); sh.setUniform('uP', p); for (const k in a) sh.setUniform(k, a[k]); rect(0, 0, 1, 1); };

function setup() {
  createCanvas(W, W, WEBGL); pixelDensity(1); noStroke(); drawingContext.disable(drawingContext.DEPTH_TEST);
  const fmt = drawingContext.getExtension('EXT_color_buffer_float') && drawingContext.getExtension('OES_texture_float_linear') ? FLOAT : HALF_FLOAT;
  V = new Float32Array(MV * 4); sP = new Float32Array(8);
  sw = [0, 1].map((i) => ({ x: i ? 78 : -82, y: i ? 56 : -46, a: i ? -2.58 : 0.42, vx: 0, vy: 0, om: 0, ph: i ? 2.3 : 0.4, st: 0, pS: 0 }));
  sh = createShader(VERT, FRAG);
  for (let i = 0; i < 2; i++) fb.push(createFramebuffer({ width: W, height: W, format: fmt, depth: false, textureFiltering: LINEAR }));
  fb[0].begin(); U(0, {}); fb[0].end();
}

function draw() {
  if (frameCount > 1) stepPhysics();
  for (let i = 0; i < 2; i++) sP.set([sw[i].x, sw[i].y, sw[i].a, sw[i].ph], i * 4);
  if (frameCount > 1 && COUPLING) {
    const nx = 1 - ping; fb[nx].begin(); U(1, { uN: Math.min(MV, vp), uV: V, uA: fb[ping] }); fb[nx].end(); ping = nx;
  }
  U(2, { uS: sP, uA: fb[ping] });
}
