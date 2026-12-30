import { defineCoreDomainManifest } from "../domain-manifest.js";
import { atomicKit, domainNode, manifestShell } from "../manifest-input.js";
import { RESTORED_WORLD_KITS, RESTORED_WORLD_PUBLIC_ENTRIES, RESTORED_WORLD_SUBDOMAINS } from "./restored-behavior-manifests.js";

const worldProof = ["tests/core-world-domain.mjs", "tests/core-domains/world-foundation-domain-smoke.mjs"];
const sceneProof = ["tests/core-kits/core-scene-kit-smoke.mjs"];
const weatherProof = ["tests/core-domains/core-weather-domain-smoke.mjs"];
const featureProof = ["tests/core-domains/world-feature-domain-smoke.mjs", "tests/core-domains/world-feature-catalog-smoke.mjs"];
const landformProof = ["tests/core-domains/landform-feature-domain-smoke.mjs"];

export const worldDomainManifest = defineCoreDomainManifest(manifestShell({
  root: domainNode({ id: "world-domain", domainPath: "n:world", label: "World", responsibility: "Own world identity, cells, partitions, surfaces, deterministic assembly, and world state receipts.", owns: ["world identity", "world cells", "partition contracts", "surface contracts", "world assembly state"], forbiddenResponsibilities: ["terrain renderer", "authored maps", "game progression", "platform scene host"], requires: ["n:spatial"], provides: ["n:world", "world:cell", "world:partition", "world:surface", "world:assembly"], proofReferences: worldProof }),
  subdomains: [
    domainNode({ id: "world-scene-domain", domainPath: "n:world:scene", parentDomainPath: "n:world", label: "World Scene", responsibility: "Own host-neutral scene identity, lifecycle, transition, binding descriptors, and scene snapshots.", owns: ["scene identity", "scene lifecycle", "scene transitions", "scene binding descriptors"], forbiddenResponsibilities: ["browser scene host", "native scene host", "renderer scene graph", "authored levels"], requires: ["n:world"], provides: ["n:world:scene", "scene:identity", "scene:transition", "scene:host-contract"], proofReferences: sceneProof }),
    domainNode({ id: "world-weather-domain", domainPath: "n:world:weather", parentDomainPath: "n:world", label: "World Weather", responsibility: "Own weather conditions, tendencies, regions, layers, sampling, and deterministic evolution.", owns: ["weather conditions", "weather tendencies", "weather regions", "weather layers"], forbiddenResponsibilities: ["weather rendering", "authored weather presets", "climate simulation"], requires: ["n:world"], provides: ["n:world:weather", "weather:conditions", "weather:layers", "weather:sampling"], proofReferences: weatherProof }),
    domainNode({ id: "world-foundation-domain", domainPath: "n:world:foundation", parentDomainPath: "n:world", label: "World Foundation", responsibility: "Own deterministic foundation contributions, composition, sampling, and cell resolution.", owns: ["foundation definitions", "foundation contributions", "foundation sampling", "foundation cell resolution"], forbiddenResponsibilities: ["terrain mesh generation", "biome content", "rendering"], requires: ["n:world"], provides: ["n:world:foundation", "world:foundation-definition", "world:foundation-sampling"], proofReferences: worldProof }),
    domainNode({ id: "world-feature-domain", domainPath: "n:world:feature", parentDomainPath: "n:world", label: "World Feature", responsibility: "Own semantic world feature definitions, registries, lifecycle, queries, and composition.", owns: ["feature definitions", "feature registry", "feature lifecycle", "feature queries"], forbiddenResponsibilities: ["authored maps", "renderer geometry", "game objectives"], requires: ["n:world"], provides: ["n:world:feature", "world:feature-definition", "world:feature-registry"], proofReferences: featureProof }),
    domainNode({ id: "world-feature-landform-domain", domainPath: "n:world:feature:landform", parentDomainPath: "n:world:feature", label: "World Landform Feature", responsibility: "Own semantic elevation and landform feature descriptors.", owns: ["landform definitions", "elevation feature descriptors"], forbiddenResponsibilities: ["terrain meshing", "authored geography", "renderer materials"], requires: ["n:world:feature"], provides: ["n:world:feature:landform", "world:feature-landform"], proofReferences: landformProof }),
    domainNode({ id: "world-feature-hydrology-domain", domainPath: "n:world:feature:hydrology", parentDomainPath: "n:world:feature", label: "World Hydrology Feature", responsibility: "Own semantic watershed, water path, water body, and wetland feature descriptors.", owns: ["watershed features", "water path features", "water body features"], forbiddenResponsibilities: ["fluid simulation", "water rendering", "authored geography"], requires: ["n:world:feature"], provides: ["n:world:feature:hydrology", "world:feature-hydrology"], proofReferences: featureProof }),
    domainNode({ id: "world-feature-ecology-domain", domainPath: "n:world:feature:ecology", parentDomainPath: "n:world:feature", label: "World Ecology Feature", responsibility: "Own semantic biome, habitat, vegetation-region, and ecotone feature descriptors.", owns: ["biome regions", "habitat patches", "ecotones"], forbiddenResponsibilities: ["species simulation", "vegetation geometry", "authored biome presets"], requires: ["n:world:feature"], provides: ["n:world:feature:ecology", "world:feature-ecology"], proofReferences: featureProof }),
    domainNode({ id: "world-feature-settlement-domain", domainPath: "n:world:feature:settlement", parentDomainPath: "n:world:feature", label: "World Settlement Feature", responsibility: "Own semantic settlement, route, structure, and infrastructure feature descriptors.", owns: ["settlement features", "route features", "structure features"], forbiddenResponsibilities: ["city simulation", "economy", "authored settlements"], requires: ["n:world:feature"], provides: ["n:world:feature:settlement", "world:feature-settlement"], proofReferences: featureProof }),
    domainNode({ id: "world-feature-atmosphere-domain", domainPath: "n:world:feature:atmosphere", parentDomainPath: "n:world:feature", label: "World Atmosphere Feature", responsibility: "Own semantic cloud, fog, wind, thermal, precipitation, and visibility feature descriptors.", owns: ["cloud features", "wind features", "thermal features", "visibility features"], forbiddenResponsibilities: ["weather state", "sky rendering", "authored effects"], requires: ["n:world:feature"], provides: ["n:world:feature:atmosphere", "world:feature-atmosphere"], proofReferences: featureProof }),
    ...RESTORED_WORLD_SUBDOMAINS
  ],
  publicEntry: { subpath: "./domains/world", module: "./src/core-domains/world/index.js" },
  publicEntries: [
    ...RESTORED_WORLD_PUBLIC_ENTRIES,
    { domainPath: "n:world", subpath: "./domains/world/terrain/lod", module: "./src/core-domains/world/terrain/lod-descriptors.js" }
  ],
  publicKits: [
    atomicKit({ id: "world-state-kit", responsibility: "Manage world identity, cells, partitions, surfaces, and deterministic assembly state.", domainPath: "n:world", apiName: "world", requires: ["n:spatial"], provides: ["n:world", "world:cell", "world:partition", "world:surface", "world:assembly"], module: "./src/core-domains/world/world-domain.js", exportName: "createWorldDomain", publicSubpath: "./domains/world/runtime", proofReferences: worldProof }),
    atomicKit({ id: "scene-lifecycle-kit", responsibility: "Manage host-neutral scene identity, lifecycle, transitions, bindings, and snapshots.", domainPath: "n:world:scene", apiName: "scene", requires: ["n:world"], provides: ["n:world:scene", "scene:identity", "scene:transition", "scene:host-contract"], module: "./src/core-domains/world/scene/kits/scene-kit/index.js", exportName: "createSceneKit", publicSubpath: "./domains/world/scene", proofReferences: sceneProof }),
    atomicKit({ id: "weather-state-kit", responsibility: "Manage deterministic weather conditions, tendencies, regions, and sampling.", domainPath: "n:world:weather", apiName: "weather", requires: ["n:world"], provides: ["n:world:weather", "weather:conditions", "weather:sampling"], module: "./src/core-domains/world/weather/weather-domain.js", exportName: "createWeatherKit", publicSubpath: "./domains/world/weather", proofReferences: weatherProof }),
    atomicKit({ id: "layered-weather-kit", responsibility: "Compose and evolve deterministic altitude-aware weather layers.", domainPath: "n:world:weather", apiName: "layeredWeather", requires: ["n:world:weather"], provides: ["weather:layers"], module: "./src/core-domains/world/weather/layered-weather-domain/index.js", exportName: "createLayeredWeatherDomain", publicSubpath: "./domains/world/weather/layers", proofReferences: weatherProof }),
    atomicKit({ id: "world-foundation-kit", responsibility: "Compose deterministic world foundation definitions, contributions, sampling, and cell resolution.", domainPath: "n:world:foundation", apiName: "worldFoundation", requires: ["n:world"], provides: ["n:world:foundation", "world:foundation-definition", "world:foundation-sampling"], module: "./src/core-domains/world/world-foundation-domain/world-foundation-domain.js", exportName: "createWorldFoundationDomain", publicSubpath: "./domains/world/foundation", proofReferences: worldProof }),
    atomicKit({ id: "world-feature-kit", responsibility: "Manage semantic world feature definitions, registry, lifecycle, queries, and composition.", domainPath: "n:world:feature", apiName: "worldFeature", requires: ["n:world"], provides: ["n:world:feature", "world:feature-definition", "world:feature-registry"], module: "./src/core-domains/world/world-feature-domain/world-feature-domain.js", exportName: "createWorldFeatureDomain", publicSubpath: "./domains/world/feature", proofReferences: featureProof }),
    atomicKit({ id: "semantic-world-feature-kit", responsibility: "Create one semantic world feature Domain Service Kit from a bounded feature specification.", domainPath: "n:world:feature", apiName: "semanticWorldFeature", requires: ["n:world:feature"], provides: ["world:semantic-feature-kit"], module: "./src/core-domains/world/world-feature-domain/kits/semantic-feature-kit/index.js", exportName: "createSemanticWorldFeatureKit", publicSubpath: "./domains/world/feature/semantic", proofReferences: featureProof }),
    atomicKit({ id: "landform-feature-kit", responsibility: "Create semantic elevation and landform feature descriptors and lifecycle state.", domainPath: "n:world:feature:landform", apiName: "landformFeature", requires: ["n:world:feature"], provides: ["n:world:feature:landform", "world:feature-landform"], module: "./src/core-domains/world/world-feature-domain/landform-feature-domain/landform-feature-domain.js", exportName: "createLandformFeatureDomain", publicSubpath: "./domains/world/feature/landform", proofReferences: landformProof }),
    atomicKit({ id: "hydrology-feature-kit", responsibility: "Create semantic watershed, water path, water body, and wetland feature descriptors.", domainPath: "n:world:feature:hydrology", apiName: "hydrologyFeature", requires: ["n:world:feature"], provides: ["n:world:feature:hydrology", "world:feature-hydrology"], module: "./src/core-domains/world/world-feature-domain/hydrology-feature-domain/index.js", exportName: "createHydrologyFeatureDomain", publicSubpath: "./domains/world/feature/hydrology", proofReferences: featureProof }),
    atomicKit({ id: "ecology-feature-kit", responsibility: "Create semantic biome, habitat, vegetation-region, and ecotone feature descriptors.", domainPath: "n:world:feature:ecology", apiName: "ecologyFeature", requires: ["n:world:feature"], provides: ["n:world:feature:ecology", "world:feature-ecology"], module: "./src/core-domains/world/world-feature-domain/ecology-feature-domain/index.js", exportName: "createEcologyFeatureDomain", publicSubpath: "./domains/world/feature/ecology", proofReferences: featureProof }),
    atomicKit({ id: "settlement-feature-kit", responsibility: "Create semantic settlement, route, structure, and infrastructure feature descriptors.", domainPath: "n:world:feature:settlement", apiName: "settlementFeature", requires: ["n:world:feature"], provides: ["n:world:feature:settlement", "world:feature-settlement"], module: "./src/core-domains/world/world-feature-domain/settlement-feature-domain/index.js", exportName: "createSettlementFeatureDomain", publicSubpath: "./domains/world/feature/settlement", proofReferences: featureProof }),
    atomicKit({ id: "atmosphere-feature-kit", responsibility: "Create semantic cloud, fog, wind, thermal, precipitation, and visibility feature descriptors.", domainPath: "n:world:feature:atmosphere", apiName: "atmosphereFeature", requires: ["n:world:feature"], provides: ["n:world:feature:atmosphere", "world:feature-atmosphere"], module: "./src/core-domains/world/world-feature-domain/atmosphere-feature-domain/index.js", exportName: "createAtmosphereFeatureDomain", publicSubpath: "./domains/world/feature/atmosphere", proofReferences: featureProof }),
    ...RESTORED_WORLD_KITS
  ],
  adapters: [{ id: "terrain-provider-adapter", domainPath: "n:world:foundation", responsibility: "Translate a public terrain sampling contract into World Foundation contributions.", source: { module: "./src/core-domains/world/adapters/terrain-provider-adapter/index.js" }, environments: ["browser", "node", "worker"], proofReferences: ["tests/core-domains/world-terrain-compatibility.mjs"] }]
}), {
  "landform-feature-kit": { methods: { createMountainDefinition: ["input?"], sampleMountainElevation: ["definitionInput?", "point?"] } },
  "landmark-guidance-kit": { methods: { complete: ["command"], discover: ["command"], list: [], nearest: ["point?"], reach: ["command"] } },
  "layered-weather-kit": { methods: {
    advance: ["delta?", "weatherSnapshot?"],
    composeAtAltitude: ["altitude?"],
    getLayer: ["id"],
    listLayers: [],
    removeLayer: ["id"],
    replaceLayers: ["inputs?"],
    sampleAltitude: ["altitude?"],
    updateLayer: ["id", "patch?"],
  } },
  "navmesh-kit": { methods: { getGraph: [], getNavMesh: [], nearest: ["point?"], rebuild: ["command?"] } },
  "pathfinding-kit": { methods: {
    planRoutes: { record: { navigation: "object", requests: "array", routes: "object" }, returns: "object" },
    lastPath: [], listPaths: [], requestPath: ["command?"], setMode: ["command?"]
  } },
  "procedural-generation-kit": { methods: { getGeneratedSnapshot: [], query: [], sampleHeightfield: ["definition", "options?"] } },
  "route-field-kit": { methods: { listCorridors: [], listMarkers: [], nearestMarker: ["point?", "options?"], setMarkerActive: ["command?"] } },
  "scene-lifecycle-kit": { methods: {
    enterScene: ["request?"],
    getAvailableExits: ["options?"],
    getCurrentScene: [],
    getMountedSceneLedger: [],
    getRejectedTransitionLedger: [],
    getScene: ["sceneId"],
    getSceneRegistry: [],
    getTransitionLedger: [],
    getUnlockedTokens: [],
    getVisitedScenes: [],
    grantToken: ["token"],
    setSceneFlag: ["flagId", "value?"],
  } },
  "semantic-world-feature-kit": { methods: { create: ["spec?"] } },
  "terrain-kit": { methods: { getCell: ["cellId"], listCells: [], sample: ["point?"], updateFocus: ["command?"] } },
  "water-surface-kit": { methods: { advance: ["command?"], listZones: [], query: ["point?"] } },
  "weather-state-kit": { methods: {
    advance: ["delta?", "forcing?"],
    getConditions: [],
    getRegion: ["id"],
    getTendencies: [],
    listRegions: [],
    patchConditions: ["patch?", "blend?"],
    removeRegion: ["id"],
    sample: ["point?"],
    setConditions: ["input?"],
    setTendencies: ["input?"],
  } },
  "world-feature-kit": { methods: { getFeature: ["id"], hasFeatureType: ["type"], listFeatureTypes: [], listFeatures: [], queryFeatures: ["query?"], setLifecycle: ["id", "lifecycle"] } },
  "world-foundation-kit": { methods: {
    getContributions: ["cellId"],
    getDefinition: ["id"],
    getResolvedCell: ["cellId"],
    listDefinitions: [],
    resolveCell: ["cellId", "base?"],
    sampleChannel: ["cellId", "channel", "point", "samplers?"],
    sampleElevation: ["cellId", "point", "samplers?"],
  } },
  "world-state-kit": { defaults: { childDomains: false }, methods: {
    getActiveCells: ["id"],
    getCell: ["id", "cellId"],
    getCellRecord: ["id", "cellId"],
    getDiagnostics: ["id"],
    getEffects: ["id", "cellId"],
    getWorld: ["id"],
    getWorldDefinition: ["id"],
    registerWorld: ["definition", "registrationOptions?"],
    setFocus: ["id", "focus"],
    validateWorldState: [],
  } },
});

export default worldDomainManifest;
