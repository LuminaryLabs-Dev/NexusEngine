import { createComputeHost, createJavaScriptComputeProvider, createComputeGraphDescriptor,
  createComputeKernelDescriptor } from "../../../src/core-domains/compute/index.js";
import { spatial } from "../../../src/core-domains/spatial/expression.js";

const kernels = {sampleSpatial:createComputeKernelDescriptor({id:"sampleSpatial",entryPoint:"sampleSpatial"})};
const graph = createComputeGraphDescriptor({id:"spatial-sampling",nodes:[{id:"samples",kernelId:"sampleSpatial"}]},{kernels});
export function spatialCpuProvider() {
  return createJavaScriptComputeProvider({kernels:{sampleSpatial({input}) {
    return spatial.sampling.batch(spatial.restore(input.expression),input.points);
  }}});
}
export function spatialCompute(providers = [spatialCpuProvider()]) {
  const host = createComputeHost({providers});
  host.syncDescriptors({kernels,graphs:{[graph.id]:graph},buffers:{}});
  let closed = false;
  return {
    list: () => host.listProviders(),
    install: provider => host.registerProvider(provider),
    async sample(expression,points,{backend="javascript",fallback=false,signal,chunkSize=1024}={}) {
      if (closed) throw new Error("Spatial compute disposed");
      if (!Array.isArray(points) || !Number.isInteger(chunkSize) || chunkSize<1 || chunkSize>65536) throw new TypeError("Invalid compute batch");
      const descriptor = spatial.restore(expression.descriptor ?? expression).descriptor;
      const requested = {requiredBackend:backend,allowFallback:fallback};
      const selected = host.selectProvider(requested) ?? host.selectProvider({requiredBackend:"javascript",allowFallback:false});
      const profile = {requiredBackend:selected.backend,allowFallback:false};
      const values = [];
      const abort = () => { if (closed || signal?.aborted) throw new Error("Spatial compute cancelled"); };
      abort();
      for (let i=0; i<points.length; i+=chunkSize) {
        abort();
        const input = {expression:descriptor,points:points.slice(i,i+chunkSize)};
        const result = await host.executeGraph({graph,kernels,buffers:{},executionOrder:graph.executionOrder,input,context:{}},profile);
        abort();
        if (result.status!=="completed" || result.outputs?.samples?.length!==input.points.length) throw new Error("Incomplete spatial dispatch");
        for (const value of result.outputs.samples) {
          if (descriptor.output==="scalar" ? !Number.isFinite(value) :
              !Array.isArray(value) || value.length!==descriptor.dimensions || !value.every(Number.isFinite)) throw new Error("Invalid spatial result");
          values.push(value);
        }
      }
      return {provider:selected.id,fallback:selected.backend!==backend,hash:descriptor.hash,values};
    },
    dispose() { if (!closed) { closed=true; host.dispose(); } }
  };
}
