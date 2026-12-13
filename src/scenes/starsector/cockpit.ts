// Sculpted in the camera frustum. Each station lies at a different physical
// depth. The authored points use half-frame units to keep the glass clear
// across aspect ratios. All the hull plates and illuminated inlays share a draw.
type Point = [number, number]
const black = 0x060817,
  steel = 0x26324e,
  edge = 0x657895,
  deep = 0x10182d
const cyan = 0x69faff,
  amber = 0xffb357,
  violet = 0xac80ff

// Both mirrored screens taper toward the console. Interpolate the rails at
// each corner of a bar so its ends follow the grid even at full scale.
const innerX = 0.358, outerX = 0.638
const innerFloor = -0.748, outerFloor = -0.687, inset = 0.012
function rail(x: number, row: number) {
  const t = (x - innerX) / (outerX - innerX)
  return (innerFloor + row * 0.034) * (1 - t) + (outerFloor + row * 0.042) * t
}

export function airframe() {
  const positions: number[] = [],
    finishes: number[] = []
  function vertex([x, y]: Point, depth: number, color: number, lamp: number) {
    positions.push(x * depth, y * depth, -depth)
    finishes.push((color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255, lamp)
  }
  function plate(depth: number, color: number, points: Point[], lamp = 0) {
    for (let i = 2; i < points.length; i++) {
      for (const p of [points[0], points[i - 1], points[i]]) vertex(p, depth, color, lamp)
    }
  }
  // Four longitudinal strips form each beam, with a raised crown and
  // recessed side faces. Adjacent stations run from nose to pilot.
  function beam(start: Point, end: Point, z0: number, z1: number, width: number) {
    const [x, y] = start,
      [u, v] = end
    const inv = width / Math.hypot(u - x, v - y)
    const section = (p: Point, t: number): Point => [p[0] + (v - y) * inv * t, p[1] - (u - x) * inv * t]
    const offsets = [-1, -0.86, -0.46, 0.65, 1],
      relief = [0, 0.03, 0.075, 0.075, 0]
    for (let i = 0; i < 4; i++) {
      const c = [edge, steel, deep, black][i]
      for (const k of [0, 1, 2, 2, 1, 3]) {
        const j = i + (k % 2)
        vertex(section(k < 2 ? start : end, offsets[j]), (k < 2 ? z0 : z1) - relief[j], c, 0)
      }
    }
  }
  function stripe(a: Point, b: Point, thickness: number, z: number, c: number, lamp = 0) {
    const [x, y] = a,
      [u, v] = b
    const inv = thickness / Math.hypot(u - x, v - y),
      dx = (v - y) * inv,
      dy = (x - u) * inv
    plate(
      z,
      c,
      [
        [x - dx, y - dy],
        [x + dx, y + dy],
        [u + dx, v + dy],
        [u - dx, v - dy],
      ],
      lamp
    )
  }

  // Lower sill and forward nose.
  plate(2.2, black, [
    [-1.2, -0.48],
    [1.2, -0.48],
    [1.2, -1.2],
    [-1.2, -1.2],
  ])
  plate(2.1, steel, [
    [-0.5, -0.51],
    [-0.28, -0.424],
    [0.28, -0.424],
    [0.5, -0.51],
  ])
  plate(2.08, edge, [
    [-0.28, -0.424],
    [0.28, -0.424],
    [0.29, -0.433],
    [-0.29, -0.433],
  ])
  for (const side of [-1, 1]) {
    const P = (x: number, y: number): Point => [side * x, y]
    beam(P(0.755, -0.415), P(0.917, 0.475), 2, 1.3, 0.048)
    beam(P(0.912, 0.439), P(0.56, 1.09), 1.31, 0.91, 0.053)
    beam(P(0.79, -0.39), P(1.12, -0.12), 1.52, 0.92, 0.063)
    beam(P(0.78, -0.4), P(0.96, 0.49), 1.8, 1.22, 0.016)
    plate(1.12, black, [P(0.84, 0.48), P(0.91, 0.593), P(0.999, 0.48), P(0.964, 0.31), P(0.875, 0.33)])
    plate(1.1, steel, [P(0.856, 0.478), P(0.91, 0.56), P(0.972, 0.468), P(0.945, 0.357), P(0.886, 0.38)])
    plate(1.09, deep, [P(0.865, 0.465), P(0.909, 0.531), P(0.96, 0.456), P(0.937, 0.375), P(0.894, 0.396)])
    stripe(P(0.864, 0.478), P(0.91, 0.548), 0.003, 1.08, edge)
    for (const dx of [-0.014, 0, 0.014]) {
      stripe(P(0.906 + dx, 0.406), P(0.912 + dx, 0.425), 0.004, 1.07, black)
    }
    stripe(P(0.884, 0.457), P(0.924, 0.457), 0.009, 1.08, black)
    stripe(P(0.89, 0.456), P(0.917, 0.456), 0.004, 1.06, amber, 3)
    stripe(P(0.759, -0.205), P(0.836, 0.22), 0.006, 1.16, black)
    stripe(P(0.759, -0.205), P(0.836, 0.22), 0.002, 1.14, cyan, 2)
    stripe(P(0.797, -0.204), P(0.873, 0.217), 0.009, 1.13, steel)
    for (const t of [0.19, 0.72, 0.81]) {
      const x = 0.755 + t * 0.162,
        y = -0.415 + t * 0.89
      stripe(P(x - 0.039, y + 0.014), P(x + 0.045, y - 0.011), 0.009, 1.1, black)
      stripe(P(x - 0.037, y + 0.002), P(x + 0.045, y - 0.024), 0.002, 1.09, edge)
    }
    stripe(P(0.852, 0.58), P(0.601, 1.044), 0.011, 0.8, steel)
    stripe(P(0.872, 0.594), P(0.626, 1.048), 0.003, 0.8, edge)
    for (let i = 0; i < 5; i++) {
      const x = 0.821 - i * 0.024,
        y = 0.558 + i * 0.044
      stripe(P(x, y), P(x - 0.017, y + 0.031), 0.004, 0.82, i === 4 ? amber : cyan, 4 + i)
    }
    // Angular cheek armor, recessed screen and illuminated leading lip.
    plate(1.45, black, [
      P(0.185, -0.52),
      P(0.493, -0.357),
      P(0.78, -0.284),
      P(1.18, -0.38),
      P(1.18, -1.14),
      P(0.17, -1.14),
    ])
    plate(1.42, steel, [P(0.23, -0.518), P(0.504, -0.376), P(0.787, -0.301), P(0.984, -0.37), P(0.75, -0.48)])
    stripe(P(0.49, -0.37), P(0.773, -0.3), 0.004, 1.41, edge)
    plate(1.38, deep, [P(0.27, -0.56), P(0.71, -0.419), P(0.946, -0.425), P(0.928, -0.85), P(0.26, -0.914)])
    stripe(P(0.697, -0.428), P(0.781, -0.317), 0.007, 1.35, black)
    stripe(P(0.716, -0.431), P(0.796, -0.325), 0.003, 1.35, edge)
    plate(1.33, edge, [P(0.286, -0.556), P(0.662, -0.435), P(0.72, -0.475), P(0.693, -0.758), P(0.316, -0.843)])
    plate(1.3, black, [P(0.289, -0.567), P(0.662, -0.445), P(0.715, -0.484), P(0.69, -0.754), P(0.316, -0.843)])
    plate(1.26, 0x0c223a, [P(0.33, -0.589), P(0.644, -0.49), P(0.67, -0.519), P(0.645, -0.71), P(0.352, -0.777)])
    for (let row = 0; row <= 4; row++) {
      stripe(P(innerX, rail(innerX, row)), P(outerX, rail(outerX, row)), 0.0016, 1.25, steel)
    }
    for (let i = 0; i < 19; i++) {
      const x = innerX + (i + 1) * (outerX - innerX) / 20
      const left = x - 0.0046, right = x + 0.0046
      const color = i > 15 ? amber : side === 1 ? cyan : violet
      plate(1.24, color, [
        P(left, rail(left, 0) + inset),
        P(right, rail(right, 0) + inset),
        P(right, rail(right, 4) - inset),
        P(left, rail(left, 4) - inset),
      ], (side === 1 ? 10 : 30) + i)
      stripe(P(left, rail(left, 4)), P(right, rail(right, 4)), 0.002, 1.24, cyan, 2)
    }
    stripe(P(0.36, -0.521), P(0.672, -0.424), 0.009, 1.19, black)
    stripe(P(0.36, -0.521), P(0.672, -0.424), 0.0045, 1.18, cyan, 1)
    for (let i = 0; i < 8; i++) {
      const x = 0.473 + i * 0.034,
        y = -0.425 + i * 0.008
      stripe(P(x, y), P(x + 0.022, y + 0.0054), 0.008, 1.17, i < 6 ? deep : amber, i < 6 ? 0 : 3)
    }
    plate(1.12, black, [P(0.701, -0.81), P(0.764, -0.446), P(1.17, -0.426), P(1.17, -1.12), P(0.71, -1.12)])
    plate(1.1, steel, [P(0.735, -0.823), P(0.775, -0.47), P(1.17, -0.45), P(1.17, -0.5), P(0.85, -0.65)])
    plate(1.09, deep, [P(0.766, -0.776), P(0.869, -0.642), P(1.06, -0.577), P(1.06, -0.9), P(0.84, -0.934)])
    for (let i = 0; i < 5; i++) {
      stripe(P(0.825, -0.757 - i * 0.033), P(1.02, -0.678 - i * 0.033), 0.009, 1.04, black)
      stripe(P(0.825, -0.746 - i * 0.033), P(1.02, -0.667 - i * 0.033), 0.002, 1.03, steel)
    }
    stripe(P(0.748, -0.789), P(0.865, -0.618), 0.004, 1.02, amber, 3)
    for (let i = 0; i < 6; i++) {
      stripe(P(0.797 + i * 0.035, -0.49), P(0.782 + i * 0.035, -0.563), 0.011, 1.07, black)
      stripe(P(0.798 + i * 0.035, -0.492), P(0.793 + i * 0.035, -0.517), 0.005, 1.04, i % 3 === 0 ? amber : cyan, 2)
    }
    for (let i = 0; i < 4; i++) {
      const x = 0.29 + i * 0.1,
        y = -0.917 + i * 0.022
      stripe(P(x, y), P(x + 0.073, y + 0.017), 0.042, 0.95, steel)
      stripe(P(x + 0.01, y + 0.013), P(x + 0.062, y + 0.025), 0.005, 0.91, i === 0 ? amber : violet, 3)
    }
  }
  // Central binnacle with recessed glass, a trapezoidal hood and side keys.
  plate(1.04, black, [
    [-0.35, -1.14],
    [-0.287, -0.535],
    [-0.192, -0.395],
    [0.192, -0.395],
    [0.287, -0.535],
    [0.35, -1.14],
  ])
  plate(1, steel, [
    [-0.29, -0.95],
    [-0.255, -0.542],
    [-0.18, -0.416],
    [0.18, -0.416],
    [0.255, -0.542],
    [0.29, -0.95],
  ])
  plate(0.98, deep, [
    [-0.264, -0.942],
    [-0.204, -0.527],
    [0.204, -0.527],
    [0.264, -0.942],
  ])
  plate(0.96, black, [
    [-0.21, -0.86],
    [-0.172, -0.528],
    [0.172, -0.528],
    [0.21, -0.86],
  ])
  plate(0.94, 0x0d2038, [
    [-0.188, -0.811],
    [-0.157, -0.546],
    [0.157, -0.546],
    [0.188, -0.811],
  ])
  stripe([-0.174, -0.437], [0.174, -0.437], 0.004, 0.91, edge)
  stripe([-0.107, -0.478], [0.107, -0.478], 0.014, 0.9, black)
  stripe([-0.094, -0.478], [0.094, -0.478], 0.005, 0.89, cyan, 1)
  for (const side of [-1, 1]) {
    stripe([side * 0.15, -0.466], [side * 0.21, -0.542], 0.006, 0.89, black)
    stripe([side * 0.17, -0.46], [side * 0.23, -0.536], 0.003, 0.89, edge)
    stripe([side * 0.18, -0.536], [side * 0.206, -0.855], 0.003, 0.89, edge)
    for (let i = 0; i < 4; i++) {
      const x = side * (0.235 + i * 0.009)
      stripe([x, -0.858], [x + side * 0.013, -0.92], 0.003, 0.89, black)
    }
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const x = side * (0.198 + 0.006 * i),
        y = -0.57 - i * 0.053
      stripe([x, y], [x + side * 0.028, y], 0.016, 0.89, black)
      stripe([x + side * 0.005, y], [x + side * 0.022, y], 0.005, 0.88, i === 0 ? amber : cyan, 3)
    }
  return { positions: new Float32Array(positions), finishes: new Float32Array(finishes) }
}

export const hullVertex = `
attribute vec4 finish;
varying vec3 tint;
varying vec2 local;
varying float metal;
uniform float aspect, vesper, glacialis, abyss, iceLight, warp, sub, beat, mids, melody, glint, charge, alternate;
uniform float meters[6];
void main(){
  float lamp=finish.a;
  local=position.xy/-position.z;
  metal=lamp<.5 ? 1. : 0.;
  float side=sign(position.x);
  vec3 spill=vec3(.92,.45,.18)*(1.-vesper-glacialis-abyss)+vec3(.76,.25,.99)*vesper;
  spill+=vec3(.14,.83,1.)*(1.+iceLight*.45)*glacialis;
  spill+=vec3(1.45,.24,.12)*abyss;
  spill=mix(spill,vec3(.21,.59,1.),warp);
  tint=finish.rgb;
  if(lamp<.5) {
    float rim=smoothstep(.07,.46,max(tint.r,tint.b));
    tint+=spill*rim*(.20+.095*side+.14*sub+.17*beat);
  } else {
    float power=.47;
    if(lamp==1.)power=.63+sub+.9*beat;
    if(lamp==2.)power=.52+glint+.52*melody;
    if(lamp==3.)power=.46+.28*alternate*side+.63*mids;
    if(lamp>=4.)power=.17+step(lamp-3.,charge*5.1)*.93+glint*.5;
    if(lamp>=10.){
      float i=mod(lamp-10.,20.);
      // Interpolate the three measured bands on each side. Move the top
      // edge of each illuminated column while keeping its base on the sill.
      float band=i/9.;
      int first=lamp<30.?3:0;
      int j=first+min(1,int(band));
      float meter=mix(meters[j],meters[j+1],smoothstep(0.,1.,band-float(j-first)));
      float t=(abs(local.x)-${innerX})/(${outerX}-${innerX});
      float floorY=mix(${innerFloor},${outerFloor},t)+${inset};
      if(local.y>floorY+.07) local.y=mix(floorY+.009,local.y,clamp(meter*1.17,0.,1.));
      power=.19+min(1.,meter*3.)*.97;
    }
    tint*=power;
  }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x*aspect,-position.z*local.y,position.z,1.);
}`
export const hullFragment = `
varying vec3 tint;
varying vec2 local;
varying float metal;
uniform float sub, beat, mids, melody, charge, warp;
uniform float waveAge, waveStrength;
float strip(vec2 p,vec2 a,vec2 b) {
  vec2 v=b-a;
  return exp(-length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.))*58.);
}
void main(){
  vec2 p=vec2(abs(local.x),local.y);
  vec3 c=tint;
  if(metal>.5){
    float led=strip(p,vec2(.36,-.521),vec2(.672,-.424))+
      strip(p,vec2(0.,-.478),vec2(.094,-.478));
    float rim=strip(p,vec2(.759,-.205),vec2(.836,.22));
    vec2 display=p-vec2(.5,-.614);
    float screen=exp(-dot(display,display)*61.);
    c*=.64+.36*smoothstep(-.96,-.31,p.y);
    c+=vec3(.03,.67,.94)*(led*(.25+.38*sub+.29*beat)+rim*(.19+.36*charge));
    c+=screen*(local.x>0.?vec3(.02,.52,.87)*melody:vec3(.51,.13,.99)*mids)*.34;
    c+=vec3(.18,.26,.48)*warp*smoothstep(.4,.94,p.x)*.28;
  }
  // Elliptical kick wave travels from the middle of the console.
  float distanceFromCenter=length(vec2(p.x,(p.y+.37)*1.3));
  float front=distanceFromCenter-waveAge*3.55;
  float wave=(.58*exp(-abs(front)*13.)+.55*exp(-abs(front)*70.));
  c+=vec3(.39,.93,1.)*wave*waveStrength*(1.-smoothstep(.25,.4,waveAge))*(1.-smoothstep(-.4,-.18,p.y));
  gl_FragColor=vec4(c,1.);
}`
