import {NEXUS_ENGINE_VERSION} from "../../src/release.js";
import {spatial as s} from "../../src/core-domains/spatial/expression.js";
import {volcanicIsland,moltenCrystal} from "../../kits/simulation/spatial/environment.js";
import {crystalSurface} from "../../kits/render/graphics-language-kit/spatial/material.js";
document.querySelector("#engine-version").textContent = NEXUS_ENGINE_VERSION;
const output = document.querySelector("output");
const canvas = document.querySelector("canvas"), ctx = canvas.getContext("2d");
const seed = 48271;
const rgb = v=>"rgb("+v.map(x=>Math.min(255,Math.max(0,Math.round(x)))).join(",")+")";
function island() {
  const world = volcanicIsland(seed);
  const aerial = ctx.createLinearGradient(0,0,0,640);
  aerial.addColorStop(0,"#33465a"); aerial.addColorStop(0.5,"#16364d"); aerial.addColorStop(1,"#051723");
  ctx.fillStyle=aerial; ctx.fillRect(0,0,960,640);
  const size = 224, radius = size/2, previous = new Float32Array(size);
  const plumes = [];
  for(let j=0; j<size; j++) {
    let left=0;
    for(let i=0; i<size; i++) {
      const x=(i-radius)*0.83,z=(j-radius)*0.83;
      const cell = world.sample(x,z);
      const h = Math.max(0,cell.height);
      const sea = Math.max(0,1+cell.height/22);
      const sx = i*4.3, sy = j*2.65+50-h*5.8;
      const shade = Math.min(1.45,Math.max(0.27,0.8+0.26*(h-left)+0.26*(h-previous[i])));
      previous[i]=h;left=h;
      let c=cell.ocean ? [12+sea*15,40+sea*94+cell.current[0]*19,62+sea*78] :
        cell.lava ? (cell.ash?[255,167,45]:[255,81,15]) : cell.crystal ? [124,96,125] : [76,67,77];
      if(cell.coast && cell.ocean) c=[142,210,204];
      const sky=(1-j/size)**3*0.55;
      ctx.fillStyle=rgb(c.map((v,k)=>v*(cell.ocean||cell.lava?1:shade)*(1-sky)+[137,157,181][k]*sky));
      ctx.fillRect(sx,sy,5,Math.max(4,h*6+5));
      if(cell.lava && cell.ash && (i*19+j*7)%113===0) plumes.push([sx,sy,x,z]);
      if(cell.ocean && (i*7+j*3)%29===0) {
        ctx.fillStyle="rgba(202,238,249,.17)";ctx.fillRect(sx,sy,5+cell.current[0]*3,1);
      }
    }
  }
  // Integrate several density samples along each ray through the wind-displaced plume.
  const density = world.fields.wind.descriptor;
  const smoke = s.noise.perlin({seed:density.seed,dimensions:3,frequency:0.08});
  for(const [px,py,x,z] of plumes) {
    const v = world.fields.wind.sample(x/20,1,z/20);
    for(let h=0; h<98; h+=2) for(let b=-36;b<=36;b+=2) {
      const width=5+h*0.3, dx=b-v[0]*h*0.4;
      if(Math.abs(dx)>width) continue;
      let mass=0;
      for(let k=-12;k<=12;k+=4) mass+=Math.max(0,0.32+smoke.sample(x+dx,h,z+k))*
        Math.max(0,1-(dx*dx+k*k)/(width*width));
      ctx.fillStyle="rgba(186,165,157,"+((1-Math.exp(-0.21*mass))*(1-h/98))+")";
      ctx.fillRect(px+b+0.25*h,py-h,2.1,2.1);
    }
  }
  for(let y=0;y<200;y+=3)for(let x=0;x<960;x+=3) {
    const moisture = world.fields.moisture.sample(x/3,y/3);
    ctx.fillStyle="rgba(202,210,229,"+(Math.max(0,moisture-0.08)*(1-y/200))+")";
    ctx.fillRect(x,y,3,3);
  }
  return "Seed 48271 · Shared elevation, coast, fractures, moisture, temperature and wind";
}
function noise() {
  let index=0;
  ctx.fillStyle="#0a101a";ctx.fillRect(0,0,960,640);
  for(const [name,make] of Object.entries(s.noise)){
    for(const dimensions of s.operations.find(x=>x.operation==="noise."+name).dimensions){
      const e=make({seed,dimensions});
      const tile = ctx.createImageData(122,146);
      for(let y=0;y<146;y++)for(let x=0;x<122;x++){
        const v=e.sample([x/19-3,y/19-3,0.23,-0.67].slice(0,dimensions));
        const t=dimensions===1 ? (v*50+73>y?0.8:0.04) : ["worley","cellular"].includes(name) ? v : 0.5+v;
        tile.data.set([18+180*t,34+217*t,52+162*t,255],(y*122+x)*4);
      }
      const x=15+(index%7)*134,y=18+Math.floor(index/7)*205;
      ctx.putImageData(tile,x,y); ctx.fillStyle="#d6eeee";ctx.font="13px Arial";
      ctx.fillText(name+" · "+dimensions+"D",x,y+169);
      index++;
    }
  }
  return "Seed 48271 · 21 deterministic reference slices · CPU";
}
let raf, release;
function crystal() {
  const surface=crystalSurface(moltenCrystal(seed));
  const frame=document.createElement("canvas");frame.width=480;frame.height=320;
  const gl=frame.getContext("webgl2");
  const program=gl.createProgram();
  for(const [type,code] of [[gl.VERTEX_SHADER,`#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.0:-1.0, gl_VertexID==2?3.0:-1.0,0.,1.);}`],
    [gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;
precision highp int;
uniform float seconds;
out vec4 color;
${surface.source}
void main(){
 vec2 uv=(gl_FragCoord.xy-vec2(240.,160.))/139.;
 float r=dot(uv,uv);
 if(r>1.){color=vec4(vec3(.022,.027,.052)+.08*exp(2.-2.*r),1.);return;}
 vec3 n=vec3(uv,sqrt(max(0.,1.-r)));
 vec3 c=shadeCrystal(n,n,seconds,2.75,.135);
 c+=vec3(.32,.19,.45)*pow(1.-n.z,3.);
 color=vec4(pow(1.-exp(-c*1.8),vec3(.4545)),1.);
}`]]){
    const shader=gl.createShader(type);gl.shaderSource(shader,code);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const clock=gl.getUniformLocation(program,"seconds");
  let last=-Infinity;
  function render(t){
    if(t-last>80) {
      gl.uniform1f(clock,t/1000);gl.drawArrays(gl.TRIANGLES,0,3);
      ctx.drawImage(frame,0,0,960,640);last=t;
    }
    raf=requestAnimationFrame(render);
  }
  render(0);
  release=()=>{gl.deleteProgram(program);gl.getExtension("WEBGL_lose_context")?.loseContext();};
  return "Seed 48271 · Object-space sphere · Warped Worley, Perlin fBm, gradient normals and emission";
}
for(const [id,render] of Object.entries({island,noise,crystal})){
  document.getElementById(id).onclick=()=>{
    cancelAnimationFrame(raf); release?.(); release=null;
    for(const b of document.querySelectorAll("button")) b.setAttribute("aria-pressed",b.id===id);
    output.textContent="Preparing reference…";
    requestAnimationFrame(()=>{try {output.textContent=render();} catch(e){output.textContent=e.message;throw e;}});
  };
}
document.querySelector("#island").click();
