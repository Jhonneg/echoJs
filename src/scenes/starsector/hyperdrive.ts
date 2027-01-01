import { FLIGHT, type Flight } from './flight.ts'

export function createTunnel() {
  return { warp: 0, arrival: 0 }
}

// What the tunnel looks like now. The flight's own warp eases out so the instruments never jump,
// while the picture drops out of the tunnel fast and settles.
export function updateTunnel(t: ReturnType<typeof createTunnel>, s: Flight) {
  t.arrival = s.phase === 'exit' ? Math.min(1, s.elapsed / FLIGHT.exit) : 0
  t.warp = s.phase === 'exit' ? (1 - t.arrival) ** 3 : s.warp
}

// Where the tunnel covers the view. The sky and the Shell both use this, so their edges agree.
export const tunnelEdge = `
// The passage opens from the flight axis behind a soft, irregular front. Below 0 is inside it.
float tunnelFront(vec2 p, float reach){
  return length(p)-reach*pow(warp,1.54)+(noise(p*6.+travel*.31)-.5)*.13*warp;
}
// On arrival the walls tear away in streaks along the flight axis, uncovering a view that is
// already whole. 1 where the tunnel still stands.
float tunnelRemains(vec2 p, float reach){
  float r=length(p);
  vec2 dir=p/max(r,.001);
  float tear=.6*noise(dir*21.+5.)+.4*noise(dir*57.);
  return 1.-smoothstep(-.16,.16,arrival*(reach+.8)/.42-.16-r-.6*tear);
}
// 1 where the tunnel covers the view.
float tunnelInside(vec2 p, float reach){
  if(arrival>0.) return tunnelRemains(p,reach);
  return (1.-smoothstep(-.07,.07,tunnelFront(p,reach)))*smoothstep(0.,.21,warp);
}
`

// Inverse radius gives depth inside a cylinder. Sample periodic coordinates
// around the cylinder to avoid a seam along the negative x axis.
export const tunnelShader = `
uniform float arrival;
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
${tunnelEdge}`
