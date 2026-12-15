import {restore, spatialDigest} from "../../../../src/core-domains/spatial/expression.js";
import {normalizeShaderLanguage, normalizeShaderModule, normalizeShaderSource} from "../../../../src/core-domains/render/shader/shader-contracts.js";
import { emitSpatial } from "./languages.js";

const versions = {glsl:"300 es", hlsl:"5.0", wgsl:"1"};
export function lowerSpatial(expression) {
  const {descriptor} = restore(expression.descriptor ?? expression);
  const symbols = new Map(), instructions = [], unique = new Map();
  for (const node of descriptor.nodes) {
    const {id, operation, version, parameters, seed} = node;
    const operands = [node.source,node.other,node.distortion,...(node.components ?? [])].filter(Boolean).map(ref => symbols.get(ref));
    const instruction = {operation,version,parameters,seed,operands};
    const key = spatialDigest(instruction);
    if (!unique.has(key)) {
      const symbol = "nx" + descriptor.hash.slice(0,16) + "n" + instructions.length;
      unique.set(key,symbol);
      instructions.push({...instruction,symbol});
    }
    symbols.set(id,unique.get(key));
  }
  return {schema:"nexus.spatial.shader-ir/1", hash:descriptor.hash, dimensions:descriptor.dimensions, output:descriptor.output,
    instructions, result:symbols.get(descriptor.result), symbols:Object.fromEntries(symbols)};
}
export function generateSpatialShader({expression,provider = "glsl"}) {
  if (!Object.hasOwn(versions,provider)) throw new TypeError("Missing shader provider " + provider);
  const ir = lowerSpatial(expression);
  const {source,entryPoint,sourceMap} = emitSpatial(ir,provider);
  const languageId = "spatial-" + provider;
  const language = normalizeShaderLanguage({languageId,family:provider,version:versions[provider],
    stages:["fragment","compute"],sourceKinds:["text"]});
  const record = normalizeShaderSource({sourceId:languageId+"-"+ir.hash,revision:1,languageId,sourceKind:"text",sourceText:source});
  const module = normalizeShaderModule({moduleId:record.sourceId,sourceKey:record.sourceKey,languageId,stage:"fragment",
    entryPoint,metadata:{expression:ir.hash,precision:"float32",role:"library"}});
  return {source,entryPoint,provider,sourceMap,ir,precision:"float32",language,record,module};
}
export const spatialShaderProviders = Object.freeze(Object.fromEntries(Object.keys(versions).map(provider =>
  [provider, Object.freeze({id: provider, version:versions[provider], generate: ({expression}) => generateSpatialShader({expression,provider})})])));
export function registerSpatialShader(engine, generated) {
  for (const [api, field, record] of [
    ["renderShaderLanguages","language",generated.language],["renderShaderSources","source",generated.record],
    ["renderShaderModules","module",generated.module]
  ]) engine.n[api].register({operationId:generated.module.moduleId+"-"+field,[field]:record});
  return engine.n.renderShaderModules.get(generated.module.moduleId);
}
