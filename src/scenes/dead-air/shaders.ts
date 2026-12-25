export const eyes = 3

// A square-root picture of each light, projected from the eye it was rendered for back onto
// the room. Middle first; the side eyes fill in what it could not see.
const projection = /* glsl */`
  uniform sampler2D tint[${eyes}], share[${eyes}], street[${eyes}], lamps[${eyes}], depths[${eyes}];
  uniform vec3 renderEye[${eyes}];
  uniform vec4 renderPane;   // left, bottom, width, height
  flat varying vec3 quarter[4];   // light from each quarter of the screen: tl, tr, bl, br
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
    vec3 lit = square(texture(tints, uv).rgb) * glow * 9.5;
    lit /= 1. + 1.9 * lit;   // the rim beside the glass and the near floor would burn out
    return lit + square(texture(streets, uv).rgb) * streetLevel + square(texture(lamp, uv).rgb) * lampLevel;
  }
`
// The picture itself lights the room: each quarter of it is averaged from the small copies the
// graphics card makes, so the light is always the light of what is on.
const live = /* glsl */`
  uniform sampler2D channel;
  uniform float snow;        // 1 is static, 0 is the programme
  uniform float power, lift; // how far the set is switched on; the beat
  uniform float time;
  flat varying vec3 quarter[4];   // light from each quarter of the screen: tl, tr, bl, br
  vec3 average(vec2 from) {
    vec3 sum = vec3(0.);
    for (int i = 0; i < 16; i++) sum += textureLod(channel, from + (vec2(i % 4, i / 4) + .5) * .125, 5.).rgb;
    return sum / 16.;
  }
  void lightRoom() {
    quarter[0] = average(vec2(0., .5));
    quarter[1] = average(vec2(.5, .5));
    quarter[2] = average(vec2(0.));
    quarter[3] = average(vec2(.5, 0.));
    // A dark programme still lights the room a little, and a bright one doesn't flood it.
    float all = dot(quarter[0] + quarter[1] + quarter[2] + quarter[3], vec3(.0833));
    float even = pow(.3 / (all + .04), .45);
    for (int i = 0; i < 4; i++) quarter[i] = mix(quarter[i] * even, vec3(.25, .285, .33), snow) * power * (1. + .3 * lift);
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
  ${live}
  void main() {
    lightRoom();
    place = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`

export const roomFragment = /* glsl */`
  precision highp float;
  varying vec3 place;
  uniform vec2 canvas;
  uniform sampler2D channel;
  uniform float snow, spill, power, lift, clock, spillAge;
  uniform int style;
  ${projection}
  ${finish}
  const float wall = -1.;    // the back wall, a metre behind the screen
  float inside(vec2 uv, float soft) {
    vec2 e = smoothstep(vec2(-soft), vec2(soft), uv) * smoothstep(vec2(1. + soft), vec2(1. - soft), uv);
    return e.x * e.y;
  }
  // The renders hold the floor's shine as four soft colours. This puts the picture back in it.
  vec3 mirrored(vec3 light, vec2 seen) {
    // Drawn nearer than a true mirror would, so the picture's lower half falls inside the view.
    vec3 ray = place - cameraPosition;
    float across = place.x + ray.x * place.z / -ray.z;
    vec2 uv = vec2(across / 1.02 + .5, (place.z - .42) / 1.5);
    float there = inside(uv, .09);
    light *= mix(.75, .3, there);
    if (there <= 0.) return light;
    // Boards smear a reflection along its length, more the farther it is from the set.
    vec3 sharp = vec3(0.);
    for (int i = -3; i <= 3; i++) sharp += textureLod(channel, uv + vec2(0., .022 * float(i) * (.6 + uv.y)), 2.6 + uv.y).rgb;
    sharp = mix(sharp / 7., vec3(.25, .285, .33), snow) * power * (1. + .3 * lift);
    vec3 boards = texture(street[0], seen).rgb + .55 * texture(tint[0], seen).rgb;
    return light + sharp * there * (.1 + .5 * dot(boards, vec3(.333)));
  }
  // On a drop the picture leaves the screen, and each programme has its own way out. Most are
  // drawn on a sheet that lies on the wall and folds onto the floor.
  float dice(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec3 look(vec2 uv, float lod) { return textureLod(channel, uv, lod).rgb; }
  vec2 mirror(vec2 uv) { return 1. - abs(mod(uv, 2.) - 1.); }
  vec3 vivid(vec3 c) { return c / max(.25, max(c.r, max(c.g, c.b))); }
  float caustics(vec2 p, float t) {
    vec2 i = p;
    float c = 1.;
    for (int n = 1; n < 4; n++) {
      float s = t * (1. - 3.1 / float(n + 1));
      i = p + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x));
      c += 1. / length(vec2(p.x / (sin(i.x + s) * 110.), p.y / (cos(i.y + s) * 110.)));
    }
    return pow(abs(1.17 - pow(c / 4., 1.4)), 8.);
  }
  float flyer(vec2 p) {   // the arcade ship, nine blocks by eight
    int rows[8] = int[8](16, 16, 56, 56, 186, 254, 495, 297);
    ivec2 c = ivec2(floor(p + vec2(4.5, 4.)));
    if (c.x < 0 || c.x > 8 || c.y < 0 || c.y > 7) return 0.;
    return float((rows[7 - c.y] >> c.x) & 1);
  }
  vec3 spilled(vec2 seen) {
    bool under = place.y < .03 && place.z > -.3;
    float z = place.z + .1, grow = 1. + 3.2 * spill, reach, bright = 1., edge = 1.;
    vec2 middle = vec2(0., .74), sheet = under ? vec2(place.x, -.5 - z) : place.xy - middle, uv;
    // The plain way: thrown big on the wall, and across the floor toward the viewer.
    if (under) {
      uv = vec2(place.x / (1. + .85 * z) / 1.15 + .5, z / (.9 * grow) + .02);
      reach = z / (3.2 * spill + .01);
    } else {
      uv = sheet / (vec2(.88, .66) * grow) + .5;
      reach = length(sheet) / (2.9 * spill + .01);
    }
    float r = length(sheet), a = atan(sheet.y, sheet.x);
    edge = inside(uv, .07);
    vec3 shown;
    if (style == 1) {          // tunnel: rings race outward
      float corner = r * mix(1., 1.16 * cos(mod(a + clock * .3, 1.5708) - .7854), .8), wave = abs(fract(corner * 2.1 - clock * .9) - .5), ring = 1.3 * smoothstep(.1, .05, wave) + .22 * smoothstep(.4, .05, wave);
      shown = (.55 + .45 * cos(6.28318 * (floor(corner * 2.1 - clock * .9) * .13 + vec3(.9, .45, .75)))) * ring;
      edge = 1.;
    } else if (style == 2) {   // shapes: one tile after another
      vec2 cell = floor(uv * vec2(5., 3.75));
      float late = dice(cell + 3.), on = smoothstep(late * .8, late * .8 + .12, spill);
      shown = look(uv, 1.6) * on;
    } else if (style == 3) {   // weather: rain on the wall, rings on the floor
      shown = look(uv, 1.6) * .75;
      if (under) {
        for (int i = 0; i < 2; i++) {
          vec2 p = place.xz * (2.6 + float(i)) + float(i) * 7.3, cell = floor(p);
          float t = fract(clock * .8 + dice(cell)), d = length(fract(p) - .5 - .2 * (vec2(dice(cell + 1.), dice(cell + 2.)) - .5));
          shown += vec3(.5, .8, 1.) * smoothstep(.05, 0., abs(d - t * .42)) * (1. - t);
        }
      } else {
        vec2 p = vec2(place.x * 16. + place.y * 2.5, place.y * 1.6 + clock * 3.);
        shown += vec3(.45, .7, 1.) * step(.8, dice(vec2(floor(p.x), floor(p.y)))) * smoothstep(.5, .2, abs(fract(p.x) - .5)) * fract(p.y) * .8;
      }
      edge = max(edge, .6);
    } else if (style == 4) {   // midnight: the sky opens sideways, with more stars
      uv = under ? vec2(uv.x, uv.y) : mirror(vec2(sheet.x / 2.5 + .5, sheet.y / (.66 * (1. + 1.7 * spill)) + .46));
      shown = look(uv, 1.6);
      vec2 cell = floor(place.xy * 13.);
      if (!under) shown += vec3(.8, .9, 1.) * step(.94, dice(cell)) * smoothstep(.2, .0, length(fract(place.xy * 13.) - .5)) * (1. + sin(clock * 5. + dice(cell) * 40.));
      edge = 1.;
    } else if (style == 5) {   // test card: its bars run up the wall and out over the boards
      float x = under ? place.x / (1. + .85 * z) : sheet.x;
      uv = vec2(clamp(x / (.62 * grow) * .8 + .5, .0, 1.), .5);
      shown = look(vec2(.2 + .6 * uv.x, .47), 1.) * (.75 + .25 * sin((under ? z : -place.y) * 14. + clock * 6.));
      edge = smoothstep(.0, .03, uv.x) * smoothstep(1., .97, uv.x);
    } else if (style == 6) {   // news: headlines run round the walls and across the floor
      float along = under ? place.z : place.y, row = floor(along / .3), way = mod(row, 2.) * 2. - 1.;
      float strip = fract(along / .3), told = mod(row, 3.);
      vec2 from = told < .5 ? vec2(.115, .19) : vec2(.02, .085);
      float across = 1.1 * fract(place.x * .56 + way * clock * .15 + row * .37);  // a plain gap before it repeats
      uv = vec2(mix(.052, .948, min(across, 1.)), across > 1. ? from.x : mix(from.x, from.y, clamp((under ? 1. - strip : strip) * 1.16 - .08, 0., 1.)));
      shown = look(uv, 0.) * (told < .5 ? .62 : 1.5) * smoothstep(.0, .03, strip) * smoothstep(1., .97, strip);
      edge = 1.;
    } else if (style == 7) {   // deep sea: the room is under water and the jellyfish swim up
      vec2 p = (under ? place.xz : place.xy + place.z * .3) * 2.6;
      float net = clamp(caustics(mod(p * 1.4, 6.28318) - 250., clock * .9), 0., 1.);
      uv.y -= under ? 0. : .1 * spillAge;
      vec3 j = look(mirror(uv), 1.2), key = j * smoothstep(.16, .5, max(j.r, j.g * .8));
      net *= net;
      shown = vec3(.0, .05, .13) + vec3(.2, .8, 1.) * net * .75 + key * 2.2 * inside(uv, .1);
      edge = 1.;
      reach *= .55;
    } else if (style == 8) {   // arcade: big blocks, and the ship takes off
      vec2 cell = floor(uv * vec2(16., 12.));
      float on = step(dice(cell), spill * 1.4);
      shown = (look((floor(uv * vec2(160., 120.)) + .5) / vec2(160., 120.), 0.) * 1.7 + vec3(.05, .02, .16) * (.5 + dice(cell + 2.))) * on;
      if (!under) {
        float fly = clamp(spillAge / 2.6, 0., 1.);
        vec2 at = mix(vec2(-.1, .1), vec2(1.5, 1.1), fly * fly) + vec2(-.9 * sin(fly * 3.14159), 0.);
        vec2 p = (sheet - at) / .062;
        shown = mix(shown, vec3(.3, 1.8, 1.6), flyer(p));
        shown += vec3(2., .7, .1) * step(abs(p.x), 1.) * step(p.y, -4.) * step(-6. - 5. * dice(vec2(floor(clock * 20.), 1.)), p.y);
      }
    } else if (style == 9) {   // kaleidoscope: the mirrors go on for ever
      float sides = 3.14159 / 6., b = abs(mod(a + clock * .2, 2. * sides) - sides);
      uv = mirror(.5 + r * .52 * vec2(cos(b), sin(b)));
      shown = look(uv, 1.2) * 1.15;
      edge = 1.;
    } else if (style == 10) {  // DJ: a record of light turns around the set
      float turn = a - clock * 1.7, groove = .72 + .28 * sin(r * 95.);
      vec3 c = vivid(look(.5 + vec2(.36, .3) * vec2(cos(a), sin(a)), 4.5));
      float shine = pow(abs(cos(turn)), 24.) + .5 * pow(abs(cos(turn + 1.1)), 40.);
      shown = c * groove * (.12 + 1.35 * shine) * smoothstep(.62, .64, r) + (.5 + .5 * cos(6.28318 * (floor((a + clock * 1.7) * 1.27) * .29 + vec3(0., .3, .6)))) * smoothstep(.62, .6, r) * .8 + c * smoothstep(.03, .0, abs(fract(r * 2.2) - .5) - .42) * .12;
      edge = 1.;
    } else if (style == 11) {  // rave: lasers sweep out of the glass
      shown = vec3(0.);
      for (int i = 0; i < 15; i++) {
        float k = float(i), at = k * .419 + .55 * sin(clock * .8 + k * 1.9), d = abs(sin((a - at) * .5)) * 2. * r;
        vec3 c = .5 + .5 * cos(6.28318 * (k * .23 + clock * .04 + vec3(0., .33, .67)));
        shown += c * (1.6 * smoothstep(.022, .004, d) + .28 * smoothstep(.16, 0., d));
      }
      shown += vivid(look(vec2(.5), 5.)) * .16 * exp(-r * .9);
      edge = 1.;
    } else if (style == 12) {  // rocks: lines fly past, still bright
      uv = (uv - .5) * (1.15 - .13 * min(spillAge, 3.)) + .5;
      shown = look(uv, .8) * 2.4;
      float ray = floor(a * 15.), away = fract(dice(vec2(ray, 4.)) + clock * .7);
      shown += vec3(.5, .8, 1.) * step(.55, dice(vec2(ray, 8.))) * smoothstep(.05, 0., abs(fract(a * 15.) - .5) * r) * smoothstep(.22, 0., abs(r - .5 - away * 2.4));
      edge = max(inside(uv, .07), .5);
    } else shown = look(uv, 1.6);
    // The papered wall and the boards keep their pattern under it.
    vec3 grainy = clamp((texture(tint[0], seen).rgb + texture(street[0], seen).rgb + .12) / (textureLod(tint[0], seen, 5.).rgb + textureLod(street[0], seen, 5.).rgb + .12), .4, 1.4);
    float near_ = under || place.z < wall + .06 ? 1. : style == 7 ? .8 : .35;
    return min(shown, vec3(1.6)) * bright * grainy * grainy * near_ * edge * smoothstep(1., .55, reach) * smoothstep(.04, .5, spill) * .42;
  }
  void main() {
    vec2 uv = seenAt(place, renderEye[0]);
    vec3 light = mixLights(tint[0], share[0], street[0], lamps[0], uv);
    float lost = moved * hidden(depths[0], uv, renderEye[0].z - place.z);
    if (lost > 0.) {
      vec2 a = seenAt(place, renderEye[1]), b = seenAt(place, renderEye[2]);
      float seenA = 1. - hidden(depths[1], a, renderEye[1].z - place.z), seenB = 1. - hidden(depths[2], b, renderEye[2].z - place.z);
      float lean = smoothstep(-.12, .12, cameraPosition.x), wa = seenA * (1.02 - lean), wb = seenB * (.02 + lean), sum = wa + wb;
      if (sum > .001) light = mix(light, (wa * mixLights(tint[1], share[1], street[1], lamps[1], a) + wb * mixLights(tint[2], share[2], street[2], lamps[2], b)) / sum, lost);
      else {
        // No eye saw this spot: borrow from the nearest one beside it that was seen.
        for (int i = 2; i < 22; i++) {
          vec2 beside = uv + vec2(float(i / 2) * (i % 2 == 0 ? .006 : -.006), 0.);
          if (hidden(depths[0], beside, renderEye[0].z - place.z) < .2) { light = mixLights(tint[0], share[0], street[0], lamps[0], beside); break; }
        }
      }
    }
    if (place.y < .02 && place.z > .02) light = mirrored(light, uv);
    light *= 1. - .82 * smoothstep(.45, 1.9, place.z);   // the floor at the viewer's feet stays dark
    if (spill > .002) light += spilled(uv) * (1. - snow);
    vec2 at = gl_FragCoord.xy / canvas - .5;
    light *= 1. - .85 * dot(at, at);
    gl_FragColor = vec4(film(light) + (grain(gl_FragCoord.xy) - .5) / 200., 1.);
  }
`

// Only depth is wanted, once for each render.
export const depthVertex = /* glsl */`void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
export const depthFragment = /* glsl */`void main() { gl_FragColor = vec4(1.); }`

const picture = /* glsl */`
  uniform sampler2D channel;
  uniform sampler2D last;    // what was on before the channel changed
  uniform float snow, power, lift, roll, tear, off, cut;
  uniform int cutKind;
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
  ${live}
  void main() {
    lightRoom();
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
  uniform sampler2D header;
  uniform float there, tall;
  vec3 tube(vec2 uv) {
    vec2 slip = vec2(.0016, 0.);   // the three guns never quite line up
    vec3 c = vec3(texture(channel, uv + slip).r, texture(channel, uv).g, texture(channel, uv - slip).b);
    return c * .92 + .13 * textureLod(channel, uv, 3.5).rgb + .05 * textureLod(channel, uv, 5.5).rgb;
  }
  // The channel's name, in a bar along the top. Its two ends keep to their sides as it shrinks.
  vec3 named(vec3 c, vec2 uv) {
    float high = .125 * tall, down = (1. - uv.y - (there - 1.) * high) / high;
    if (there < .01 || down < 0. || down > 1.) return c;
    float a = (uv.x - .035) / tall / .93, b = 1. - (.965 - uv.x) / tall / .93, x = a < .72 ? a : b;
    vec3 bar = x > 0. && x < 1. && (a < .72 || b > .72) ? texture(header, vec2(x, 1. - down)).rgb : vec3(.0035, .004, .018);
    return bar;
  }
  // Three ways to change the channel besides static.
  vec3 changing(vec2 uv) {
    float k = 1. - cut;
    if (cutKind == 1) {        // rewound tape: the old programme runs backwards, then the new one catches
      float beat = floor(time * 30.), row = floor(uv.y * 60.), jog = hash(vec3(row, beat, 2.)) - .5;
      float bands = smoothstep(.1, .02, abs(fract(uv.y * .9 + time * 1.1) - .5));
      vec2 at = vec2(uv.x + jog * (.02 + .16 * bands), fract(uv.y + (k < .6 ? k * k * 3. : (1. - k) * .6)));
      vec3 c = k < .6 ? texture(last, at).rgb : tube(at);
      c = mix(c, vec3(dot(c, vec3(.3, .6, .1))), .45);
      return mix(c, noise(uv), bands * .6 * min(1., cut * 4.));
    }
    if (cutKind == 2) {        // smear: the new picture drags the old one off the glass
      float edge = k * k * 1.5 - .25 + .12 * (hash(vec3(floor(uv.y * 40.), 3., 1.)) - .5);
      if (uv.x < edge) return tube(uv);
      float pull = smoothstep(edge + .45, edge, uv.x) * (1. - .2 * k);
      vec3 x = clamp(vec3(uv.x) + pull * (vec3(.34, .4, .46) - .5 * (uv.x - edge)), 0., 1.);
      return vec3(texture(last, vec2(x.r, uv.y)).r, texture(last, vec2(x.g, uv.y)).g, texture(last, vec2(x.b, uv.y)).b);
    }
    // Zoom: into the old picture and out of the new.
    vec2 p = uv - .5;
    vec3 before = vec3(0.), after = vec3(0.);
    for (int i = 0; i < 7; i++) {
      float blur = float(i) / 7. * .3 * sin(k * 3.14159);
      before += texture(last, .5 + p * (1. - .85 * k * k) * (1. - blur)).rgb;
      after += texture(channel, .5 + p * (.55 + .45 * smoothstep(.3, 1., k)) * (1. - blur)).rgb;
    }
    return mix(before, after, smoothstep(.35, .65, k)) / 7.;
  }
  void main() {
    // The picture swells a little on the beat, as an old set's did.
    vec2 uv = (at - .5) * (.985 - .018 * lift) + .5;
    // Switching off: the picture falls to a line, the line to a dot, and the dot goes out.
    float squash = smoothstep(0., .26, off), pinch = smoothstep(.22, .55, off);
    vec2 size = vec2(mix(1., .006, pinch), mix(1., .008, squash));
    uv = (uv - .5) / size + .5;
    // Bad reception: bands of the picture slide sideways, and it rolls until it finds its place.
    if (tear > .001) {
      float beat = floor(time * 16.), band = hash(vec3(floor(uv.y * 13. + 3. * hash(vec3(beat, 1., 2.))), beat, 5.));
      uv.x += tear * ((band - .5) * .34 * step(.5, hash(vec3(band * 91., beat, 8.))) + .02 * sin(uv.y * 34. + time * 21.) + .02 * (hash(vec3(floor(uv.y * 240.), beat, 1.)) - .5));
    }
    float bar = 0.;
    if (roll > .001) { uv.y = fract(uv.y + roll); bar = smoothstep(.06, .03, min(uv.y, 1. - uv.y)); }
    vec3 c = snow > .999 ? noise(uv) : mix(cut > 0. && cutKind > 0 ? changing(uv) : tube(uv), noise(uv), snow);
    c = named(c, uv);
    c *= 1. - .9 * bar;
    if (off > 0.) {
      vec2 past = max(abs(at - .5) - size * .5, 0.) * vec2(1.33, 1.);
      float gone = 1. - smoothstep(.6, 1., off);
      c = c * step(past.x + past.y, 0.) * (1. + 2.5 * squash) + vec3(.75, .9, 1.) * squash * (.9 * exp(-length(past) * 60.) + .25 * exp(-length(past) * 14.));
      c *= gone;
    } else c *= power;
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
    c = c * 1.12 + square(texture(street[0], behind).rgb) * streetLevel * .55;
    gl_FragColor = vec4(film(c) + (grain(gl_FragCoord.xy) - .5) / 255., 1.);
  }
`

// Light hanging in the dusty air around the screen.
export const hazeVertex = /* glsl */`
  varying vec2 spot;
  ${live}
  void main() {
    lightRoom();
    spot = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`
export const hazeFragment = /* glsl */`
  precision highp float;
  varying vec2 spot;
  flat varying vec3 quarter[4];
  uniform float lift, spill;
  uniform vec2 size;
  ${finish}
  void main() {
    vec2 q = abs(spot) - size * .5 + .06;
    float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .06;
    vec2 w = smoothstep(-.6, .6, spot / size);
    vec3 c = mix(mix(quarter[2], quarter[3], w.x), mix(quarter[0], quarter[1], w.x), w.y);
    float beyond = max(d, 0.);
    float glow = .34 * exp(-beyond * 13.) + .2 * exp(-beyond * 2.8);
    glow *= (1. + .45 * lift + .8 * spill) * smoothstep(1.35, .5, beyond) * mix(.35, 1., smoothstep(-.05, .02, d));
    gl_FragColor = vec4(c * glow + (grain(gl_FragCoord.xy) - .5) / 255., 1.);
  }
`

export const dustVertex = /* glsl */`
  attribute vec4 mote;       // phase, speed, size, brightness
  uniform float scale, spill;
  ${live}
  varying vec4 tone;
  void main() {
    lightRoom();
    vec3 p = position;
    float t = time * mote.y;
    p += vec3(sin(t * .7 + mote.x), sin(t * .5 + mote.x * 1.7) * .8 + .2 * sin(t * .13 + mote.x), cos(t * .6 + mote.x * 2.3)) * .11;
    // Bass stirs the air in front of the glass.
    vec3 from = p - vec3(0., .74, 0.);
    p += normalize(from) * (.035 * lift + .16 * spill) * (.4 + mote.w) / (.4 + dot(from, from));
    vec4 seen = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * seen;
    gl_PointSize = clamp(mote.z * scale / -seen.z, 1., 9.);
    // Bright in the beam in front of the glass, gone in the dark at the sides.
    from = p - vec3(0., .74, 0.);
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
