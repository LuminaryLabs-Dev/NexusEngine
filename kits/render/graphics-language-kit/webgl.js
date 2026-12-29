import { cameraPosition,surfaceShader,surfaceStream,lightView } from "./material.js";
import { createViewPacing } from './frame-pacing.js';
// Render the shared world-space stream once per viewport. The XR driver owns
// the swapchain. Only bind an explicit destination when supplied by the host.
const vertex=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 tint;
layout(location=2) in vec3 normal;
layout(location=3) in vec2 uv;
layout(location=4) in vec3 factors;
layout(location=5) in vec3 irradiance;
uniform mat4 camera,clip;
uniform bool writingShadow;
out vec3 worldPoint,worldNormal,surfaceFactors,bakedLight;
out vec2 surfaceUV;
out vec3 color;
out float metres;
void main(){
  vec4 point=vec4(position,1.);
  bakedLight=irradiance; color=tint;
  worldPoint=position;
  worldNormal=normal;
  surfaceUV=uv;surfaceFactors=factors;
  metres=-(camera*point).z;
  gl_Position=clip*point;
  if(writingShadow)gl_Position.z=2.*gl_Position.z-gl_Position.w;
}`;
const fragment=`#version 300 es
precision highp float;
uniform highp sampler2D surface;
uniform bool occlude,writingShadow,hasShadow;
uniform mat4 lightClip;
uniform float softness;
uniform highp sampler2D shadowDepth;
${surfaceShader}
float visibility(){
  if(!hasShadow)return 1.;
  vec3 p=(lightClip*vec4(worldPoint,1.)).xyz;
  vec2 uv=.5*p.xy+.5;
  if(any(greaterThan(abs(p.xy),vec2(1.)))||p.z<=0.||p.z>=1.)return 1.;
  float texel=1./float(textureSize(shadowDepth,0).x);
  float bias=texel*(.65+2.*(1.-abs(dot(normalize(worldNormal),lightVector))));
  float sum=0.;
  for(int i=0;i<9;i++){
    vec2 offset=vec2(i%3-1,i/3-1)*texel*softness*.5;
    sum+=step(p.z-bias,texture(shadowDepth,uv+offset).r);
  }
  return sum/9.;
}
uniform vec4 rect;
in vec3 color;
in float metres;
out vec4 pixel;
void main(){
  if(writingShadow){pixel=vec4(1.);return;}
  if(occlude){
    vec2 uv=(gl_FragCoord.xy-rect.xy)/rect.zw;
    float z=texture(surface,vec2(uv.x,1.-uv.y)).r;
    if(z>0. && z+.01<metres)discard;
  }
  pixel=vec4(surfaceFactors.x<0.?color:displayRGB(litSurface(color,visibility())),1.);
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
  for(const [i,width,offset] of [[0,3,0],[1,3,3],[2,3,6],[3,2,9],[4,3,11],[5,3,14]]){
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,width,gl.FLOAT,false,68,offset*4);
  }
  gl.bindVertexArray(null);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,depth);
  for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D,filter,gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,1,1,0,gl.RED,gl.FLOAT,null);
  const uniforms=Object.fromEntries(['camera','clip','rect','occlude','eyePosition','lightVector','sunEnergy','colorGain',
    'skyEnergy','exposure','tone','hasAlbedo','hasNormal','albedoMap','normalMap','writingShadow',
    'hasShadow','lightClip','softness','shadowDepth'].map(k=>[k,gl.getUniformLocation(program,k)]));
  return {program,vao,buffer,depth,images:new Map(),streams:new WeakMap(),...uniforms};
}
function texture(gl,r,resource,unit){
  gl.activeTexture(gl.TEXTURE0+unit);
  if(!resource){gl.bindTexture(gl.TEXTURE_2D,null);return;}
  if(r.images.has(resource)){gl.bindTexture(gl.TEXTURE_2D,r.images.get(resource));return;}
  const tex=gl.createTexture(),d=resource.data;
  r.images.set(resource,tex);
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,d.normalMap?gl.RGBA8:gl.SRGB8_ALPHA8,d.width,d.height,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(d.rgba));
  const filter=d.filter==='nearest'?gl.NEAREST:gl.LINEAR;
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,d.filter==='trilinear'?gl.LINEAR_MIPMAP_LINEAR:filter);
  if(d.filter==='trilinear')gl.generateMipmap(gl.TEXTURE_2D);
}
function renderShadows(gl,r,frame,groups){
  const {shadowProjection,shadowResolution:side}=lightView(frame);
  gl.activeTexture(gl.TEXTURE3);
  gl.uniform1i(r.shadowDepth,3);
  gl.uniform1i(r.hasShadow,side>1?1:0);
  if(!side||side===1)return;
  if(!r.map){
    r.map=gl.createTexture();r.fbo=gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D,r.map);
    for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);
    for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
  }
  gl.bindTexture(gl.TEXTURE_2D,r.map);
  if(side!==r.side){
    gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,side,side,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
    r.side=side;
  }
  gl.bindTexture(gl.TEXTURE_2D,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,r.fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,r.map,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("Incomplete shadow target");
  gl.viewport(0,0,side,side);gl.scissor(0,0,side,side);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.uniform1i(r.writingShadow,1);gl.uniformMatrix4fv(r.clip,false,shadowProjection);
  for(const group of groups)if(group.cast)gl.drawArrays(gl.TRIANGLES,group.start,group.count);
  gl.uniform1i(r.writingShadow,0);
  gl.uniformMatrix4fv(r.lightClip,false,shadowProjection);
  gl.uniform1f(r.softness,frame.lighting.softness);
  gl.bindTexture(gl.TEXTURE_2D,r.map);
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
      if(data.length<frame.count*17)data=new Float32Array(frame.count*17);
      let start=0;
      const groups=[],used=new Set();
      for(const command of frame.commands){
        const {vertices,surface,position}=command;
        if(!r.streams.has(vertices))r.streams.set(vertices,surfaceStream(command,{irradiance:true}));
        const stream=r.streams.get(vertices);
        data.set(stream,start);
        for(let i=0;i<stream.length;i+=17){
          for(let j=0;j<3;j++)data[start+i+j]+=position[j];
        }
        const {colorTexture,normalTexture}=surface?.maps??{};
        if(colorTexture)used.add(colorTexture);
        if(normalTexture)used.add(normalTexture);
        const prev=groups.at(-1),cast=!!surface?.source.castsShadow;
        if(prev && prev.colorTexture===colorTexture && prev.normalTexture===normalTexture && prev.cast===cast)
          prev.count+=stream.length/17;
        else groups.push({start:start/17,count:stream.length/17,colorTexture,normalTexture,cast});
        start+=stream.length;
      }
      for(const [key,value] of r.images)if(!used.has(key)){gl.deleteTexture(value);r.images.delete(key);}
      gl.useProgram(r.program);gl.bindVertexArray(r.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,r.buffer);
      gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,start),gl.STREAM_DRAW);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,r.depth);
      gl.enable(gl.DEPTH_TEST);gl.enable(gl.SCISSOR_TEST);gl.depthMask(true);
      gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
      gl.clearColor(...frame.clear.map(c=>c/255));
      const initial=gl.getParameter(gl.FRAMEBUFFER_BINDING);
      try {
        const rig=frame.lighting;
        gl.uniform1i(r.albedoMap,1);gl.uniform1i(r.normalMap,2);
        if(rig){
          gl.uniform3fv(r.lightVector,rig.direction);
          gl.uniform3fv(r.sunEnergy,rig.color.map(v=>v*rig.intensity));
          gl.uniform3fv(r.colorGain,rig.gain);
          gl.uniform2f(r.skyEnergy,rig.sky,rig.skyGradient);
          gl.uniform1f(r.exposure,rig.exposure);
          gl.uniform1i(r.tone,rig.toneMapping==="aces"?2:1);
        }
        renderShadows(gl,r,frame,groups);
        for(const view of frame.views){
          if(view.layer!==0 && view.target===undefined)throw Error('WebGL array layers require an attached framebuffer');
          gl.bindFramebuffer(gl.FRAMEBUFFER,view.target===undefined?initial:view.target);
          gl.viewport(...view.viewport);gl.scissor(...view.viewport);
          gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
          gl.activeTexture(gl.TEXTURE0);uploadDepth(gl,view.depth);
          gl.uniform3fv(r.eyePosition,cameraPosition(view.view));
          gl.uniform1i(r.occlude,view.depth?1:0);
          gl.uniform4fv(r.rect,view.viewport);
          gl.uniformMatrix4fv(r.camera,false,view.view);
          gl.uniformMatrix4fv(r.clip,false,view.viewProjection);
          for(const group of groups){
            texture(gl,r,group.colorTexture,1);texture(gl,r,group.normalTexture,2);
            gl.uniform1i(r.hasAlbedo,group.colorTexture?1:0);
            gl.uniform1i(r.hasNormal,group.normalTexture?1:0);
            gl.drawArrays(gl.TRIANGLES,group.start,group.count);
          }
        }
      } finally {
        gl.activeTexture(gl.TEXTURE0);gl.bindFramebuffer(gl.FRAMEBUFFER,initial);gl.disable(gl.SCISSOR_TEST);gl.bindVertexArray(null);
      }
      return true;
    },
    dispose(){
      if(closed)return;
      closed=true;gl.canvas.removeEventListener('webglcontextlost',lost);
      if(resources){
        gl.deleteVertexArray(resources.vao);gl.deleteBuffer(resources.buffer);
        for(const tex of resources.images.values())gl.deleteTexture(tex);
        if(resources.map){gl.deleteTexture(resources.map);gl.deleteFramebuffer(resources.fbo);}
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
