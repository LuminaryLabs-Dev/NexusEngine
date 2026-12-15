import { generateSpatialShader } from "./index.js";

// Local-space position and geometric normal are supplied by the consuming mesh.
export function crystalSurface(material,provider="glsl") {
  if (!["glsl","hlsl"].includes(provider)) throw new TypeError("Unsupported surface target");
  const gl = provider==="glsl", v = gl ? "vec3" : "float3";
  const {source,entryPoint,ir} = generateSpatialShader({expression:material.normals,provider});
  const height = ir.instructions.at(-1).operands[0];
  const shade = `${source}
struct CrystalChannels {
  ${v} baseColor;
  ${v} emission;
  ${v} normal;
  float height;
  float roughness;
  float metallic;
  float displacement;
  float opacity;
};
CrystalChannels crystal(${v} positionOS, ${v} normalOS, float seconds, float heat, float relief) {
  CrystalChannels m;
  m.height = ${height}(positionOS, 0u);
  ${v} gradientOS = ${entryPoint}(positionOS);
  m.normal = normalize(normalOS - relief * (gradientOS - normalOS*dot(gradientOS,normalOS)));
  float edge = exp(-14.0*m.height);
  m.emission = ${v}(1.0,0.30,0.0) * edge * heat * (1.0 + 0.25*sin(seconds+positionOS.y*4.0));
  m.baseColor = ${v}(0.07+0.1*m.height,0.05,0.12);
  m.roughness = 0.32;
  m.metallic = 0.45;
  m.displacement = m.height * 0.03;
  m.opacity = 1.0;
  return m;
}
${v} shadeCrystal(${v} positionOS, ${v} normalOS, float seconds, float heat, float relief) {
  CrystalChannels m = crystal(positionOS,normalOS,seconds,heat,relief);
  ${v} light = normalize(${v}(-0.55,0.74,0.4));
  float diffuse = max(dot(light,m.normal),0.0);
  float spec = pow(max(0.0,dot(m.normal,normalize(light+${v}(0.,0.,1.)))), 8.0/m.roughness);
  return m.baseColor*(0.28+1.6*diffuse) + m.emission + ${v}(0.8,0.72,1.0)*spec*m.metallic;
}`;
  return {source:shade,entryPoint:"crystal",provider,expression:ir.hash};
}
