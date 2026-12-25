export const eyes = 3

// A square-root picture of each light, projected from the eye it was rendered for back onto
// the room. Middle first; the side eyes fill in what it could not see.
const projection = /* glsl */`
  uniform sampler2D tint[${eyes}], share[${eyes}], street[${eyes}], lamps[${eyes}], depths[${eyes}];
  uniform vec3 renderEye[${eyes}];
  uniform vec4 renderPane;   // left, bottom, width, height
  uniform vec3 quarter[4];   // light from each quarter of the screen: tl, tr, bl, br
  uniform float streetLevel, lampLevel, moved;
  const float near = .4, far = 14.;

  vec2 seenAt(vec3 p, vec3 eye) {
    vec2 onPane = eye.xy + (p.xy - eye.xy) * eye.z / (eye.z - p.z);
    return (onPane - renderPane.xy) / renderPane.zw;
  }
  float hidden(sampler2D depth, vec2 uv, float away) {
    vec2 px = 1.6 / vec2(textureSize(depth, 0));
    float nearest = 1.;
    for (int i = 0; i < 4; i++)
      nearest = min(nearest, texture(depth, uv + px * vec2(i % 2 * 2 - 1, i / 2 * 2 - 1)).r);
    float found = near * far / (far - nearest * (far - near));
    return smoothstep(.03, .07, away - found);
  }
  // One light picture, in linear light.
  vec3 square(vec3 c) { return c * c; }
  vec3 mixLights(sampler2D tints, sampler2D shares, sampler2D streets, sampler2D lamp, vec2 uv) {
    vec3 part = texture(shares, uv).rgb;
    part /= max(1., part.r + part.g + part.b);
    vec3 glow = quarter[0] * part.r + quarter[1] * part.g + quarter[2] * part.b + quarter[3] * (1. - part.r - part.g - part.b);
    vec3 lit = square(texture(tints, uv).rgb) * glow * 8.5;
    lit /= 1. + 1.15 * lit;   // the rim beside the glass and the near floor would burn out
    return lit + square(texture(streets, uv).rgb) * streetLevel + square(texture(lamp, uv).rgb) * lampLevel;
  }
`
const finish = /* glsl */`
  float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  vec3 film(vec3 c) {
    c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
    return pow(clamp(c, 0., 1.), vec3(1. / 2.2));
  }
`

export const roomVertex = /* glsl */`
  varying vec3 place;
  void main() {
    place = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`

export const roomFragment = /* glsl */`
  precision highp float;
  varying vec3 place;
  uniform vec2 canvas;
  ${projection}
  ${finish}
  void main() {
    vec2 uv = seenAt(place, renderEye[0]);
    vec3 light = mixLights(tint[0], share[0], street[0], lamps[0], uv);
    float lost = moved * hidden(depths[0], uv, renderEye[0].z - place.z);
    if (lost > 0.) {
      vec2 a = seenAt(place, renderEye[1]), b = seenAt(place, renderEye[2]);
      float seenA = 1. - hidden(depths[1], a, renderEye[1].z - place.z), seenB = 1. - hidden(depths[2], b, renderEye[2].z - place.z);
      float lean = smoothstep(-.12, .12, cameraPosition.x), wa = seenA * (1.02 - lean), wb = seenB * (.02 + lean), sum = wa + wb;
      if (sum > .001) light = mix(light, (wa * mixLights(tint[1], share[1], street[1], lamps[1], a) + wb * mixLights(tint[2], share[2], street[2], lamps[2], b)) / sum, lost);
    }
    light *= 1. - .72 * smoothstep(.9, 2.3, place.z);   // the floor at the viewer's feet stays dark
    vec2 at = gl_FragCoord.xy / canvas - .5;
    light *= 1. - .85 * dot(at, at);
    gl_FragColor = vec4(film(light) + (grain(gl_FragCoord.xy) - .5) / 200., 1.);
  }
`

// Only depth is wanted, once for each render.
export const depthFragment = /* glsl */`void main() { gl_FragColor = vec4(1.); }`

const picture = /* glsl */`
  uniform sampler2D channel;
  uniform float snow;        // 1 is static, 0 is the channel
  uniform float time;
  float hash(vec3 p) {
    p = fract(p * .1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }
  // Static as a tube shows it: short streaks along each line, faint bands, one slow roll.
  vec3 noise(vec2 uv) {
    float line = floor(uv.y * 240.), frame = floor(time * 24.);
    float x = uv.x * 300. + hash(vec3(line, frame, 7.)) * 9.;
    float a = hash(vec3(floor(x), line, frame)), b = hash(vec3(floor(x * .37), line, frame + 40.));
    float v = pow(mix(a, b, .38), 1.7) * 1.25;
    v *= .84 + .16 * sin(uv.y * 23. + time * .5) + .1 * hash(vec3(line, frame, 3.));
    float roll = fract(uv.y + time * .045);
    v = v * (1. - .38 * smoothstep(.0, .05, roll) * smoothstep(.17, .07, roll)) + .035;
    return v * vec3(.68, .76, .87);
  }
`

export const screenVertex = /* glsl */`
  varying vec3 place;
  varying vec2 at;
  void main() {
    place = position;
    at = vec2(uv.x, 1. - uv.y);   // glTF counts down from the top
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`

export const screenFragment = /* glsl */`
  precision highp float;
  varying vec3 place;
  varying vec2 at;
  ${projection}
  ${picture}
  ${finish}
  vec3 tube(vec2 uv) {
    vec2 slip = vec2(.0016, 0.);   // the three guns never quite line up
    vec3 c = vec3(texture(channel, uv + slip).r, texture(channel, uv).g, texture(channel, uv - slip).b);
    return c + .22 * textureLod(channel, uv, 3.5).rgb + .1 * textureLod(channel, uv, 5.5).rgb;
  }
  void main() {
    vec2 uv = (at - .5) * .985 + .5;
    vec3 c = snow > .999 ? noise(uv) : mix(tube(uv), noise(uv), snow);
    // Scan lines and the phosphor grille fade out before they get too fine for the display.
    float lines = uv.y * 240., stripes = uv.x * 420.;
    float lineLevel = .34 * (1. - smoothstep(.22, .6, fwidth(lines)));
    c *= 1. - lineLevel * (.5 + .5 * cos(lines * 6.28318));
    vec3 grille = .5 + .5 * cos((stripes + vec3(0., .3333, .6667)) * 6.28318);
    c *= mix(vec3(1.), .72 + .56 * grille, .55 * (1. - smoothstep(.16, .4, fwidth(stripes))));
    vec2 edge = abs(at - .5) * 2.;
    c *= 1. - .42 * pow(max(edge.x, edge.y), 5.) - .12 * dot(edge, edge) * .5;
    // The street light's reflection lies on the glass, over the picture.
    vec2 behind = seenAt(place, renderEye[0]);
    c = c * 1.5 + square(texture(street[0], behind).rgb) * streetLevel * .55;
    gl_FragColor = vec4(film(c) + (grain(gl_FragCoord.xy) - .5) / 255., 1.);
  }
`

// Light hanging in the dusty air around the screen.
export const hazeVertex = /* glsl */`
  varying vec2 spot;
  void main() {
    spot = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`
export const hazeFragment = /* glsl */`
  precision highp float;
  varying vec2 spot;
  uniform vec3 quarter[4];
  uniform vec2 size;
  ${finish}
  void main() {
    vec2 q = abs(spot) - size * .5 + .06;
    float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .06;
    vec2 w = smoothstep(-.6, .6, spot / size);
    vec3 c = mix(mix(quarter[2], quarter[3], w.x), mix(quarter[0], quarter[1], w.x), w.y);
    float beyond = max(d, 0.);
    float glow = .34 * exp(-beyond * 13.) + .2 * exp(-beyond * 2.8);
    glow *= smoothstep(1.35, .5, beyond) * mix(.35, 1., smoothstep(-.05, .02, d));
    gl_FragColor = vec4(c * glow + (grain(gl_FragCoord.xy) - .5) / 255., 1.);
  }
`

export const dustVertex = /* glsl */`
  attribute vec4 mote;       // phase, speed, size, brightness
  uniform float time, scale;
  uniform vec3 quarter[4];
  varying vec4 tone;
  void main() {
    vec3 p = position;
    float t = time * mote.y;
    p += vec3(sin(t * .7 + mote.x), sin(t * .5 + mote.x * 1.7) * .8 + .2 * sin(t * .13 + mote.x), cos(t * .6 + mote.x * 2.3)) * .11;
    vec4 seen = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * seen;
    gl_PointSize = clamp(mote.z * scale / -seen.z, 1., 9.);
    // Bright in the beam in front of the glass, gone in the dark at the sides.
    vec3 from = p - vec3(0., .95, 0.);
    float beam = max(0., from.z) / max(.3, length(from));
    float light = beam * beam / (.55 + dot(from, from));
    tone = vec4((quarter[0] + quarter[1] + quarter[2] + quarter[3]) * .25, light * mote.w * (.7 + .3 * sin(t * 2.1 + mote.x * 5.)));
  }
`
export const dustFragment = /* glsl */`
  precision highp float;
  varying vec4 tone;
  void main() {
    float r = length(gl_PointCoord - .5) * 2.;
    gl_FragColor = vec4(tone.rgb * tone.a * smoothstep(1., .1, r), 1.);
  }
`
