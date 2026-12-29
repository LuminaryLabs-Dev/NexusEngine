<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Simulation Operations · `n:simulation:operations`

Own portable facility, occupant, and transport operation primitives.

[Simulation exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:operations` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:simulation`
- Optional tokens — None declared
- Contract evidence — [restored-economy-operations.mjs](../tests/restored-economy-operations.mjs)

This address has no same-name package export. Follow [`n:simulation`](../README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — economy effects, game management rules, request effects.

| Domain | Responsibility |
| --- | --- |
| [`n:simulation:operations:facility`](facility/README.md) | Own deterministic facility capacity, condition, status, cycles, and operation receipts. |
| [`n:simulation:operations:occupant-flow`](occupant-flow/README.md) | Own deterministic occupant spawning, patience, service, and abandonment state. |
| [`n:simulation:operations:transport-route`](transport-route/README.md) | Own deterministic transport stops, carriers, capacity, travel, and arrival receipts. |
<!-- End generated domain guide. -->
