import { air } from './rock.ts'
// Both passes use the same circular clock and smooth noise. Sample direction
// vectors around the limb so there is no discontinuity at the polar seam.
export const solarNoise = `
float hashSolar(vec2 p) {
  vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noiseSolar(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hashSolar(i),hashSolar(i+vec2(1.,0.)),f.x),
             mix(hashSolar(i+vec2(0.,1.)),hashSolar(i+1.),f.x),f.y);
}
float field(vec2 p) {
  float sum=0., amplitude=.52;
  for(int i=0;i<5;i++) {
    sum+=amplitude*noiseSolar(p);
    p=mat2(1.63,1.24,-1.24,1.63)*p+17.4;
    amplitude*=.5;
  }
  return sum;
}
`

// The disc's half width in the sky, in radians, and how far away it is drawn.
export const SUN_SIZE = 10.5 * Math.PI / 180, SUN_AWAY = 420

const solar = solarNoise + `
uniform float phase;
uniform float ignition;
uniform float pulse;
varying vec3 vLocal;
`

export const sunFragment = solar + air + `
varying vec3 vWorld;
uniform float activity;
vec2 vortex(vec2 p, vec2 center, float spin) {
  vec2 offset=p-center;
  float angle=spin*exp(-3.4*dot(offset,offset));
  float c=cos(angle), s=sin(angle);
  return center+mat2(c,s,-s,c)*offset;
}
void main() {
  vec3 n=normalize(vLocal);
  vec2 p=n.xy;
  // The visible tangent lies slightly ahead of the sphere's equator.
  float edge=max(0.,n.z-${Math.sin(SUN_SIZE).toFixed(3)});
  float rim=exp(-18.*edge);
  vec3 color=vec3(.006,.0006,.004)+vec3(.12,.001,.015)*exp(-5.*edge);
  if(ignition>.001) {
    // Two nested flows fold the bright strands back through darker cells.
    vec2 t=vec2(cos(phase),sin(phase));
    vec2 q=vortex(p,vec2(-.39,.26)+.05*t,2.85+.5*t.x);
    q=vortex(q,vec2(.4,-.08)+.06*t.yx,-3.1+.55*t.y);
    q*=2.65-.63*n.z;
    vec2 flow=vec2(field(q+.28*t),field(q-.32*t.yx+8.))-.5;
    vec2 strand=q+.96*flow;
    float swirl=field(strand*1.3+.38*t.yx);
    float detail=field(3.2*strand+swirl*2.+t);
    // Fine convection breaks up the flow without stretching the bright
    // patches into the same two spirals as the underlying currents.
    float grain=noiseSolar(24.*p+2.6*flow+t);
    float heat=.64*swirl+.31*detail+.05*grain;
    float thread=1.-smoothstep(.003,.028,abs(heat-.59));
    float filaments=1.-smoothstep(.01,.065,abs(detail+.14*(grain-.5)-.54));
    float hot=smoothstep(.59,.75,heat+.1*(grain-.5));
    vec3 plasma=mix(vec3(.055,.0003,.01),vec3(.96,.012,.091),smoothstep(.29,.65,heat));
    plasma+=vec3(.98,.18,.29)*(thread*.76+filaments*.38*swirl);
    plasma+=vec3(1.,.82,.79)*hot*(.85+.3*pulse);
    float front=1.47*ignition-edge+.53*(heat-.53);
    float reveal=smoothstep(.04,.29,front)*smoothstep(0.,.23,ignition);
    color=mix(color,plasma*(.84+.3*activity+.18*pulse),reveal);
  }
  color+=vec3(1.,.095,.23)*rim;
  color*=mix(vec3(1.),vec3(1.6,1.75,1.),ignition);
  // Its foot sinks into the haze on the horizon.
  vec3 ray=normalize(vWorld-cameraPosition);
  color=mix(color,airColour(ray),ray.y>0. ? .85*exp(-34.*ray.y) : mix(.85,1.,min(1.,-60.*ray.y)));
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
}`

export const glowFragment = solar + `
uniform float airAccent;
uniform float corona;
uniform float coronaRadius;
uniform float glowActivity;

// Light travels along a short arch rooted at two points on the limb.
// Its span stays constant as the disc pulses.
float prominence(vec2 dir, float height, vec2 axis, float bend, float clock) {
  float along=dot(dir,vec2(axis.y,-axis.x))+bend*height;
  vec2 q=vec2(along/.26,height/.30);
  float flow=noiseSolar(vec2(3.*q.x+sin(clock),4.*q.y+cos(clock)));
  float arc=length(q)-1.+.12*(flow-.5);
  float strands=exp(-25.*abs(arc))+.42*exp(-32.*abs(arc-.13));
  float crest=.5+.5*sin(3.*q.x+clock);
  return smoothstep(.78,.95,dot(dir,axis))*(strands+.27*exp(-5.*abs(arc)))
         *(.15+.7*crest)*(.38+.62*flow);
}

void main() {
  vec2 p=vLocal.xy/coronaRadius;
  float r=length(p);
  if(r>3.) discard;
  vec2 dir=p/max(.001,r);
  // Measure from the moving rim in fixed units, independent of bass scale.
  float d=max(0.,(length(vLocal.xy)-coronaRadius)/10.35);
  vec2 t=vec2(cos(phase),sin(phase));
  float curl=field(3.3*dir+1.4*t+dir.yx*d*2.)-.5;
  vec2 ray=dir+vec2(-dir.y,dir.x)*d*(.84*curl+.13*sin(phase));
  float stream=field(ray*12.+t.yx+1.7*d);
  float fine=noiseSolar(55.*ray+2.*t);
  float feather=smoothstep(.34,.76,stream+.17*(fine-.5));
  float reach=max(.055,.19+.42*curl);
  float emissiveBand=smoothstep(.42,.73,stream+.16*curl);
  float flame=exp(-d/reach)*(.07+1.15*feather)*(.76+emissiveBand*(.72*corona+.32*airAccent));
  float bead=exp(-12.*length(dir-vec2(-.6,.8))-11.*d);
  float rim=exp(-d*72.);
  float loops=0.;
  if(ignition>.08 && d<.65) {
    float drift=.5+.5*sin(2.*phase+.8*t.y);
    loops=(.42+.85*drift)*prominence(dir,d,vec2(.7071,.7071),-.22,3.*phase)
         +(.95-.6*drift)*prominence(dir,d,vec2(-.28,.96),.18,2.*phase+2.);
    loops*=smoothstep(.08,.84,ignition)*(1.-smoothstep(.45,.65,d));
  }
  float halo=(.17+.18*glowActivity+.06*pulse)*exp(-3.4*d*d);
  float light=halo+flame+loops+rim+bead*2.;
  float white=clamp(.7*rim+.13*loops+bead*2.2+.025*flame,0.,1.);
  vec3 color=mix(vec3(.54,.0006,.036),vec3(1.,.012,.09),min(1.,flame+loops+rim));
  color=mix(color,vec3(1.,.84,.91),white)*(1.+.15*ignition);
  gl_FragColor=vec4(color,min(1.,light)*(1.-smoothstep(1.28,2.,d)));
  #include <colorspace_fragment>
}`
