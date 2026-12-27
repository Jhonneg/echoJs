import { HalfFloatType, LinearFilter, ShaderMaterial, Vector2, WebGLRenderTarget, type Camera, type IUniform, type Scene, type Texture, type WebGLRenderer } from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import type { GraphicsQuality } from '../../engine/quality'

// The picture is drawn in real light levels. Its bright parts are blurred at five sizes and added
// back as glow, light shafts are drawn out from the sun, and one curve turns it into screen colours.
// The picture's alpha is 1 where there is sky, which is where shafts can start.
const GLOW = [.68, .64, .6, .56, .52]
const vertexShader = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`
const pass = (uniforms: Record<string, IUniform>, fragmentShader: string) => new FullScreenQuad(new ShaderMaterial({ uniforms, vertexShader, fragmentShader: `varying vec2 vUv; ${fragmentShader}`, depthTest: false, depthWrite: false, toneMapped: false }))

export interface Look { sun: Vector2, threshold: number, glow: number, shafts: number }
export function createFrame(quality: GraphicsQuality) {
  const target = (samples = 0) => new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples, depthBuffer: samples > 0, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false })
  const picture = target(quality === 'low' ? 2 : 4), down = GLOW.map(() => target()), up = GLOW.map(() => target()), rays = quality === 'low' ? [] : [target(), target(), target()]
  const texture = (): IUniform<Texture | null> => ({ value: null }), step = { value: new Vector2() }, threshold = { value: -1 }
  const from = texture(), wide = texture(), shafts = texture(), gains = { value: new Vector2() }, sun = { value: new Vector2() }, aspect = { value: 1 }, reach = { value: 1 }, first = { value: 1 }
  const shrink = pass({ from, step, threshold }, `uniform sampler2D from; uniform vec2 step; uniform float threshold;
    vec3 at(vec2 o) { vec3 c = min(texture2D(from, vUv + o * step).rgb, 6.); return threshold < 0. ? c : c * smoothstep(threshold, threshold + .05, dot(c, vec3(.2126, .7152, .0722))); }
    void main() { gl_FragColor = vec4((at(vec2(.75)) + at(vec2(-.75)) + at(vec2(.75, -.75)) + at(vec2(-.75, .75))) * .25, 1.); }`)
  const grow = pass({ from, wide, step, gains }, `uniform sampler2D from, wide; uniform vec2 step, gains;
    vec3 at(vec2 o) { return texture2D(wide, vUv + o * step).rgb; }
    void main() { gl_FragColor = vec4(texture2D(from, vUv).rgb * gains.x + (at(vec2(.5)) + at(vec2(-.5)) + at(vec2(.5, -.5)) + at(vec2(-.5, .5))) * .25 * gains.y, 1.); }`)
  // The sky near the sun, a quarter of the size.
  const mask = pass({ from, step, sun, aspect }, `uniform sampler2D from; uniform vec2 step, sun; uniform float aspect;
    vec3 at(vec2 o) { vec4 c = texture2D(from, vUv + o * step); return min(c.rgb, 2.5) * clamp(c.a, 0., 1.); }
    void main() { gl_FragColor = vec4((at(vec2(1.)) + at(vec2(-1.)) + at(vec2(1., -1.)) + at(vec2(-1., 1.))) * .25 * (1. - smoothstep(.12, .42, length((vUv - sun) * vec2(aspect, 1.)))), 1.); }`)
  // Eight steps towards the sun, twice: first close together, then eight times as far apart.
  const streak = pass({ from, sun, reach, first }, `uniform sampler2D from; uniform vec2 sun; uniform float reach, first;
    void main() { vec3 sum = vec3(0.); float w = 1., fade = first > .5 ? .972 : .797; vec2 go = (sun - vUv) * reach;
      for (int i = 0; i < 8; i++) { sum += texture2D(from, vUv + go * float(i)).rgb * w; w *= fade; }
      gl_FragColor = vec4(sum * .125, 1.); }`)
  const finish = pass({ from, wide, shafts, step, gains }, `uniform sampler2D from, wide, shafts; uniform vec2 step, gains;
    vec3 at(vec2 o) { return texture2D(wide, vUv + o * step).rgb; }
    float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    void main() {
      vec3 c = texture2D(from, vUv).rgb + (at(vec2(.5)) + at(vec2(-.5)) + at(vec2(.5, -.5)) + at(vec2(-.5, .5))) * .25 * gains.x;
      ${quality === 'low' ? '' : 'c += texture2D(shafts, vUv).rgb * gains.y * vec3(1., .50, .46);'}
      vec2 d = vUv - .5; c *= 1. - .55 * smoothstep(.12, .55, dot(d, d));
      // Straight through the darks and mid tones, with a soft shoulder for the hot parts.
      vec3 k = max(c - .55, 0.); c = min(c, .55) + .45 * (1. - exp(-k / .45));
      c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, vec3(greaterThan(c, vec3(.0031308))));
      gl_FragColor = vec4(c + (grain(gl_FragCoord.xy) - .5) / 255., 1.);
    }`)
  const quads = [shrink, grow, mask, streak, finish]
  let width = 0, height = 0
  const run = (gl: WebGLRenderer, quad: FullScreenQuad, source: WebGLRenderTarget, to: WebGLRenderTarget | null) => { from.value = source.texture; gl.setRenderTarget(to); quad.render(gl) }
  return {
    resize(w: number, h: number) {
      if (w === width && h === height) return
      width = w; height = h; picture.setSize(w, h); aspect.value = w / h
      const part = (s: number) => [Math.max(1, Math.ceil(w / s)), Math.max(1, Math.ceil(h / s))] as const
      GLOW.forEach((_, i) => { down[i].setSize(...part(2 ** (i + 1))); up[i].setSize(...part(2 ** (i + 1))) })
      for (const t of rays) t.setSize(...part(4))
    },
    draw(gl: WebGLRenderer, scene: Scene, camera: Camera, look: Look) {
      gl.setRenderTarget(picture); gl.render(scene, camera)
      let source = picture
      for (const small of down) { threshold.value = source === picture ? look.threshold : -1; step.value.set(1 / source.width, 1 / source.height); run(gl, shrink, source, small); source = small }
      let glow: WebGLRenderTarget | null = null
      for (let i = GLOW.length - 1; i >= 0; i--) {
        const last: WebGLRenderTarget = glow ?? down[i]
        wide.value = last.texture; gains.value.set(GLOW[i], glow ? 1 : 0); step.value.set(1 / last.width, 1 / last.height)
        run(gl, grow, down[i], up[i]); glow = up[i]
      }
      if (rays.length) {
        sun.value.copy(look.sun); step.value.set(1 / width, 1 / height)
        run(gl, mask, picture, rays[0]); reach.value = 1 / 64; first.value = 1
        run(gl, streak, rays[0], rays[1]); reach.value = 1 / 8; first.value = 0
        run(gl, streak, rays[1], rays[2]); shafts.value = rays[2].texture
      }
      wide.value = up[0].texture; step.value.set(1 / up[0].width, 1 / up[0].height); gains.value.set(look.glow, look.shafts)
      run(gl, finish, picture, null)
      from.value = wide.value = shafts.value = null
    },
    dispose() { for (const t of [picture, ...down, ...up, ...rays]) t.dispose(); for (const q of quads) { (q.material as ShaderMaterial).dispose(); q.dispose() } },
  }
}
