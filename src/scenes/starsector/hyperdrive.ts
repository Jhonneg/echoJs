import { FLIGHT, ROUTE, type Flight } from './flight.ts'

type Colour = [number, number, number]

// The main and second colour of the tunnel near each destination, in ROUTE order.
export const TUNNEL_COLOURS: [Colour, Colour][] = [
  [[1, 0.6, 0.16], [0.92, 0.36, 0.14]],
  [[0.72, 0.24, 1], [1, 0.28, 0.66]],
  [[0.12, 0.8, 1], [0.3, 0.42, 1]],
  [[1, 0.2, 0.06], [0.7, 0.06, 0.24]],
]

export function createTunnel() {
  return {
    colours: new Float32Array(12), // leaving: main, second; ahead: main, second
    glow: new Float32Array(3), // the light the tunnel casts into the cockpit
    warp: 0,
    arrival: 0,
  }
}

// What the tunnel looks like now. The flight's own warp eases out so the instruments never jump,
// while the picture drops out of the tunnel fast and settles.
export function updateTunnel(t: ReturnType<typeof createTunnel>, s: Flight) {
  t.arrival = s.phase === 'exit' ? Math.min(1, s.elapsed / FLIGHT.exit) : 0
  t.warp = s.phase === 'exit' ? (1 - t.arrival) ** 3 : s.warp
  const [main, second] = TUNNEL_COLOURS[s.region]
  // The region changes as the exit begins, so what is ahead is then the place itself.
  const [nextMain, nextSecond] = TUNNEL_COLOURS[s.phase === 'exit' ? s.region : (s.region + 1) % ROUTE.length]
  t.colours.set(main, 0)
  t.colours.set(second, 3)
  t.colours.set(nextMain, 6)
  t.colours.set(nextSecond, 9)
  for (let i = 0; i < 3; i++) t.glow[i] = main[i] + (nextMain[i] - main[i]) * s.shift
}

// Inverse radius gives depth inside a cylinder. Sample periodic coordinates
// around the cylinder to avoid a seam along the negative x axis.
export const tunnelShader = `
uniform vec3 tunnelColours[4];
uniform float shift, arrival;
vec3 tunnel(vec2 p){
  float r=max(length(p),.003);
  vec2 dir=p/r;
  float z=.27/(r+.072);
  vec2 spoke=turn(z*.14+clockTime*.05)*dir;
  float streak=noise(spoke*67.+travel*.17);
  float vein=clouds(spoke*4.8+vec2(z+travel*1.75,z*.4));
  float wave=pow(.5+.5*sin(z*12.+travel*15.+vein*4.),6.);
  // The destination's colours come up from the far end and pass over the ship.
  float ahead=smoothstep(-.3,.3,shift*(1.6+.5*aspect)-.3-r-.5*(vein-.5));
  vec3 main=mix(tunnelColours[0],tunnelColours[2],ahead);
  vec3 second=mix(tunnelColours[1],tunnelColours[3],ahead);
  vec3 tint=mix(main,second,.5+.5*spoke.x);
  vec3 c=mix(vec3(.01,.011,.034)+.035*main,.03*main+.24*second,vein);
  c+=tint*(vein*vein*(.4+thrust)+pow(streak,6.)*(.48+air)+wave*(.06+.41*bass));
  c+=mix(main,vec3(.8),.3)*.55*smoothstep(.59,.8,vein)*(.32+melody+activity*.32);
  float wake=abs(r-waveAge*2.6);
  c+=mix(main,vec3(.8),.25)*.8*waveStrength*exp(-wake*19.)*(1.-smoothstep(.22,.42,waveAge));
  // The light at the far end is always the place ahead.
  return c*smoothstep(.012,.106,r)+mix(tunnelColours[2],vec3(1.),.25)*exp(-r*29.)*(.45+bassPulse);
}
// On arrival the walls tear away in streaks along the flight axis, uncovering a view that is
// already whole. 1 where the tunnel still stands.
float tunnelRemains(vec2 p, float reach){
  float r=length(p);
  vec2 dir=p/max(r,.001);
  float tear=.6*noise(dir*21.+5.)+.4*noise(dir*57.);
  return 1.-smoothstep(-.16,.16,arrival*(reach+.8)/.42-.16-r-.6*tear);
}
`
