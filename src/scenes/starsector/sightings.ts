import type { Structure } from '../../audio/music/structure.ts'

// Rare, far-off sights: a freighter passing Aurelia's rings, a star lighting up inside Vesper, a
// comet breaking apart in Glacialis and a wreck falling into The Abyss.
// Calm music decides when one may start. From there it plays out on its own clock and never
// reacts to a beat, so it stays slow and quiet.
export const SIGHTING = {
  calm: 4, // seconds of calm music first
  field: 0.6, // FIELD, build and rush all have to stay below these
  build: 0.15,
  rush: 0.16,
  earliest: 10, // seconds into a visit, plus up to `spread` more
  spread: 24,
  apart: 90, // seconds between one ending and the next starting
  share: 0.6, // of the visits that may have one
}
// Seconds, by place in ROUTE order. The Shell has none.
const DURATION = [14, 11, 13, 16]
// Vesper's new star stays until the ship moves on.
const LASTING = 1

export function createSighting() {
  return {
    place: -1, // index in ROUTE, or -1
    age: 0,
    seed: 0,
    calm: 0,
    since: SIGHTING.apart, // seconds since the last one ended
    visit: 0, // places reached so far
    seen: -1, // the visit that last had one
  }
}
export type Sighting = ReturnType<typeof createSighting>

type Moment = {
  place: number
  routeTime: number
  leaving: number // when the next place starts to dissolve in
  steady: boolean // audible, and no jump charging or under way
  rush: number
  structure: Structure
}

export function clearSighting(s: Sighting) {
  s.place = -1
  s.age = s.calm = 0
}

export function updateSighting(s: Sighting, m: Moment, dt: number) {
  if (s.place >= 0) {
    const duration = DURATION[s.place], over = s.age >= duration
    s.age = Math.min(duration, s.age + dt)
    s.since = over ? s.since + dt : 0
    // A jump leaves it behind.
    if (m.place !== s.place || (s.age >= duration && s.place !== LASTING)) clearSighting(s)
    return
  }
  s.since += dt
  const { section, build, drop } = m.structure
  const calm = m.steady && section < SIGHTING.field && build < SIGHTING.build && drop < 0.1 && m.rush < SIGHTING.rush
  s.calm = calm ? s.calm + dt : 0
  const duration = DURATION[m.place]
  if (!duration) return
  if (s.seen === s.visit || s.since < SIGHTING.apart || s.calm < SIGHTING.calm) return
  // Some visits have none and the rest start at different moments. This step keeps each place's sights evenly spread
  // over a route of five: none waits more than one visit for the next. The golden ratio bunches them up.
  const chance = (s.visit * 0.71828183 + 0.2) % 1
  if (chance >= SIGHTING.share) return
  if (m.routeTime < SIGHTING.earliest + (chance / SIGHTING.share) * SIGHTING.spread || m.routeTime + duration > m.leaving) return
  s.place = m.place
  s.age = 0
  s.seen = s.visit
  s.seed = (s.visit * 0.7548777 + 0.3) % 1
}

// `sighting` is vec3(place, age, seed). Both ships are drawn in their planet's own coordinates,
// so they keep their place against it as the view moves. They return colour and coverage; the star
// and the comet only add light.
export const sightingShader = `
uniform vec3 sighting;
// Distance to a box, negative inside.
float slab(vec2 p, vec2 at, vec2 extent) {
  vec2 d=abs(p-at)-extent;
  return max(d.x,d.y);
}
// A star comes alight deep in the gas. The light reaches the thin gas around it first, as in
// nebulaFlash, and settles once the star itself is clear. It always sits in one of the dark folds,
// where it shows; narrow screens only have the middle one.
vec3 newStar(vec2 p, float folds, float gas, float edge) {
  if(sighting.x!=1.) return vec3(0.);
  float t=sighting.y/${DURATION[1].toFixed(1)};
  vec2 at=(aspect<1.5?vec2(.1,-.03):sighting.z<.5?vec2(.466,.15):vec2(-.33,.125))-.7*parallax;
  float r=length((p-at)*vec2(1.,1.15));
  float kindle=smoothstep(0.,.66,t);
  float inside=kindle*(1.-.45*smoothstep(.7,1.,t));
  float body=smoothstep(.2,.6,folds)*(.3+.9*gas);
  vec3 c=inside*vec3(.95,.5,.26)*body*(exp(-r*r*38.)*.6+exp(-r*r*260.)*.5);
  c+=inside*vec3(1.1,.72,.42)*exp(-edge*46.)*exp(-r*r*44.)*.5;
  float star=smoothstep(.22,.74,t)*(1.-.22*smoothstep(.8,1.,t));
  if(star>0.) c+=star*flare(p-at,vec3(1.,.8,.5),.2+1.7*star);
  return c;
}
// Fly in from the left across the front of the rings, then away into the distance.
vec4 freighter(vec2 q, float pixel) {
  if(sighting.x!=0.) return vec4(0.);
  float t=sighting.y/${DURATION[0].toFixed(1)};
  float path=1.-pow(1.-t,1.55);
  float size=mix(.36,.075,path);
  vec2 at=mix(vec2(-3.3,.12+.2*sighting.z),vec2(3.5,-.5),path);
  vec2 p=turn(-.085)*(q-at)/size;
  if(abs(p.x)>3.4 || abs(p.y)>1.2) return vec4(0.);
  float blur=pixel/size;
  // Bow and bridge at the right, a spine of cargo, engines at the left. One unit is half its length.
  float spine=slab(p,vec2(-.02,0.),vec2(.86,.026));
  float bow=max(slab(p,vec2(.86,.0),vec2(.16,.085)),p.x*.62+abs(p.y)-.66);
  float bridge=slab(p,vec2(.72,.11),vec2(.05,.045));
  float engine=min(slab(p,vec2(-.86,0.),vec2(.1,.13)),slab(p,vec2(-.72,0.),vec2(.06,.075)));
  float bay=clamp(floor((p.x+.62)/.205),0.,5.);
  vec2 crate=vec2(p.x+.62-(bay+.5)*.205,abs(p.y)-.083);
  float cargo=slab(crate,vec2(0.),vec2(.092,.052));
  float d=min(min(min(spine,bow),min(bridge,engine)),cargo);
  float body=1.-smoothstep(-blur,blur,d);
  vec3 paint=vec3(.075,.07,.105);
  if(cargo<blur) paint=mix(vec3(.115,.07,.06),vec3(.055,.085,.115),step(.5,fract(bay*.618+step(0.,p.y)*.37+.2)));
  // The sun stands ahead and above.
  float lit=smoothstep(.03,-.02,d)*smoothstep(-.09,-.0,d);
  vec3 c=paint*(1.+.5*smoothstep(-.1,.15,p.y))+vec3(.95,.66,.36)*lit*(.18+.5*smoothstep(-.02,.13,p.y));
  float glow=0.;
  // Engines, with a short wake that is all you can see of it in the end.
  float back=-.97-p.x;
  float wake=exp(-abs(p.y)*mix(26.,9.,clamp(back,0.,1.)))*step(0.,back)*exp(-back*2.1);
  glow=wake*.75+exp(-length((p-vec2(-.98,0.))*vec2(1.,1.4))*mix(13.,5.,path))*1.15;
  vec3 light=vec3(.42,.76,1.15)*glow;
  // Running lights: steady windows, and one slow blink at each end.
  light+=vec3(1.2,.9,.55)*exp(-length((p-vec2(.75,.12))*vec2(1.,1.8))*46.)*.9;
  float blink=pow(.5+.5*cos(sighting.y*4.2),14.);
  light+=vec3(1.3,.2,.16)*blink*exp(-length(p-vec2(-.72,.13))*22.)*1.2;
  light+=vec3(.5,1.2,1.)*blink*exp(-length(p-vec2(1.,0.))*22.)*.9;
  float show=smoothstep(0.,.05,t)*(1.-smoothstep(.86,1.,t));
  return vec4((c*body+light)*show,body*show);
}
// How far out the wreck's path lies once it has turned this far round, in shadow radii.
float fall(float turned) { return mix(3.35,1.13,pow(clamp(turned,0.,1.),.45))-min(turned,0.)*1.9; }
// Drift in from the left, round the top of the shadow and into the disc. It starts as a solid
// ship; as the pull grows it is measured along its spiral instead, so it draws out into a
// thread that follows the curve.
vec4 wreck(vec2 q, float pixel) {
  if(sighting.x!=3.) return vec4(0.);
  float t=sighting.y/${DURATION[3].toFixed(1)};
  float start=2.93-.14*sighting.z, sweep=3.05;
  float head=sweep*pow(t,1.6);
  float r=length(q);
  float angle=start-atan(q.y,q.x);
  if(angle<-1.6) angle+=6.2831853;
  float orbit=fall(min(angle/sweep,1.05));
  float pull=smoothstep(.45,.97,t);
  float size=.3;
  float reach=1.+6.*pull*pull, thin=mix(1.,.12,pull);
  vec2 curved=vec2((head-angle)*mix(orbit,r,.5),r-orbit);
  float here=start-head, next=here-.02;
  vec2 at=fall(head/sweep)*vec2(cos(here),sin(here));
  vec2 ahead=normalize(fall(head/sweep+.02/sweep)*vec2(cos(next),sin(next))-at);
  vec2 solid=vec2(-dot(q-at,ahead),dot(q-at,vec2(-ahead.y,ahead.x)));
  vec2 p=mix(solid,curved,smoothstep(.4,.6,t))/size;
  // The front of the thread is the part falling fastest.
  p.x=p.x/reach-.85*pull;
  p.y/=thin;
  p=turn((1.-pull)*(.75-.085*sighting.y))*p;
  if(abs(p.x)>1.9 || abs(p.y)>1.5) return vec4(0.);
  float blur=pixel/(size*thin);
  // Two torn halves of a hull with a bent spar between them, and plates drifting alongside.
  float torn=.1*(noise(vec2(p.y*17.,3.))-.5)+.05*(noise(vec2(p.y*47.,8.))-.5);
  float fore=max(max(slab(p,vec2(-.58,0.),vec2(.4,.17)),-p.x*.55+abs(p.y)-.62),p.x+.24+torn);
  float aft=max(slab(p,vec2(.5,.07),vec2(.34,.2)),-(p.x-.2-torn*1.4));
  aft=min(aft,slab(p,vec2(.72,.3),vec2(.07,.12)));
  float spar=max(abs(p.y-.03-.12*sin(p.x*4.))-.022,abs(p.x-.02)-.3);
  float d=min(min(fore,aft),spar);
  for(int i=0;i<5;i++) {
    float j=float(i);
    vec2 bit=vec2(-.95+.49*j,(mod(j,2.)<.5?1.:-1.)*(.36+.13*sin(j*4.3)));
    d=min(d,length((p-bit)*vec2(1.,1.5))-.035-.02*sin(j*7.));
  }
  float body=1.-smoothstep(-blur,blur,d);
  float plates=.75+.5*noise(p*vec2(9.,15.));
  // Lit by the disc below it, then heated until it glows.
  float facing=smoothstep(.2,-.24,p.y);
  vec3 c=vec3(.13,.085,.105)*plates+vec3(1.,.44,.18)*(.18+.48*facing)*plates*smoothstep(-.12,0.,d);
  c+=vec3(.62,.24,.09)*facing*.28*plates;
  float heat=smoothstep(.4,.86,t);
  c=mix(c,mix(vec3(1.15,.4,.1),vec3(1.35,1.02,.66),heat)*(.8+.3*plates),heat);
  float along=exp(-max(0.,abs(p.x)-.85)*7.);
  float glow=heat*along*exp(-abs(p.y)*mix(5.,1.7,pull))*.55;
  float show=smoothstep(0.,.13,t)*(1.-smoothstep(.9,1.,t));
  return vec4((c*body+vec3(1.,.45,.15)*glow)*show,body*show);
}
`

// One of Glacialis's far comets flares, cracks and sheds three pieces, each with a tail of its
// own. The main piece flies on, so the sky ends as it began.
export const shatteredComet = `
vec3 shatteredComet(vec2 p, vec2 head, float angle, float size, float phase) {
  if(sighting.x!=2.) return comet(p,head,angle,size,phase);
  float t=sighting.y/${DURATION[2].toFixed(1)};
  float flareUp=smoothstep(.02,.24,t)*(1.-smoothstep(.27,.7,t));
  float near=smoothstep(.02,.26,t)*(1.-smoothstep(.62,1.,t));
  vec3 c=comet(p,head,angle,size*(1.+1.1*near),phase)*(1.+.7*flareUp);
  c+=vec3(.55,.9,1.)*flareUp*exp(-length(p-head)*46.)*.7;
  float apart=smoothstep(.22,1.1,t);
  if(apart<=0.) return c;
  vec2 back=vec2(cos(angle),sin(angle)), side=vec2(-back.y,back.x);
  for(int i=0;i<3;i++) {
    float j=float(i);
    float across=i==0?1.:(i==1?-.8:.35);
    vec2 at=head+apart*(back*(.075+.085*j)+side*across*(.12+.02*j));
    float fade=smoothstep(.22,.34,t)*(1.-smoothstep(.6+.1*j,.84+.08*j,t));
    c+=comet(p,at,angle+.12*across*apart,.36-.05*j,phase+1.7+j)*fade;
  }
  return c;
}`
