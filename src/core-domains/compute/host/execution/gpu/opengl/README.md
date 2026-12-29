<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# OpenGL Compute · `n:compute:host:execution:gpu:opengl`

Own portable OpenGL compute contracts over a Host GPU environment without pretending a browser runtime exists.

Parent   [`n:compute:host:execution:gpu`](../README.md)   ·   [Compute exercise](../../../../README.md#try-it)   ·   [All domains](../../../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:compute:host:execution:gpu:opengl` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:compute:host:execution:gpu`, `n:host:gpu`
- Optional tokens — None declared
- Contract evidence — [core-compute-domain-smoke.mjs](../../../../../../../tests/core-domains/core-compute-domain-smoke.mjs), [core-gpu-shared-resource-smoke.mjs](../../../../../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

This address has no same-name package export. Follow [`n:compute:host:execution:gpu`](../README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — fake browser OpenGL compute, graphics drawing, raw GL handles, shared device ownership.
<!-- End generated domain guide. -->
