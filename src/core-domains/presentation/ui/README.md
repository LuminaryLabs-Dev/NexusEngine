<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Presentation UI · `n:presentation:ui`

Own renderer-neutral HUD, menu, prompt, notification, focus, selection, accessibility, and scale descriptors.

[Presentation exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:presentation:ui ui-descriptor-kit` from the checkout root. Look for `createUIKit` and its public entry.

- Required tokens — `n:presentation`
- Optional tokens — None declared
- Contract evidence — [core-domain-kits-smoke.mjs](../../../../tests/core-domain-kits-smoke.mjs)

Public entry   `nexusengine/domains/presentation/ui`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`ui-descriptor-kit`](kits/ui-kit/index.js) | `createUIKit` from `nexusengine/domains/presentation/ui` | `n:presentation` |
| [`ui-scale-kit`](kits/ui-scale-kit/index.js) | `createUIScaleKit` from `nexusengine/domains/presentation/ui/scale` | `n:presentation:output` |

If installation reports `n:presentation` missing, check the provider in [`n:presentation`](../README.md) before changing the consumer.

For a Sequence, inspect `ui.getDescriptors` from `ui-descriptor-kit`. Match its ports before binding a step.

- Inputs — `type (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — DOM implementation, authored layouts, native widget implementation.
<!-- End generated domain guide. -->
