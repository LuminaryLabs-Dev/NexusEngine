# Procedural Spatial expressions in 0.0.8

A versioned expression describes a mathematical function of a point. Its consumer chooses whether the scalar means elevation, light or another quantity. Spatial owns the numerical definition. The simulation adapters use the same definition with Compute, World, Physics and Material. The spatial factory records and replays it through Sequence. Shader language providers live in the optional Graphics Language Kit.

## Start with one expression

```js
import { createEngine } from "nexusengine";
import { createProceduralSpatialDomain, spatial } from "nexusengine/domains/spatial";
import { generateSpatialShader } from "nexusengine/domains/render/graphics-language";
import { spatialCompute, spatialFactory } from "nexusengine/kits/simulation/spatial";

const engine = createEngine({ kits: createProceduralSpatialDomain() });
const source = engine.n.spatial.noise.perlin({ dimensions: 3, seed: 48271 });
const mountains = engine.n.spatial.fractal.fbm({
  source, octaves: 6, frequency: 0.004, lacunarity: 2, gain: 0.5
});
const saved = mountains.serialize();
const e = spatial.restore(saved);
const elevation = e.sample(-2, 4, 1);
const volume = spatial.sampling.grid(e, [32, 32, 16]);
const module = generateSpatialShader({ expression: e, provider: "glsl" });
const compute = spatialCompute();
try {
  const result = await compute.sample(e, [[-2, 4, 1]]);
  if (result.values[0] !== elevation) throw Error("Inconsistent field");
} finally { compute.dispose(); }
const factory = spatialFactory("example-build-1");
const record = await factory.manufacture(48271, { definition: e.descriptor });
await spatialFactory("example-build-1").replay(record);
```

For production receipts pass a fixed engine revision or verified source digest instead of the example build ID. Keep the complete returned record. The Sequence receipt identifies the run and its locked dependencies. The record also retains the definition, sampled values and evaluation profile. Replay checks the dependencies and compares the new record with the original.

## Compatibility and ownership

Existing installations of `createSpatialKit()` keep their transform, bounds and query behavior. For an existing host install each desired child kit after the Spatial contract, for example `createSpatialNoiseKit()` for `engine.n.spatialNoise`. For a new host use `createProceduralSpatialDomain()` once to include the nested API and all six child kits. Expressions are immutable application values. Save them explicitly alongside the owning scene or asset. Engine snapshots do not capture arbitrary local variables.

| Owner | Entry | Operations and constraints |
| --- | --- | --- |
| n:spatial:noise | noise | value and gradient in 1–4D, perlin, simplex and openSimplex in 2–4D, worley and cellular in 2–3D |
| n:spatial:fractal | fractal | fbm, turbulence, billow, ridged, hybrid. Supply a scalar source |
| n:spatial:distance | distance | circle, rectangle, roundedRectangle, polygon in 2D. sphere, box, roundedBox, cylinder, torus, cone and plane in 3D. segment and capsule in 2D or 3D |
| n:spatial:distortion | distortion | warp, progressive, twist, bend, polar, repeat, mirror, fold and remap. Warp requires a matching vector field |
| n:spatial:field | field | scalar polynomial, combine, vector, gradient, divergence, curl, direction, normalize, magnitude and flow |
| n:spatial:sampling | sampling | batch, grid, volume, stream, levels, adaptive and interpolate |

Use `spatial.operations` to inspect declared dimensions, typed input ports and operation versions. Dimensions default to two where available. A node with input edges inherits its first input's dimensions. A vector contains one component per dimension. Positions of cellular features are reported in lattice units. Cellular outputs are `f1`, `f2`, `difference`, `id` and `position`. The two cellular names share an implementation. All noise variants use Nexus's seeded 32-bit lattice hash and gradient conventions. OpenSimplex evaluates the stretched lattice support using these gradients. External libraries with different permutation tables produce different sequences.

Lattice and cellular noise support a positive integer period per axis. Their physical repeat length is period divided by frequency. An absolute feature position translates with the tile. Rotations and other transforms can break periodicity. Fractal layer records override frequency, amplitude, rotation in radians, offset, weight and seedOffset. Frequencies and amplitudes otherwise follow lacunarity and gain. The default seed progression XORs the base with the octave index. Set seedStep to zero to preserve a common seed. Normalization divides by the absolute sum of weighted amplitudes. It gives no hard guarantee on signal range.

Distances take center-relative coordinates. Boxes use halfSize. Upright primitives use Y as the height axis. The segment returns an unsigned length. Use simple, nondegenerate polygons. Regular union, intersection and subtraction return conservative bounds. Smooth variants and nonlinear warps are approximate implicit fields. The unsigned operation preserves the underlying quality class. Only a translation or axis reflection remap preserves exact distance. Consult `metadata.distance` before using a result for stepping or contact calculations. Gradient, divergence and curl use central differences with default epsilon 0.001. Two-dimensional curl returns a scalar. Flow integrates a single midpoint step. A zero vector normalizes to zero.

## Portable data and upgrades

| Field | Constraint |
| --- | --- |
| schema | nexus.spatial.expression/1 |
| id, version | Stable identifier and dotted three-integer version |
| dimensions, output, seed | 1–4, scalar or vector, unsigned 32-bit integer |
| nodes | At most 128 reachable, acyclic nodes with unique IDs, operation, pinned version, optional parameters, seed and named ports |
| result | One node ID |
| precision | float64 reference evaluation |
| dependencies, parent, license | Embedded source identities and hashes, derivation reference and license metadata |
| hash | SHA-256 over the normalized JSON before the hash is added |

Nodes are sorted by dependency traversal and object keys by lexical order. Named input ports are source, other, distortion and components. Restoration checks the declared output, version support and any supplied hash. Graph depth is capped at 32 and the estimated evaluation cost at one million units per point. Inner loop counts are cost estimates. Memory and execution time also depend on dimensions and provider implementation. Point inputs and noise lattice coordinates must lie within ±2,147,483,644. Use local coordinates for high-frequency signals far from the origin.

```js
const refined = mountains.fork({ id: "volcano.ridges", version: "1.0.0", gain: 0.37 });
const tuned = refined.configure({ node: refined.descriptor.nodes[0].id, frequency: 1.75 });
const independent = tuned.copy({ id: "island.detail" });
```

Forking requires a different ID. Copying and configuration preserve a link to the immediate parent. Reseeding changes the whole graph while preserving relative XOR differences. Upgrade a version by explicitly rebuilding and validating a new graph. Unknown operation versions are rejected. Preserve the original license, source data and retained receipt during migration. A hash detects drift against a trusted record. It does not authenticate its author.

## Dispatch and language support

The CPU reference uses JavaScript numbers. The Compute host accepts a JavaScript provider and a separately installed WebGL2 provider. Supply a dedicated WebGL2 context supporting EXT_color_buffer_float. Use `spatialCompute([spatialCpuProvider(), spatialWebGLProvider(gl)])`, then `sample(expression, points, { backend: "webgl2" })`. The WebGL2 provider comes from the Graphics Language entry point. Call dispose on the host. Cancellation is cooperative between chunks. Setting fallback to true permits selection of JavaScript when the requested backend is absent. A failed dispatch or unsupported graph reports an error. The caller can explicitly retry it on the CPU.

Use `generateSpatialShader({expression, provider})` for glsl, hlsl or wgsl. The result contains reusable float32 functions, the callable entryPoint, source map, typed operation data and normalized Shader language, source and module records. Supply stage bindings and the stage main function in the application. The optional provider map `spatialShaderProviders` can also be passed as `providers` to `createShaderContractKit`. The installed API is `engine.n.renderShaderContract.generate`. With the language, source, include and module kits installed, use `registerSpatialShader` to put records into their existing registries. Core stores no compiler or graphics handles.

| Target | Verified scope |
| --- | --- |
| CPU | All 51 registered expression operations, point and batch sampling |
| GLSL ES 3.00, HLSL and WGSL | Value, gradient, Perlin, cellular and Worley distances, five fractals, vector construction, combine, gradient, single warp, circle and sphere |
| GLSL and HLSL material | Molten Crystal local-space height, perturbed normal, color, roughness, metallic, displacement, opacity and animated emission |
| CPU only | Simplex, OpenSimplex, cellular ID and position, other distance and distortion functions, polynomial and other differential and flow operations |

Shader profile inputs should stay close to the origin. The WebGL2 adapter caps input magnitude at 1,048,576. Stay well below that bound after frequency scaling for sub-unit detail. Compiler rounding, derivative discontinuities and high frequencies can amplify differences. The tolerance in the tests applies to the recorded fixtures. Portable HLSL source still needs the consuming application's pipeline wrapper.

## Consumer checks and reproduction

World Generation exposes `sampleHeightfield` for a two-dimensional scalar descriptor. A global integer start index multiplied by a shared step gives bit-identical borders, including negative chunks. The optional `spatialTerrain` adapter supplies a World foundation cell provider. `fieldSimulation` advances sample coordinates with a fixed step and emits Physics force descriptors. The actual rigid body solver controls force application. Restore using the field and its saved snapshot. The reference `volcanicIsland` shares elevation, fractures, temperature, moisture, cave density and wind across surface and environment queries. The browser preview is a sampled illustration of that world.

Run from the repository root after installing locked dependencies. The optional browser check needs Chromium. The language check also needs Python Playwright, wgpu, glslangValidator and a Vulkan adapter. Set CHROME for Python or NEXUS_CHROMIUM_EXECUTABLE for Node if the browser is outside Playwright's cache.

```sh
node src/core-domains/spatial/tests/procedural.mjs
node tests/spatial-providers.mjs
node tests/spatial-consumers.mjs
node examples/spatial/verify.mjs
python kits/render/graphics-language-kit/tests/spatial-parity.py
export SPATIAL_REVISION=spatial-1.0.0:$(find src/core-domains/spatial kits/simulation/spatial -type f -name '*.js' | sort | xargs sha256sum | sha256sum | cut -d' ' -f1)
node --expose-gc tests/spatial-qualification.mjs
npm test
```

Serve the checkout root over local HTTP and visit `examples/spatial/` for the three previews. Set SPATIAL_IMAGES to an existing directory to capture frames. Set SPATIAL_RECEIPTS to a new file to retain every candidate. No library entries are published by qualification. See [measured results](spatial-validation.json) for the two scale passes, cache measurements, throughput and device scope.
