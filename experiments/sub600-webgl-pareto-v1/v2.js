const A = .84, B = .02, EPS = .045, DU = 1.6, DT = .06, SUB = 2, COUPLING = 1;
let f, p = 0, s;
const FRAG = `precision highp float;uniform sampler2D u;uniform float m;
#define T(o) texture2D(u,v+o).rg
void main(){
vec2 v=gl_FragCoord.xy/(m<1.5?200.:400.),g=v-.5,e=vec2(.005,0),q=T(0.),L=T(-e),R=T(e),D=T(-e.yx),U=T(e.yx);
float a=q.x,b=q.y,d=max(dot(normalize(vec3(L.x-R.x,D.x-U.x,.1)),vec3(.5,.7,.5)),0.);
vec3 C=(.5+.48*cos(vec3(.5,1.8,3.)+b*2.4-a*2.6))*(.08+a+b*.4)*(.3+.8*d)+pow(d,12.)*.6;
gl_FragColor=vec4(m<1.5?vec3(m<.5?vec2(step(.65,sin(g.x*11.+g.y*7.))*step(dot(g,g),.12),step(0.,g.x-g.y*.6)*.5):clamp(q+${DT}*vec2(${DU}*(L.x+R.x+D.x+U.x-4.*a)+a*(1.-a)*(a-(b+${B})/${A})/${EPS},a-b),0.,1.),0):C/(1.+C*.2),1);
}`;
const R = (m, t) => { shader(s); s.setUniform('m', m); s.setUniform('u', t); plane(400, 400); };
function setup() { createCanvas(400, 400, WEBGL); s = createFilterShader(FRAG); f = [0, 1].map(() => createFramebuffer({ width: 200, height: 200, format: HALF_FLOAT })); f[0].begin(); R(0, f[1]); f[0].end(); }
function draw() { for (let i = SUB; frameCount > 1 && COUPLING && i--;) { f[p = 1 - p].begin(); R(1, f[1 - p]); f[p].end(); } R(2, f[p]); }
