<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Compute Dispatch · `n:compute:dispatch`

Own provider-neutral execution intent, workgroups, submissions, and receipts.

[Compute exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:compute:dispatch` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:compute`
- Optional tokens — None declared
- Contract evidence — [core-compute-domain-smoke.mjs](../../../../tests/core-domains/core-compute-domain-smoke.mjs), [core-gpu-shared-resource-smoke.mjs](../../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

This address has no same-name package export. Follow [`n:compute`](../README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — Runtime schedules, backend command buffers, gameplay ticks.

| Domain | Responsibility |
| --- | --- |
| [`n:compute:dispatch:workgroup`](README.md#domain-compute-dispatch-workgroup) | Own portable workgroup shape and count semantics. |

<a id="domain-compute-dispatch-workgroup"></a>

## Compute Workgroup · `n:compute:dispatch:workgroup`

Own portable workgroup shape and count semantics.

Parent   [`n:compute:dispatch`](README.md)   ·   [Compute exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:compute:dispatch:workgroup` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:compute:dispatch`
- Optional tokens — None declared
- Contract evidence — [core-compute-domain-smoke.mjs](../../../../tests/core-domains/core-compute-domain-smoke.mjs), [core-gpu-shared-resource-smoke.mjs](../../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

This address has no same-name package export. Follow [`n:compute:dispatch`](README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — backend dispatch, shader code, thread-pool sizing.
<!-- End generated domain guide. -->
