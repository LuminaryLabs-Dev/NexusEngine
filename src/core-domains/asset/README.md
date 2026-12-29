# Asset Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:asset`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/asset`

## Try it

Let two scene elements request one shared asset while it is still loading.

From the checkout root after [setup](../../../README.md#start-here), run the [example](../../../tests/core-kits/core-assets-deduplication-smoke.mjs).

```bash
node tests/core-kits/core-assets-deduplication-smoke.mjs
```

Register the fixture provider and the JSON asset `same`. Start both `n.asset.request` calls together and follow the provider's `loads` counter.

**Expected result**   Both requests return the same asset ID. The provider runs once.

**If it fails**   If the count reaches two, compare the asset IDs, the registry instances and when each request began. Sequential reads exercise a different cache case.

Continue to [`n:world:scene`](../world/scene/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own asset identity, manifests, bundles, content-addressed jobs, readiness, and provider contracts.

## Owns

- asset bundles
- asset dependency graphs
- asset descriptors
- asset manifests
- content-addressed receipts

## Does Not Own

- browser cache implementation
- filesystem access
- network fetching
- renderer resource creation

## Subdomains

None.

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `asset-registry-kit` | `nexusengine/domains/asset/registry` | Resolve asset manifests and bundles through content-addressed provider jobs. |

## Lifecycle

- Duplicate install: Return the installed Asset API without duplicate state or systems.
- Snapshot: Serialize Asset state and descriptors.
- Reset: Restore the configured Asset baseline.

## Public entry points

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [core-assets-async-smoke.mjs](../../../tests/core-kits/core-assets-async-smoke.mjs), [core-assets-cache-smoke.mjs](../../../tests/core-kits/core-assets-cache-smoke.mjs), [core-assets-deduplication-smoke.mjs](../../../tests/core-kits/core-assets-deduplication-smoke.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`asset-registry-kit`](kits/asset-kit/index.js) | `createAssetRegistryKit` from `nexusengine/domains/asset/registry` | None declared |

For a Sequence, inspect `asset.getAsset` from `asset-registry-kit`. Match its ports before binding a step.

- Inputs — `id (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.
