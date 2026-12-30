import { defineEvent } from "../../../../../ecs.js";
import { createDomainKit } from "../../../../domain-kit.js";
import { worldLayout, worldLayoutOperation } from "./layout.js";
import { createProceduralGenerationServices } from "./services.js";
import { createProceduralGenerationState } from "./state.js";

export { createProceduralQuery, createProceduralSnapshot, normalizeProceduralConfig, proceduralAlgorithms } from "./contracts.js";

export const ProceduralGenerated = defineEvent("procedural.generated");

export function createProceduralGenerationKit(config = {}) {
  return createDomainKit({
    ...config,
    manifestId: "procedural-generation-kit",
    operations: [worldLayoutOperation, ...config.operations ?? []],
    id: config.id ?? "procedural-generation-kit",
    domain: "procedural-generation",
    domainPath: "n:world:generation",
    parentDomainPath: "n:world",
    apiName: "proceduralGeneration",
    requires: ["n:world"],
    provides: ["n:world:generation", "world:procedural-generation", "navigation:walkability-source"],
    config,
    initialState: createProceduralGenerationState(config),
    eventNames: ["configured", "updated", "reset", "snapshotLoaded", "proceduralGenerated"],
    events: { ProceduralGenerated },
    createApi({ baseApi, engine }) {
      return {
        ...createProceduralGenerationServices(baseApi),
        layout: worldLayout,
        sampleHeightfield(definition, { shape, ...options }) {
          const spatial = engine.n.spatial;
          if (!spatial?.restore || !spatial.sampling) throw new Error("Install procedural Spatial for heightfields");
          const expression = spatial.restore(definition);
          if (expression.descriptor.dimensions !== 2 || expression.descriptor.output !== "scalar") {
            throw new TypeError("Heightfields require scalar two-dimensional expressions");
          }
          return spatial.sampling.grid(expression, shape, options);
        }
      };
    },
    metadata: { rendererAgnostic: true, deterministic: true, historicalSource: "src/procedural-kit.js@a9adca5" }
  });
}

export default createProceduralGenerationKit;
