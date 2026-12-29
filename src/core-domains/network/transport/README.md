<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Network Transport · `n:network:transport`

Own provider-neutral transport capabilities and portable message channels.

[Network exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:network:transport network-transport-contract-kit` from the checkout root. Look for `createNetworkTransportContractKit` and its public entry.

- Required tokens — `n:network`
- Optional tokens — None declared
- Contract evidence — [multiplayer-composition.mjs](../tests/multiplayer-composition.mjs), [multiplayer-contracts.mjs](../tests/multiplayer-contracts.mjs), [multiplayer-replay.mjs](../tests/multiplayer-replay.mjs)

Public entry   `nexusengine/domains/network/transport`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`network-transport-contract-kit`](kits/network-transport-contract-kit/index.js) | `createNetworkTransportContractKit` from `nexusengine/domains/network/transport` | `n:network` |

If installation reports `n:network` missing, check the provider in [`n:network`](../README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — signaling service, socket lifecycle implementation, vendor SDK objects.
<!-- End generated domain guide. -->
