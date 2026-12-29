<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Runtime Transaction · `n:runtime:transaction`

Own portable repeat-safe operation and transaction receipts.

[Runtime exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:runtime:transaction transaction-ledger-kit` from the checkout root. Look for `createTransactionLedgerKit` and its public entry.

- Required tokens — `n:runtime`
- Optional tokens — None declared
- Contract evidence — [core-transaction-ledger-smoke.mjs](../../../../tests/core-kits/core-transaction-ledger-smoke.mjs)

Public entry   `nexusengine/domains/runtime/transaction`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`transaction-ledger-kit`](kits/transaction-ledger-kit/index.js) | `createTransactionLedgerKit` from `nexusengine/domains/runtime/transaction` | `n:runtime` |

If installation reports `n:runtime` missing, check the provider in [`n:runtime`](../README.md) before changing the consumer.

For a Sequence, inspect `transaction.get` from `transaction-ledger-kit`. Match its ports before binding a step.

- Inputs — `ledgerId (data)`, `operationId (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — economy policy, network transport, payment processing.
<!-- End generated domain guide. -->
