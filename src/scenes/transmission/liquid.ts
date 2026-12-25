// CH 02. Warp two sets of contours into a pool of iridescent ink.
// The slope of the 2D field bends the bands of reflected studio light.
export const liquid = `
vec3 liquid(vec2 p, float t, vec3 bands) {
  p *= vec2(1.34, 1.) * (1.15 - .20 * bands.x);
  float a = .52 * sin(t*.67) + .23 * bands.y;
  p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
  vec2 q = p;
  for (int i = 1; i <= 4; ++i) {
    float k = float(i);
    q += (.38/k) * sin(q.yx * (2.2 + k) + vec2(t*.74, -t*.63) + k*1.7);
  }
  float wave = sin(q.x*3.7 - t*.8) + .67*cos(q.y*4.1 + t*.6);
  float film = wave * .42 + q.y*.83 + .27*sin(q.x*4. + t);
  vec3 normal = normalize(vec3(-dFdx(film)/max(fwidth(p.x),.0001),
                               -dFdy(film)/max(fwidth(p.y),.0001), 4.));
  float phase = film * 3.1 + t*.66 + normal.x * 1.3 + bands.y*.84;
  vec3 ink = .5 + .5*cos(phase + vec3(.15, 2.15, 4.15));
  vec3 color = vec3(.012,.004,.04) + pow(ink,vec3(2.3)) * vec3(.86,.68,.98);
  float sweep = normal.y*.72 + normal.x*.34 + .24*sin(phase*.8);
  float glint = exp(-abs(sweep-.38)*23.) + .56*exp(-abs(sweep+.32)*48.);
  float shade = .22 + .78*smoothstep(-.72, .4, sweep);
  return color*shade + vec3(.74,.95,1.)*glint*(.74 + bands.z*.55);
}`
