<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Simulation Economy · `n:simulation:economy`

Own portable economic account and cargo state primitives.

[Simulation exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:economy` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:simulation`
- Optional tokens — None declared
- Contract evidence — [restored-economy-operations.mjs](../tests/restored-economy-operations.mjs)

This address has no same-name package export. Follow [`n:simulation`](../README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — facility policy, game balance, payment processing.

| Domain | Responsibility |
| --- | --- |
| [`n:simulation:economy:accounts`](accounts/README.md) | Own finite account balances and economy transaction records. |
| [`n:simulation:economy:cargo`](cargo/README.md) | Own portable cargo inventory, carrying, condition, deposits, and quota state. |
<!-- End generated domain guide. -->
