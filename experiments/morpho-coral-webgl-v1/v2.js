// Lichena v2 — World 1 WebGL2/GLSL Morphogenetic Coral-Lichen micro-law (Anisotropic Gray-Scott + Mineral Relief)
const W = 400, G = 240, DU = 0.96, DV = 0.48, F0 = 0.0375, K0 = 0.060, DT = 1.0, ANI = 0.38, SUB = 11, COUPLING = 1;
let fb, ping = 0, sh;

const FRAG = `precision highp float;uniform sampler2D uA;uniform float uM,uC;
void main(){
  vec2 uv=gl_FragCoord.xy/(uM<1.5?240.:400.),p=(uv-.5)*2.,e=vec2(1./240.,0.);float r=length(p);
  if(uM<.5){
    float v=max(max(smoothstep(.08,.03,length(p-vec2(-.22,-.14))),smoothstep(.08,.03,length(p-vec2(.24,-.06)))),smoothstep(.08,.03,length(p-vec2(-.04,.24))))*.35;
    gl_FragColor=vec4(clamp(1.-1.4*v,.45,1.),v,v*.2,1.);return;
  }
  vec4 s=texture2D(uA,uv);
  vec2 cL=texture2D(uA,clamp(uv-e,.002,.998)).rg,cR=texture2D(uA,clamp(uv+e,.002,.998)).rg,cD=texture2D(uA,clamp(uv-e.yx,.002,.998)).rg,cU=texture2D(uA,clamp(uv+e.yx,.002,.998)).rg;
  if(uM<1.5){
    vec2 d=vec2(cos(atan(p.y,p.x)+1.2*r),sin(atan(p.y,p.x)+1.2*r)),a=d*d-.5,cPP=texture2D(uA,clamp(uv+e.xx,.002,.998)).rg,cMM=texture2D(uA,clamp(uv-e.xx,.002,.998)).rg,cPM=texture2D(uA,clamp(uv+vec2(e.x,-e.x),.002,.998)).rg,cMP=texture2D(uA,clamp(uv+vec2(-e.x,e.x),.002,.998)).rg;
    vec2 lap=.2*(1.+.38*a.x)*(cR+cL)+.2*(1.+.38*a.y)*(cU+cD)+.05*(1.+.38*d.x*d.y)*(cPP+cMM)+.05*(1.-.38*d.x*d.y)*(cPM+cMP)-s.rg;
    float F=.0375-.011*r*r,K=.06+.0014*sin(p.x*3.1)*cos(p.y*3.1),uvv=s.r*s.g*s.g;
    float nu=clamp(s.r+uC*(.96*lap.x-uvv+F*(1.-s.r)),0.,1.),nv=clamp(s.g+uC*(.48*lap.y+uvv-(F+K)*s.g),0.,1.);
    gl_FragColor=vec4(nu,nv,mix(s.b,nv,.0018*uC),1.);return;
  }
  vec3 N=normalize(vec3((cL.y-cR.y)*11.,(cD.y-cU.y)*11.,.28)),L=normalize(vec3(.55,.7,.45)),L2=normalize(vec3(-.6,-.45,.65));
  float df=max(0.,dot(N,L)),rm=pow(max(0.,dot(N,L2)),3.),sp=pow(max(0.,dot(reflect(-L,N),vec3(0.,0.,1.))),20.);
  float bd=smoothstep(.05,.22,s.g),cr=smoothstep(.06,.26,s.b),fr=clamp((s.g-s.b)*4.5,0.,1.),hl=smoothstep(.04,.38,1.-s.r)*(1.-bd);
  vec3 bg=vec3(.022,.026,.032)*(1.+.3*sin(p.x*16.+cos(p.y*12.))*exp(-r*r))*(1.-.4*r*r)*(1.-.5*hl)+vec3(.03,.15,.17)*hl*.6;
  vec3 al=mix(mix(vec3(.09,.6,.54),vec3(.82,.52,.24),cr*.72),vec3(1.,.48,.28),fr*.95);
  al=mix(al,vec3(1.,.94,.8),smoothstep(.45,1.,fr)*.78);
  vec3 lit=al*(.2+.88*df)+vec3(.16,.58,.52)*rm*.55+vec3(1.,.94,.8)*sp*.45;
  gl_FragColor=vec4(clamp(mix(bg,lit,bd)+vec3(1.,.48,.28)*fr*bd*.22,0.,1.),1.);
}`;

const P = (m, a) => { shader(sh); sh.setUniform('uM', m); sh.setUniform('uC', COUPLING); if (a) sh.setUniform('uA', a); noStroke(); plane(W, W); };

function setup() {
  createCanvas(W, W, WEBGL); pixelDensity(1); sh = createFilterShader(FRAG);
  fb = [0, 1].map(() => createFramebuffer({ width: G, height: G, format: HALF_FLOAT, depth: false }));
  fb[0].begin(); P(0); fb[0].end();
}

function draw() {
  for (let s = 0; frameCount > 1 && COUPLING && s < SUB; s++) { fb[ping = 1 - ping].begin(); P(1, fb[1 - ping]); fb[ping].end(); }
  P(2, fb[ping]);
}
