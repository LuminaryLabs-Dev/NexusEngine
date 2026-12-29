<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Compute Resource · `n:compute:resource`

Own portable compute resource requirements, access intent, and receipts.

[Compute exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:compute:resource` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:compute`
- Optional tokens — None declared
- Contract evidence — [core-compute-domain-smoke.mjs](../../../../tests/core-domains/core-compute-domain-smoke.mjs), [core-gpu-shared-resource-smoke.mjs](../../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

This address has no same-name package export. Follow [`n:compute`](../README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — raw platform handles, render ownership, shared physical GPU identity, shared residency.

| Domain | Responsibility |
| --- | --- |
| [`n:compute:resource:buffer`](README.md#domain-compute-resource-buffer) | Own portable compute buffer size, usage, and access semantics. |
| [`n:compute:resource:image`](README.md#domain-compute-resource-image) | Own portable compute image format, view, and access semantics. |
| [`n:compute:resource:binding`](README.md#domain-compute-resource-binding) | Own portable compute binding slots, layouts, and sets. |

<a id="domain-compute-resource-buffer"></a>

## Compute Buffer · `n:compute:resource:buffer`

Own portable compute buffer size, usage, and access semantics.

Parent   [`n:compute:resource`](README.md)   ·   [Compute exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:compute:resource:buffer` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:compute:resource`
- Optional tokens — None declared
- Contract evidence — [core-compute-domain-smoke.mjs](../../../../tests/core-domains/core-compute-domain-smoke.mjs), [core-gpu-shared-resource-smoke.mjs](../../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

This address has no same-name package export. Follow [`n:compute:resource`](README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — GPUBuffer handles, physical lifetime, render vertex semantics.

<a id="domain-compute-resource-image"></a>

## Compute Image · `n:compute:resource:image`

Own portable compute image format, view, and access semantics.

Parent   [`n:compute:resource`](README.md)   ·   [Compute exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:compute:resource:image` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:compute:resource`
- Optional tokens — None declared
- Contract evidence — [core-compute-domain-smoke.mjs](../../../../tests/core-domains/core-compute-domain-smoke.mjs), [core-gpu-shared-resource-smoke.mjs](../../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

This address has no same-name package export. Follow [`n:compute:resource`](README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — physical lifetime, presentation textures, raw handles.

<a id="domain-compute-resource-binding"></a>

## Compute Binding · `n:compute:resource:binding`

Own portable compute binding slots, layouts, and sets.

Parent   [`n:compute:resource`](README.md)   ·   [Compute exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:compute:resource:binding` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:compute:resource`
- Optional tokens — None declared
- Contract evidence — [core-compute-domain-smoke.mjs](../../../../tests/core-domains/core-compute-domain-smoke.mjs), [core-gpu-shared-resource-smoke.mjs](../../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

This address has no same-name package export. Follow [`n:compute:resource`](README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — backend pools, render materials, shader authoring.
<!-- End generated domain guide. -->
