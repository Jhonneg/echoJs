import { blackHole } from './abyss'
import { cometField } from './glacialis'
import { tunnelShader } from './hyperdrive'
import { sightingShader } from './sightings'
import { skyStrikes } from './strikes'

// Distances on the sky are fractions of viewport height. The planet and its
// inclined ring plane share a local coordinate frame, including the shadows.
export const screenVertex = `
varying vec2 vUv, parallax;
uniform float travel, aspect;
uniform vec2 look;
void main() {
  vUv = uv;
  // A shared sightline for all depth layers. Travel freezes in reduced motion.
  parallax=vec2(.054*min(1.,aspect),.028)*sin(travel*vec2(.21,.137))+look*.65;
  gl_Position = vec4(position.xy, .9999, 1.);
}`

export const spaceFragment = `
varying vec2 vUv, parallax;
uniform float resolution, aspect, clockTime, travel, region, passage, vesper, warp, charge;
uniform float bass, sub, mids, melody, air, glint, hue, beat, activity;
uniform float bassPulse, thrust, waveAge, waveStrength;
uniform float glacialis, tailLight, abyss, intensity, dropFlash;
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
vec3 backdrop(vec2 p, float palette) {
  vec2 q=turn(-.45)*p;
  q.y += .12*sin(4.*q.x)+.09;
  float f=clouds(q*vec2(2.2,4.5)+13.+clockTime*.002);
  float mist=clouds(q*5.+f*2.);
  float lane=exp(-abs(q.y+.3*(f-.5))*4.);
  float dust=lane*smoothstep(.22,.87,mist)*(.7+mids*.45);
  vec3 c = mix(vec3(.012,.021,.092),vec3(.03,.116,.25),f*f*1.6);
  c+=vec3(.12,.07,.29)*lane*f;
  c+=mix(vec3(.17,.26,.42),vec3(.51,.21,.53),palette)*dust;
  c+=vec3(.22,.29,.58)*pow(max(0.,mist),4.)*(.4+melody);
  return c;
}
vec3 stars(vec2 p) {
  float small=starfield(p,122.,.79);
  float medium=starfield(p+.065*parallax+13.,55.,.84);
  float bright=starfield(p+.21*parallax-7.,23.,.91);
  vec3 tint=mix(vec3(.4,.72,1.),vec3(1.,.86,.69),noise(p*78.));
  return tint*(small*.6+medium*.85+bright)*(1.+air+glint*1.3);
}
${skyStrikes}
${sightingShader}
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
  float leg=region==0.?passage:0.;
  float size=mix(.154,.249,width)*(1.+.14*leg);
  vec2 center=vec2(-min(aspect*.206,.351)-leg*.024,.202-.074*width-.034*leg)-.44*parallax;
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
    if(light<1.) body+=nightStorm(q,eddy)*(1.-light);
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
  vec4 ship=freighter(q,1./(size*resolution));
  sky=sky*(1.-ship.a)+ship.rgb;
  vec2 marker=vec2(min(.245,aspect*.17),.32-.10*width);
  sky+=flare(p-marker,vec3(1.,.72,.38),1.4+.3*air);
  sky=moon(sky,p+1.45*parallax-vec2(min(.38,aspect*.29),.08-leg*.07),.041*(1.+.45*leg));
  return moon(sky,p+.74*parallax-vec2(min(.29,aspect*.2),.025-leg*.03),.012*(1.+.23*leg));
}
vec3 vesperSky(vec2 p, vec3 sky) {
  float leg=region==1.?passage:0.;
  vec2 q=(p-vec2(.06,.08)+.33*parallax)/(1.+.12*leg);
  vec2 cloud=turn(.44)*q*vec2(4.3,2.6);
  cloud.y+=clockTime*.005;
  float f=clouds(cloud+3.7);
  float folds=clouds(cloud*1.65+vec2(f*3.,f));
  float gas=clouds(cloud*3.+folds*2.+parallax*4.);
  float edge=abs(folds-.52);
  float ion=exp(-edge*23.)*smoothstep(.28,.72,gas);
  vec3 violet=mix(vec3(.17,.04,.5),vec3(.62,.1,.64),smoothstep(.3,.67,f));
  vec3 pink=mix(vec3(.76,.13,.45),vec3(.43,.19,.94),hue);
  sky+=violet*folds*(.51+.62*mids);
  sky+=pink*(ion+.41*gas)*(.76+.7*melody);
  sky+=vec3(.45,.42,.82)*pow(f,4.)*(1.+.84*sub+.12*beat);
  sky*=.32+.68*smoothstep(.28,.56,folds);
  // Gas that already glows takes less of it, which keeps the clouds' shape.
  sky+=nebulaFlash(p,folds,gas,edge)*(1.-.65*min(vec3(1.),sky));
  sky+=newStar(p,folds,gas,edge)*(1.-.5*min(vec3(1.),sky));
  sky+=stars(p*1.37+6.)*smoothstep(.38,.66,gas)*(1.+glint);
  for(int i=0;i<9;i++) {
    float j=float(i);
    vec2 loc=vec2(sin(j*2.83)*.29,cos(j*4.92)*.16+.145);
    float size=(i==0?2.2:.4+.4*sin(j))*(1.+.28*air+.36*glint);
    float depth=.35+.85*fract(j*.618+.47);
    loc=loc*(1.+.17*leg*depth)-depth*parallax;
    sky+=flare(p-loc, mix(vec3(1.,.39,.68),vec3(.39,.81,1.),fract(j*.36)),max(.16,size));
  }
  return sky;
}
${tunnelShader}
void main(){
  vec2 screen=(vUv-.5)*vec2(aspect,1.);
  vec2 p=screen-vec2(0.,.048)+look;
  // Grow a passage from the flight axis. A soft, irregular front crosses the
  // glass over several seconds while the system recedes behind the streaks.
  float r=length(p);
  float reach=length(vec2(aspect*.5,.56))+.16;
  float frontier=reach*pow(warp,1.54);
  float turbulence=(noise(p*6.+travel*.31)-.5)*.13*warp;
  float distanceToFront=r-frontier+turbulence;
  float inside=(1.-smoothstep(-.07,.07,distanceToFront))*smoothstep(.0,.21,warp);
  if(arrival>0.) inside=tunnelRemains(p,reach);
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
  if(arrival==0.) c+=mix(tunnelColours[0],vec3(.6),.25)*.8*exp(-abs(distanceToFront)*32.)*smoothstep(.04,.4,warp);
  c+=mix(tunnelColours[2],vec3(.5),.3)*.24*charge*exp(-length(p)*5.);
  if(dropFlash>0.) {
    // The drop lands as light through the canopy, in the destination's own colour.
    vec3 tint=vec3(1.,.8,.52)*max(0.,1.-vesper-glacialis-abyss)+vec3(1.,.6,1.)*vesper;
    tint+=vec3(.52,.95,1.)*glacialis+vec3(1.,.58,.3)*abyss;
    tint=mix(tint*tint,vec3(.5,.8,1.),.12);
    tint=mix(tint,mix(tunnelColours[0],vec3(1.),.3),.8*inside);
    vec2 dir=p/max(r,.001);
    float rays=pow(noise(dir*7.+3.),2.)+.7*pow(noise(dir*19.+9.),3.);
    vec3 burst=dropFlash*(tint*(.62*exp(-r*4.6)+1.25*rays*exp(-r*1.7)+.05)+.75*exp(-r*24.));
    // Bright scenery takes less of it, so the view stays readable through the flash.
    c+=burst*(1.-.55*min(vec3(1.),max(c,vec3(0.))));
  }
  c*=1.-.34*smoothstep(.3,.82,length(vUv-.5));
  gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)/255.,1.);
}`
