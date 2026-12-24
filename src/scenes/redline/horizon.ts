import { regionShader } from './regions'
import { sun } from './sun'
import { axles, lampOffsets } from './coachwork'

// Palettes in these unlit shaders are authored in display RGB.
// Cool the shadows and roll off bright channels before they clip. Apply
// this in the existing draws so cruising needs no full-frame texture copy.
export const grading = `
vec3 grade(vec3 color){
  float luma=dot(color,vec3(.213,.715,.072));
  float shade=1.-smoothstep(.07,.56,luma);
  color+=shade*vec3(-.012,.002,.027);
  color+=vec3(.034,.014,-.009)*smoothstep(.35,.85,luma);
  vec3 hot=max(color-.84,0.);
  return color-hot+hot/(1.+5.*hot);
}
`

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

// Keep the sky, lake, paint reflections and cast shadow aligned.
export const sunPosition = `uniform vec2 sun;`
const sunset = `
${sunPosition}
uniform float sunScale;
vec2 cloudUV(vec2 p,float drift){
  return vec2(p.x*3.8+drift*.39,(p.y-.18+.13*abs(p.x))*13.);
}
`

// Dusk cools and darkens whatever the sun was lighting. Lamps and the lights
// that follow the music are added afterwards, at full strength.
export const evening = `
uniform float dusk;
vec3 nightfall(vec3 color){
  return color*mix(vec3(1.),vec3(.37,.34,.56),dusk);
}
// Light from the car's headlamps at a point beside and ahead of it, in metres.
float headlights(float across,float ahead){
  float q=across/(1.35+.21*ahead);
  return smoothstep(.45,.52,dusk)*smoothstep(2.4,8.,ahead)*exp(-.024*ahead-q*q);
}
`

// Keep the hill bases, ground and distant scenery in the same light.
export const atmosphere = `
vec3 mist(vec3 area){
  vec3 dust=mix(vec3(1.,.53,.255),vec3(1.,.435,.255),area.x);
  vec3 haze=mix(dust,vec3(.90,.49,.66),area.y+area.z);
  return haze*mix(vec3(1.),vec3(.50,.33,.47),dusk);
}
float lowHaze(float distanceAhead,float height){
  return smoothstep(25.,158.,distanceAhead)*exp(-.088*max(0.,height));
}
`

export const skyVertex = `
varying vec3 ray;
void main(){
  ray = vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.) * mat3(viewMatrix);
  gl_Position=vec4(position.xy,1.,1.);
}`

export const sunVertex = `
varying vec3 ray;
varying vec3 surfaceNormal;
void main(){
  vec4 world=modelMatrix*vec4(position,1.);
  ray=world.xyz-cameraPosition;
  surfaceNormal=normal;
  gl_Position=projectionMatrix*viewMatrix*world;
}`

// Both materials share the foreground wisps, atmospheric tint and ridges.
export const skyFragment = `
${grading}
#ifdef SUN_SURFACE
varying vec3 surfaceNormal;
#endif
varying vec3 ray;
uniform float travel;
uniform float warmth;
uniform float rays;
uniform float horizonGlow;
uniform float terrainLight;
uniform float terrainPhase;
${regionShader}
${noise}
${sunset}
${evening}
${atmosphere}
// Compare each cloud bank with its sunward face. Thin edges catch the
// sunset while the denser folds keep their cool undersides.
vec3 cloudLight(vec3 sky,vec2 p,float drift,float halo,vec2 direction,out float cover){
  vec2 uv=cloudUV(p,drift);
  float body=fbm(uv+vec2(4.,2.));
  float billows=fbm(uv*vec2(4.,2.4)+body*1.8)-.5;
  float fringe=n(uv*vec2(16.,6.)+billows*2.)-.5;
  float density=body+.23*billows+.052*fringe-.175*halo;
  float facing=fbm(uv+vec2(4.,2.)-direction*vec2(.10,.29));
  float edge=clamp((body-facing)*4.+.32,0.,1.);
  cover=smoothstep(.416,.458,density);
  float depth=smoothstep(.44,.69,density);
  float rim=(1.-smoothstep(.44,.505,density))*(.28+.72*edge);
  vec3 shadow=mix(vec3(.17,.07,.30),vec3(.56,.13,.30),halo);
  vec3 light=mix(vec3(.84,.23,.29),vec3(1.15,.56,.23),halo);
  vec3 cloud=mix(light,shadow,depth*.72+.28*(1.-edge));
  cloud+=vec3(.31,.16,.11)*billows+vec3(.18,.08,.01)*warmth;
  cloud*=.89;
  cloud+=vec3(.73,.48,.19)*(rim+.37*edge*edge)*(.38+halo);
  cloud=mix(cloud,cloud*vec3(.38,.31,.52)+vec3(.34,.07,.05)*halo,dusk);
  return mix(sky,cloud,cover);
}

// Evaluate the same gaps along a ray from the sun. Direction stays
// continuous across the whole fan, even when the camera turns.
float shafts(vec2 direction,float drift){
  vec2 bank=cloudUV(sun+direction*.24,drift);
  float gap=1.-smoothstep(.38,.73,n(bank+vec2(4.,2.)));
  float broad=n(direction*4.6+vec2(8.,3.));
  float narrow=n(direction*17.+vec2(2.,5.));
  float fan=smoothstep(.21,.91,broad+.41*(narrow-.5));
  return (.3+.7*gap)*fan*(.57+.43*narrow);
}

// Fixed points in the upper sky, a few of them brighter.
vec3 stars(vec2 p){
  vec2 cell=p*62.;
  vec2 id=floor(cell);
  float seed=hash(id+17.);
  vec2 at=.2+.6*vec2(hash(id+3.1),hash(id+8.7));
  float size=mix(.045,.105,fract(seed*37.));
  float point=1.-smoothstep(size*.45,size,length(fract(cell)-at));
  float bright=.35+.65*fract(seed*91.);
  return mix(vec3(1.,.83,.76),vec3(.78,.86,1.),fract(seed*53.))*point*bright*step(.79,seed);
}

// Three staggered ranges. The open valley keeps the sun and vanishing
// point clear. Each layer drifts at a different rate on the 5 km loop.
vec3 alpineRange(float side,float k){
  float crag=fbm(vec2(side*(8.+k*3.),26.+k*13.));
  float x=abs(side);
  float peak=.465+.068*sign(side)+.065*k;
  float high=.31-.084*k-.016*sign(side);
  float a=high-abs(x-peak)*1.04;
  float b=high*(.81+.12*sign(side))-1.22*abs(x-peak+.182);
  float c=high*.79-1.36*abs(x-peak-.245);
  float centre=a>b && a>c ? peak : (b>c ? peak-.182 : peak+.245);
  float crest=max(.015+.14*x,max(a,max(b,c)));
  float spur=n(vec2(side*28.,k*6.3))-.5;
  float ridge=crest+((crag-.5)*.24+spur*.074)*smoothstep(.075,.32,x);
  return vec3(ridge,x-centre,x);
}
void main(){
  vec3 area=regions(travel);
  vec2 p=ray.xy/-ray.z;
  vec2 d=p-sun;
  float r=length(d);
  float drift=sin(travel*.00125663706);
  float radius=${sun.radius}*sunScale;
  float halo=exp(-3.7*r);
  vec2 direction=d/max(r,.001);
  float reachRays=.28+.14*rays;
  float beam=shafts(direction,drift)*smoothstep(radius,radius+.047,r)*exp(-2.4*r);
  beam*=1.-smoothstep(.17,reachRays,r);
  vec3 scattering=vec3(1.,.67,.34)*beam*(.42+.72*rays);
  #ifdef SUN_SURFACE
  vec3 faceNormal=normalize(surfaceNormal);
  float height=smoothstep(-.90,.81,faceNormal.y);
  vec3 c=mix(vec3(1.,.48,.07),vec3(1.,1.,.78),height);
  float facing=max(0.,dot(faceNormal,-normalize(ray)));
  c+=vec3(.15,.14,.075)*(1.-facing);
  c=mix(c,mix(vec3(1.,.27,.12),vec3(1.,.60,.27),height),dusk);
  #else
  vec3 c=mix(vec3(1.,.49,.205),vec3(.85,.205,.335),smoothstep(.025,.265,p.y));
  c=mix(c,vec3(.185,.095,.34),smoothstep(.14,.433,p.y));
  vec3 late=mix(vec3(.93,.33,.25),vec3(.40,.12,.35),smoothstep(.01,.17,p.y));
  late=mix(late,vec3(.055,.045,.17),smoothstep(.10,.36,p.y));
  c=mix(c,late,dusk);
  c+=vec3(.55,.39,.08)*halo*(1.-.62*dusk);
  c+=stars(p)*smoothstep(.45,1.,dusk)*smoothstep(.09,.27,p.y);
  float cover;
  c=cloudLight(c,p,drift,halo,direction,cover);
  c+=scattering*(1.-.81*cover);
  c+=vec3(.16,.074,.027)*warmth*halo;
  c+=vec3(.9,.61,.23)*exp(-17.*r)*(1.-.5*dusk);
  // A thin amber streak through the open sky. Keep the intensity independent
  // of bass so the sphere can expand without a corresponding flash.
  float streakLight=exp(-abs(d.y)*145.)*exp(-abs(d.x)*3.6);
  c+=vec3(.82,.48,.21)*streakLight*(1.-.76*cover);
  #endif
  // Thin, high streaks cross the disc independently of the cloud banks.
  float streak=fbm(p*vec2(6.,83.)+vec2(drift*.44,30.));
  vec3 wisps=mix(vec3(.92,.28,.28),vec3(1.,.74,.45),halo);
  c=mix(c,mix(wisps,wisps*vec3(.62,.38,.5),dusk),smoothstep(.565,.69,streak)*mix(.63,.42,dusk));
  float rimDistance=abs(r-radius);
  c+=vec3(.36,.24,.04)*exp(-rimDistance*100.);
  c+=vec3(.15,.08,.035)*exp(-rimDistance*28.);
  // Keep the sun in place as the light cools over the lake and the pass.
  c=mix(c,c*vec3(.81,.82,1.18)+vec3(.04,.035,.18)*(1.-.75*dusk),area.y);
  c=mix(c,c*vec3(.74,.8,1.16)+vec3(.04,.01,.12)*(1.-.75*dusk),area.z);
  float mistLine=.012+.024*n(vec2(10.*p.x+drift,14.));
  float veil=1.-smoothstep(-.012,mistLine+.023,p.y);
  // Spread a rose-gold ribbon along the horizon, underneath the sun.
  float reach=1.-smoothstep(.04,.19+.79*horizonGlow,abs(d.x));
  vec3 glow=vec3(.61,.29,.21)*horizonGlow*reach*exp(-12.*abs(p.y-mistLine));
  c+=glow;
  // Distant hills give way to stepped sandstone or snow-covered ridges.
  for(int i=0;i<3;i++){
    float k=float(i);
    float side=p.x+drift*(.012+.015*k);
    float h=0.;
    if(area.z<1.) h=fbm(vec2(p.x*(5.+k*2.)+drift*.56,26.+k*13.));
    float ridge=(h*.15+.033-.026*k)*(.32+.68*smoothstep(0.,.55,abs(p.x)));
    float shoulder=smoothstep(.085,.52,abs(p.x));
    float shelf=(floor(h*7.)+smoothstep(.4,.65,fract(h*7.)))*.023+h*.037;
    ridge+=shoulder*area.x*shelf;
    vec3 range=vec3(0.);
    if(area.z>0.){
      range=alpineRange(side,k);
      ridge=mix(ridge,range.x,area.z);
    }
    ridge*=1.-area.y*.42;
    vec3 hill=mix(vec3(.81,.25,.27),vec3(.19,.095,.245),k*.42);
    hill+=vec3(.59,.35,.055)*exp(-abs(d.x)*5.);
    hill=mix(hill,hill*vec3(.68,.88,1.2)+vec3(.04,.04,.18),area.z+area.y);
    if(area.z>0. && p.y<ridge+.002){
      float depth=ridge-p.y;
      // Broken sunward spurs divide the warm and cool faces of a peak.
      float slope=range.z+(p.y-.22)*sign(range.y)*.6;
      float folds=n(vec2(slope*49.+k*38.,p.y*12.))-.5;
      float scree=n(vec2(slope*136.,p.y*32.+k*9.))-.5;
      float seam=range.y+depth*(.27+folds*.72)+.035*scree;
      float lit=1.-smoothstep(-.002,.002,seam);
      float snow=smoothstep(.17,.182,p.y+.27*depth+.11*folds+.051*scree);
      vec3 rock=mix(vec3(.21,.14,.35),vec3(.65,.29,.405),lit);
      vec3 ice=mix(vec3(.53,.45,.79),vec3(1.,.82,.7),lit);
      vec3 face=mix(rock,ice,snow)+.13*folds+.063*scree;
      float haze=(.35-.14*k)+.35*(1.-smoothstep(.01,.19,p.y));
      face=mix(face,vec3(.93,.47,.58),haze);
      hill=mix(hill,face,area.z*smoothstep(.08,.24,range.z));
    }
    hill=mix(hill,hill*vec3(.44,.36,.58),dusk);
    // Keep the crests distinct above the layer of low-lying mist.
    float valley=(1.-smoothstep(-.02,.085,p.y-mistLine))*(.56-.10*k);
    hill=mix(hill,mist(area),mix(valley,.78,veil));
    hill+=scattering*(.20-.075*k);
    float crestLight=1.-smoothstep(0.,.048,ridge-p.y);
    float wave=sin(17.*abs(d.x)+7.*p.y+k*.72-terrainPhase);
    hill+=vec3(.84,.42,.32)*terrainLight*crestLight*smoothstep(-.3,.98,wave);
    hill+=glow*(.68+.16*k);
    c=mix(c,hill,1.-smoothstep(ridge-.001,ridge+.001,p.y));
  }
  gl_FragColor=vec4(grade(c)+(hash(gl_FragCoord.xy)-.5)*.033,1.);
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
${regionShader}
varying vec3 waterRay;
varying vec2 road;
varying vec3 area;
void main(){
  float s=position.y;
  road=position.xy;
  // Keep the highway on a 16 m centre strip. Interpolating across the
  // entire 1.8 km landscape makes fine pavement coordinates jitter.
  if(abs(road.x)<900.) road.x=sign(road.x)*8.;
  area=regions(travel+s);
  vec2 offset=bend(s);
  vec3 world=vec3(road.x+offset.x,offset.y,-s);
  waterRay=world-cameraPosition;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`

export const groundFragment = `
${grading}
${noise}
${sunset}
${evening}
varying vec3 waterRay;
varying vec2 road;
varying vec3 area;
${path}
${atmosphere}
uniform float warmth;
uniform float glint;
uniform float waveAge;
uniform float waveStrength;
uniform float speed;
uniform float turbineAngle;
uniform vec3 sails[SAIL_COUNT];

// Project a simplified silhouette from each boat's anchor and mast height.
// Break it up below the waterline and fade it before the boat sinks into haze.
vec3 reflectedSails(vec3 water,vec2 view,vec2 chop){
  for(int i=0;i<SAIL_COUNT;i++){
    vec3 boat=sails[i];
    float s=boat.y-travel;
    if(s<0. || s>315.) continue;
    vec2 base=vec2(boat.x,0.)+bend(s)-cameraPosition.xy;
    float depth=s+cameraPosition.z;
    vec2 uv=(view*depth-base*vec2(1.,-1.))/boat.z;
    if(abs(uv.x)>.7 || uv.y<0. || uv.y>1.2) continue;
    uv.x*=sign(boat.x);
    uv+=chop*(.08+.24*uv.y);
    float width=mix(.41,.015,clamp(uv.y,0.,1.));
    float mask=1.-smoothstep(width-.025,width+.025,abs(uv.x));
    mask*=1.-smoothstep(225.,315.,s);
    vec3 sail=mix(vec3(1.,.73,.48),vec3(.87,.27,.39),smoothstep(-.02,.02,uv.x));
    sail=mix(vec3(.16,.09,.24),sail,smoothstep(.045,.12,uv.y));
    water=mix(water,nightfall(sail),mask*.85*(1.-smoothstep(.18,1.,uv.y)));
  }
  return water;
}

vec3 lakeSurface(vec2 p,float blur,float bank){
  vec2 view=waterRay.xy*vec2(1.,-1.)/max(.1,-waterRay.z);
  float elevation=abs(view.y);
  // Broad swells pass the causeway. Short wavelets break up the reflected
  // sky in angular space, so they cannot rush past at the car's speed.
  vec2 wind=vec2(cos(turbineAngle),sin(turbineAngle));
  float swell=(n(p*vec2(.26,.32)+wind*.3)-.5)*(1.-smoothstep(.2,1.8,blur));
  float rows=sign(view.y)*log(1.+elevation*10.);
  vec2 q=vec2(view.x*14.,rows*33.);
  float wave=n(q+wind*.65+swell)-.5;
  float fine=n(q*vec2(2.25,2.1)-wind.yx*.7+wave*.45)-.5;
  float crest=n(vec2(view.x*22.,rows*107.)+wind.yx*.45+wave*.6)-.5;
  vec2 chop=vec2(wave+.4*fine+swell,.58*wave+.78*fine+.4*swell);
  float roughness=smoothstep(0.,.12,elevation);
  vec2 sky=view+vec2(.08,.055+.075*roughness)*chop;
  sky.y+=.035*crest;
  float drift=sin(travel*.00125663706);
  float halo=exp(-3.8*abs(sky.x-sun.x));
  float r=length(sky-sun);
  float clouds=fbm(cloudUV(sky,drift)+vec2(4.,2.));
  vec3 water=mix(vec3(.9,.4,.58),vec3(.135,.13,.38),smoothstep(.015,.28,sky.y));
  water=mix(water,vec3(.33,.17,.46),.55*smoothstep(.43,.66,clouds));
  water+=vec3(.57,.245,.115)*halo;
  water+=vec3(.42,.41,.19)*(1.-smoothstep(.075,.14,r/sunScale));

  // Mirror the nearest hill line with a broken edge at the horizon.
  float h=fbm(vec2(sky.x*9.+drift*.56,52.));
  float ridge=(h*.15-.019)*(.32+.68*smoothstep(0.,.55,abs(sky.x)))*.58;
  vec3 hill=vec3(.34,.22,.48)+vec3(.54,.24,.12)*halo;
  water=mix(hill,water,smoothstep(ridge-.027,ridge+.03,sky.y));
  water=mix(water,water*vec3(.46,.34,.55),dusk);
  water=reflectedSails(water,view,chop);
  float sparkle=smoothstep(.29,.55,crest+.66*fine+.27*wave);
  water+=vec3(1.,.72,.43)*sparkle*(.22+.79*halo)*(1.-.55*dusk);
  water+=vec3(.93,1.,.95)*glint*smoothstep(.12,.46,crest+.66*fine+.27*wave);
  water+=vec3(.16,.14,.2)*(1.-.55*dusk)*(fine+.46*swell+.42*crest);
  return water*(.61+.39*smoothstep(1.8,4.2,bank));
}

float stripe(float x,float w,float aa){
  // Keep narrow lines from growing brighter as they shrink below one pixel.
  return smoothstep(-aa,aa,x+w)-smoothstep(-aa,aa,x-w);
}
// The two ends of the route share the same noise samples at the join.
float pavement(vec2 p,vec2 scale,float join){
  return mix(n(p*scale),n((p-vec2(0.,5000.))*scale),join)-.5;
}

// Project the chassis footprint in world space. Positive Z is behind the car.
vec3 carLighting(vec3 asphalt,vec2 at,float grit,float grain){
  float behind=max(0.,at.y-2.15);
  float penumbra=.09+.095*behind;
  float shadow=stripe(at.x+sun.x*at.y,1.02,penumbra)*smoothstep(-2.4,-1.9,at.y);
  asphalt*=1.-.41*shadow;
  if(abs(at.x)>1.7 || at.y< -2.8 || at.y>4.5) return asphalt;

  // Soft occlusion below the floor pan, tight patches where each tyre sits.
  vec2 p=vec2(abs(at.x),at.y);
  float body=length(max(abs(p)-vec2(.77,1.82),0.));
  vec2 front=p-vec2(${axles[0].x},${axles[0].z});
  vec2 rear=p-vec2(${axles[1].x},${axles[1].z});
  vec2 scale=vec2(1.35,1.);
  float tyre=min(length(front*scale),length(rear*scale));
  asphalt*=.22+.78*smoothstep(.04,.69,body);
  asphalt*=.14+.86*smoothstep(.16,.53,tyre);

  // Two pools of red diffuse light. Break them up with the same filtered
  // pavement detail as the road so no extra noise races past at speed.
  float width=.19+.18*behind;
  float lamp=min(abs(p.x-${lampOffsets[0]}),abs(p.x-${lampOffsets[1]}));
  float spill=(1.-smoothstep(.01,width,lamp))*smoothstep(2.1,2.46,at.y);
  spill*=1.-smoothstep(.35,2.18,behind);
  return asphalt+vec3(.19,.018,.014)*(1.+1.1*dusk)*spill*(.84+.44*grain+.32*grit);
}
void main(){
  float s=road.y, x=road.x+1.9;
  float z=s+travel;
  float aa=max(fwidth(x),.001);
  float dist=max(0.,s);
  float glow=exp(-abs(road.x-.04*s)/(1.8+.14*dist));
  vec2 p=vec2(x,z);
  // Fine asphalt grains move many samples per frame even at cruise. Keep
  // the fine grain in screen space, with broad wear anchored to the road.
  float grit=hash(gl_FragCoord.xy)-.5;
  // Blend the final metres into the next stretch of asphalt.
  vec2 wrapped=p-vec2(0.,5000.);
  float join=smoothstep(4930.,4970.,z);
  float along=max(.001,fwidth(z));
  float grain=pavement(p,vec2(4.,.38),join);
  grain*=1.-smoothstep(.12,.65,max(aa,along*.15));
  float fade=1.-smoothstep(6.,50.,dist);
  vec3 c=vec3(.155,.105,.185);
  float blur=max(along,speed/90.);
  float wear=abs(abs(x)-1.9);
  float track=abs(wear-.8+grain*.07);
  float scuff=0.;
  if(abs(x)<4.7 && fade>0.){
    // Broad resurfacing marks and finer streaks of compacted aggregate.
    float mottling=pavement(p,vec2(1.3,.23),join);
    // Lengthen the moving grain along the road. Fade it before it skips
    // between samples at speed, leaving the finer screen-space grit.
    float rough=pavement(p,vec2(23.,.68),join)
      *(1.-smoothstep(.025,.105,aa))*(1.-smoothstep(.06,.37,blur));
    float streak=pavement(p,vec2(11.,.26),join)*(1.-smoothstep(.04,.18,aa))
      *(1.-.45*smoothstep(.16,.48,blur));
    track=abs(wear-.8+.07*grain+fade*(.15*mottling+.015*grain+.045*streak));
    float polish=1.-smoothstep(.055,.32,track);
    float shoulder=smoothstep(3.7,4.5,abs(x));
    float stone=grit*.072+max(0.,grit-.32)*.21+rough*.077;
    c+=fade*((stone+.055*streak)*(1.-.53*polish+.34*shoulder)+.09*mottling);
    c+=fade*vec3(.14,.083,.045)*shoulder*(.7+.65*grain);
    // Stagger rectangular repairs in each lane with an uneven tar border.
    float cell=z+step(0.,x)*13.;
    float id=mod(floor(cell/25.),200.);
    float seed=hash(vec2(id,sign(x)));
    float across=abs(x)-1.9+(seed-.5)*1.9;
    float lengthwise=mod(cell,25.)-8.-seed*9.;
    float side=abs(across)-.36-.48*seed+.065*grain+.036*streak;
    float halfLength=1.25+2.5*seed+.20*grain;
    float end=abs(lengthwise)-halfLength;
    float repair=smoothstep(.39,.65,seed)*fade;
    float inside=stripe(lengthwise,halfLength,blur);
    float fill=inside*(1.-smoothstep(-aa-.033,aa+.033,side));
    float tar=inside*stripe(side,.024,aa+.022)+stripe(end,.055,blur)*(1.-smoothstep(-aa,aa,side));
    c*=1.-repair*(.21*fill+.25*tar);
    scuff=fade*smoothstep(.01,.47,streak*.75+grain*.55+rough*.68+grit*.36);
  }
  c+=vec3(.07,.05,.054)*smoothstep(.13,.5,track);
  c+=vec3(.57,.235,.09)*glow*(.14+.86*smoothstep(0.,34.,dist));
  c+=vec3(.14,.044,.024)*smoothstep(.22,.83,grain+.5)*glow;
  c+=fade*grain*.044;
  // Worn wheel paths, a wandering tar seam and a continuous shoulder.
  c+=vec3(.07,.034,.025)*glow*(1.-smoothstep(.07,.23,track))*fade;
  float seam=abs(x)-3.22+.045*sin(z*.62831853)+grain*.05;
  c*=1.-.32*stripe(seam,.018,aa)*fade;
  c*=1.-(.14+.08*grain)*stripe(abs(x)-4.05,.154,aa+.045)*fade;
  float lines=stripe(abs(x)-3.72,.076,aa);
  float coverage=.88-.18*fade*smoothstep(.1,.42,grain)-.4*scuff;
  c=mix(c,vec3(1.,.795,.56)+grit*.035,lines*coverage);
  // Filter along the direction of travel as well as across the pixel.
  // When a pixel spans a whole repeat, use the mean paint coverage.
  float dash=stripe(mod(z,10.)-5.,2.,min(blur,2.));
  dash=mix(dash,.4,smoothstep(1.,5.,along));
  c=mix(c,vec3(1.,.59,.13),stripe(x,.093,aa)*dash*coverage);
  // Amber studs between dashes. Filter them out as they become subpixel.
  float stud=mod(z+5.,10.)-5.;
  float visible=1.-smoothstep(.12,.5,along);
  c=mix(c,vec3(.09,.06,.12),stripe(x,.105,aa)*stripe(stud,.09,blur)*visible);
  c=mix(c,vec3(1.,.72,.28),stripe(x,.078,aa)*stripe(stud+.025,.036,blur)*visible);
  // A pair of soft reflections travels out along the edges of the highway.
  float edge=abs(abs(x)-3.72);
  float sweep=1.-smoothstep(0.,7.+waveAge*18.,abs(s-88.*waveAge));
  sweep*=waveStrength*smoothstep(0.,.065,waveAge)*(1.-smoothstep(.3,1.,waveAge));
  vec3 accents=vec3(1.,.54,.16)*sweep*(.68*lines+.52*(1.-smoothstep(0.,.7,edge)));
  c+=vec3(.19,.082,.031)*warmth*glow*smoothstep(0.,20.,dist);
  float grass=abs(x)-4.55+grain*.16;
  if(grass>0.){
    float pasture=mix(n(p*vec2(.1,.21)),n(wrapped*vec2(.1,.21)),join)+.3*grain;
    c=mix(vec3(.53,.19,.12),vec3(1.,.66,.13),pasture);
    c=mix(c,mix(vec3(.36,.11,.18),vec3(.95,.37,.15),pasture),area.x);
    c=mix(c,mix(vec3(.12,.09,.17),vec3(.43,.24,.32),pasture),area.z);
    c+=fade*(grit*.15+.09*grain);
    c*=.64+.36*smoothstep(.1,2.,grass);
  }
  c*=vec3(1.)-area.z*vec3(.28,.18,.04)-area.y*vec3(.07,.07,-.08);
  // The headlamps show the road in their own warm white rather than the sunset's pink.
  vec3 day=c;
  c=nightfall(c)+accents;
  float shade=dot(day,vec3(.3,.5,.2));
  c+=(mix(vec3(shade),day,.45)*1.9+.06)*vec3(1.,.88,.62)*headlights(waterRay.x+cameraPosition.x,dist);
  vec3 haze=mist(area);
  float fog=.52*smoothstep(45.,275.,dist)+.46*lowHaze(dist,0.);
  c=mix(c,haze,fog);
  if(area.y>.38 && grass>1.5){
    vec3 water=lakeSurface(p,blur,grass);
    water=mix(water,haze,.38*smoothstep(80.,380.,dist));
    c=mix(c,water,smoothstep(.38,.95,area.y)*smoothstep(1.5,2.1,grass));
  }
  if(s<2.8) c=carLighting(c,waterRay.xz+cameraPosition.xz,grit,grain);
  gl_FragColor=vec4(grade(c*.99),1.);
}`
