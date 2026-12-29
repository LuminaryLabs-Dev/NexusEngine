<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Geometry · `n:render:geometry`

Indexed triangle data, layout validation and deformation inputs.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:geometry mesh-resource-kit` from the checkout root. Look for `createMeshResourceKit` and its public entry.

- Required tokens — `n:render`, `render:buffer-layout`
- Optional tokens — None declared
- Contract evidence — [core-physics-render-contact-geometry.mjs](../../../../tests/core-domains/core-physics-render-contact-geometry.mjs)

Public entry   `nexusengine/domains/render/geometry`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`mesh-resource-kit`](kits/mesh-resource-kit/index.js) | `createMeshResourceKit` from `nexusengine/domains/render/geometry/mesh-resource` | None declared |
| [`vertex-layout-kit`](kits/vertex-layout-kit/index.js) | `createVertexLayoutKit` from `nexusengine/domains/render/geometry/vertex-layout` | None declared |
| [`index-layout-kit`](kits/index-layout-kit/index.js) | `createIndexLayoutKit` from `nexusengine/domains/render/geometry/index-layout` | None declared |
| [`submesh-kit`](kits/submesh-kit/index.js) | `createSubmeshKit` from `nexusengine/domains/render/geometry/submesh` | None declared |
| [`morph-target-kit`](kits/morph-target-kit/index.js) | `createMorphTargetKit` from `nexusengine/domains/render/geometry/morph-target` | None declared |
| [`skinning-buffer-kit`](kits/skinning-buffer-kit/index.js) | `createSkinningBufferKit` from `nexusengine/domains/render/geometry/skinning-buffer` | None declared |
| [`instance-geometry-kit`](kits/instance-geometry-kit/index.js) | `createInstanceGeometryKit` from `nexusengine/domains/render/geometry/instance-geometry` | None declared |
| [`terrain-geometry-kit`](kits/terrain-geometry-kit/index.js) | `createTerrainGeometryKit` from `nexusengine/domains/render/geometry/terrain-geometry` | None declared |
| [`geometry-validation-kit`](kits/geometry-validation-kit/index.js) | `createGeometryValidationKit` from `nexusengine/domains/render/geometry/geometry-validation` | None declared |

For a Sequence, inspect `renderMeshResource.create` from `mesh-resource-kit`. Match its ports before binding a step.

- Inputs — `input (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — GPU allocation and draw submission.
<!-- End generated domain guide. -->
