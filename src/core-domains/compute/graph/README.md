<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Compute Graph · `n:compute:graph`

Own portable compute topology, dependencies, and deterministic plans.

[Compute exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:compute:graph` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:compute`
- Optional tokens — None declared
- Contract evidence — [core-compute-domain-smoke.mjs](../../../../tests/core-domains/core-compute-domain-smoke.mjs), [core-gpu-shared-resource-smoke.mjs](../../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

Public entry   `nexusengine/domains/compute/graph`

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — backend commands, gameplay scheduling, render passes.

| Domain | Responsibility |
| --- | --- |
| [`n:compute:graph:node`](README.md#domain-compute-graph-node) | Own portable node identity, ports, operations, and requirements. |
| [`n:compute:graph:dependency`](README.md#domain-compute-graph-dependency) | Own data, control, and barrier dependencies. |
| [`n:compute:graph:plan`](README.md#domain-compute-graph-plan) | Own deterministic validation, ordering, partitioning, and batching. |

<a id="domain-compute-graph-node"></a>

## Compute Graph Node · `n:compute:graph:node`

Own portable node identity, ports, operations, and requirements.

Parent   [`n:compute:graph`](README.md)   ·   [Compute exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:compute:graph:node` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:compute:graph`
- Optional tokens — None declared
- Contract evidence — [core-compute-domain-smoke.mjs](../../../../tests/core-domains/core-compute-domain-smoke.mjs), [core-gpu-shared-resource-smoke.mjs](../../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

This address has no same-name package export. Follow [`n:compute:graph`](README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — physical resources, product meaning, provider execution.

<a id="domain-compute-graph-dependency"></a>

## Compute Graph Dependency · `n:compute:graph:dependency`

Own data, control, and barrier dependencies.

Parent   [`n:compute:graph`](README.md)   ·   [Compute exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:compute:graph:dependency` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:compute:graph`
- Optional tokens — None declared
- Contract evidence — [core-compute-domain-smoke.mjs](../../../../tests/core-domains/core-compute-domain-smoke.mjs), [core-gpu-shared-resource-smoke.mjs](../../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

This address has no same-name package export. Follow [`n:compute:graph`](README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — Runtime scheduling, backend handles, node execution.

<a id="domain-compute-graph-plan"></a>

## Compute Graph Plan · `n:compute:graph:plan`

Own deterministic validation, ordering, partitioning, and batching.

Parent   [`n:compute:graph`](README.md)   ·   [Compute exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:compute:graph:plan` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:compute:graph`
- Optional tokens — None declared
- Contract evidence — [core-compute-domain-smoke.mjs](../../../../tests/core-domains/core-compute-domain-smoke.mjs), [core-gpu-shared-resource-smoke.mjs](../../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

This address has no same-name package export. Follow [`n:compute:graph`](README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — GPU submission, provider selection, render batching.
<!-- End generated domain guide. -->
