// Confirmed bass hits leave short strikes of light in whichever destination is outside: lightning
// on Aurelia's night side, flashes inside Vesper, light jumping between Glacialis's crystals and
// flares racing around The Abyss. Nothing grows or sends out rings (the owner removed those).
export const STRIKE_COUNT = 4
// Keeps a fast bassline under three flashes a second, for photosensitive viewers.
export const STRIKE_GAP = 0.34
export const STRIKE_LIFE = 1.6
// Shards on each chain of light. LOW_SHARDS are the ones drawn on every quality setting.
export const CHAIN = 6
export const LOW_SHARDS = 56

export function createStrikes() {
  return {
    count: 0,
    since: STRIKE_LIFE, // seconds since the last strike
    data: new Float32Array(STRIKE_COUNT * 3), // age, strength and seed of each strike
    floor: -1, // bass level the next hit has to rise from; negative until music plays
    peak: 0,
    ready: true,
  }
}
export type Strikes = ReturnType<typeof createStrikes>

export function clearStrikes(s: Strikes) {
  s.data.fill(0)
  s.since = STRIKE_LIFE
  s.floor = -1
  s.peak = 0
  s.ready = true
}

// The shared onset detector skips some kicks in a steady beat, which shows when each one should
// land outside. Also watch the measured bass (0-1) for a sharp rise. Returns the strength of a hit,
// or 0. A held bass note never counts, and the first level heard is only a starting point.
export function bassAttack(s: Strikes, level: number, dt: number) {
  if (s.floor < 0) s.floor = level
  const rise = level - s.floor
  s.peak = Math.max(level, s.peak * Math.exp(-dt / 4))
  s.floor += (level - s.floor) * -Math.expm1(-dt / (level < s.floor ? 0.03 : 0.25))
  if (rise < 0.06) s.ready = true
  if (!s.ready || rise < 0.16 || level < 0.55 * s.peak) return 0
  s.ready = false
  return Math.min(1, 1.35 * level)
}

// Every strike plays out in full, so pausing never cuts a flash short.
export function advanceStrikes(s: Strikes, dt: number) {
  s.since = Math.min(STRIKE_LIFE, s.since + dt)
  for (let i = 0; i < s.data.length; i += 3) {
    if (!s.data[i + 1]) continue
    s.data[i] += dt
    if (s.data[i] >= STRIKE_LIFE) s.data[i] = s.data[i + 1] = 0
  }
}

export function launchStrike(s: Strikes, strength: number) {
  if (s.since < STRIKE_GAP - 1e-6 || strength <= 0) return
  const i = 3 * (s.count % STRIKE_COUNT)
  s.count++
  s.since = 0
  s.data[i] = 0
  s.data[i + 1] = strength
  // The golden ratio spreads successive strikes evenly without repeating a place.
  s.data[i + 2] = (s.count * 0.61803399) % 1
}

// Follow the drifting shards on the CPU so arcs of light can join them. Mirrors iceVertex.
function place(shard: Float32Array, at: number, view: IceView, out: Float32Array, o: number) {
  const seed = shard[at + 2]
  const t = (((seed + view.travel * 0.041 + view.clock * 0.007) % 1) + 1) % 1
  const depth = 1.56 - 1.22 * t
  const away = 1 + 0.45 / depth
  out[o] = (shard[at] * Math.min(1.55, view.aspect)) / depth - view.lookX * away
  out[o + 1] = shard[at + 1] / depth - view.lookY * away
  out[o + 2] = seed
  out[o + 3] = t > 0.1 && t < 0.88 ? 1 : 0
}
type IceView = { aspect: number; travel: number; clock: number; lookX: number; lookY: number }

export function createIceLinks(placements: Float32Array, verticesPerShard: number) {
  const shards = new Float32Array(LOW_SHARDS * 4)
  for (let i = 0; i < LOW_SHARDS; i++) {
    const at = i * verticesPerShard * 4
    shards.set(placements.subarray(at, at + 4), i * 4)
  }
  return {
    shards,
    seen: 0,
    chains: new Int16Array(STRIKE_COUNT * CHAIN).fill(-1),
    data: new Float32Array(STRIKE_COUNT * CHAIN * 4), // x, y, shard seed and visibility
    points: new Float32Array(LOW_SHARDS * 4),
  }
}
export type IceLinks = ReturnType<typeof createIceLinks>

// Start at one side of the glass and hop to whichever unlit crystal is closest.
function chain(links: IceLinks, slot: number, seed: number, view: IceView) {
  const { shards, points, chains } = links
  const open: number[] = [], size: number[] = []
  for (let i = 0; i < LOW_SHARDS; i++) {
    place(shards, i * 4, view, points, i * 4)
    const x = points[i * 4], y = points[i * 4 + 1]
    // Clear of the reticle, the canopy frame and the dashboard.
    if (points[i * 4 + 3] && Math.hypot(x, y) > 0.17 && Math.abs(x) < 0.42 * view.aspect && y > -0.24 && y < 0.4) {
      open.push(i)
      size[i] = shards[i * 4 + 3]
    }
  }
  chains.fill(-1, slot * CHAIN, (slot + 1) * CHAIN)
  let x = (seed < 0.5 ? -0.36 : 0.36) * view.aspect, y = 0.34 * Math.sin(seed * 40)
  for (let n = 0; n < CHAIN && open.length; n++) {
    let best = -1, cost = n ? 0.62 : Infinity
    for (let k = 0; k < open.length; k++) {
      const d = Math.hypot(points[open[k] * 4] - x, points[open[k] * 4 + 1] - y)
      // Prefer the big crystals, and skip hops too short to read as a jump.
      const c = d + (n && d < 0.07 ? 0.3 : 0) + 0.16 * Math.max(0, 1 - size[open[k]] / 0.02)
      if (c < cost) { cost = c; best = k }
    }
    if (best < 0) break
    const [shard] = open.splice(best, 1)
    chains[slot * CHAIN + n] = shard
    x = points[shard * 4]
    y = points[shard * 4 + 1]
  }
}

export function updateIceLinks(links: IceLinks, strikes: Strikes, view: IceView) {
  if (strikes.count !== links.seen) {
    links.seen = strikes.count
    const slot = (strikes.count - 1) % STRIKE_COUNT
    chain(links, slot, strikes.data[slot * 3 + 2], view)
  }
  for (let i = 0; i < links.chains.length; i++) {
    const shard = links.chains[i]
    if (shard < 0) links.data.fill(0, i * 4, i * 4 + 4)
    else place(links.shards, shard * 4, view, links.data, i * 4)
  }
}

// One quad for each hop. Position holds the link index and the corner.
export function arcQuads() {
  const positions: number[] = []
  for (let slot = 0; slot < STRIKE_COUNT; slot++) {
    for (let hop = 0; hop < CHAIN - 1; hop++) {
      for (const [along, across] of [[0, -1], [1, -1], [0, 1], [0, 1], [1, -1], [1, 1]]) positions.push(slot * CHAIN + hop, along, across)
    }
  }
  return new Float32Array(positions)
}

const HOP = '.065'
export const arcVertex = `
uniform vec3 strikes[${STRIKE_COUNT}];
uniform vec4 links[${STRIKE_COUNT * CHAIN}];
uniform float aspect, warp, glacialis;
varying vec2 local;
varying float reach, power, seed;
void main() {
  int link=int(position.x+.5);
  vec3 strike=strikes[link/${CHAIN}];
  vec4 a=links[link], b=links[link+1];
  float hop=float(link%${CHAIN});
  float age=strike.x-hop*${HOP};
  power=strike.y*a.w*b.w*step(0.,age)*exp(-age/.15);
  power*=glacialis*(1.-smoothstep(.18,.67,warp));
  seed=strike.z*31.+hop*7.3;
  vec2 span=b.xy-a.xy;
  reach=max(length(span),.0001);
  vec2 dir=span/reach;
  // Room past both ends for the glow around each crystal.
  local=vec2(mix(-.06,reach+.06,position.y),position.z*.06);
  vec2 p=a.xy+dir*local.x+vec2(-dir.y,dir.x)*local.y;
  if(power<.004) p=vec2(9.);
  gl_Position=vec4((p+vec2(0.,.048))*2./vec2(aspect,1.),.985,1.);
}`
export const arcFragment = `
varying vec2 local;
varying float reach, power, seed;
float jag(float x) {
  float i=floor(x), f=fract(x);
  return mix(fract(sin(i*127.1+seed*3.7)*43758.5),fract(sin((i+1.)*127.1+seed*3.7)*43758.5),f)-.5;
}
void main() {
  float x=clamp(local.x,0.,reach);
  // Pinned at both crystals, ragged between them.
  float slack=min(1.,min(x,reach-x)*22.);
  float path=slack*(.034*jag(x*30.)+.014*jag(x*95.+40.));
  float d=length(vec2(local.x-x,local.y-path));
  float ends=min(length(local),length(local-vec2(reach,0.)));
  vec3 c=vec3(.8,1.,1.)*exp(-d*620.)*1.5+vec3(.16,.74,1.)*exp(-d*95.)*.75;
  c+=vec3(.3,.85,1.)*exp(-ends*70.)*.8;
  float border=1.-smoothstep(.042,.06,max(abs(local.y),max(-local.x,local.x-reach)));
  gl_FragColor=vec4(c*power*border,1.);
}`

// How bright a crystal glows as each chain reaches it.
export const shardGlow = `
uniform vec3 strikes[${STRIKE_COUNT}];
uniform vec4 links[${STRIKE_COUNT * CHAIN}];
float shardGlow(float seed) {
  float glow=0.;
  for(int i=0;i<${STRIKE_COUNT * CHAIN};i++) {
    if(links[i].w<.5 || abs(links[i].z-seed)>.000001) continue;
    vec3 strike=strikes[i/${CHAIN}];
    float age=strike.x-float(i%${CHAIN})*${HOP};
    if(age>=0.) glow+=strike.y*exp(-age/.34);
  }
  return min(glow,1.3);
}`

// Shared by the sky shaders. Each strike is vec3(age, strength, seed).
export const skyStrikes = `
uniform vec3 strikes[${STRIKE_COUNT}];
// One rise and a slightly uneven fade, so a hit reads as a single flash.
float strikeLight(float age, float fade) {
  return smoothstep(0.,.018,age)*exp(-age/fade)*(1.+.22*sin(age*71.)*exp(-age*7.));
}
// A ragged line through the origin, half as long as span, with one fork.
float bolt(vec2 p, float span, float seed) {
  float bend=.17*(noise(vec2(p.x*9./span*.3,seed*57.))-.5)+.06*(noise(vec2(p.x*34.,seed*91.))-.5);
  float d=abs(p.y-bend)+max(0.,abs(p.x)-span)*2.;
  float fork=p.x*.72+.05*(noise(vec2(p.x*29.,seed*23.))-.5);
  d=min(d,abs(p.y-bend-fork)*.8+max(0.,-p.x)*3.+max(0.,p.x-span*.55)*2.);
  return exp(-d*95.)+.24*exp(-d*21.);
}
vec3 nightStorm(vec2 q, float cloud) {
  vec3 c=vec3(0.);
  for(int i=0;i<${STRIKE_COUNT};i++) {
    vec3 s=strikes[i];
    if(s.y<=0. || s.x>1.4) continue;
    // Alternate above and below the rings, always on the dark side.
    float a=fract(s.z*7.31), b=fract(s.z*13.7);
    vec2 at=s.z<.55?vec2(mix(-.72,-.34,a),mix(-.02,.4,b)):vec2(mix(-.38,.06,a),mix(-.82,-.64,b));
    vec2 d=q-at;
    float sheet=exp(-dot(d,d)*mix(4.5,8.,b))*(.2+1.5*smoothstep(.36,.72,cloud));
    c+=s.y*strikeLight(s.x,.27)*sheet*vec3(.66,.6,1.35);
    c+=s.y*strikeLight(s.x,.15)*bolt(turn(-.5+1.3*a)*d,.34,s.z)*vec3(1.3,1.25,1.7);
  }
  return c;
}
vec3 nebulaFlash(vec2 p, float folds, float gas, float edge) {
  vec3 c=vec3(0.);
  for(int i=0;i<${STRIKE_COUNT};i++) {
    vec3 s=strikes[i];
    if(s.y<=0. || s.x>1.5) continue;
    float a=fract(s.z*5.17), b=fract(s.z*11.3);
    // Either side of the glass, clear of the dashboard.
    float side=s.z<.5?-1.:1.;
    vec2 at=vec2(side*mix(.09,.36,a)*min(aspect,1.85),mix(-.04,.34,b));
    vec2 d=(p-at)*vec2(1.,1.2);
    float r=length(d);
    vec3 tint=mix(vec3(1.25,.62,1.1),vec3(.5,.86,1.4),step(.5,fract(s.z*3.9)));
    // Light from behind: thick folds stay dark and the thin gas between them glows.
    float body=smoothstep(.3,.62,folds)*(.3+1.1*gas);
    c+=s.y*strikeLight(s.x,.32)*tint*body*(exp(-r*r*26.)*1.05+exp(-r*r*210.)*.8);
    c+=s.y*strikeLight(s.x,.19)*exp(-edge*70.)*exp(-r*r*30.)*vec3(1.2,1.1,1.4);
  }
  return c;
}
// Ignite at the near left edge, race across the front, then round the back.
float flareHead(float age) { return -2.75+age*(5.4-1.1*age); }
float flareOrbit(float seed) { return mix(1.5,1.95,fract(seed*9.1)); }
float flareLight(vec3 s) { return s.y*smoothstep(0.,.03,s.x)*(1.-smoothstep(.85,1.55,s.x)); }
// Added heat at one point of the black hole's disc. Angle runs with the orbiting gas.
float discFlare(float orbit, float angle) {
  float heat=0.;
  for(int i=0;i<${STRIKE_COUNT};i++) {
    vec3 s=strikes[i];
    if(s.y<=0.) continue;
    float behind=mod(flareHead(s.x)-angle,6.2831853);
    float ahead=6.2831853-behind;
    float shape=exp(-behind*2.3)+exp(-ahead*ahead*70.);
    float lane=(orbit-flareOrbit(s.z))/.36;
    heat+=flareLight(s)*shape*exp(-lane*lane);
  }
  return heat;
}
// Glare around each flare. The far half of the orbit appears bent over the top of the shadow.
vec3 flareGlare(vec2 q, float tilt) {
  vec3 c=vec3(0.);
  for(int i=0;i<${STRIKE_COUNT};i++) {
    vec3 s=strikes[i];
    if(s.y<=0.) continue;
    float head=flareHead(s.x), orbit=flareOrbit(s.z);
    vec2 at=orbit*vec2(cos(head),tilt*sin(head))-vec2(0.,.024);
    if(sin(head)>0.) {
      float bent=1.044+(orbit-1.17)*.32;
      at.x=clamp(at.x,-bent,bent);
      at.y=sqrt(max(0.,bent*bent-at.x*at.x));
    }
    vec2 d=q-at;
    float r=length(d);
    float streak=exp(-abs(d.y)*26.-abs(d.x)*1.9);
    c+=flareLight(s)*smoothstep(0.,.4,abs(sin(head)))*(vec3(1.,.72,.5)*exp(-r*4.2)*.75+vec3(.8,.92,1.25)*(exp(-r*15.)*1.3+streak*.4));
  }
  return c;
}`
