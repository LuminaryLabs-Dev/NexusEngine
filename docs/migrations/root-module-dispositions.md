# NexusEngine Root Module Dispositions

Source commit: `a9adca5b3620f996f00860358c4864dd4bdfa6d9`

This is a hard cutover. Removed modules are not forwarded. Sources marked core-restored now use manifest-owned semantic subpaths; all other rows name their external owner or replacement.

## Removed Exports From Retained Modules

| Source | Removed exports | Disposition | Replacement |
|---|---|---|---|
| `src/core-domains/compute/model/kits/model-kit/index.js` | `createMockModelAdapter` | recipe-data | Inject createModelAdapterBoundary({ infer }) into createModelKit({ adapters }). |
| `src/core-domains/presentation/sky/kits/sky-kit/index.js` | `CORE_SKYBOX_PRESETS` | recipe-data | Pass caller-owned preset data to createSkyDescriptorKit({ presets }) or registerPreset(). |
| `src/core-domains/presentation/speech/kits/speech-kit/index.js` | `createTinyTTSAssetManifest`, `createTinyTTSProvider`, `registerTinyTTSAssets` | external-kit | Install a model, network, and asset implementation through createSpeechKit().registerProvider(). |
| `src/core-domains/presentation/speech/kits/speech-kit/pocket-tts-provider.js` | `createPocketTTSAssetManifest`, `createPocketTTSHttpAssetProvider`, `createPocketTTSProvider`, `registerPocketTTSAssets` | external-kit | Install PocketTTS through createSpeechKit().registerProvider(). |

## Retired Source Modules

| Source | Disposition | Owner | Core requirements |
|---|---|---|---|
| `bin/nexus-editor.mjs` | external-kit | NexusEngine-Editor | `n:composition`, `n:host`, `n:mcp` |
| `src/action-movement-kit.js` | core-restored | NexusEngine manifests: n:simulation:motion:locomotion | `action-locomotion-kit` |
| `src/assistance-target-kit.js` | core-restored | NexusEngine manifests: n:interaction:assistance-target | `assistance-target-kit` |
| `src/cargo-manifest-kit.js` | core-restored | NexusEngine manifests: n:simulation:economy:cargo | `cargo-manifest-kit` |
| `src/character-camera-kit.js` | core-restored | NexusEngine manifests: n:camera:third-person | `third-person-camera-kit` |
| `src/common-game-definitions.js` | recipe-data | NexusEngine-Kits recipes | `n:actor`, `n:interaction`, `n:simulation` |
| `src/core-domains/compute/model/kits/model-kit/mock-model-adapter.js` | recipe-data | NexusEngine tests | `n:compute:model` |
| `src/core-domains/presentation/speech/kits/speech-kit/pocket-tts-provider.js` | external-kit | NexusEngine-Kits adapters | `n:asset`, `n:compute:model`, `n:presentation:speech` |
| `src/core-domains/world/scene/kits/scene-kit/hosts/headless-scene-host.js` | external-kit | NexusEngine-Editor adapters | `n:host`, `n:world:scene` |
| `src/core-domains/world/scene/kits/scene-kit/hosts/native-scene-host.js` | external-kit | NexusEngine-Editor adapters | `n:host`, `n:world:scene` |
| `src/core-domains/world/scene/kits/scene-kit/hosts/rust-native-scene-host.js` | external-kit | NexusEngine-Editor adapters | `n:host`, `n:world:scene` |
| `src/core-domains/world/scene/kits/scene-kit/hosts/web-html-scene-host.js` | external-kit | NexusEngine-Editor adapters | `n:host`, `n:world:scene` |
| `src/core-domains/world/scene/kits/scene-kit/hosts/web-scene-host.js` | external-kit | NexusEngine-Editor adapters | `n:host`, `n:world:scene` |
| `src/economy-kit.js` | core-restored | NexusEngine manifests: n:simulation:economy:accounts | `economy-account-kit` |
| `src/environmental-affordance-kit.js` | core-restored | NexusEngine manifests: n:interaction:environmental-affordance | `environmental-affordance-kit` |
| `src/facility-operations-kit.js` | core-restored | NexusEngine manifests: n:simulation:operations:facility | `facility-operations-kit` |
| `src/game-kit-composer.js` | duplicate | n:composition | `n:composition`, `n:policy` |
| `src/hazard-field-kit.js` | core-restored | NexusEngine manifests: n:simulation:hazard-field | `hazard-field-kit` |
| `src/host.js` | external-kit | NexusEngine-Editor | `n:composition`, `n:host`, `n:policy` |
| `src/hosts/browser/browser-indexeddb-asset-cache-adapter.js` | external-kit | NexusEngine-Editor adapters | `n:asset`, `n:host`, `n:presentation` |
| `src/hosts/browser/browser-presentation-surface-adapter.js` | external-kit | NexusEngine-Editor adapters | `n:asset`, `n:host`, `n:presentation` |
| `src/hosts/browser/browser-startup-presentation-adapter.js` | external-kit | NexusEngine-Editor adapters | `n:asset`, `n:host`, `n:presentation` |
| `src/landmark-guidance-kit.js` | core-restored | NexusEngine manifests: n:world:navigation:landmark-guidance | `landmark-guidance-kit` |
| `src/lifecycle-progression-kit.js` | core-restored | NexusEngine manifests: n:simulation:progression:lifecycle | `lifecycle-progression-kit` |
| `src/modules/nexus-diffusion/backend/index.js` | external-kit | NexusEngine-Kits | `n:compute`, `n:compute:model`, `n:runtime:data` |
| `src/modules/nexus-diffusion/checkpoint/index.js` | external-kit | NexusEngine-Kits | `n:compute`, `n:compute:model`, `n:runtime:data` |
| `src/modules/nexus-diffusion/dataset/index.js` | external-kit | NexusEngine-Kits | `n:compute`, `n:compute:model`, `n:runtime:data` |
| `src/modules/nexus-diffusion/index.js` | external-kit | NexusEngine-Kits | `n:compute`, `n:compute:model`, `n:runtime:data` |
| `src/modules/nexus-diffusion/model/index.js` | external-kit | NexusEngine-Kits | `n:compute`, `n:compute:model`, `n:runtime:data` |
| `src/modules/nexus-diffusion/nexus-diffusion-domain.js` | external-kit | NexusEngine-Kits | `n:compute`, `n:compute:model`, `n:runtime:data` |
| `src/modules/nexus-diffusion/noise/index.js` | external-kit | NexusEngine-Kits | `n:compute`, `n:compute:model`, `n:runtime:data` |
| `src/modules/nexus-diffusion/preview/index.js` | external-kit | NexusEngine-Kits | `n:compute`, `n:compute:model`, `n:runtime:data` |
| `src/modules/nexus-diffusion/sampling/index.js` | external-kit | NexusEngine-Kits | `n:compute`, `n:compute:model`, `n:runtime:data` |
| `src/modules/nexus-diffusion/tensor/index.js` | external-kit | NexusEngine-Kits | `n:compute`, `n:compute:model`, `n:runtime:data` |
| `src/modules/nexus-diffusion/training/index.js` | external-kit | NexusEngine-Kits | `n:compute`, `n:compute:model`, `n:runtime:data` |
| `src/modules/nexus-diffusion/utils/seeded-random.js` | external-kit | NexusEngine-Kits | `n:compute`, `n:compute:model`, `n:runtime:data` |
| `src/navmesh-kit.js` | core-restored | NexusEngine manifests: n:world:navigation:navmesh | `navmesh-kit` |
| `src/occupant-flow-kit.js` | core-restored | NexusEngine manifests: n:simulation:operations:occupant-flow | `occupant-flow-kit` |
| `src/pathfinding-kit.js` | core-restored | NexusEngine manifests: n:world:navigation:pathfinding | `pathfinding-kit` |
| `src/procedural-kit.js` | core-restored | NexusEngine manifests: n:world:generation | `procedural-generation-kit` |
| `src/procedural-navigation-extensions.js` | duplicate | NexusEngine-Kits | `n:composition` |
| `src/pursuit-pressure-kit.js` | core-restored | NexusEngine manifests: n:simulation:pursuit-pressure | `pursuit-pressure-kit` |
| `src/renderers.js` | external-kit | NexusEngine-Kits adapters | `n:host`, `n:presentation:output` |
| `src/renderers/three/three-object-capture-provider.js` | external-kit | NexusEngine-Kits adapters | `n:host`, `n:object`, `n:presentation` |
| `src/renderers/three/three-presentation-output-adapter.js` | external-kit | NexusEngine-Kits adapters | `n:host`, `n:object`, `n:presentation` |
| `src/renderers/three/three-subject-bounds-adapter.js` | external-kit | NexusEngine-Kits adapters | `n:host`, `n:object`, `n:presentation` |
| `src/request-fulfillment-kit.js` | core-restored | NexusEngine manifests: n:interaction:request:fulfillment | `request-fulfillment-kit` |
| `src/request-queue-kit.js` | core-restored | NexusEngine manifests: n:interaction:request:queue | `request-queue-kit` |
| `src/route-field-kit.js` | core-restored | NexusEngine manifests: n:world:navigation:route-field | `route-field-kit` |
| `src/scenario-driver-kit.js` | game-owned | Experiments or game repository | `n:composition`, `n:runtime:sequence`, `n:simulation` |
| `src/scenario-duration-kit.js` | game-owned | Experiments or game repository | `n:runtime:sequence`, `n:simulation` |
| `src/schedule-kit.js` | core-restored | NexusEngine manifests: n:runtime:sequence:schedule | `schedule-kit` |
| `src/shaders.js` | external-kit | NexusEngine-Kits adapters | `n:host`, `n:render:shader`, `n:material` |
| `src/spatial-scale-kit.js` | core-restored | NexusEngine manifests: n:spatial:scale | `spatial-scale-kit` |
| `src/terrain-kit.js` | core-restored | NexusEngine manifests: n:world:terrain | `terrain-kit` |
| `src/transfer-zone-kit.js` | core-restored | NexusEngine manifests: n:interaction:transfer-zone | `transfer-zone-kit` |
| `src/transport-route-kit.js` | core-restored | NexusEngine manifests: n:simulation:operations:transport-route | `transport-route-kit` |
| `src/vehicle-dynamics-kit.js` | core-restored | NexusEngine manifests: n:simulation:motion:vehicle | `vehicle-dynamics-kit` |
| `src/water-surface-kit.js` | core-restored | NexusEngine manifests: n:world:water-surface | `water-surface-kit` |
| `src/world-physics-kit.js` | core-restored | NexusEngine manifests: n:simulation:physics:world-contact, n:simulation:recovery:soft-respawn | `world-contact-kit`, `soft-respawn-kit` |
| `tools/headless-editor/` | external-kit | NexusEngine-Editor | `n:composition`, `n:host`, `n:mcp`, `n:policy` |
