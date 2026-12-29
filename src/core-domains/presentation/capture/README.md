<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Presentation Capture · `n:presentation:capture`

Own observation requests, view sets, framing, capture jobs, progress, and result contracts.

[Presentation exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:presentation:capture capture-contract-kit` from the checkout root. Look for `createCaptureKit` and its public entry.

- Required tokens — `n:presentation`
- Optional tokens — None declared
- Contract evidence — [core-capture-domain-smoke.mjs](../../../../tests/core-domains/core-capture-domain-smoke.mjs), [core-capture-shape-visual-smoke.mjs](../../../../tests/core-domains/core-capture-shape-visual-smoke.mjs)

Public entry   `nexusengine/domains/presentation/capture`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`capture-contract-kit`](kits/capture-kit/index.js) | `createCaptureKit` from `nexusengine/domains/presentation/capture` | `n:presentation` |

If installation reports `n:presentation` missing, check the provider in [`n:presentation`](../README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — authored shot lists, filesystem output, renderer capture implementation.
<!-- End generated domain guide. -->
