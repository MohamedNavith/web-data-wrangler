type LiquidPipeline = {
  gl: WebGLRenderingContext
  program: WebGLProgram
  buffer: WebGLBuffer
  posAttr: number
  uSize: WebGLUniformLocation | null
  uOrigin: WebGLUniformLocation | null
  uInk: WebGLUniformLocation | null
  uProgress: WebGLUniformLocation | null
}

const pipelines = new WeakMap<HTMLCanvasElement, LiquidPipeline>()

function getPipeline(canvas: HTMLCanvasElement): LiquidPipeline | null {
  const existing = pipelines.get(canvas)
  if (existing && !existing.gl.isContextLost()) return existing

  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false })
  if (!gl || gl.isContextLost()) {
    pipelines.delete(canvas)
    return null
  }
  const vertex = gl.createShader(gl.VERTEX_SHADER)
  const fragment = gl.createShader(gl.FRAGMENT_SHADER)
  const program = gl.createProgram()
  const buffer = gl.createBuffer()
  if (!vertex || !fragment || !program || !buffer) {
    if (vertex) gl.deleteShader(vertex)
    if (fragment) gl.deleteShader(fragment)
    if (program) gl.deleteProgram(program)
    if (buffer) gl.deleteBuffer(buffer)
    return null
  }
  gl.shaderSource(vertex, 'attribute vec2 p; void main(){gl_Position=vec4(p,0.,1.);}')
  gl.shaderSource(fragment, `
    precision mediump float;
    uniform vec2 size;
    uniform vec2 origin;
    uniform vec3 ink;
    uniform float progress;
    void main(){
      vec2 p = (gl_FragCoord.xy-origin) / max(size.x,size.y);
      float angle = atan(p.y,p.x);
      float wave = .033 * sin(7.0*angle+6.0*progress) + .021*cos(12.0*angle-8.0*progress);
      float front = progress*1.63-.085 - length(p) + wave;
      float alpha = smoothstep(-.004,.007,front);
      float rim = exp(-90.0*abs(front-.012))*.12;
      gl_FragColor = vec4(mix(ink,vec3(1.),rim),alpha);
    }
  `)
  gl.compileShader(vertex)
  gl.compileShader(fragment)
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteBuffer(buffer)
    gl.deleteProgram(program)
    gl.deleteShader(vertex)
    gl.deleteShader(fragment)
    return null
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW)
  const posAttr = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(posAttr)
  gl.vertexAttribPointer(posAttr, 2, gl.FLOAT, false, 0, 0)

  const pipeline: LiquidPipeline = {
    gl,
    program,
    buffer,
    posAttr,
    uSize: gl.getUniformLocation(program, 'size'),
    uOrigin: gl.getUniformLocation(program, 'origin'),
    uInk: gl.getUniformLocation(program, 'ink'),
    uProgress: gl.getUniformLocation(program, 'progress'),
  }
  pipelines.set(canvas, pipeline)
  return pipeline
}

export function drawLiquid(canvas: HTMLCanvasElement, color: string, x: number, y: number) {
  const pipe = getPipeline(canvas)
  if (!pipe) return null
  const { gl, program, buffer, posAttr, uSize, uOrigin, uInk, uProgress } = pipe
  const width = Math.max(1, Math.ceil(canvas.clientWidth))
  const height = Math.max(1, Math.ceil(canvas.clientHeight))
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  gl.viewport(0, 0, width, height)
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.enableVertexAttribArray(posAttr)
  gl.vertexAttribPointer(posAttr, 2, gl.FLOAT, false, 0, 0)
  const rgb = color.slice(1).match(/../g)!.map((channel) => parseInt(channel, 16) / 255)
  gl.clearColor(rgb[0], rgb[1], rgb[2], 0)
  gl.uniform2f(uSize, width, height)
  gl.uniform2f(uOrigin, x, height - y)
  gl.uniform3f(uInk, rgb[0], rgb[1], rgb[2])
  return {
    render(value: number) {
      if (gl.isContextLost()) {
        pipelines.delete(canvas)
        return
      }
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(uProgress, value)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    cleanup() {
      if (gl.isContextLost()) {
        pipelines.delete(canvas)
        return
      }
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
    },
  }
}
