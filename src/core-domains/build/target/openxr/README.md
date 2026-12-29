<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# OpenXR Target · `n:build:target:openxr`

Own shared native OpenXR session, input, frame, view, swapchain, and submission contracts.

Parent   [`n:build:target`](../README.md)   ·   [Build exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:build:target:openxr openxr-runtime-kit` from the checkout root. Look for `createOpenXrRuntimeKit` and its public entry.

- Required tokens — `n:build:target`
- Optional tokens — None declared
- Contract evidence — [prove-native-package.mjs](../../../../../scripts/prove-native-package.mjs), [openxr-package-source.mjs](../../tests/openxr-package-source.mjs)

Public entry   `nexusengine/domains/build/target/openxr`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`openxr-runtime-kit`](kits/openxr-runtime-kit/index.js) | `createOpenXrRuntimeKit` from `nexusengine/domains/build/target/openxr/openxr-runtime` | `n:build:target` |
| [`openxr-input-kit`](kits/openxr-input-kit/index.js) | `createOpenXrInputKit` from `nexusengine/domains/build/target/openxr/openxr-input` | `n:build:target:openxr` |
| [`openxr-render-kit`](kits/openxr-render-kit/index.js) | `createOpenXrRenderKit` from `nexusengine/domains/build/target/openxr/openxr-render` | `n:build:target:openxr` |

If installation reports `n:build:target` missing, check the provider in [`n:build:target`](../README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — application runtime ownership, authored product behavior, project source mutation.
<!-- End generated domain guide. -->
