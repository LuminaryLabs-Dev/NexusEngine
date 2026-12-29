<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Compute Host Execution · `n:compute:host:execution`

Own execution-family classification and realization of portable compute work.

Parent   [`n:compute:host`](../README.md)   ·   [Compute exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:compute:host:execution` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:compute:host`
- Optional tokens — None declared
- Contract evidence — [core-compute-domain-smoke.mjs](../../../../../tests/core-domains/core-compute-domain-smoke.mjs), [core-gpu-shared-resource-smoke.mjs](../../../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

This address has no same-name package export. Follow [`n:compute:host`](../README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — gameplay meaning, graph meaning, render submission.

| Domain | Responsibility |
| --- | --- |
| [`n:compute:host:execution:gpu`](gpu/README.md) | Own GPU-class compute execution semantics over Host GPU resources. |
| [`n:compute:host:execution:cpu`](cpu/README.md) | Own processor-class compute execution and deterministic CPU fallback. |
<!-- End generated domain guide. -->
