<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Interaction Request · `n:interaction:request`

Own portable request queue and fulfillment boundaries.

[Interaction exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:interaction:request` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:interaction`
- Optional tokens — None declared
- Contract evidence — [restored-interaction-behaviors.mjs](../tests/restored-interaction-behaviors.mjs)

This address has no same-name package export. Follow [`n:interaction`](../README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — economy effects, occupant effects, transport effects.

| Domain | Responsibility |
| --- | --- |
| [`n:interaction:request:queue`](queue/README.md) | Own queued request patience, fulfillment, expiry, and effect descriptors. |
| [`n:interaction:request:fulfillment`](fulfillment/README.md) | Own spatial request destination, deadline, completion, expiry, and reward state. |
<!-- End generated domain guide. -->
