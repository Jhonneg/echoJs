// Palettes in these unlit shaders are authored in display RGB.
const noise = `
float hash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x+q.y)*q.z);
}
float n(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p) {
  float f=0.;
  float a=.5;
  for(int i=0;i<5;i++) {
    f+=a*n(p);
    p=mat2(1.82,-.91,.91,1.82)*p+7.31;
    a*=.5;
  }
  return f;
}
`

export const skyVertex = `
varying vec3 ray;
void main(){
  ray = vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.) * mat3(viewMatrix);
  gl_Position=vec4(position.xy,1.,1.);
}`

export const skyFragment = `
varying vec3 ray;
uniform float travel;
${noise}
void main(){
  vec2 p=ray.xy/-ray.z;
  vec2 sun=vec2(.035,.115);
  vec2 d=p-sun;
  float r=length(d);
  float drift=sin(travel*.00125663706);
  float halo=exp(-3.7*r);
  vec3 c=mix(vec3(1.,.43,.19),vec3(.86,.22,.31),smoothstep(.04,.29,p.y));
  c=mix(c,vec3(.225,.12,.36),smoothstep(.15,.52,p.y));
  c+=vec3(.58,.52,.11)*halo;
  // Broad backlit anvils and a thinner band of wind-sheared cloud.
  vec2 uv=vec2(p.x*3.8,(p.y-.18+.13*abs(p.x))*13.);
  uv.x+=drift*.39;
  float f=fbm(uv+vec2(4.,2.))+.13*fbm(uv*3.);
  f-=.2*exp(-r*6.);
  vec3 rim=mix(vec3(1.,.36,.12),vec3(1.,.94,.46),halo);
  vec3 shade=mix(vec3(.33,.095,.255),vec3(.91,.245,.17),halo);
  vec3 cloud=mix(rim,shade,smoothstep(.52,.60,f));
  cloud+=.09*smoothstep(.62,.64,f);
  c=mix(c,cloud,smoothstep(.493,.51,f));
  float beams=n(vec2(atan(d.x,d.y)*10.,1.));
  c+=vec3(.95,.58,.23)*smoothstep(.42,.85,beams)*.34*halo*smoothstep(.02,.15,r);
  c+=vec3(.9,.61,.23)*exp(-17.*r);
  vec3 disc=mix(vec3(1.,.48,.07),vec3(1.,1.,.78),smoothstep(.025,.196,p.y));
  c=mix(c,disc,1.-smoothstep(.099,.101,r));
  float streak=fbm(p*vec2(6.,83.)+vec2(drift*.44,30.));
  c=mix(c,vec3(.84,.19,.18)+.42*halo,smoothstep(.59,.65,streak)*.74);
  c+=vec3(.36,.24,.04)*exp(-abs(r-.1)*100.);
  // Three layers of distant hills almost dissolve in the haze at the pass.
  for(int i=0;i<3;i++){
    float k=float(i);
    float h=fbm(vec2(p.x*(5.+k*2.)+drift*.56,26.+k*13.));
    float ridge=(h*.15+.033-.026*k)*(.32+.68*smoothstep(0.,.55,abs(p.x)));
    vec3 hill=mix(vec3(.81,.25,.27),vec3(.19,.095,.245),k*.42);
    hill+=vec3(.59,.35,.055)*exp(-abs(d.x)*5.);
    c=mix(c,hill,1.-smoothstep(ridge-.001,ridge+.001,p.y));
  }
  gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)*.033,1.);
}`

// Express the road in a tangent frame at the rear axle. Side scenery and
// pavement use exactly the same bend, including across the route seam.
export const path = `
uniform float travel;
vec2 bend(float s){
  vec2 w=vec2(8.,12.)*.00125663706;
  vec2 phase=w*travel+vec2(1.5,1.);
  return vec2(14.,1.45)*(sin(phase+w*s)-sin(phase)-w*s*cos(phase));
}
`
export const groundVertex = `
${path}
varying vec2 road;
void main(){
  float s=position.y;
  road=position.xy;
  vec2 offset=bend(s);
  gl_Position=projectionMatrix*viewMatrix*vec4(position.x+offset.x,offset.y,-s,1.);
}`

export const groundFragment = `
${noise}
varying vec2 road;
uniform float travel;
float stripe(float x,float w,float aa){
  return 1.-smoothstep(w-aa,w+aa,abs(x));
}
void main(){
  float s=road.y, x=road.x+1.9;
  float z=s+travel;
  float aa=max(fwidth(x),.001);
  float dist=max(0.,s);
  float glow=exp(-abs(road.x-.04*s)/(1.8+.14*dist));
  vec2 p=vec2(x,z);
  float grit=hash(mod(floor(p*62.),31000.))-.5;
  // Blend the final metres into the next stretch of asphalt.
  vec2 wrapped=p-vec2(0.,5000.);
  float join=smoothstep(4930.,4970.,z);
  float grain=mix(n(p*vec2(5.,.7)),n(wrapped*vec2(5.,.7)),join)-.5;
  float fade=1.-smoothstep(6.,50.,dist);
  vec3 c=vec3(.155,.105,.185);
  float wear=abs(abs(x)-1.9);
  c+=vec3(.07,.05,.054)*smoothstep(.13,.5,abs(wear-.8));
  c+=vec3(.57,.235,.09)*glow*(.14+.86*smoothstep(0.,34.,dist));
  c+=vec3(.14,.044,.024)*smoothstep(.22,.83,grain+.5)*glow;
  c+=fade*(grit*.065+grain*.052);
  float lines=stripe(abs(x)-3.72,.076,aa);
  c=mix(c,vec3(1.,.795,.56)+grit*.16,lines*.88);
  float dash=1.-smoothstep(1.95,2.05+min(fwidth(z),1.),abs(mod(z,10.)-5.));
  c=mix(c,vec3(1.,.59,.13),stripe(x,.093,aa)*dash);
  float grass=abs(x)-4.55+grain*.16;
  if(grass>0.){
    float pasture=mix(n(p*vec2(.1,.21)),n(wrapped*vec2(.1,.21)),join)+.3*grain;
    c=mix(vec3(.53,.19,.12),vec3(1.,.66,.13),pasture);
    c+=fade*(grit*.15+.09*grain);
    c*=.64+.36*smoothstep(.1,2.,grass);
  }
  c=mix(c,vec3(.98,.44,.23),smoothstep(30.,330.,dist)*.88);
  // The car casts a long shadow towards the chase camera.
  float shadow=stripe(road.x+.035*s,1.02,.13)*(1.-smoothstep(1.9,2.4,s));
  c*=1.-shadow*.41;
  c*=.99-.75*(1.-smoothstep(.86,1.3,abs(road.x)))*(1.-smoothstep(1.8,2.48,abs(s)));
  float contact=length(vec2((abs(road.x)-.85)*1.7,(s+1.64)));
  c*=.36+.64*smoothstep(.22,.7,contact);
  gl_FragColor=vec4(c,1.);
}`
