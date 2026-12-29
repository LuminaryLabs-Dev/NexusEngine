# Object Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:object`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/object`

## Try it

Place a crate while keeping its source reusable at another location.

From the checkout root after [setup](../../../README.md#start-here), run the [example](../../../examples/guide/object-placement.mjs).

```bash
node examples/guide/object-placement.mjs
```

Register `guide-crate` with bounds, a pivot and a ground anchor. Give `n.objectPlacement.create` a separate placement ID and pass the registered object's ID as `objectId`.

**Expected result**   The placement refers back to `guide-crate` and the example prints `guide object placement example ok`. A second instance can reuse the same source ID.

**If it fails**   If the placement points at the wrong object, compare `objectId` with the registry result. If it sits too high, compare the ground anchor with the pivot.

Continue to [`n:spatial`](../spatial/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own renderer-neutral object identity, intrinsic geometry meaning, fidelity, vegetation identity, and placement.

## Owns

- ground anchor
- intrinsic bounds
- object descriptors
- object identity
- object registry
- pivot

## Does Not Own

- GPU resources
- agent decisions
- physics resolution
- renderer objects
- world generation

## Subdomains

| Path | Responsibility |
| --- | --- |
| [`n:object:shape`](shape/README.md) | Own source and derived geometric shapes, provider jobs, qualification, and fallback. |
| [`n:object:fidelity`](fidelity/README.md) | Own valid object forms, fidelity packages, readiness, and contextual adaptation. |
| [`n:object:vegetation`](vegetation/README.md) | Own rooted plant species, instances, lifecycle, and deterministic variation. |
| [`n:object:vegetation:tree`](vegetation/tree-domain/README.md) | Own deterministic tree structure, canopy, growth, and fidelity descriptors. |
| [`n:object:vegetation:foliage`](vegetation/foliage-domain/README.md) | Own deterministic foliage structure and descriptors. |
| [`n:object:vegetation:ecology`](vegetation/ecology-domain/README.md) | Own deterministic vegetation suitability scoring and species selection. |
| [`n:object:placement`](placement/README.md) | Own deterministic placement transforms, grounding, alignment, fit, and validation receipts. |

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `object-registry-kit` | `nexusengine/domains/object/registry` | Own object identity and renderer-neutral lifecycle records. |
| `object-shape-kit` | `nexusengine/domains/object/shape` | Derive and qualify renderer-neutral geometric shape candidates. |
| `object-fidelity-kit` | `nexusengine/domains/object/fidelity` | Package and select valid object fidelity forms. |
| `object-vegetation-kit` | `nexusengine/domains/object/vegetation` | Own deterministic plant species, instances, and lifecycle state. |
| `object-tree-kit` | `nexusengine/domains/object/vegetation/tree` | Produce deterministic tree structure, canopy, growth, and fidelity descriptors. |
| `object-foliage-kit` | `nexusengine/domains/object/vegetation/foliage` | Produce deterministic foliage structures and descriptors. |
| `object-vegetation-ecology-kit` | `nexusengine/domains/object/vegetation/ecology` | Score vegetation suitability and select species deterministically. |
| `object-placement-kit` | `nexusengine/domains/object/placement` | Create, validate, and replay deterministic object placement receipts. |
| `object-meshoptimizer-shape-provider-kit` | `nexusengine/domains/object/shape/meshoptimizer-provider` | Resolve object shape jobs through an explicitly registered meshoptimizer-compatible provider. |
| `object-shape-fidelity-adapter-kit` | `nexusengine/domains/object/adapters/shape-fidelity` | Translate qualified shape records into Object Fidelity form requests. |
| `object-vegetation-bridge-kit` | `nexusengine/domains/object/adapters/vegetation-object` | Project vegetation identities into canonical Object descriptors without owning either state. |

## Lifecycle

- Duplicate install: Return the installed Object API without duplicate state or systems.
- Snapshot: Serialize object descriptors and registry state.
- Reset: Restore the configured object registry baseline.

## Public entry points

- Required tokens — None declared
- Optional tokens — `n:asset`, `n:simulation:physics`
- Contract evidence — [object-domain-smoke.mjs](tests/object-domain-smoke.mjs), [core-object-kit-smoke.mjs](../../../tests/core-kits/core-object-kit-smoke.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`object-registry-kit`](kits/object-registry-kit/index.js) | `createObjectRegistryKit` from `nexusengine/domains/object/registry` | None declared |

For a Sequence, inspect `object.create` from `object-registry-kit`. Match its ports before binding a step.

- Inputs — `input (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.
