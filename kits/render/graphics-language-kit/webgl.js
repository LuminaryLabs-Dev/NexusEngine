import { createViewPacing } from './frame-pacing.js';
// Render the shared world-space stream once per viewport. The XR driver owns
// the swapchain. Only bind an explicit destination when supplied by the host.
const vertex=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 tint;
uniform mat4 camera,clip;
out vec3 color;
out float metres;
void main(){
  vec4 point=vec4(position,1.);
  color=tint;
  metres=-(camera*point).z;
  gl_Position=clip*point;
}`;
const fragment=`#version 300 es
precision highp float;
uniform highp sampler2D surface;
uniform bool occlude;
uniform vec4 rect;
in vec3 color;
in float metres;
out vec4 pixel;
void main(){
  if(occlude){
    vec2 uv=(gl_FragCoord.xy-rect.xy)/rect.zw;
    float z=texture(surface,vec2(uv.x,1.-uv.y)).r;
    if(z>0. && z+.01<metres)discard;
  }
  pixel=vec4(color,1.);
}`;
function allocate(gl) {
  const program=gl.createProgram();
  try {
    for (const [kind,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader=gl.createShader(kind);
      try {
        gl.shaderSource(shader,code); gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program,shader);
      } finally { gl.deleteShader(shader); }
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  } catch(error){gl.deleteProgram(program);throw error;}
  const vao=gl.createVertexArray(),buffer=gl.createBuffer(),depth=gl.createTexture();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(let i=0;i<2;i++){
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,12*i);
  }
  gl.bindVertexArray(null);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,depth);
  for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D,filter,gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,1,1,0,gl.RED,gl.FLOAT,null);
  const uniforms=Object.fromEntries(['camera','clip','rect','occlude'].map(k=>[k,gl.getUniformLocation(program,k)]));
  return {program,vao,buffer,depth,...uniforms};
}
function uploadDepth(gl,depth){
  if(!depth)return;
  if(!depth.getDepthInMeters)throw Error('Expected CPU depth in metres');
  const w=Math.min(256,depth.width||128), h=Math.min(256,depth.height||128);
  const data=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)
    data[y*w+x]=depth.getDepthInMeters((x+.5)/w,(y+.5)/h);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,w,h,0,gl.RED,gl.FLOAT,data);
}
export function createWebGLRenderer(gl) {
  if(!gl?.createVertexArray)throw Error('WebGL2 required');
  let resources=allocate(gl),data=new Float32Array(),closed=false;
  function lost(event){event.preventDefault();resources=null;}
  gl.canvas.addEventListener('webglcontextlost',lost);
  return {
    render(frame){
      if(closed)throw Error('Disposed WebGL renderer');
      if(gl.isContextLost())return false;
      const r=resources??=allocate(gl);
      if(data.length<frame.count*6)data=new Float32Array(frame.count*6);
      let start=0;
      for(const {vertices,position} of frame.commands){
        data.set(vertices,start);
        for(let i=0;i<vertices.length;i+=6){
          for(let j=0;j<3;j++)data[start+i+j]+=position[j];
        }
        start+=vertices.length;
      }
      gl.useProgram(r.program);gl.bindVertexArray(r.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,r.buffer);
      gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,start),gl.STREAM_DRAW);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,r.depth);
      gl.enable(gl.DEPTH_TEST);gl.enable(gl.SCISSOR_TEST);gl.depthMask(true);
      gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
      gl.clearColor(...frame.clear.map(c=>c/255));
      const initial=gl.getParameter(gl.FRAMEBUFFER_BINDING);
      try {
        for(const view of frame.views){
          if(view.layer!==0 && view.target===undefined)throw Error('WebGL array layers require an attached framebuffer');
          gl.bindFramebuffer(gl.FRAMEBUFFER,view.target===undefined?initial:view.target);
          gl.viewport(...view.viewport);gl.scissor(...view.viewport);
          gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
          uploadDepth(gl,view.depth);
          gl.uniform1i(r.occlude,view.depth?1:0);
          gl.uniform4fv(r.rect,view.viewport);
          gl.uniformMatrix4fv(r.camera,false,view.view);
          gl.uniformMatrix4fv(r.clip,false,view.viewProjection);
          gl.drawArrays(gl.TRIANGLES,0,frame.count);
        }
      } finally {
        gl.bindFramebuffer(gl.FRAMEBUFFER,initial);gl.disable(gl.SCISSOR_TEST);gl.bindVertexArray(null);
      }
      return true;
    },
    dispose(){
      if(closed)return;
      closed=true;gl.canvas.removeEventListener('webglcontextlost',lost);
      if(resources){
        gl.deleteVertexArray(resources.vao);gl.deleteBuffer(resources.buffer);
        gl.deleteTexture(resources.depth);gl.deleteProgram(resources.program);
      }
    }
  };
}

export function mountGraphicsView(session,mount=document.body) {
  const canvas=document.createElement('canvas');
  const {profile}=session.graphics, pacing=createViewPacing(profile);
  const renderer=createWebGLRenderer(canvas.getContext('webgl2',{alpha:true,antialias:profile.antialias}));
  let lastOptions={};
  function draw(options={}) {
    if(session.disposed)throw Error('Disposed scene');
    const w=mount.clientWidth||innerWidth,h=mount===document.body?innerHeight:mount.clientHeight||innerHeight;
    const ratio=options.views||options.width||options.height?1:pacing.ratio(performance.now());
    const width=options.width??Math.max(1,Math.round(w*ratio));
    const height=options.height??Math.max(1,Math.round(h*ratio));
    canvas.style.width=w+'px';canvas.style.height=h+'px';
    if(canvas.width!==width)canvas.width=width;
    if(canvas.height!==height)canvas.height=height;
    if(renderer.render(session.graphics.frame({outputs:session.outputs,width,height,...options})))lastOptions=options;
  }
  const redraw=()=>{pacing.reset();draw(lastOptions);};
  mount.append(canvas);
  const observer=mount!==document.body && typeof ResizeObserver!=='undefined' ? new ResizeObserver(redraw) : null;
  observer?.observe(mount);
  addEventListener('resize',redraw);
  canvas.addEventListener('webglcontextrestored',redraw);
  try {draw();} catch(error){dispose();throw error;}
  function dispose() {
    observer?.disconnect();
    removeEventListener('resize',redraw);
    canvas.removeEventListener('webglcontextrestored',redraw);
    renderer.dispose();canvas.remove();
  }
  return {canvas,draw,dispose};
}
