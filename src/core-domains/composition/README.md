# Composition Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:composition`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/composition`

## Try it

Find what a post needs before it can be placed in a scene.

From the checkout root after [setup](../../../README.md#start-here), run the [example](../../../examples/guide/composition-inspection.mjs).

```bash
node examples/guide/composition-inspection.mjs
```

Ask `n.composition.planning.validate` for `object-placement-kit` alone. Read the returned order before installing the selected Kits.

**Expected result**   The plan succeeds and lists `object-registry-kit` before `object-placement-kit`. The plan describes dependencies. Installation gives the engine a placement API.

**If it fails**   If `objectPlacement` is missing after a successful plan, inspect the actual engine's installed Kits. The placement Kit requires `object:descriptor-contract`.

Continue to [`n:object:placement`](../object/placement/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own deterministic Domain and Kit discovery, dependency planning, plan identity, and exactly-once apply receipts.

## Owns

- apply receipts
- capability graph
- composition plans
- domain catalog
- kit registry metadata

## Does Not Own

- application approval
- host mutation policy
- module installation
- transport lifecycle

## Subdomains

None.

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `composition-registry-kit` | `nexusengine/domains/composition/registry` | Maintain normalized composition metadata and produce deterministic plans and receipts. |

## Lifecycle

- Duplicate install: Return the installed composition API without duplicating state or systems.
- Snapshot: Serialize normalized registry metadata and receipts.
- Reset: Restore configured registry records and clear mutable plan/application state.

## Public entry points

- Required tokens — None declared
- Optional tokens — `n:mcp`
- Contract evidence — [composition-mcp-smoke.mjs](tests/composition-mcp-smoke.mjs), [core-domain-kits-smoke.mjs](../../../tests/core-domain-kits-smoke.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`composition-registry-kit`](kits/composition-registry-kit/index.js) | `createCompositionKit` from `nexusengine/domains/composition/registry` | None declared |

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.
