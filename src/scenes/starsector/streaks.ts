// Each quad travels down a fixed ray from the flight axis. Its two ends
// project at different depths, becoming radial streaks as the drive engages.
export function flightDust() {
  const positions: number[] = []
  let seed = 412
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < 1050; i++) {
    const a = random() * Math.PI * 2,
      radius = 0.025 + random() * 0.49,
      z = random()
    for (let k = 0; k < 6; k++) positions.push(radius * Math.cos(a), radius * Math.sin(a), z)
  }
  return new Float32Array(positions)
}

export const dustVertex = `
uniform float rush, dodge, travel, aspect, charge, warp, bank, activity, air, glint, speed, thrust, beat;
uniform vec2 look;
varying float light;
varying vec2 coord;
void main() {
  int corners[6]=int[6](0,1,2,1,2,3);
  int corner=corners[gl_VertexID%6];
  float front=float(corner/2);
  float across=float(corner%2)*2.-1.;
  float z=1.-fract(position.z+travel*.16);
  vec2 dir=normalize(position.xy);
  float extent=.0008+activity*.008+rush*rush*.067+charge*charge*.19+warp*(.12+speed*.16+beat*.17);
  vec2 p=position.xy/(.18+2.1*z+(1.-front)*extent);
  p.x+=.034*dodge/(.35+z);
  p+=dir*(front-.5)*.0016;
  p+=vec2(-dir.y,dir.x)*across*(.00049+.00064*position.z+warp*.00042);
  p=mat2(cos(bank),-sin(bank),sin(bank),cos(bank))*p-look+vec2(0.,.048);
  gl_Position=vec4(p*2./vec2(aspect,1.),.996,1.);
  coord=vec2(across,front);
  light=(.32+.26*rush+.4*air+.46*glint+.21*charge+warp*(.58*thrust-.13))*smoothstep(0.,.12,z)*(1.-smoothstep(.76,1.,z));
}`
export const dustFragment = `
varying float light;
varying vec2 coord;
void main() {
  gl_FragColor=vec4(.65,.85,1.,light*(1.-abs(coord.x))*(.25+.75*coord.y));
}`
