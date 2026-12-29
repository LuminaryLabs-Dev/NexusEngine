<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Simulation Recovery · `n:simulation:recovery`

Own portable subject recovery records and deterministic recovery state.

[Simulation exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:recovery` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:simulation`
- Optional tokens — None declared
- Contract evidence — [restored-motion-behaviors.mjs](../tests/restored-motion-behaviors.mjs)

This address has no same-name package export. Follow [`n:simulation`](../README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — game checkpoint policy, teleport rendering, world contact.

| Domain | Responsibility |
| --- | --- |
| [`n:simulation:recovery:soft-respawn`](soft-respawn/README.md) | Own exact-once portable subject recovery records. |
<!-- End generated domain guide. -->
