const A = .78, B = .03, EPS = .038, DU = 3.2, DT = .052, SUB = 1, COUPLING = 1;
let f, p = 1, s;
const FRAG = `precision highp float;uniform sampler2D u;uniform float m;
#define T(o) texture2D(u,v+o).rg
void main(){
vec2 v=gl_FragCoord.xy/(m<1.5?200.:400.),g=v-.5,e=vec2(.005,0),q=T(0.),L=T(-e),R=T(e),D=T(-e.yx),U=T(e.yx);
float a=q.x,b=q.y,d=dot(g,g);
vec3 N=normalize(vec3(dot(L-R,vec2(1)),dot(D-U,vec2(1)),.25));
float l=max(dot(N,vec3(.5,.7,.5)),0.);
gl_FragColor=vec4(m<1.5?vec3(m<.5?vec2(step(.6,sin(g.x*13.+g.y*5.)),step(0.,g.y-g.x*.7)*.5)*step(d,.06):clamp(q+${DT}*vec2(${DU}*((L+R+D+U).x-4.*a)+a*(1.-a)*(a-(b+${B})/${A})/${EPS},a-b),0.,1.),0):((vec3(.05,.1,.1)+vec3(.8,.4,.3)*b+vec3(.9,.8,.7)*a)*(.3+.7*l)+vec3(.1,.5,.5)*max(-N.x-N.y,0.)*(a+b)+pow(l,9.)*.4)*(1.-d*2.),1);
}`;
const R = (m, b = m < 2) => { b && f[p = 1 - p].begin(); shader(s); s.setUniform('m', m); s.setUniform('u', f[b ? 1 - p : p]); plane(400); b && f[p].end(); };
function setup() { createCanvas(400, 400, WEBGL); noStroke(); s = createFilterShader(FRAG); f = [0, 1].map(() => createFramebuffer({ width: 200, height: 200, format: HALF_FLOAT })); R(0); }
function draw() { frameCount > 1 && COUPLING && R(1); R(2); }
