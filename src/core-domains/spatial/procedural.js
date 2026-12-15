import { createSpatialKit } from "./kits/spatial-kit/index.js";
import { spatial } from "./expression.js";
import { createSpatialNoiseKit } from "./noise/kits/noise-kit/index.js";
import { createSpatialFractalKit } from "./fractal/kits/fractal-kit/index.js";
import { createSpatialDistanceKit } from "./distance/kits/distance-kit/index.js";
import { createSpatialDistortionKit } from "./distortion/kits/distortion-kit/index.js";
import { createSpatialFieldKit } from "./field/kits/field-kit/index.js";
import { createSpatialSamplingKit } from "./sampling/kits/sampling-kit/index.js";

// Keep the transform-only installation unchanged. Opt in to the nested facade.
export function createProceduralSpatialDomain() {
  return [createSpatialKit({ config: { procedural: true }, createApi: () => spatial }),
    createSpatialNoiseKit(),
    createSpatialFractalKit(),
    createSpatialDistanceKit(),
    createSpatialDistortionKit(),
    createSpatialFieldKit(),
    createSpatialSamplingKit()];
}
