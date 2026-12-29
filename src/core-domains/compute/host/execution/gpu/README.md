<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# GPU Compute · `n:compute:host:execution:gpu`

Own GPU-class compute execution semantics over Host GPU resources.

Parent   [`n:compute:host:execution`](../README.md)   ·   [Compute exercise](../../../README.md#try-it)   ·   [All domains](../../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:compute:host:execution:gpu` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:compute:host:execution`, `n:host:gpu`
- Optional tokens — None declared
- Contract evidence — [core-compute-domain-smoke.mjs](../../../../../../tests/core-domains/core-compute-domain-smoke.mjs), [core-gpu-shared-resource-smoke.mjs](../../../../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

This address has no same-name package export. Follow [`n:compute:host:execution`](../README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — gameplay authority, physical GPU lifetime, render passes, shared GPU device ownership.

| Domain | Responsibility |
| --- | --- |
| [`n:compute:host:execution:gpu:vulkan`](vulkan/README.md) | Own portable Vulkan compute contracts over a Host GPU environment without pretending a browser runtime exists. |
| [`n:compute:host:execution:gpu:opengl`](opengl/README.md) | Own portable OpenGL compute contracts over a Host GPU environment without pretending a browser runtime exists. |
<!-- End generated domain guide. -->
