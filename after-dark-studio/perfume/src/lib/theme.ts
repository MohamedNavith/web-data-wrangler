export function drawLiquid(canvas: HTMLCanvasElement, color: string, x: number, y: number) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false })
  if (!gl) return null
  const vertex = gl.createShader(gl.VERTEX_SHADER)!
  const fragment = gl.createShader(gl.FRAGMENT_SHADER)!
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
  const program = gl.createProgram()!
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  const buffer = gl.createBuffer()!
  const cleanup = () => {
    gl.deleteBuffer(buffer)
    gl.deleteProgram(program)
    gl.deleteShader(vertex)
    gl.deleteShader(fragment)
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    cleanup()
    return null
  }
  const width = Math.ceil(canvas.clientWidth)
  const height = Math.ceil(canvas.clientHeight)
  canvas.width = width
  canvas.height = height
  gl.viewport(0, 0, width, height)
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW)
  const p = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(p)
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
  const rgb = color.slice(1).match(/../g)!.map((channel) => parseInt(channel, 16) / 255)
  gl.uniform2f(gl.getUniformLocation(program, 'size'), width, height)
  gl.uniform2f(gl.getUniformLocation(program, 'origin'), x, height - y)
  gl.uniform3f(gl.getUniformLocation(program, 'ink'), rgb[0], rgb[1], rgb[2])
  const progress = gl.getUniformLocation(program, 'progress')
  return {
    render(value: number) {
      gl.uniform1f(progress, value)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    cleanup,
  }
}
