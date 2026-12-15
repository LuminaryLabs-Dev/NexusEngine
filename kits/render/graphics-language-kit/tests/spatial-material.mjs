import { moltenCrystal } from "../../../simulation/spatial/environment.js";
import { crystalSurface } from "../spatial/material.js";
const material=moltenCrystal();
const hlsl=crystalSurface(material,"hlsl").source;
const glsl=crystalSurface(material,"glsl").source;
console.log(JSON.stringify({
  hlsl:hlsl+"\nfloat4 main(float3 p:TEXCOORD0, float3 n:TEXCOORD1):SV_Target { return float4(shadeCrystal(p,n,0.5,1.0,0.05),1.0); }",
  glsl:"#version 300 es\nprecision highp float;\nprecision highp int;\n"+glsl+
    "\nin vec3 p; in vec3 n; out vec4 color; void main(){color=vec4(shadeCrystal(p,n,0.5,1.0,0.05),1.0);}"
}));
