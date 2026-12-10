const G = globalThis.G || [0, 0, .28, 0, 0, 0, .55, 0], C = globalThis.COUPLING ?? 1;
let f, p = 1, s;
const FRAG = `precision highp float;uniform sampler2D u;uniform float m;uniform vec4 a,b;
vec3 V(vec3 c){c=clamp(c,0.,31.);return texture2D(u,(vec2(mod(c.z,8.),floor(c.z/8.))*32.+c.xy+.5)/vec2(256.,128.)).rgb;}
vec3 S(vec3 p){vec3 q=clamp(p+.5,.02,.98)*31.;float z=floor(q.z);return mix(V(vec3(q.xy,z)),V(vec3(q.xy,z+1.)),fract(q.z));}
float F(vec3 p){vec3 q=S(p);return(.26-smoothstep(.46,.34,length(p))*(q.x*.46+length(q.xy)*.64))*.24;}
void main(){
if(m<2.5){vec2 fc=floor(gl_FragCoord.xy),e=vec2(1.,0.);vec3 c=vec3(mod(fc,32.),floor(fc.x/32.)+floor(fc.y/32.)*8.),g=(c+.5)/32.-.5;
float r2=dot(g,g),t=max(0.,(r2-.145)*28.),dm=.5*(a.x+a.y);
if(m<.5){vec3 A=g+vec3(.1,.05,-.04),B=g-vec3(.09,.06,-.05);
float ea=1.55*exp(-dot(A,A)*34.),eb=1.55*exp(-dot(B,B)*38.),pa=dot(A,vec3(16.,10.,12.)),pb=dot(B,vec3(14.,-12.,10.));
float U=ea*cos(pa)-eb*cos(pb),W=ea*sin(pa)+eb*sin(pb);gl_FragColor=vec4(U,W,min(U*U+W*W,2.),1.);return;}
vec3 q=V(c);vec2 lp=V(c+e.xyy).rg+V(c-e.xyy).rg+V(c+e.yxy).rg+V(c-e.yxy).rg+V(c+e.yyx).rg+V(c-e.yyx).rg-6.*q.rg;
float U=q.x,W=q.y,k=U*U+W*W;
if(m<1.5){gl_FragColor=vec4(clamp(U+.025*(a.x*lp.x-a.z*lp.y+a.w*U-b.x*W-b.y*U*k-t*dm*U),-2.4,2.4),W,q.z,1.);return;}
float v1=clamp(W+.025*(a.z*lp.x+a.y*lp.y+b.x*U+b.w*W-b.y*W*k-t*dm*W),-2.4,2.4),th=.025*(b.z*(U*U+v1*v1)+r2*85.*max(0.,a.z)),cs=cos(th),sn=sin(th),ur=cs*U+sn*v1,vr=-sn*U+cs*v1;
gl_FragColor=vec4(ur,vr,mix(q.z,min(ur*ur+vr*vr,2.),.03),1.);return;}
vec2 v=gl_FragCoord.xy/400.;vec3 ro=vec3(0.,.24,1.38),rd=normalize(vec3((v.x-.5)*1.12,(v.y-.48)*1.12-.14,-1.25)),L=normalize(vec3(.32,.88,.35));
vec3 sk=mix(vec3(.92,.9,.86),vec3(.7,.79,.84),smoothstep(-.05,.55,rd.y)),col=sk;float tf=99.;
if(rd.y<-.004){tf=(-.52-ro.y)/rd.y;vec3 fp=ro+rd*tf,cg=vec3(0.);float sa=0.,bb=dot(fp,L),dc=bb*bb-dot(fp,fp)+.22;
if(dot(fp.xz,fp.xz)<1.35&&dc>0.){float sq=sqrt(dc),t0=max(.02,-bb-sq),dt=(-bb+sq-t0)/8.;
for(int i=0;i<8;i++){vec3 q=S(fp+L*(t0+(float(i)+.5)*dt));float am=length(q.xy);
sa+=smoothstep(.16,.75,q.x*.66+am*.46)*.24;cg+=mix(vec3(.12,.58,.82),vec3(.96,.6,.2),smoothstep(-.35,.4,q.x))*pow(min(am*1.1,1.),2.4)*.24;}}
col=mix(sk,vec3(.89,.85,.79)*mix(vec3(.48,.54,.63),vec3(1.),1.-min(sa,.72))+cg*exp(-dot(fp.xz,fp.xz)),exp(-tf*.22));}
float bs=dot(ro,rd),hs=bs*bs-dot(ro,ro)+.22;
if(hs>0.){float sq=sqrt(hs),t=max(.2,-bs-sq),tm=min(tf,-bs+sq),pd=1.;bool hit=false;
for(int i=0;i<32;i++){float d=F(ro+rd*t);if(d<.003){if(i>0)t-=.01*(.003-d)/max(.001,pd-d);hit=true;break;}pd=d;t+=max(.011,d*.75);if(t>tm)break;}
if(hit){vec3 P=ro+rd*t,q=S(P);vec2 e=vec2(.012,-.012);
vec3 N=normalize(e.xyy*F(P+e.xyy)+e.yyx*F(P+e.yyx)+e.yxy*F(P+e.yxy)+e.xxx*F(P+e.xxx));
float df=max(dot(N,L),0.),sp=pow(max(dot(N,normalize(L-rd)),0.),28.),fr=pow(1.-max(dot(N,-rd),0.),2.6),ao=clamp(.5+.5*smoothstep(-.04,.08,F(P+N*.05)),.38,1.);
vec3 al=mix(mix(vec3(.95,.92,.86),vec3(.07,.24,.41),pow(clamp(abs(q.y)*.95+max(-q.x,0.)*.8,0.,.94),.8)),vec3(.85,.33,.17),pow(clamp(q.x*1.1+q.z*.12,0.,.9),.8));
col=al*(.36+.72*df)*ao+vec3(.88,.78,.64)*max(-N.y,0.)*.25+vec3(.56,.85,.96)*fr*.42+vec3(.99,.85,.56)*sp*.54;}}
gl_FragColor=vec4(col/(1.+col*.06),1.);}`;
const R = (m, o = m < 2.5) => { o && f[p = 1 - p].begin(); shader(s); s.setUniform('m', m); s.setUniform('u', f[o ? 1 - p : p]); s.setUniform('a', G.slice(0, 4)); s.setUniform('b', G.slice(4)); plane(o ? 256 : 400, o ? 128 : 400); o && f[p].end(); };
function setup() { createCanvas(400, 400, WEBGL); noStroke(); s = createFilterShader(FRAG); f = [0, 1].map(() => createFramebuffer({ width: 256, height: 128, format: HALF_FLOAT, textureFiltering: LINEAR })); R(0); }
function draw() { for (let i = 3; frameCount > 1 && C && i--;) { R(1); R(2); } R(3); }
