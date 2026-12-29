<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Compute Model · `n:compute:model`

Own model descriptors, registry and capabilities.

[Compute exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:compute:model model-registry-kit` from the checkout root. Look for `createModelKit` and its public entry.

- Required tokens — `n:compute`
- Optional tokens — None declared
- Contract evidence — [core-mlnn-kit-smoke.mjs](../../../../tests/core-kits/core-mlnn-kit-smoke.mjs)

Public entry   `nexusengine/domains/compute/model`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`model-registry-kit`](kits/model-kit/index.js) | `createModelKit` from `nexusengine/domains/compute/model` | `n:compute` |

If installation reports `n:compute` missing, check the provider in [`n:compute`](../README.md) before changing the consumer.

For a Sequence, inspect `model.getModels` from `model-registry-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — inference execution, inference requests, inference results, network transport.
<!-- End generated domain guide. -->
