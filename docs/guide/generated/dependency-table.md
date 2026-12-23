# Core Dependency Table

Registry SHA-256: `c2706e9353f3f3045d25d486c045be78823088f3f280c71b7463a77acca7cbb7`

| Owner | Requires | Optional |
| --- | --- | --- |
| `n:actor` | - | - |
| `n:actor:creature` | `n:actor` | - |
| `n:actor:character` | `n:actor` | - |
| `n:actor:player` | `n:actor:character` | - |
| `n:agent` | - | - |
| `n:agent:worker` | `n:agent` | - |
| `n:agent:graph` | `n:agent` | - |
| `n:agent:goal` | `n:agent:graph` | - |
| `n:agent:decision` | `n:agent` | - |
| `n:agent:loop` | `n:agent` | - |
| `n:agent:loop:step` | `n:agent:loop` | - |
| `n:agent:loop:control` | `n:agent:loop` | - |
| `n:agent:loop:coordination` | `n:agent:loop` | - |
| `n:asset` | - | - |
| `n:authoring` | `n:runtime` | - |
| `n:authoring:code` | `n:authoring:project` | - |
| `n:authoring:code:intelligence` | `authoring:code-document` | - |
| `n:authoring:design` | `n:authoring:project` | - |
| `n:authoring:art` | `n:authoring:project` | - |
| `n:authoring:interaction` | `n:authoring:project` | - |
| `n:authoring:craft` | `n:authoring:project` | - |
| `n:authoring:agent` | `n:authoring:project` | - |
| `n:authoring:create` | `n:authoring:project` | - |
| `n:authoring:importing` | `n:authoring:project` | - |
| `n:authoring:persistence` | `n:authoring:project` | - |
| `n:authoring:publishing:export` | `n:authoring:project` | - |
| `n:authoring:validation` | `n:authoring:project` | - |
| `n:authoring:modifier` | `n:authoring:mesh`, `n:authoring:project` | - |
| `n:authoring:publishing` | `n:authoring:assembly`, `n:authoring:project` | - |
| `n:authoring:sequence` | `n:authoring:project` | - |
| `n:authoring:domain-composition` | `n:authoring:project` | - |
| `n:authoring:assembly` | `n:authoring:animation`, `n:authoring:material`, `n:authoring:mesh`, `n:authoring:project`, `n:authoring:rig`, `n:authoring:skin` | - |
| `n:authoring:animation` | `n:authoring:mesh`, `n:authoring:project`, `n:authoring:rig`, `n:authoring:skin` | - |
| `n:authoring:skin` | `n:authoring:brush`, `n:authoring:mesh`, `n:authoring:project`, `n:authoring:rig` | - |
| `n:authoring:rig` | `n:authoring:project` | - |
| `n:authoring:paint` | `n:authoring:brush`, `n:authoring:material`, `n:authoring:mesh`, `n:authoring:project` | - |
| `n:authoring:material` | `n:authoring:project` | - |
| `n:authoring:uv` | `n:authoring:mesh`, `n:authoring:project` | - |
| `n:authoring:curve` | `n:authoring:mesh`, `n:authoring:project` | - |
| `n:authoring:sculpt` | `n:authoring:brush`, `n:authoring:mesh`, `n:authoring:project` | - |
| `n:authoring:brush` | `n:authoring:project` | - |
| `n:authoring:workspace` | `n:authoring:project` | - |
| `n:authoring:project` | `n:authoring` | - |
| `n:authoring:mesh` | `n:authoring:project` | - |
| `n:authoring:editing` | `n:authoring:mesh`, `n:authoring:project` | - |
| `n:build` | - | - |
| `n:build:source` | `n:build` | - |
| `n:build:analysis` | `n:build` | - |
| `n:build:ir` | `n:build` | - |
| `n:build:classification` | `n:build` | - |
| `n:build:orchestration` | `n:build` | - |
| `n:build:compile` | `n:build` | - |
| `n:build:toolchain` | `n:build` | - |
| `n:build:target` | `n:build` | - |
| `n:build:artifact` | `n:build` | - |
| `n:build:proof` | `n:build` | - |
| `n:build:target:web-live` | `n:build:target` | - |
| `n:build:target:web-static` | `n:build:target` | - |
| `n:build:target:openxr` | `n:build:target` | - |
| `n:build:target:android-xr` | `n:build:target` | - |
| `n:build:target:pcvr` | `n:build:target` | - |
| `n:build:target:host-native` | `n:build:target` | - |
| `n:camel` | - | - |
| `n:camera` | - | - |
| `n:camera:third-person` | `character:resolution`, `motion:velocity`, `n:camera` | - |
| `n:composition` | - | `n:mcp` |
| `n:compute` | - | - |
| `n:compute:graph` | `n:compute` | - |
| `n:compute:graph:node` | `n:compute:graph` | - |
| `n:compute:graph:dependency` | `n:compute:graph` | - |
| `n:compute:graph:plan` | `n:compute:graph` | - |
| `n:compute:resource` | `n:compute` | - |
| `n:compute:resource:buffer` | `n:compute:resource` | - |
| `n:compute:resource:image` | `n:compute:resource` | - |
| `n:compute:resource:binding` | `n:compute:resource` | - |
| `n:compute:dispatch` | `n:compute` | - |
| `n:compute:dispatch:workgroup` | `n:compute:dispatch` | - |
| `n:compute:host` | `n:compute`, `n:host` | - |
| `n:compute:host:capability` | `n:compute:host` | - |
| `n:compute:host:selection` | `n:compute:host` | - |
| `n:compute:host:lifecycle` | `n:compute:host` | - |
| `n:compute:host:execution` | `n:compute:host` | - |
| `n:compute:host:execution:gpu` | `n:compute:host:execution`, `n:host:gpu` | - |
| `n:compute:host:execution:gpu:vulkan` | `n:compute:host:execution:gpu`, `n:host:gpu` | - |
| `n:compute:host:execution:gpu:opengl` | `n:compute:host:execution:gpu`, `n:host:gpu` | - |
| `n:compute:host:execution:cpu` | `n:compute:host:execution` | - |
| `n:compute:host:execution:cpu:javascript` | `n:compute:host:execution:cpu` | - |
| `n:compute:host:execution:cpu:wasm` | `n:compute:host:execution:cpu` | - |
| `n:compute:host:execution:cpu:native` | `n:compute:host:execution:cpu` | - |
| `n:compute:model` | `n:compute` | - |
| `n:diagnostics` | - | - |
| `n:factory` | `n:runtime:data`, `n:runtime:sequence` | - |
| `n:harness` | - | - |
| `n:harness:routing` | `n:harness` | - |
| `n:host` | - | - |
| `n:host:gpu` | `n:host` | - |
| `n:host:gpu:capability` | `n:host:gpu` | - |
| `n:host:gpu:device` | `n:host:gpu` | - |
| `n:host:gpu:device:adapter` | `n:host:gpu:device` | - |
| `n:host:gpu:device:logical-device` | `n:host:gpu:device` | - |
| `n:host:gpu:device:queue` | `n:host:gpu:device` | - |
| `n:host:gpu:device:lifecycle` | `n:host:gpu:device` | - |
| `n:host:gpu:resource` | `n:host:gpu` | - |
| `n:host:gpu:synchronization` | `n:host:gpu` | - |
| `n:host:gpu:recovery` | `n:host:gpu` | - |
| `n:inference` | - | - |
| `n:inference:provider` | `n:inference` | - |
| `n:interaction` | - | - |
| `n:interaction:input` | - | - |
| `n:interaction:assistance-target` | `n:interaction` | - |
| `n:interaction:environmental-affordance` | `n:interaction` | - |
| `n:interaction:request` | `n:interaction` | - |
| `n:interaction:request:queue` | `n:interaction` | - |
| `n:interaction:request:fulfillment` | `n:interaction` | - |
| `n:interaction:transfer-zone` | `n:interaction` | - |
| `n:lighting` | - | - |
| `n:material` | `n:render:shader`, `n:render:texture` | - |
| `n:mcp` | - | `n:composition` |
| `n:network` | - | - |
| `n:network:transport` | `n:network` | - |
| `n:network:multiplayer` | `n:network`, `n:network:transport` | - |
| `n:network:multiplayer:session` | `n:network:multiplayer` | - |
| `n:network:multiplayer:authority` | `n:network:multiplayer` | - |
| `n:network:multiplayer:tick-sync` | `n:network:multiplayer` | - |
| `n:network:multiplayer:replication` | `n:network:multiplayer` | - |
| `n:object` | - | `n:asset`, `n:simulation:physics` |
| `n:object:shape` | `object:descriptor-contract` | - |
| `n:object:fidelity` | `object:descriptor-contract` | - |
| `n:object:vegetation` | `n:object` | - |
| `n:object:vegetation:tree` | `n:object:vegetation` | - |
| `n:object:vegetation:foliage` | `n:object:vegetation` | - |
| `n:object:vegetation:ecology` | `n:object:vegetation` | - |
| `n:object:placement` | `object:descriptor-contract` | - |
| `n:physics` | `n:runtime` | - |
| `n:physics:diagnostics` | `n:physics` | - |
| `n:physics:provider` | `n:physics` | - |
| `n:physics:articulation` | `n:physics` | - |
| `n:physics:recovery` | `n:physics` | - |
| `n:physics:determinism` | `n:physics` | - |
| `n:physics:execution` | `n:physics` | - |
| `n:physics:integration` | `n:physics` | - |
| `n:physics:contracts` | `n:physics` | - |
| `n:physics:lifecycle` | `n:physics`, `physics:command-schema`, `physics:event-schema`, `physics:provider-contract`, `physics:state-schema` | - |
| `n:physics:body` | `n:physics`, `physics:command-schema`, `physics:event-schema`, `physics:state-schema` | - |
| `n:physics:shape` | `n:physics`, `physics:command-schema`, `physics:state-schema` | - |
| `n:physics:material` | `n:physics`, `physics:command-schema`, `physics:event-schema`, `physics:state-schema` | - |
| `n:physics:collider` | `n:physics`, `physics:body-registry`, `physics:command-schema`, `physics:event-schema`, `physics:material-registry`, `physics:shape-registry`, `physics:state-schema` | - |
| `n:physics:detection` | `n:physics`, `n:physics:collider`, `n:physics:shape` | - |
| `n:physics:contact` | `n:physics`, `physics:collision-detection-result` | - |
| `n:physics:solver` | `n:physics`, `physics:body-registry`, `physics:contact-manifold`, `physics:distance-constraint`, `physics:material` | - |
| `n:physics:queries` | `n:physics`, `physics:collider-registry`, `physics:narrow-phase` | - |
| `n:physics:surfaces` | `n:physics`, `physics:collider-registry`, `physics:ground-query`, `physics:world` | - |
| `n:physics:constraints` | `n:physics`, `physics:body-registry`, `physics:command-schema`, `physics:event-schema`, `physics:state-schema` | - |
| `n:physics:world` | `n:physics`, `physics:command-schema`, `physics:event-schema`, `physics:state-schema` | - |
| `n:policy` | - | - |
| `n:presentation` | - | - |
| `n:presentation:output` | `n:presentation` | - |
| `n:presentation:animation` | `n:presentation` | - |
| `n:presentation:audio` | `n:presentation` | - |
| `n:presentation:ui` | `n:presentation` | - |
| `n:presentation:speech` | `n:presentation` | - |
| `n:presentation:capture` | `n:presentation` | - |
| `n:presentation:sky` | `n:presentation` | - |
| `n:render` | `n:runtime` | - |
| `n:render:contracts` | `n:render` | - |
| `n:render:lifecycle` | `n:render`, `render:provider-contract` | - |
| `n:render:device` | `n:render`, `render:installation`, `render:provider-contract` | - |
| `n:render:surface` | `n:render`, `render:device-contract`, `render:device-lifecycle`, `render:provider-contract` | - |
| `n:render:resource` | `n:render`, `render:device-contract`, `render:device-lifecycle`, `render:device-memory`, `render:device-queue`, `render:resource-schema` | - |
| `n:render:buffer` | `n:render`, `n:render:resource`, `render:device-queue`, `render:resource-identity`, `render:resource-lifecycle` | - |
| `n:render:texture` | `n:render`, `n:render:buffer`, `n:render:resource`, `render:buffer-resource`, `render:device-queue`, `render:resource-identity`, `render:resource-lifecycle` | - |
| `n:render:shader` | `n:render`, `n:render:contracts`, `n:render:device`, `n:render:resource`, `render:device-capability`, `render:device-queue`, `render:resource-identity`, `render:resource-lifecycle`, `render:shader-schema` | - |
| `n:render:geometry` | `n:render`, `render:buffer-layout` | - |
| `n:render:lighting` | `n:render`, `render:material-parameter` | - |
| `n:render:frame` | `n:render`, `render:frame-schema`, `render:render-graph`, `render:surface` | - |
| `n:render:scene` | `n:render`, `n:render:batch`, `render:light-binding`, `render:mesh-resource` | - |
| `n:render:animation` | `n:render`, `render:morph-target`, `render:skinning-buffer` | - |
| `n:render:effects` | `n:render`, `render:render-graph`, `render:terrain-geometry` | - |
| `n:render:bridge` | `n:render` | - |
| `n:render:capture` | `n:render` | - |
| `n:render:diagnostics` | `n:render` | - |
| `n:render:postprocess` | `n:render` | - |
| `n:render:provider` | `n:render` | - |
| `n:render:xr` | `n:render` | - |
| `n:render:visibility` | `n:render`, `render:camera-view`, `render:scene-instance` | - |
| `n:render:pipeline` | `n:render`, `render:pass-schema` | - |
| `n:render:batch` | `n:render` | - |
| `n:render:execution` | `n:render` | - |
| `n:render:execution:gpu` | `n:host:gpu`, `n:render:execution` | - |
| `n:runtime` | - | - |
| `n:runtime:realtime` | `n:runtime` | - |
| `n:runtime:data` | `n:runtime` | - |
| `n:runtime:transaction` | `n:runtime` | - |
| `n:runtime:persistence` | `n:runtime:data` | - |
| `n:runtime:sequence` | `n:runtime` | - |
| `n:runtime:startup` | `n:runtime` | `n:asset` |
| `n:runtime:sequence:schedule` | `n:runtime:sequence` | - |
| `n:runtime:data:observation` | `n:runtime:data` | - |
| `n:simulation` | `n:runtime:realtime` | - |
| `n:simulation:physics` | `n:simulation` | - |
| `n:simulation:physics:articulated` | `n:simulation:physics` | - |
| `n:simulation:motion` | `n:simulation` | - |
| `n:simulation:motion:articulated` | `n:simulation:motion` | - |
| `n:simulation:particles` | `n:simulation`, `n:spatial`, `spatial:vector-math` | - |
| `n:simulation:motion:locomotion` | `n:simulation:motion` | - |
| `n:simulation:motion:vehicle` | `n:simulation:motion` | - |
| `n:simulation:physics:world-contact` | `n:simulation:physics` | - |
| `n:simulation:recovery` | `n:simulation` | - |
| `n:simulation:recovery:soft-respawn` | `n:simulation` | - |
| `n:simulation:economy` | `n:simulation` | - |
| `n:simulation:economy:accounts` | `n:simulation`, `transaction:idempotency` | - |
| `n:simulation:economy:cargo` | `n:simulation` | - |
| `n:simulation:operations` | `n:simulation` | - |
| `n:simulation:operations:facility` | `n:simulation` | - |
| `n:simulation:operations:occupant-flow` | `n:simulation` | - |
| `n:simulation:operations:transport-route` | `n:simulation` | - |
| `n:simulation:hazard-field` | `n:simulation` | - |
| `n:simulation:pursuit-pressure` | `n:simulation` | - |
| `n:simulation:progression` | `n:simulation` | - |
| `n:simulation:progression:lifecycle` | `n:simulation` | - |
| `n:spatial` | - | - |
| `n:spatial:scale` | `n:spatial` | - |
| `n:spatial:noise` | `n:spatial` | - |
| `n:spatial:fractal` | `n:spatial` | - |
| `n:spatial:distance` | `n:spatial` | - |
| `n:spatial:distortion` | `n:spatial` | - |
| `n:spatial:field` | `n:spatial` | - |
| `n:spatial:sampling` | `n:spatial` | - |
| `n:spatial:layout` | `n:spatial` | - |
| `n:world` | `n:spatial` | - |
| `n:world:scene` | `n:world` | - |
| `n:world:weather` | `n:world` | - |
| `n:world:foundation` | `n:world` | - |
| `n:world:feature` | `n:world` | - |
| `n:world:feature:landform` | `n:world:feature` | - |
| `n:world:feature:hydrology` | `n:world:feature` | - |
| `n:world:feature:ecology` | `n:world:feature` | - |
| `n:world:feature:settlement` | `n:world:feature` | - |
| `n:world:feature:atmosphere` | `n:world:feature` | - |
| `n:world:navigation` | `n:world` | - |
| `n:world:navigation:navmesh` | `navigation:walkability-source` | - |
| `n:world:navigation:pathfinding` | `navigation:navmesh` | - |
| `n:world:navigation:route-field` | `n:world` | - |
| `n:world:navigation:landmark-guidance` | `n:world` | - |
| `n:world:generation` | `n:world` | - |
| `n:world:terrain` | `n:world` | - |
| `n:world:water-surface` | `n:world` | - |
| `n:xr` | - | - |
| `n:xr:rig` | - | - |
| `n:xr:hand-input-adapter` | - | - |
| `n:xr:webxr-hand-adapter-dsk` | - | - |
| `n:xr:openxr-hand-adapter-dsk` | - | - |
