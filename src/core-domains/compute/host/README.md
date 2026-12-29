<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Compute Host · `n:compute:host`

Own compute executor compatibility, deterministic selection, and lifecycle.

[Compute exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:compute:host` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:compute`, `n:host`
- Optional tokens — None declared
- Contract evidence — [core-compute-domain-smoke.mjs](../../../../tests/core-domains/core-compute-domain-smoke.mjs), [core-gpu-shared-resource-smoke.mjs](../../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

This address has no same-name package export. Follow [`n:compute`](../README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — generic host ownership, renderer lifecycle, shared GPU device ownership, world scheduling.

| Domain | Responsibility |
| --- | --- |
| [`n:compute:host:capability`](README.md#domain-compute-host-capability) | Own compute-specific features, limits, requirements, and profiles. |
| [`n:compute:host:selection`](README.md#domain-compute-host-selection) | Own deterministic compatibility, preferences, and executor selection. |
| [`n:compute:host:lifecycle`](README.md#domain-compute-host-lifecycle) | Own acquisition, readiness, recovery, and release contracts for compute executors. |
| [`n:compute:host:execution`](execution/README.md) | Own execution-family classification and realization of portable compute work. |

<a id="domain-compute-host-capability"></a>

## Compute Host Capability · `n:compute:host:capability`

Own compute-specific features, limits, requirements, and profiles.

Parent   [`n:compute:host`](README.md)   ·   [Compute exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:compute:host:capability` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:compute:host`
- Optional tokens — None declared
- Contract evidence — [core-compute-domain-smoke.mjs](../../../../tests/core-domains/core-compute-domain-smoke.mjs), [core-gpu-shared-resource-smoke.mjs](../../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

This address has no same-name package export. Follow [`n:compute:host`](README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — global host detection, product presets, provider execution.

<a id="domain-compute-host-selection"></a>

## Compute Host Selection · `n:compute:host:selection`

Own deterministic compatibility, preferences, and executor selection.

Parent   [`n:compute:host`](README.md)   ·   [Compute exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:compute:host:selection` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:compute:host`
- Optional tokens — None declared
- Contract evidence — [core-compute-domain-smoke.mjs](../../../../tests/core-domains/core-compute-domain-smoke.mjs), [core-gpu-shared-resource-smoke.mjs](../../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

This address has no same-name package export. Follow [`n:compute:host`](README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — Runtime scheduling, gameplay policy, provider implementation.

<a id="domain-compute-host-lifecycle"></a>

## Compute Host Lifecycle · `n:compute:host:lifecycle`

Own acquisition, readiness, recovery, and release contracts for compute executors.

Parent   [`n:compute:host`](README.md)   ·   [Compute exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:compute:host:lifecycle` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:compute:host`
- Optional tokens — None declared
- Contract evidence — [core-compute-domain-smoke.mjs](../../../../tests/core-domains/core-compute-domain-smoke.mjs), [core-gpu-shared-resource-smoke.mjs](../../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

This address has no same-name package export. Follow [`n:compute:host`](README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — browser process lifecycle, raw device handles, render device ownership, shared GPU recovery.
<!-- End generated domain guide. -->
