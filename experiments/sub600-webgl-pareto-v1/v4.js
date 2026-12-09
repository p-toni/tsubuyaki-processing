const A = .75, B = .052, EPS = .026, DU = 2.8, DT = .05, SUB = 1, COUPLING = 1;
let f, p = 1, s;
const FRAG = `precision highp float;uniform sampler2D u;uniform float m;
#define T(o) texture2D(u,v+o).rg
void main(){
vec2 v=gl_FragCoord.xy/(m<1.5?200.:400.),g=v-.5,e=vec2(.005,0),q=T(0.),L=T(-e),R=T(e),D=T(-e.yx),U=T(e.yx);
float a=q.x,b=q.y,d=dot(g,g),l=max(dot(normalize(vec3(dot(L-R,vec2(1)),dot(D-U,vec2(1)),.3)),vec3(.5,.7,.5)),0.);
vec3 P=vec3(.95,.9,.85);
gl_FragColor=vec4(m<1.5?vec3(m<.5?clamp(vec2(sin(g.x*11.+g.y*6.)*2.-d*18.,(g.y-g.x*.7)*4.-d*9.),0.,1.)*vec2(1,.6):clamp(q+${DT}*vec2(${DU}*((L+R+D+U).x-4.*a)+a*(1.-a)*(a-(b+${B}+d*.28)/${A})/${EPS},a-b),0.,1.),0):mix(P-.1,mix(P-vec3(.9,.6,.5)*b,vec3(.8,.3,.2),a)*(.7+.3*l)+pow(l,9.)*.2,clamp(7.-d*30.,0.,1.)),1);
}`;
const R = (m, b = m < 2) => { b && f[p = 1 - p].begin(); shader(s); s.setUniform('m', m); s.setUniform('u', f[b ? 1 - p : p]); plane(400); b && f[p].end(); };
function setup() { createCanvas(400, 400, WEBGL); noStroke(); s = createFilterShader(FRAG); f = [0, 1].map(() => createFramebuffer({ width: 200, height: 200, format: HALF_FLOAT })); R(0); }
function draw() { frameCount > 1 && COUPLING && R(1); R(2); }
