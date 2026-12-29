<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Runtime Persistence · `n:runtime:persistence`

Own save/load targets, save slots, recovery records, and adapter contracts.

[Runtime exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:runtime:persistence persistence-contract-kit` from the checkout root. Look for `createPersistenceKit` and its public entry.

- Required tokens — `n:runtime:data`
- Optional tokens — None declared
- Contract evidence — [core-domain-kits-smoke.mjs](../../../../tests/core-domain-kits-smoke.mjs)

Public entry   `nexusengine/domains/runtime/persistence`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`persistence-contract-kit`](kits/persistence-kit/index.js) | `createPersistenceKit` from `nexusengine/domains/runtime/persistence` | `n:runtime:data` |

If installation reports `n:runtime:data` missing, check the provider in [`n:runtime:data`](../data/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — browser storage implementation, cloud storage implementation, filesystem implementation.
<!-- End generated domain guide. -->
