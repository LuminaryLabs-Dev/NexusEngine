<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# CPU Compute · `n:compute:host:execution:cpu`

Own processor-class compute execution and deterministic CPU fallback.

Parent   [`n:compute:host:execution`](../README.md)   ·   [Compute exercise](../../../README.md#try-it)   ·   [All domains](../../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:compute:host:execution:cpu` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:compute:host:execution`
- Optional tokens — None declared
- Contract evidence — [core-compute-domain-smoke.mjs](../../../../../../tests/core-domains/core-compute-domain-smoke.mjs), [core-gpu-shared-resource-smoke.mjs](../../../../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

This address has no same-name package export. Follow [`n:compute:host:execution`](../README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — Runtime main loop, generic Worker ownership, product logic.

| Domain | Responsibility |
| --- | --- |
| [`n:compute:host:execution:cpu:javascript`](javascript/README.md) | Own JavaScript and Worker execution of portable Compute graphs. |
| [`n:compute:host:execution:cpu:wasm`](wasm/README.md) | Own WebAssembly compute execution, memory, SIMD, and threading contracts. |
| [`n:compute:host:execution:cpu:native`](native/README.md) | Own native CPU extension contracts for threads, vector execution, and synchronization. |
<!-- End generated domain guide. -->
