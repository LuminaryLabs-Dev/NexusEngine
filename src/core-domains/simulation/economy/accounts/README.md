<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Economy Accounts · `n:simulation:economy:accounts`

Own finite account balances and economy transaction records.

Parent   [`n:simulation:economy`](../README.md)   ·   [Simulation exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:economy:accounts economy-account-kit` from the checkout root. Look for `createEconomyAccountKit` and its public entry.

- Required tokens — `n:simulation`, `transaction:idempotency`
- Optional tokens — None declared
- Contract evidence — [restored-economy-operations.mjs](../../tests/restored-economy-operations.mjs)

Public entry   `nexusengine/domains/simulation/economy/accounts`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`economy-account-kit`](kits/economy-account-kit/index.js) | `createEconomyAccountKit` from `nexusengine/domains/simulation/economy/accounts` | `n:simulation`, `transaction:idempotency` |

If installation reports `n:simulation` missing, check the provider in [`n:simulation`](../../README.md) before changing the consumer.

For a Sequence, inspect `economy.canAfford` from `economy-account-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `account (data)`, `amount (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — facility output, payment processing, request rewards.
<!-- End generated domain guide. -->
