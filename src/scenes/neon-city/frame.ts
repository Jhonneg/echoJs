import { HalfFloatType, LinearFilter, ShaderMaterial, Vector2, WebGLRenderTarget, type Camera, type IUniform, type Scene, type Texture, type WebGLRenderer } from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import type { GraphicsQuality } from '../../engine/quality'
import { pack } from './glsl'

// The picture is drawn in real light levels, its bright parts are blurred at seven sizes and added
// back as glow, and one curve then turns the result into screen colours. The curve, vignette and
// glow weights are the approved concept's.
const GLOW = [.07, .075, .06, .05, .045, .035, .03]
const vertexShader = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`
const pass = (uniforms: Record<string, IUniform>, fragmentShader: string) => new FullScreenQuad(new ShaderMaterial({ uniforms, vertexShader, fragmentShader: `varying vec2 vUv; ${fragmentShader}`, depthTest: false, depthWrite: false, toneMapped: false }))

export function createFrame(quality: GraphicsQuality) {
  const target = (samples = 0) => new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples, depthBuffer: samples > 0, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false })
  const picture = target(quality === 'low' ? 2 : 4), down = GLOW.map(() => target()), up = GLOW.map(() => target())
  const texture = (): IUniform<Texture | null> => ({ value: null }), step = { value: new Vector2() }, packed = { value: 1 }
  const from = texture(), wide = texture(), gains = { value: new Vector2() }
  const shrink = pass({ from, step, packed }, `uniform sampler2D from; uniform vec2 step; uniform float packed; ${pack}
    vec3 at(vec2 o) { vec3 c = texture2D(from, vUv + o * step).rgb; return packed > .5 ? min(unpack(c), 14.) : c; }
    void main() { gl_FragColor = vec4((at(vec2(.75)) + at(vec2(-.75)) + at(vec2(.75, -.75)) + at(vec2(-.75, .75))) * .25, 1.); }`)
  const grow = pass({ from, wide, step, gains }, `uniform sampler2D from, wide; uniform vec2 step, gains;
    vec3 at(vec2 o) { return texture2D(wide, vUv + o * step).rgb; }
    void main() { gl_FragColor = vec4(texture2D(from, vUv).rgb * gains.x + (at(vec2(.5)) + at(vec2(-.5)) + at(vec2(.5, -.5)) + at(vec2(-.5, .5))) * .25 * gains.y, 1.); }`)
  const finish = pass({ from, wide, step }, `uniform sampler2D from, wide; uniform vec2 step; ${pack}
    vec3 at(vec2 o) { return texture2D(wide, vUv + o * step).rgb; }
    float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    void main() {
      vec3 c = unpack(texture2D(from, vUv).rgb) + (at(vec2(.5)) + at(vec2(-.5)) + at(vec2(.5, -.5)) + at(vec2(-.5, .5))) * .25;
      vec2 q = vUv - .5; c = max(c * 1.3 * (1. - .35 * (q.x * q.x * 2.2 + q.y * q.y * 1.6)), 0.);
      c = c * (c + .006) / (c + .040); c = 1. - exp(-1.25 * c);
      float l = dot(c, vec3(.2126, .7152, .0722)); c = clamp(l + (c - l) * 1.14, 0., 1.);
      c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step3(c));
      gl_FragColor = vec4(c + (grain(gl_FragCoord.xy) - .5) / 255., 1.);
    }`.replace('void main()', 'vec3 step3(vec3 c) { return vec3(greaterThan(c, vec3(.0031308))); }\n    void main()'))
  const quads = [shrink, grow, finish]
  let width = 0, height = 0
  return {
    /** The city's glow, blurred to a sixteenth of the size: what lights the rain. */
    get blurred() { return down[3].texture },
    resize(w: number, h: number) {
      if (w === width && h === height) return
      width = w; height = h; picture.setSize(w, h)
      GLOW.forEach((_, i) => { const s = 2 ** (i + 1), a = Math.max(1, Math.ceil(w / s)), b = Math.max(1, Math.ceil(h / s)); down[i].setSize(a, b); up[i].setSize(a, b) })
    },
    draw(gl: WebGLRenderer, scene: Scene, camera: Camera) {
      gl.setRenderTarget(picture); gl.render(scene, camera)
      let source = picture
      for (const small of down) { from.value = source.texture; packed.value = source === picture ? 1 : 0; step.value.set(1 / source.width, 1 / source.height); gl.setRenderTarget(small); shrink.render(gl); source = small }
      let glow: WebGLRenderTarget | null = null
      for (let i = GLOW.length - 1; i >= 0; i--) {
        from.value = down[i].texture; wide.value = (glow ?? down[i]).texture; gains.value.set(GLOW[i], glow ? 1 : 0); step.value.set(1 / (glow ?? down[i]).width, 1 / (glow ?? down[i]).height)
        gl.setRenderTarget(up[i]); grow.render(gl); glow = up[i]
      }
      from.value = picture.texture; wide.value = up[0].texture; step.value.set(1 / up[0].width, 1 / up[0].height)
      gl.setRenderTarget(null); finish.render(gl)
      from.value = wide.value = null
    },
    dispose() { for (const t of [picture, ...down, ...up]) t.dispose(); for (const q of quads) { (q.material as ShaderMaterial).dispose(); q.dispose() } },
  }
}
