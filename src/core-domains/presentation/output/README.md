<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Presentation Output · `n:presentation:output`

Own surface, safe-area, viewport, aspect, bar, and render-resolution policy.

[Presentation exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:presentation:output presentation-output-kit` from the checkout root. Look for `createPresentationOutputKit` and its public entry.

- Required tokens — `n:presentation`
- Optional tokens — None declared
- Contract evidence — [core-presentation-domain-smoke.mjs](../../../../tests/core-kits/core-presentation-domain-smoke.mjs)

Public entry   `nexusengine/domains/presentation/output`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`presentation-output-kit`](kits/output-kit/index.js) | `createPresentationOutputKit` from `nexusengine/domains/presentation/output` | `n:presentation` |

If installation reports `n:presentation` missing, check the provider in [`n:presentation`](../README.md) before changing the consumer.

For a Sequence, inspect `presentationOutput.getDescriptor` from `presentation-output-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — DOM layout, renderer allocation, window implementation.
<!-- End generated domain guide. -->
