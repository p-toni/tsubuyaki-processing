const G = Array.isArray(globalThis.G) ? globalThis.G : [0, 0, 2.4, 0, 0, 0, 3.2, 0];
const C = typeof globalThis.COUPLING === 'number' ? globalThis.COUPLING : 1;
const DT = .02, SUB = 4;
let f, p = 1, s;
const FRAG = `precision highp float;uniform sampler2D u;uniform float m;uniform vec4 a,b;
#define S(o) texture2D(u,v+o).rgb
vec2 L(vec2 v,vec2 e){return .8*(S(e).rg+S(-e).rg+S(e.yx).rg+S(-e.yx).rg)+.2*(S(e+e.yx).rg+S(-e-e.yx).rg+S(e-e.yx).rg+S(e.yx-e).rg)-4.*S(0.).rg;}
float H(vec2 v){vec2 q=S(0.).rg;return .55*q.x+.45*sqrt(dot(q,q)+.001);}
void main(){
vec2 v=gl_FragCoord.xy/(m<2.5?200.:400.),g=v-.5,e=vec2(.005,0);
float r=dot(g,g),t=max(0.,(r-.155)*38.),dm=.5*(a.x+a.y);
if(m<.5){
vec2 A=g+vec2(.11,.06),B=g-vec2(.1,.08);
float ea=1.35*exp(-dot(A,A)*68.),eb=1.35*exp(-dot(B,B)*82.),U=ea*cos(A.x*26.+A.y*12.)-eb*cos(B.x*22.-B.y*18.),V=ea*sin(A.x*26.+A.y*12.)+eb*sin(B.x*22.-B.y*18.);
gl_FragColor=vec4(U,V,clamp(U*U+V*V,0.,2.),1);return;}
vec3 q=S(0.);vec2 lp=L(v,e);float U=q.x,V=q.y,M=q.z,k=U*U+V*V;
if(m<1.5){gl_FragColor=vec4(clamp(U+${DT}*(a.x*lp.x-a.z*lp.y+a.w*U-b.x*V-b.y*U*k-t*dm*U),-2.4,2.4),V,M,1);return;}
if(m<2.5){float v1=clamp(V+${DT}*(a.z*lp.x+a.y*lp.y+b.x*U+b.w*V-b.y*V*k-t*dm*V),-2.4,2.4),th=${DT}*(b.z*(U*U+v1*v1)+t*a.z),cs=cos(th),sn=sin(th),ur=cs*U+sn*v1,vr=-sn*U+cs*v1;
gl_FragColor=vec4(ur,vr,mix(M,clamp(ur*ur+vr*vr,0.,2.),.03),1);return;}
float h=H(v),hL=H(v-e),hR=H(v+e),hD=H(v-e.yx),hU=H(v+e.yx),lh=(hL+hR+hD+hU-4.*h)*11.;
vec3 N=normalize(vec3(hL-hR,hD-hU,.28)),lt=normalize(vec3(.48,.68,.55));
float df=max(dot(N,lt),0.),sp=pow(max(dot(N,normalize(lt+vec3(0,0,1))),0.),16.),fr=pow(1.-max(N.z,0.),2.2),ro=sqrt(k+.0004);
vec3 iv=vec3(.95,.93,.88),pr=vec3(.07,.24,.38),tc=vec3(.82,.33,.18),gd=vec3(.98,.84,.56);
vec3 al=mix(iv,pr,pow(clamp(max(-U*1.3,0.)+abs(V)*.85+M*.12,0.,.95),.75));
al=mix(al,tc,pow(clamp(U*1.35+.2*ro,0.,.92),.78));
al=mix(al,gd,clamp((ro-.5)*.55,0.,.4));
vec3 cs=gd*pow(clamp(-lh*.5,0.,1.),1.6)*.55+vec3(.66,.86,.92)*fr*.24+gd*sp*.38;
vec3 col=mix(vec3(.89,.87,.82)-exp(-pow((sqrt(r)-.452)*55.,2.))*.09,al*(.76+.37*df)+cs,smoothstep(.218,.196,r));
gl_FragColor=vec4(col/(1.+col*.08),1);}`;
const R = (m, o = m < 2.5) => { o && f[p = 1 - p].begin(); shader(s); s.setUniform('m', m); s.setUniform('u', f[o ? 1 - p : p]); s.setUniform('a', G.slice(0, 4)); s.setUniform('b', G.slice(4)); plane(400); o && f[p].end(); };
function setup() { createCanvas(400, 400, WEBGL); noStroke(); s = createFilterShader(FRAG); f = [0, 1].map(() => createFramebuffer({ width: 200, height: 200, format: HALF_FLOAT })); R(0); }
function draw() { for (let i = SUB; frameCount > 1 && C && i--;) { R(1); R(2); } R(3); }
