<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Object Fidelity · `n:object:fidelity`

Own valid object forms, fidelity packages, readiness, and contextual adaptation.

[Object exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:object:fidelity object-fidelity-kit` from the checkout root. Look for `createObjectFidelityKit` and its public entry.

- Required tokens — `object:descriptor-contract`
- Optional tokens — None declared
- Contract evidence — [core-object-fidelity-domain-smoke.mjs](../../../../tests/core-domains/core-object-fidelity-domain-smoke.mjs)

Public entry   `nexusengine/domains/object/fidelity`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`object-fidelity-kit`](kits/object-fidelity-kit/index.js) | `createObjectFidelityKit` from `nexusengine/domains/object/fidelity` | `object:descriptor-contract` |
| [`object-shape-fidelity-adapter-kit`](../adapters/object-shape-fidelity-adapter-kit/index.js) | `createObjectShapeFidelityAdapterKit` from `nexusengine/domains/object/adapters/shape-fidelity` | `object:fidelity-forms`, `object:shape-qualified` |

If installation reports `object:descriptor-contract` missing, check the provider in [`n:object`](../README.md) before changing the consumer.

For a Sequence, inspect `objectFidelity.adapt` from `object-fidelity-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `input (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — asset transport, object identity, rendering, shape derivation.
<!-- End generated domain guide. -->
