import assert from "node:assert/strict";
import {createEngine} from "nexusengine";
import {spatial as s} from "nexusengine/domains/spatial";
import {createRenderDomain} from "../src/core-domains/render/index.js";
import {createRenderShaderDomain} from "../src/core-domains/render/shader/index.js";
import {generateSpatialShader, spatialShaderProviders, registerSpatialShader} from "../kits/render/graphics-language-kit/spatial/index.js";

const engine = createEngine({ kits:[...createRenderDomain(),...createRenderShaderDomain({contract:{providers:spatialShaderProviders}}).slice(0,5)]});
const shader = engine.n.renderShaderContract;
assert.equal(shader.listProviders().length,3);
const expression = s.fractal.fbm({source:s.noise.perlin({dimensions:3,seed:48271}),octaves:6,frequency:0.004});
for (const provider of ["glsl","hlsl","wgsl"]) {
  const generated = shader.generate({expression:expression.descriptor,provider});
  assert.deepEqual(generateSpatialShader({expression,provider}),generated);
  assert.equal(generated.ir.instructions.length,2);
  assert.equal(Object.keys(generated.sourceMap).length,2);
  assert.equal(registerSpatialShader(engine,generated).moduleHash,generated.module.moduleHash);
  assert.equal(registerSpatialShader(engine,generated).moduleHash,generated.module.moduleHash);
}
assert.throws(()=>shader.generate({expression,provider:"missing"}),/Missing/);
assert.throws(()=>shader.generate({expression:s.noise.simplex(),provider:"glsl"}),/Unsupported/);
console.log("Spatial shader registry, source and module integrity passed");
