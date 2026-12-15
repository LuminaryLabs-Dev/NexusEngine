import { spatial as s } from "../../../../src/core-domains/spatial/expression.js";
import { generateSpatialShader } from "../spatial/index.js";
const cases = [];
for (const d of [1,2,3,4]) {
  const options = {dimensions:d,seed:48271};
  cases.push(s.noise.value(options),s.noise.gradient(options));
  if (d > 1) {
    const source = s.noise.perlin(options);
    cases.push(source, s.fractal.fbm({source,frequency:0.004,octaves:6}),
      s.fractal.ridged({source,rotation:0.03,octaves:3,seedStep:98765,layers:[{weight:0.2}]}));
  }
  if (d === 2 || d === 3) cases.push(s.noise.worley({...options, output:"difference"}));
}
import { moltenCrystal,volcanicIsland } from "../../../simulation/spatial/environment.js";
cases.push(moltenCrystal().height,volcanicIsland().fields.elevation,
  s.noise.perlin({period:[5,5],seed:0xffffffff}),
  s.fractal.turbulence({source:s.noise.gradient({seed:11})}),
  s.fractal.billow({source:s.noise.value({dimensions:4,seed:332})}),
  s.fractal.hybrid({source:s.noise.perlin({seed:44})}));
const count = 64;
console.log(JSON.stringify(cases.map(e=>{
  const d = e.descriptor.dimensions;
  const make = provider => generateSpatialShader({expression:e,provider});
  const samples = Array.from({length:count},(_,k)=>e.sample([k*0.125-4,k*0.25-1.25,2.375-k*0.125,k*0.125-2.625].slice(0,d)));
  const bodies = {};
  for (const provider of ["glsl","hlsl","wgsl"]) {
    const {source,entryPoint} = make(provider);
    const type = {glsl:"vec",hlsl:"float",wgsl:"vec"}[provider]+d+(provider==="wgsl"?"f":"");
    const values = ["k*0.125-4.0","k*0.25-1.25","2.375-k*0.125","k*0.125-2.625"].slice(0,d).join(", ");
    const call = entryPoint+"("+(d===1?values:type+"("+values+")")+")";
    bodies[provider] = {
      glsl:`#version 300 es
precision highp float;
precision highp int;
${source}
out vec4 result;
void main(){float k=floor(gl_FragCoord.x);result=vec4(${call},0.0,0.0,1.0);}`,
      hlsl:`RWStructuredBuffer<float> result : register(u0);
${source}
[numthreads(1,1,1)] void main(uint3 id:SV_DispatchThreadID){float k=float(id.x); result[id.x]=${call};}`,
      wgsl:`@group(0) @binding(0) var<storage,read_write> result: array<f32>;
${source}
@compute @workgroup_size(1) fn main(@builtin(global_invocation_id) id:vec3u){let k=f32(id.x); result[id.x]=${call};}`
    }[provider];
  }
  return {name:e.descriptor.id+"-"+d,samples,...bodies};
})));
