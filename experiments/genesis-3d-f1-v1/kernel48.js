const G = globalThis.G || [.16, 1.38, 0, .94, 1.06, .82, 0, -1.08, 2.6, 3.2], C = globalThis.COUPLING ?? 1, A = globalThis.ADVECT ?? 1;
let f, p = 1, s;
const FRAG = `precision highp float;uniform sampler2D u;uniform float m;uniform vec4 a,b;uniform vec2 d;
vec2 V(vec3 c){c=clamp(c,0.,47.);return texture2D(u,(vec2(mod(c.z,8.),floor(c.z/8.))*48.+c.xy+.5)/vec2(384.,288.)).rg;}
vec2 S(vec3 p){vec3 q=clamp(p+.5,.02,.98)*47.;float z=floor(q.z);return mix(V(vec3(q.xy,z)),V(vec3(q.xy,z+1.)),fract(q.z));}
float F(vec3 p){vec2 q=S(p);return(.26-smoothstep(.47,.35,length(p))*(q.x*.48+length(q)*.62))*.22;}
void main(){
if(m<2.5){vec2 fc=floor(gl_FragCoord.xy),e=vec2(1.,0.);vec3 c=vec3(mod(fc,48.),floor(fc.x/48.)+floor(fc.y/48.)*8.),g=(c+.5)/48.-.5;
float r2=dot(g,g);
if(m<.5){vec3 P=g+vec3(.1,.05,-.04),Q=g-vec3(.1,.06,-.05);
float ea=1.55*exp(-dot(P,P)*36.),eb=1.55*exp(-dot(Q,Q)*36.),pa=dot(P,vec3(20.,13.,15.)),pb=dot(Q,vec3(18.,-15.,13.));
gl_FragColor=vec4(ea*cos(pa)-eb*cos(pb),ea*sin(pa)+eb*sin(pb),0.,1.);return;}
vec2 q=V(c),xp=V(c+e.xyy),xm=V(c-e.xyy),yp=V(c+e.yxy),ym=V(c-e.yxy),zp=V(c+e.yyx),zm=V(c-e.yyx),lp=xp+xm+yp+ym+zp+zm-6.*q;
vec3 gu=.5*vec3(xp.x-xm.x,yp.x-ym.x,zp.x-zm.x),gv=.5*vec3(xp.y-xm.y,yp.y-ym.y,zp.y-zm.y);
float U=q.x,W=q.y,ak=b.y*(U*U+W*W)+max(0.,(r2-.155)*15.)*(a.x+a.y);vec3 vl=clamp(d.x*(U*gu+W*gv)+d.y*(U*gv-W*gu),-1.5,1.5);
if(m<1.5){gl_FragColor=vec4(clamp(U+.024*(a.x*lp.x-a.z*lp.y+a.w*U-b.x*W-ak*U-dot(vl,gu)),-2.4,2.4),W,0.,1.);return;}
float v1=clamp(W+.024*(a.z*lp.x+a.y*lp.y+b.x*U+b.w*W-ak*W-dot(vl,gv)),-2.4,2.4),th=.024*(b.z*(U*U+v1*v1)+r2*85.*max(0.,a.z)),cs=cos(th),sn=sin(th);
gl_FragColor=vec4(cs*U+sn*v1,-sn*U+cs*v1,0.,1.);return;}
vec2 v=gl_FragCoord.xy/400.-.5;vec3 ro=vec3(0.,.24,1.38),rd=normalize(vec3(v.x*1.12,v.y*1.12-.12,-1.25)),L=vec3(.32,.88,.35);
vec3 I=vec3(.94,.91,.85),B=vec3(.08,.26,.45),O=vec3(.88,.36,.18),sk=mix(I,B+.5,smoothstep(-.05,.55,rd.y)),col=sk;float tf=99.;
if(rd.y<-.004){tf=(-.52-ro.y)/rd.y;vec3 fp=ro+rd*tf,cg=vec3(0.);float sa=0.,bb=dot(fp,L),dc=bb*bb-dot(fp,fp)+.23,f2=dot(fp.xz,fp.xz);
if(f2<1.4&&dc>0.){float sq=sqrt(dc),t0=max(.02,-bb-sq),dt=(-bb+sq-t0)/8.;
for(int i=0;i<8;i++){vec2 q=S(fp+L*(t0+(float(i)+.5)*dt));float am=length(q);
sa+=smoothstep(.18,.75,q.x*.48+am*.62)*.24;cg+=mix(B*2.2,O*1.3,clamp(q.x+.5,0.,1.))*pow(min(am*1.1,1.),2.4)*.25;}}
col=mix(sk,I*.94*mix(B+.35,vec3(1.),1.-min(sa,.7))+cg*exp(-f2),exp(-tf*.22));}
float bs=dot(ro,rd),hs=bs*bs-1.73;
if(hs>0.){float sq=sqrt(hs),t=max(.2,-bs-sq),tm=min(tf,-bs+sq),pd=1.,h=1.;
for(int i=0;i<36;i++){h=F(ro+rd*t);if(h<.0025){t-=.009*(.0025-h)/max(.001,pd-h);break;}pd=h;t+=max(.009,h*.72);if(t>tm)break;}
if(h<.0025){vec3 P=ro+rd*t;vec2 q=S(P),e=vec2(.008,-.008);
vec3 N=normalize(e.xyy*F(P+e.xyy)+e.yyx*F(P+e.yyx)+e.yxy*F(P+e.yxy)+e.xxx*F(P+e.xxx));
float df=max(dot(N,L),0.),sp=pow(max(dot(N,normalize(L-rd)),0.),30.),fr=pow(1.-max(dot(N,-rd),0.),2.7),ao=.4+.6*smoothstep(-.03,.07,F(P+N*.045));
vec3 al=mix(mix(I,B,clamp(abs(q.y)+max(-q.x,0.)*.8,0.,.94)),O,clamp(q.x*1.1,0.,.9));
col=al*(.36+.72*df)*ao+I*(max(-N.y,0.)*.22+sp*.65)+(B+.45)*fr*.45;}}
gl_FragColor=vec4(col/(1.+col*.06),1.);}`;
const R = (m, o = m < 2.5) => { o && f[p = 1 - p].begin(); shader(s); s.setUniform('m', m); s.setUniform('u', f[o ? 1 - p : p]); s.setUniform('a', G.slice(0, 4)); s.setUniform('b', G.slice(4, 8)); s.setUniform('d', [A * G[8], A * G[9]]); plane(o ? 384 : 400, o ? 288 : 400); o && f[p].end(); };
function setup() { createCanvas(400, 400, WEBGL); noStroke(); s = createFilterShader(FRAG); f = [0, 1].map(() => createFramebuffer({ width: 384, height: 288, format: HALF_FLOAT, textureFiltering: LINEAR })); R(0); }
function draw() { for (let i = 3; frameCount > 1 && C && i--;) { R(1); R(2); } R(3); }
