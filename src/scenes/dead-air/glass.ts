// The programme a shader makes, and the copy of the last picture that a channel change needs.
// Both draw into 640 × 480 pictures that the rest of the scene can't tell from a canvas.
import { HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderTarget, type Texture, type WebGLRenderer } from 'three'
import type { Shaded, Signal } from './signal'

const vertex = /* glsl */`varying vec2 uv_; void main() { uv_ = uv; gl_Position = vec4(position.xy, 0., 1.); }`
const common = /* glsl */`
  precision highp float;
  varying vec2 uv_;
  uniform float clock, bass, mid, kick, snare, hat, spin;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
  }
  vec3 rainbow(float t, vec3 shift) { return .5 + .5 * cos(6.28318 * (t + shift)); }
`
const sources: Record<Shaded, string> = {
  // Stained glass between mirrors. The song turns the tube.
  kaleidoscope: /* glsl */`
    void main() {
      vec2 p = (uv_ - .5) * vec2(2.67, 2.);
      p *= 1.02 - .16 * bass - .08 * kick;
      float r = length(p), a = atan(p.y, p.x) + spin * .25, sides = 3.14159 / 4.;
      a = abs(mod(a, 2. * sides) - sides);
      vec2 q = r * vec2(cos(a), sin(a));
      float lead = 1e3, tone = 0., deep = 1.;
      vec2 turn = vec2(cos(spin * .3), sin(spin * .3));
      for (int i = 0; i < 3; i++) {
        q = abs(q) - vec2(.33 + .1 * sin(spin * .23 + float(i)), .2 + .09 * mid);
        q = mat2(turn.x, -turn.y, turn.y, turn.x) * q * 1.32;
        deep *= 1.32;
        lead = min(lead, min(abs(q.x), abs(q.y)) / deep);
        lead = min(lead, abs(length(q) - .42) / deep);
        tone += step(0., q.x) * .37 + step(0., q.y) * .23 + step(length(q), .42) * .19;
      }
      float cell = fract(tone * .73), glow = .5 + .5 * sin(clock * 1.6 + cell * 40.);
      vec3 glass = rainbow(cell * .62 + .5 + clock * .03 + r * .16, vec3(0., .36, .66));
      glass = pow(glass, vec3(1.7)) * (.35 + .55 * glow * (.5 + mid) + .35 * bass);
      // Light comes through from behind the middle, with bubbles and streaks in the glass.
      glass *= .8 + .5 * noise(q * 5.) + .8 * exp(-r * r * 2.4) * (.4 + bass);
      glass += vec3(1., .95, .8) * hat * step(.8, cell) * .55;
      float ring = abs(r - fract(clock * .45) * 1.9);
      glass *= 1. + .8 * snare * smoothstep(.14, 0., ring);
      float line = smoothstep(.006, .016, lead);
      vec3 c = mix(vec3(.012, .01, .02), glass, line);
      c += vec3(1., .85, .6) * exp(-r * 13.) * (.3 + .7 * kick);
      gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
    }
  `,
}
const copy = /* glsl */`precision highp float; varying vec2 uv_; uniform sampler2D from; void main() { gl_FragColor = texture(from, uv_); }`

export function createGlass() {
  const target = (small: boolean) => new WebGLRenderTarget(640, 480, { type: HalfFloatType, depthBuffer: false, generateMipmaps: small, minFilter: small ? LinearMipmapLinearFilter : LinearFilter })
  const picture = target(true), last = target(false)
  const names = ['clock', 'bass', 'mid', 'kick', 'snare', 'hat', 'spin'] as const
  const uniforms = Object.fromEntries(names.map(n => [n, { value: 0 }])) as Record<typeof names[number], { value: number }>
  const make = (fragmentShader: string, u: ShaderMaterial['uniforms']) => new ShaderMaterial({ uniforms: u, vertexShader: vertex, fragmentShader, depthTest: false, depthWrite: false })
  const materials = { kaleidoscope: make(common + sources.kaleidoscope, uniforms) }
  const from = { from: { value: null as Texture | null } }, copier = make(copy, from)
  const plane = new Mesh(new PlaneGeometry(2, 2), copier), scene = new Scene().add(plane), camera = new OrthographicCamera()
  plane.frustumCulled = false
  const draw = (gl: WebGLRenderer, material: ShaderMaterial, to: WebGLRenderTarget) => {
    const before = gl.getRenderTarget()
    plane.material = material
    gl.setRenderTarget(to)
    gl.render(scene, camera)
    gl.setRenderTarget(before)
  }
  return {
    picture: picture.texture, last: last.texture,
    show(gl: WebGLRenderer, name: Shaded, s: Signal, dt: number) {
      for (const n of names) if (n !== 'spin') uniforms[n].value = s[n]
      uniforms.spin.value += dt * (.25 + 1.1 * s.mid + 1.2 * s.build)
      draw(gl, materials[name], picture)
    },
    // Compile them while nobody is waiting for them.
    prepare(gl: WebGLRenderer, any: Texture) {
      for (const m of Object.values(materials)) draw(gl, m, picture)
      from.from.value = any
      draw(gl, copier, last)
    },
    keep(gl: WebGLRenderer, shown: Texture) {
      from.from.value = shown
      draw(gl, copier, last)
    },
    dispose() {
      picture.dispose(); last.dispose(); plane.geometry.dispose(); copier.dispose()
      for (const m of Object.values(materials)) m.dispose()
    },
  }
}
