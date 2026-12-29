<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Inference Provider · `n:inference:provider`

Own provider identities, deployments, instance admission, selection and failover.

[Inference exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:inference:provider inference-provider-pool-kit` from the checkout root. Look for `createInferenceProviderPoolKit` and its public entry.

- Required tokens — `n:inference`
- Optional tokens — None declared
- Contract evidence — [core-agent-inference-routing-smoke.mjs](../../../../tests/core-kits/core-agent-inference-routing-smoke.mjs)

Public entry   `nexusengine/domains/inference/provider`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`inference-provider-pool-kit`](index.js) | `createInferenceProviderPoolKit` from `nexusengine/domains/inference/provider` | `n:inference` |

If installation reports `n:inference` missing, check the provider in [`n:inference`](../README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — HTTP transport, agent routing, worker scheduling.
<!-- End generated domain guide. -->
