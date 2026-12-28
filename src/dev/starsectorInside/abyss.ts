// Inside The Abyss: low over the burning disc. Each pixel follows a ray of light as the black hole bends it.
// Lengths are in Schwarzschild radii; the disc lies in the plane y = 0.
import { Group, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import { noiseShader, screenVertex } from './noise'

const fragment = `
varying vec2 at;
uniform float aspect, tanHalf, clock, bass;
uniform mat3 view;
uniform vec3 eye;
${noiseShader}
const float INNER=2.15, OUTER=13.5;
vec3 heat(float h){
  vec3 c=mix(vec3(.10,.008,.02),vec3(.62,.06,.035),smoothstep(.05,.32,h));
  c=mix(c,vec3(1.18,.36,.055),smoothstep(.26,.58,h));
  c=mix(c,vec3(1.25,.86,.42),smoothstep(.54,.92,h));
  return mix(c,vec3(1.25,1.18,1.12),smoothstep(.95,1.45,h));
}
// Gas on one sheet of the disc: colour and how solid it is. foot is the size of a pixel there.
vec4 gas(vec3 p,vec3 rd,float level,float foot){
  float r=length(p.xz);
  if(r<INNER||r>OUTER) return vec4(0.);
  float phi=atan(p.z,p.x),spin=clock*1.5/pow(r,1.5);
  // Shear stretches everything along the orbit.
  float a=phi+spin+2.4*log(r);
  vec2 ring=vec2(cos(a),sin(a));
  float warp=noise3(vec3(ring*2.2,r*.8+level*5.));
  float rr=r+.34*(warp-.5);
  float k1=1.-smoothstep(.25,.9,foot*3.),k2=1.-smoothstep(.25,.9,foot*9.),k3=1.-smoothstep(.25,.9,foot*28.),k4=1.-smoothstep(.25,.9,foot*80.);
  float g=.5;
  g+=(noise3(vec3(ring*2.6,rr*2.6+level*9.))-.5)*.62*max(k1,.35);
  g+=(noise3(vec3(ring*(5.+r),rr*8.+level*13.))-.5)*.50*k2;
  g+=(noise3(vec3(ring*(11.+3.*r),rr*25.+level*21.))-.5)*.36*k3;
  g+=(noise3(vec3(ring*(28.+9.*r),rr*74.))-.5)*.24*k4;
  float edge=smoothstep(INNER,INNER+.35,r)*(1.-smoothstep(OUTER*.45,OUTER,r));
  float solid=smoothstep(.30+.10*level,.66+.12*level,g)*edge;
  float h=(.42+.95*g)*pow(INNER/r,.42)*1.17;
  // The side turning towards us is brighter.
  vec3 along=normalize(vec3(-p.z,0.,p.x))*sqrt(.5/r);
  float shift=1./(1.+dot(along,rd)*1.15);
  h*=mix(1.,min(shift,1.5),.42);
  h*=.94+.13*bass;
  return vec4(heat(h)*(.62+.34*min(shift,1.7)),solid);
}
vec3 sky(vec3 d,float calm){
  // Bright rivers of stars, so the bending has something to bend.
  vec3 q=d;q.yz=turn(.9)*q.yz;q.xy=turn(.42)*q.xy;
  float f=clouds3(q*2.6+5.),m=clouds3(q*6.5+f*2.2);
  float river=exp(-abs(q.y+.35*(f-.5))*5.);
  vec3 c=mix(vec3(.022,.008,.030),vec3(.105,.026,.075),f);
  c+=vec3(.62,.20,.17)*river*smoothstep(.24,.86,m);
  c+=vec3(.95,.62,.50)*pow(river,2.4)*pow(m,3.)*1.7;
  c+=vec3(.20,.10,.36)*smoothstep(.45,.9,clouds3(q.zxy*3.3+1.))*.55;
  return c+calm*stars(d)*vec3(1.1,.92,.86)*(1.+1.6*river);
}
void main(){
  vec3 rd=normalize(view*vec3(at.x*aspect*tanHalf,at.y*tanHalf,-1.));
  vec3 p=eye,v=rd;
  vec3 m=cross(p,v);float h2=dot(m,m);
  vec3 c=vec3(0.);float clear=1.,path=0.,nearest=1e3;bool fell=false;
  float pixel=tanHalf/540.;
  p+=v*.02*hash(gl_FragCoord.xy);
  for(int i=0;i<150;i++){
    float r=length(p);
    nearest=min(nearest,r);
    if(r<1.){fell=true;break;}
    if(r>26.&&dot(p,v)>0.) break;
    float dt=clamp(.085*r,.03,1.6);
    // Near the disc, take steps short enough to pass its sheets in order.
    dt=min(dt,max(.05,abs(p.y)*.7+.04*r));
    vec3 a=-1.5*h2*p/pow(r,5.);
    vec3 half_=v+a*dt*.5;vec3 next=p+half_*dt;
    float nr=length(next);
    vec3 nv=half_-1.5*h2*next/pow(nr,5.)*dt*.5;
    if(abs(p.y)<.5||abs(next.y)<.5||p.y*next.y<0.){
      bool down=next.y<p.y;
      for(int s=0;s<4;s++){
        float level=float(down?3-s:s),sheet=(level-1.)*.055;
        float from=p.y-sheet*(.4+r*.16),to=next.y-sheet*(.4+nr*.16);
        if(from*to<0.){
          vec3 hit=mix(p,next,from/(from-to));
          float foot=(path+dt*from/(from-to))*pixel/max(.05,abs(normalize(v).y))*(1.+7.*smoothstep(1.9,1.5,nearest));
          vec4 g=gas(hit,normalize(v),level,foot);
          float solid=g.a*(level==1.?.96:.50);
          c+=clear*g.rgb*solid;clear*=1.-solid;
          // Thin smoke fills the gaps between the bright strands.
          if(level==1.) clear*=1.-.72*smoothstep(INNER,INNER+.9,length(hit.xz))*(1.-smoothstep(6.,OUTER*.9,length(hit.xz)));
        }
      }
      // Glow hanging over the gas.
      float over=exp(-abs(p.y)*(3.4-.12*r))*smoothstep(INNER,INNER+1.,r)*(1.-smoothstep(5.,OUTER,r));
      c+=clear*vec3(1.,.27,.055)*over*dt*.055*(3.4/r);
    }
    if(clear<.015) break;
    path+=dt;p=next;v=nv;
  }
  if(!fell&&clear>.015) c+=clear*sky(normalize(v),smoothstep(2.,3.4,nearest));
  // Light that circled the hole before it got away.
  if(!fell) c+=clear*vec3(1.2,.62,.26)*exp(-abs(nearest-1.52)*34.)*.8;
  // Roll the brightest gas off softly instead of clipping it to white.
  float most=max(c.r,max(c.g,c.b));if(most>.78) c*=(.78+.27*(1.-exp(-(most-.78)*2.2)))/most;
  c*=1.-.24*smoothstep(.5,1.5,length(at));
  gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)/255.,1.);
}`

export function abyssInside() {
  const world = new Group(), eye = new Vector3(0, .62, 6.6)
  const sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ vertexShader: screenVertex, fragmentShader: fragment, depthWrite: false, depthTest: false,
    uniforms: { eye: { value: eye }, clock: { value: 14 }, bass: { value: .5 }, aspect: { value: 1 }, tanHalf: { value: 1 }, view: { value: null } } }))
  sky.frustumCulled = false
  world.add(sky)
  return { world, sky: sky.material, eye, pitch: 3 * Math.PI / 180, yaw: 13 * Math.PI / 180 }
}
