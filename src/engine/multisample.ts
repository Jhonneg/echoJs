// Antialias the canvas in our own multisampled buffer. With the browser's built-in canvas
// antialiasing, NVIDIA's OpenGL driver can leave whole meshes out of single frames.
//
// Scenes keep drawing to the canvas as usual. Binding the default framebuffer binds this
// buffer instead, and present() resolves it to the real canvas after the frame's last draw.
// The formats match the canvas, so colours and blending are unchanged.
const SAMPLES = 4

export function multisampleCanvas(gl: WebGL2RenderingContext) {
  const bind = gl.bindFramebuffer.bind(gl), drawBuffers = gl.drawBuffers.bind(gl)
  const copyToTexture = gl.copyTexSubImage2D.bind(gl)
  let buffer: WebGLFramebuffer | null, colour: WebGLRenderbuffer | null, depth: WebGLRenderbuffer | null
  let width = 0, height = 0
  // The caller's bindings. null means the canvas.
  let reading: WebGLFramebuffer | null = null, drawing: WebGLFramebuffer | null = null

  function allocate(renderbuffer: WebGLRenderbuffer | null, format: number) {
    gl.bindRenderbuffer(gl.RENDERBUFFER, renderbuffer)
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, SAMPLES, format, width, height)
  }
  function fit() {
    if (width === gl.drawingBufferWidth && height === gl.drawingBufferHeight) return
    width = gl.drawingBufferWidth
    height = gl.drawingBufferHeight
    const previous = gl.getParameter(gl.RENDERBUFFER_BINDING)
    allocate(colour, gl.RGBA8)
    allocate(depth, gl.DEPTH_COMPONENT24)
    gl.bindRenderbuffer(gl.RENDERBUFFER, previous)
  }
  function create() {
    buffer = gl.createFramebuffer()
    colour = gl.createRenderbuffer()
    depth = gl.createRenderbuffer()
    width = height = 0
    fit()
    bind(gl.FRAMEBUFFER, buffer)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, colour)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth)
    reading = drawing = null
  }
  function present() {
    // A canvas resized since the last draw has nothing to show yet.
    if (width !== gl.drawingBufferWidth || height !== gl.drawingBufferHeight) return
    const scissor = gl.isEnabled(gl.SCISSOR_TEST)
    if (scissor) gl.disable(gl.SCISSOR_TEST)
    bind(gl.READ_FRAMEBUFFER, buffer)
    bind(gl.DRAW_FRAMEBUFFER, null)
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST)
    bind(gl.READ_FRAMEBUFFER, reading ?? buffer)
    bind(gl.DRAW_FRAMEBUFFER, drawing ?? buffer)
    if (scissor) gl.enable(gl.SCISSOR_TEST)
  }

  gl.bindFramebuffer = (target, framebuffer) => {
    if (target !== gl.READ_FRAMEBUFFER) drawing = framebuffer
    if (target !== gl.DRAW_FRAMEBUFFER) reading = framebuffer
    bind(target, framebuffer ?? buffer)
  }
  // BACK names the canvas's own colour buffer, which a framebuffer object doesn't have.
  gl.drawBuffers = buffers => drawBuffers(drawing ? buffers : [gl.COLOR_ATTACHMENT0])
  // WebGL can't copy from a multisampled buffer. Resolve what is drawn so far to the canvas
  // and copy that; the frame's own present() draws over it.
  gl.copyTexSubImage2D = (...region) => {
    if (reading) return copyToTexture(...region)
    present()
    bind(gl.READ_FRAMEBUFFER, null)
    copyToTexture(...region)
    bind(gl.READ_FRAMEBUFFER, buffer)
  }
  // A restored context starts empty with the real canvas bound.
  gl.canvas.addEventListener('webglcontextrestored', create)
  create()

  return {
    // Call before drawing, so a resized canvas gets a buffer of the same size.
    fit,
    present,
    dispose() {
      gl.canvas.removeEventListener('webglcontextrestored', create)
      gl.bindFramebuffer = bind
      gl.drawBuffers = drawBuffers
      gl.copyTexSubImage2D = copyToTexture
      bind(gl.FRAMEBUFFER, null)
      gl.deleteFramebuffer(buffer)
      gl.deleteRenderbuffer(colour)
      gl.deleteRenderbuffer(depth)
    },
  }
}
