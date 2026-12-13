import { blackHole } from './abyss'
import { cometField } from './glacialis'

// Distances on the sky are fractions of viewport height. The planet and its
// inclined ring plane share a local coordinate frame, including the shadows.
export const screenVertex = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, .9999, 1.);
}`

export const spaceFragment = `
varying vec2 vUv;
uniform float resolution, aspect, clockTime, travel, bank, passage, vesper, warp, charge;
uniform float bass, sub, mids, melody, air, glint, hue, beat, activity;
uniform float bassPulse, thrust, waveAge, waveStrength, dodge;
uniform float ripples[8];
uniform float glacialis, tailLight, abyss, intensity;
uniform vec2 look;
const float PI = 3.14159265;
mat2 turn(float a) { float c=cos(a), s=sin(a); return mat2(c,s,-s,c); }
float hash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(.1031,.103,.0973));
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float clouds(vec2 p) {
  float sum=0., a=.54;
  for(int i=0;i<5;i++){
    sum += a*noise(p);
    p=mat2(1.68,1.25,-1.25,1.68)*p+9.1;
    a *= .5;
  }
  return sum;
}
float starfield(vec2 q, float density, float threshold) {
  vec2 id=floor(q*density);
  float h=hash(id);
  vec2 d=fract(q*density)-.15-.7*vec2(hash(id+41.),hash(id-7.));
  float r=length(d)*24.;
  return step(threshold,h)*exp(-r*r/(.5+h*h))*(.45+.55*h);
}
vec3 flare(vec2 q, vec3 tint, float k) {
  vec2 d=abs(q)/k;
  float r=length(d);
  float rays=exp(-d.x*37.-d.y*2700.)+exp(-d.y*64.-d.x*2400.);
  return tint*(exp(-r*15.)*.38+exp(-r*120.)*.8+rays)+vec3(1.2)*exp(-r*400.);
}
vec3 backdrop(vec2 p, float region) {
  vec2 q=turn(-.45)*p;
  q.y += .12*sin(4.*q.x)+.09;
  float f=clouds(q*vec2(2.2,4.5)+13.+clockTime*.002);
  float mist=clouds(q*5.+f*2.);
  float lane=exp(-abs(q.y+.3*(f-.5))*4.);
  float dust=lane*smoothstep(.22,.87,mist)*(.7+mids*.45);
  vec3 c = mix(vec3(.012,.021,.092),vec3(.03,.116,.25),f*f*1.6);
  c+=vec3(.12,.07,.29)*lane*f;
  c+=mix(vec3(.17,.26,.42),vec3(.51,.21,.53),region)*dust;
  c+=vec3(.22,.29,.58)*pow(max(0.,mist),4.)*(.4+melody);
  return c;
}
vec3 stars(vec2 p) {
  float small=starfield(p,122.,.79);
  float medium=starfield(p+13.,55.,.84);
  float bright=starfield(p-7.,23.,.91);
  vec3 tint=mix(vec3(.4,.72,1.),vec3(1.,.86,.69),noise(p*78.));
  return tint*(small*.6+medium*.85+bright)*(1.+air+glint*1.3);
}
// The leading edge leaves the object's limb. Older crests keep travelling
// independently when the next kick arrives.
float pulse(){
  return waveStrength*(.28+.72*smoothstep(0.,.047,waveAge))*(1.-smoothstep(.05,.29,waveAge))*(1.-smoothstep(.22,.72,warp));
}
vec3 ripple(vec2 delta, float radius, vec3 color){
  float r=length(delta)-radius;
  float energy=0.;
  for(int i=0;i<4;i++){
    float strength=ripples[2*i+1];
    if(strength>0.){
      float age=ripples[2*i];
      float d=r-.015-age*(.82+.49*age);
      float edge=abs(d)/(.003+.007*age);
      float crest=.84*exp(-edge)+.28*exp(-edge*.21);
      float wake=.31*exp(-abs(d+.021+age*.056)*170.);
      energy+=strength*(crest+wake)*(1.-smoothstep(.095,.58,age));
    }
  }
  return color*energy*(1.-smoothstep(.22,.72,warp));
}
${cometField}
${blackHole}
vec3 moon(vec3 sky, vec2 d, float radius) {
  vec2 q=d/radius;
  float r=length(q);
  if(r>1.)return sky+vec3(.28,.18,.18)*exp((1.-r)*9.);
  vec3 n=vec3(q,sqrt(1.-r*r));
  float light=smoothstep(.03,.22,dot(n,vec3(.86,.4,-.32)));
  vec3 c=mix(vec3(.085,.079,.17),vec3(1.,.77,.49)*(.58+.5*noise(q*5.)),light);
  return c+vec3(.6,.46,.27)*pow(r,18.);
}
vec3 aurelia(vec2 p, vec3 sky, float width) {
  float size=mix(.154,.249,width)*(1.+.075*passage);
  vec2 center=vec2(-min(aspect*.206,.351)-passage*.024,.202-.074*width-.034*passage);
  vec3 rings=ripple(p-center,size,vec3(1.,.72,.31));
  size*=1.+.058*pulse();
  vec2 q=turn(-.31)*(p-center)/size;
  float r=length(q);
  float incline=.235;
  vec2 plane=vec2(q.x,q.y/incline);
  float orbit=length(plane);
  vec3 sun=normalize(vec3(.92,.39,.12));
  float glow=exp(-abs(r-1.)*7.)*smoothstep(-.5,1.,dot(q,sun.xy));
  sky+=vec3(.95,.51,.19)*glow*(.7+.32*sub+.15*beat);
  if(r<=1.) {
    vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));
    float latitude=asin(clamp(dot(n,vec3(0.,.972,.235)),-1.,1.));
    vec2 flow=vec2(atan(n.x,n.z)*2.-clockTime*.018,latitude*13.);
    float eddy=clouds(flow);
    float band=latitude+.04*(eddy-.5)+.012*noise(flow*3.);
    float stripes=noise(vec2(4.,band*21.))*.53+noise(vec2(13.,band*53.))*.24+.22*eddy;
    vec3 gold=mix(vec3(.73,.27,.075),vec3(1.15,.73,.235),smoothstep(.23,.56,stripes));
    gold=mix(gold,vec3(1.2,1.,.67),smoothstep(.53,.76,stripes));
    gold+=.035*sin(413.*band)+.065*step(.68,eddy);
    float facing=dot(n,sun);
    float light=smoothstep(-.07,.16,facing);
    vec3 night=mix(vec3(.063,.045,.15),vec3(.35,.127,.14),stripes*.66+max(0.,facing));
    vec3 body=mix(night,gold*(.6+.43*max(0.,facing)),light);
    // Shadow where light from the sun intersects the inclined rings.
    float t=-(n.y+incline*n.z)/(sun.y+incline*sun.z);
    float shadowRadius=length((n+sun*t).xz);
    body*=1.-.33*step(0.,t)*smoothstep(1.18,1.28,shadowRadius)*(1.-smoothstep(1.88,2.,shadowRadius));
    body+=vec3(1.,.49,.14)*(.16*bass+.07*beat)*smoothstep(.38,.7,stripes);
    body+=mix(vec3(.41,.23,.58),vec3(1.,.91,.58),light)*pow(r,29.);
    sky=body;
  }
  if(orbit>1.16 && orbit<2.45 && (r>1. || q.y<-.235*sqrt(max(0.,1.-r*r)))) {
    // Filter the narrow radial grooves as the ring tips recede.
    float footprint=length(vec2(plane.x,plane.y/incline))/orbit/(size*resolution);
    float stripe=mix(noise(vec2(orbit*68.,3.)),.5,smoothstep(.4,1.4,footprint*68.));
    float density=.56+.31*stripe+.16*sin(orbit*53.);
    density*=1.-.85*smoothstep(1.75,1.77,orbit)*(1.-smoothstep(1.8,1.82,orbit));
    density*=1.-.65*smoothstep(1.42,1.44,orbit)*(1.-smoothstep(1.45,1.47,orbit));
    density*=smoothstep(1.16,1.37,orbit)*(1.-smoothstep(2.,2.11,orbit));
    float blur=max(.009,footprint);
    density+=(.006*exp(-abs(orbit-2.17)/blur)+.004*exp(-abs(orbit-2.36)/blur))/blur;
    vec3 ring=mix(vec3(.94,.49,.21),vec3(1.2,1.02,.71),stripe);
    ring+=vec3(.9,.64,.32)*mids*pow(.5+.5*sin(orbit*22.-clockTime*3.),4.);
    vec3 point=vec3(plane.x,q.y,-plane.y);
    float shade=length(point-sun*dot(point,sun));
    ring*=mix(.39,1.,smoothstep(.9,1.02,shade)+step(0.,dot(point,sun))*(1.-smoothstep(.9,1.02,shade)));
    sky=mix(sky,ring,clamp(density,0.,1.));
  }
  vec2 marker=vec2(min(.245,aspect*.17),.32-.10*width);
  sky+=flare(p-marker,vec3(1.,.72,.38),1.4+.3*air);
  sky=moon(sky,p-vec2(min(.38,aspect*.29),.08-passage*.07),.041);
  return rings+moon(sky,p-vec2(min(.29,aspect*.2),.025-passage*.03),.012);
}
vec3 vesperSky(vec2 p, vec3 sky) {
  vec2 origin=vec2(0.,.305);
  vec3 rings=ripple(p-origin,.032,vec3(.92,.53,1.));
  vec2 q=p-vec2(.06,.08);
  vec2 cloud=turn(.44)*q*vec2(4.3,2.6);
  cloud.y+=clockTime*.005;
  float f=clouds(cloud+3.7);
  float folds=clouds(cloud*1.65+vec2(f*3.,f));
  float gas=clouds(cloud*3.+folds*2.);
  float edge=abs(folds-.52);
  float ion=exp(-edge*23.)*smoothstep(.28,.72,gas);
  vec3 violet=mix(vec3(.17,.04,.5),vec3(.62,.1,.64),smoothstep(.3,.67,f));
  vec3 pink=mix(vec3(.76,.13,.45),vec3(.43,.19,.94),hue);
  sky+=violet*folds*(.51+.62*mids);
  sky+=pink*(ion+.41*gas)*(.76+.7*melody);
  sky+=vec3(.45,.42,.82)*pow(f,4.)*(1.+.84*sub+.12*beat);
  sky*=.32+.68*smoothstep(.28,.56,folds);
  sky+=stars(p*1.37+6.)*smoothstep(.38,.66,gas)*(1.+glint);
  for(int i=0;i<9;i++) {
    float j=float(i);
    vec2 loc=i==0?origin:vec2(sin(j*2.83)*.29,cos(j*4.92)*.16+.145);
    float size=(i==0?2.2+2.9*pulse():.4+.4*sin(j))*(1.+.28*air+.36*glint);
    sky+=flare(p-loc, mix(vec3(1.,.39,.68),vec3(.39,.81,1.),fract(j*.36)),max(.16,size));
  }
  return sky+rings;
}
// Inverse radius gives depth inside a cylinder. Sample periodic coordinates
// around the cylinder to avoid a seam along the negative x axis.
vec3 tunnel(vec2 p){
  float r=max(length(p),.003);
  vec2 dir=p/r;
  float z=.27/(r+.072);
  vec2 spoke=turn(z*.14+clockTime*.05)*dir;
  float streak=noise(spoke*67.+travel*.17);
  float vein=clouds(spoke*4.8+vec2(z+travel*1.75,z*.4));
  float wave=pow(.5+.5*sin(z*12.+travel*15.+vein*4.),6.);
  vec3 tint=mix(vec3(.03,.62,1.),vec3(.94,.19,.69),.5+.5*spoke.x);
  vec3 c=mix(vec3(.018,.022,.09),vec3(.097,.044,.32),vein);
  c+=tint*(vein*vein*(.4+thrust)+pow(streak,6.)*(.48+air)+wave*(.06+.41*bass));
  c+=vec3(.17,.37,.53)*smoothstep(.59,.8,vein)*(.32+melody+activity*.32);
  float wake=abs(r-waveAge*2.6);
  c+=vec3(.24,.64,.92)*waveStrength*exp(-wake*19.)*(1.-smoothstep(.22,.42,waveAge));
  return c*smoothstep(.012,.106,r)+vec3(.22,.6,.93)*exp(-r*29.)*(.45+bassPulse);
}

void main(){
  vec2 screen=(vUv-.5)*vec2(aspect,1.);
  vec2 p=turn(bank)*(screen-vec2(.034*dodge,.048)+look);
  // Grow a passage from the flight axis. A soft, irregular front crosses the
  // glass over several seconds while the system recedes behind the streaks.
  float r=length(p);
  float reach=length(vec2(aspect*.5,.56))+.16;
  float frontier=reach*pow(warp,1.54);
  float turbulence=(noise(p*6.+travel*.31)-.5)*.13*warp;
  float distanceToFront=r-frontier+turbulence;
  float inside=(1.-smoothstep(-.07,.07,distanceToFront))*smoothstep(.0,.21,warp);
  vec3 c=vec3(0.);
  if(inside<1.) {
    vec2 skyPoint=p*(1.+1.6*warp*warp)+vec2(0.,.048);
    if(abyss<1.) {
      vec3 sky=backdrop(skyPoint,vesper)+stars(p+vec2(0.,.048));
      float gold=max(0.,1.-vesper-glacialis-abyss);
      if(gold>0.) c=gold*aurelia(skyPoint,sky,smoothstep(.52,1.46,aspect));
      if(vesper>0.) c+=vesper*vesperSky(skyPoint,sky);
      if(glacialis>0.) c+=glacialis*glacialisSky(skyPoint,sky);
    }
    if(abyss>0.) c+=abyss*abyssSky(skyPoint);
  }
  if(inside>0.) c=mix(c,tunnel(p),inside);
  c+=vec3(.21,.54,.78)*exp(-abs(distanceToFront)*32.)*smoothstep(.04,.4,warp);
  c+=vec3(.07,.17,.24)*charge*exp(-length(p)*5.);
  c*=1.-.34*smoothstep(.3,.82,length(vUv-.5));
  gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)/255.,1.);
}`
