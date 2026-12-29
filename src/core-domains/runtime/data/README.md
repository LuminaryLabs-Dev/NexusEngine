<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Runtime Data · `n:runtime:data`

Own schemas, snapshots, selectors, migrations, deterministic random streams, and portable data envelopes.

[Runtime exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:runtime:data runtime-data-kit` from the checkout root. Look for `createDataKit` and its public entry.

- Required tokens — `n:runtime`
- Optional tokens — None declared
- Contract evidence — [core-domain-kits-smoke.mjs](../../../../tests/core-domain-kits-smoke.mjs), [core-data-kit-smoke.mjs](../../../../tests/core-kits/core-data-kit-smoke.mjs)

Public entry   `nexusengine/domains/runtime/data`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`runtime-data-kit`](kits/data-kit/index.js) | `createDataKit` from `nexusengine/domains/runtime/data` | `n:runtime` |

If installation reports `n:runtime` missing, check the provider in [`n:runtime`](../README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — game inventory meaning, network replication, storage transport.

| Domain | Responsibility |
| --- | --- |
| [`n:runtime:data:observation`](observation/README.md) | Own bounded portable committed observation history and provenance. |
<!-- End generated domain guide. -->
