// Coast.blend's _WIND attribute becomes _wind in GLTFLoader. The sign
// selects the tree. Magnitude 1 is the trunk and fruit, 2–23 the fronds.
// Y runs from base to tip along the stem, Z across each leaflet.
export const palmVertex = /* glsl */ `
attribute vec3 _wind;
uniform float windTime;
varying vec3 world;
varying vec3 face;

vec3 rotateAround(vec3 v, vec3 axis, float angle) {
  float c = cos(angle);
  return v*c + cross(axis,v)*sin(angle) + axis*dot(axis,v)*(1.-c);
}

void main() {
  vec3 p = position;
  vec3 n = normal;
  if (windTime >= 0.) {
    bool tall = _wind.x > 0.;
    vec3 root = tall ? vec3(29.,2.3,-40.) : vec3(26.8,2.1,-47.);
    vec3 crown = tall ? vec3(21.7,16.4,-40.061) : vec3(23.,11.,-47.061);
    float t = windTime - (tall ? 0. : .83);
    float gust = .55 + .28*sin(.84*t) + .17*sin(1.59*t+.4);
    float u = _wind.y;
    float frond = abs(_wind.x)-2.;

    if (frond >= 0.) {
      // The breeze reaches the midrib before the tip. Bend along the
      // frond's own vertical plane, then let the leaflet ends flutter.
      float azimuth = frond*2.4;
      vec3 axis = vec3(sin(azimuth),0.,cos(azimuth));
      float phase = t*2.18 - 1.7*u + .62*sin(azimuth);
      float lift = .074*sin(phase) + .039*sin(1.62*phase + frond);
      float bend = u*(.45+.75*gust)*(lift + .047*cos(azimuth)*gust);
      p = crown + rotateAround(p-crown,axis,bend);
      n = rotateAround(n,axis,bend);
      float flutter = sin(6.1*t - 5.*u + frond) + .48*sin(9.3*t - 10.*u + azimuth);
      p += vec3(-.036,.059,.029)*_wind.z*gust*flutter;
    }

    // The fronds and fruit inherit the full crown rotation. The trunk
    // bends progressively from its fixed bottom ring without stretching.
    float weight = frond >= 0. ? 1. : u;
    float lean = .016*sin(.84*t-.52) + .006*sin(1.59*t-.34);
    vec3 axis = normalize(vec3(.32,0.,1.));
    p = root + rotateAround(p-root,axis,lean*weight);
    n = rotateAround(n,axis,lean*weight);
  }
  vec4 point = modelMatrix*vec4(p,1.);
  world = point.xyz;
  face = normalize(mat3(modelMatrix)*n);
  gl_Position = projectionMatrix*viewMatrix*point;
}`
