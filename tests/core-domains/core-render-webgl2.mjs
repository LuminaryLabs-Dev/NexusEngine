// Optional WebGL2 integration test. Requires a Chromium installation.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createEngine } from "nexusengine";
import { buildCameraFrame, createCameraExecutionDomain } from "nexusengine/domains/camera";
import { createMaterialDomain } from "nexusengine/domains/material";
import * as r from "nexusengine/domains/render";

const {n} = createEngine({kits:[
  ...["Contracts","Lifecycle","Device","Surface","Resource","Buffer","Texture","Shader","Geometry"]
    .flatMap(key=>r["createRender"+key+"Domain"]()),
  ...createMaterialDomain(),...r.createRenderAnimationDomain(),...r.createRenderLightingDomain(),...r.createRenderPipelineDomain(),
  ...createCameraExecutionDomain({viewport:{initialRecord:{width:64,height:64}}})
]});
const mesh = n.renderMeshResource.prepareUpload({id:"triangle",positions:[-1,-1,-2,1,-1,-2,0,1,-2],indices:[0,1,2]});
const material = {parameters:[{slotId:"baseColor",value:[1,0.5,0,1]}]};
const graph = {attachments:[{id:"frame",kind:"color",format:"rgba8",width:64,height:64}],
  passes:[{id:"scene",writes:["frame"]}]};
const browser = await chromium.launch({executablePath:process.env.NEXUS_CHROMIUM_EXECUTABLE || undefined,
  args:process.env.NEXUS_TEST_SWIFTSHADER ? ["--use-angle=swiftshader","--enable-unsafe-swiftshader"] : []});
try {
  const page = await browser.newPage();
  const renderer = await page.evaluate(({positions,indices})=>{
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const gl = canvas.getContext("webgl2",{antialias:false});
    if (!gl) throw Error("WebGL2 unavailable");
    const program = gl.createProgram();
    function shader(stage,code) {
      const handle = gl.createShader(stage);
      gl.shaderSource(handle,"#version 300 es\n"+code);
      gl.compileShader(handle);
      if (!gl.getShaderParameter(handle,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(handle));
      gl.attachShader(program,handle);
      gl.deleteShader(handle);
    }
    shader(gl.VERTEX_SHADER,"layout(location=0) in vec3 a; uniform mat4 p,v,bones[2]; uniform uvec4 joints; uniform vec4 weights; void main(){vec4 pos=vec4(0.); for(int i=0;i<4;i++) pos+=weights[i]*bones[joints[i]]*vec4(a,1.); gl_Position=p*v*pos;}");
    shader(gl.FRAGMENT_SHADER,"precision highp float; uniform vec4 c; out vec4 o; void main(){o=c;}");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const vb = gl.createBuffer(), ib = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vb);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(positions),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    window.fixture = {gl,program,vb,ib};
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  },{positions:[...mesh.positions],indices:[...mesh.indices]});
  async function frame(visibility,offset=0) {
    const identity = [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
    const palette = n.renderSkeletalBuffer.evaluate([...identity,...identity.map((v,i)=>i===12?offset:v)],
      [...identity,...identity]);
    const skin = n.renderGpuAnimation.evaluate(palette,[0,1,0,0],[1,1,0,0]);
    const camera = buildCameraFrame(n)[0];
    const color = n.renderLightBinding.evaluate(material,[{kind:"directional",direction:[0,0,-1],
      castsShadow:true,visibility}],{normal:[0,0,1]});
    const [pixel] = await r.executeRenderGraph(graph,{
      allocate:descriptor=>page.evaluate(({width,height})=>{
        const f = window.fixture, {gl} = f;
        f.target = gl.createFramebuffer();
        f.color = gl.createRenderbuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER,f.target);
        gl.bindRenderbuffer(gl.RENDERBUFFER,f.color);
        gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,width,height);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,f.color);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE) return "frame";
        gl.deleteFramebuffer(f.target);
        gl.deleteRenderbuffer(f.color);
        return null;
      },descriptor),
      draw:()=>page.evaluate(({camera,color,bones,joints,weights})=>{
        const {gl,program} = window.fixture;
        const {x,y,width,height} = camera.viewport;
        gl.viewport(x,y,width,height);
        gl.clearColor(0,0,0,0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniformMatrix4fv(gl.getUniformLocation(program,"p"),false,camera.projection);
        gl.uniformMatrix4fv(gl.getUniformLocation(program,"v"),false,camera.view);
        gl.uniformMatrix4fv(gl.getUniformLocation(program,"bones[0]"),false,bones);
        gl.uniform4uiv(gl.getUniformLocation(program,"joints"),joints);
        gl.uniform4fv(gl.getUniformLocation(program,"weights"),weights);
        gl.uniform4fv(gl.getUniformLocation(program,"c"),color);
        gl.drawElements(gl.TRIANGLES,3,gl.UNSIGNED_SHORT,0);
        const pixel = new Uint8Array(4);
        gl.readPixels(32,32,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        if (gl.getError()!==gl.NO_ERROR) throw Error("WebGL2 draw failed");
        return [...pixel];
      },{camera,color,bones:[...skin.matrices],joints:[...skin.joints],weights:[...skin.weights]}),
      release:()=>page.evaluate(()=>{
        const {gl,target,color} = window.fixture;
        gl.deleteFramebuffer(target);
        gl.deleteRenderbuffer(color);
        if (gl.isFramebuffer(target) || gl.isRenderbuffer(color)) throw Error("Retained framebuffer");
      })
    });
    return pixel;
  }
  const lit = await frame(1);
  assert.ok(lit[0]===255 && Math.abs(lit[1]-128)<=1 && lit[2]===0 && lit[3]===255);
  assert.deepEqual(await frame(1,8),[0,0,0,0]);
  assert.deepEqual(await frame(0),[0,0,0,255]);
  n.renderCameraView.update({operationId:"pan",patch:{position:[10,0,0]}});
  assert.deepEqual(await frame(1),[0,0,0,0]);
  n.renderCameraView.reset();
  assert.deepEqual(await frame(1),lit);
  await page.evaluate(()=>{
    const {gl,program,ib,vb} = window.fixture;
    gl.deleteBuffer(ib);
    gl.deleteBuffer(vb);
    gl.deleteProgram(program);
  });
  console.log({renderer,lit});
} finally {
  await browser.close();
}
