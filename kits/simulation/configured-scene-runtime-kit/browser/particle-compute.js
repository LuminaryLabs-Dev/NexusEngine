// A dedicated WebGL2 context keeps transform feedback out of the display pass.
// Kernel source is part of the provider. No shader strings come from documents.
export function createParticleComputeProvider(canvas = document.createElement("canvas")) {
  const gl=canvas.getContext("webgl2",{antialias:false});
  if(!gl)return null;
  const program=gl.createProgram();
  function shader(type,source) {
    const part=gl.createShader(type);
    gl.shaderSource(part,source);
    gl.compileShader(part);
    if(!gl.getShaderParameter(part,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(part));
    gl.attachShader(program,part);
    gl.deleteShader(part);
  }
  shader(gl.VERTEX_SHADER,"#version 300 es\n"+[
    "precision highp float;",
    "layout(location=0) in vec3 position;",
    "layout(location=1) in vec3 velocity;",
    "layout(location=2) in vec3 acceleration;",
    "layout(location=3) in float drag;",
    "uniform float delta;",
    "out vec3 nextPosition;",
    "out vec3 nextVelocity;",
    "void main(){",
    "  nextVelocity=(velocity+acceleration*delta)*(1.0-drag);",
    "  nextPosition=position+nextVelocity*delta;",
    "  gl_Position=vec4(nextPosition,1.0);",
    "}"
  ].join("\n"));
  shader(gl.FRAGMENT_SHADER,"#version 300 es\nprecision highp float;\nout vec4 color;\nvoid main(){color=vec4(0.0);}");
  gl.transformFeedbackVaryings(program,["nextPosition","nextVelocity"],gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  const input=gl.createBuffer(), output=gl.createBuffer(), step=gl.getUniformLocation(program,"delta");
  const info=gl.getExtension("WEBGL_debug_renderer_info");
  const renderer=gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER);
  gl.useProgram(program);
  gl.enable(gl.RASTERIZER_DISCARD);
  let executions=0,disposed=false;
  return {
    id:"webgl2-particle-integration",synchronous:true,renderer,
    get executions(){return executions;},
    executeGraph({graph,input:{data,delta}}) {
      if(disposed||graph.id!=="particle-integrate"||!(data instanceof Float32Array)||data.length%10||data.length>1_000_000||
          !Number.isFinite(delta)||gl.isContextLost())throw Error("Invalid particle compute request or unavailable graphics context");
      const count=data.length/10,values=new Float32Array(count*6);
      gl.bindBuffer(gl.ARRAY_BUFFER,input);
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW);
      for(let slot=0;slot<4;slot++){
        gl.enableVertexAttribArray(slot);
        gl.vertexAttribPointer(slot,slot===3?1:3,gl.FLOAT,false,40,slot*12);
      }
      gl.uniform1f(step,delta);
      gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,output);
      gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,values.byteLength,gl.STREAM_READ);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,output);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS,0,count);
      gl.endTransformFeedback();
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null);
      gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,output);
      gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,values);
      if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error("Particle transform feedback failed");
      executions++;
      return {outputs:{data:values},metadata:{renderer,count}};
    },
    dispose(){if(disposed)return;disposed=true;gl.disable(gl.RASTERIZER_DISCARD);gl.useProgram(null);gl.deleteBuffer(input);gl.deleteBuffer(output);gl.deleteProgram(program);}
  };
}
