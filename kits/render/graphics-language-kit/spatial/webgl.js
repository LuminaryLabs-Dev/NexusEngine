import { generateSpatialShader } from "./index.js";

// Pass a dedicated WebGL2 context. All state and handles stay in this adapter.
export function spatialWebGLProvider(gl) {
  if (!gl?.getExtension("EXT_color_buffer_float")) throw new Error("WebGL2 float rendering unavailable");
  let disposed = false, program, key;
  const maxWidth = Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_VIEWPORT_DIMS)[0]);
  const framebuffer = gl.createFramebuffer(), input = gl.createTexture(), target = gl.createTexture();
  for (const texture of [input,target]) {
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,maxWidth,1);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,0);
  function prepare(expression) {
    const generated = generateSpatialShader({expression,provider:"glsl"});
    if (key === generated.ir.hash) return;
    const n = generated.ir.dimensions, lanes = "xyzw".slice(0,n);
    const call = generated.entryPoint+"(texelFetch(coords, ivec2(gl_FragCoord.xy), 0)."+lanes+")";
    const out = generated.ir.output === "scalar" ? "x" : lanes;
    const next = gl.createProgram();
    try {
      for (const [stage,source] of [
        [gl.VERTEX_SHADER,`#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.0:-1.0, gl_VertexID==2?3.0:-1.0,0.,1.);}`],
        [gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D coords;
out vec4 color;
${generated.source}
void main(){color=vec4(0.0);color.${out}=${call};}`]
      ]) {
        const shader = gl.createShader(stage);
        try {
          gl.shaderSource(shader,source); gl.compileShader(shader);
          if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
          gl.attachShader(next,shader);
        } finally {gl.deleteShader(shader);}
      }
      gl.linkProgram(next);
      if (!gl.getProgramParameter(next,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(next));
    } catch(error) { gl.deleteProgram(next); throw error; }
    if (program) gl.deleteProgram(program);
    program=next; key=generated.ir.hash;
  }
  function reset() { if (program) gl.deleteProgram(program); program=null; key=null; }
  return {id:"spatial-webgl2",capabilities:{family:"gpu",backend:"webgl2",features:["float32","spatial"]},
    async executeGraph({graph,input:request}) {
      if (disposed || gl.isContextLost()) throw new Error("WebGL provider unavailable");
      if (graph.id!=="spatial-sampling") throw new Error("Unsupported compute graph");
      const {points,expression} = request;
      prepare(expression);
      const samples = [];
      gl.useProgram(program); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,input);
      gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw new Error("Invalid float framebuffer");
      for (let start=0;start<points.length;start+=maxWidth) {
        const count = Math.min(maxWidth,points.length-start), values = new Float32Array(count*4);
        for (let j=0;j<count;j++) {
          const p = points[start+j];
          if (p.length!==expression.dimensions || !p.every(x=>Number.isFinite(x) && Math.abs(x)<=1048576)) throw new RangeError("Invalid GPU point");
          values.set(p,j*4);
        }
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,count,1,gl.RGBA,gl.FLOAT,values);
        gl.viewport(0,0,count,1); gl.drawArrays(gl.TRIANGLES,0,3);
        gl.readPixels(0,0,count,1,gl.RGBA,gl.FLOAT,values);
        if (gl.getError()!==gl.NO_ERROR) throw new Error("WebGL spatial readback failed");
        for (let j=0;j<count;j++) samples.push(expression.output==="scalar" ? values[j*4] :
          Array.from(values.subarray(j*4,j*4+expression.dimensions)));
      }
      return {status:"completed",outputs:{samples}};
    },reset,dispose() {
      if (disposed) return;
      reset(); gl.deleteFramebuffer(framebuffer); gl.deleteTexture(input); gl.deleteTexture(target); disposed=true;
    }};
}
