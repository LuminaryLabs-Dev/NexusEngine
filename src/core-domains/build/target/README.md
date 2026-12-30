<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Target · `n:build:target`

Own target registration and target-specific build providers.

[Build exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:build:target target-registry-kit` from the checkout root. Look for `createTargetRegistryKit` and its public entry.

- Required tokens — `n:build`
- Optional tokens — None declared
- Contract evidence — [domain-tree.mjs](../tests/domain-tree.mjs), [full-build-loop.mjs](../tests/full-build-loop.mjs)

Public entry   `nexusengine/domains/build/target`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`target-registry-kit`](kits/target-registry-kit/index.js) | `createTargetRegistryKit` from `nexusengine/domains/build/target/target-registry` | `n:build` |

If installation reports `n:build` missing, check the provider in [`n:build:source`](../source/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — application runtime ownership, authored product behavior, project source mutation.

| Domain | Responsibility |
| --- | --- |
| [`n:build:target:web-live`](web-live/README.md) | Own verified live ESM loading and content-hash browser caching. |
| [`n:build:target:web-static`](web-static/README.md) | Own self-contained static Web artifact materialization. |
| [`n:build:target:openxr`](openxr/README.md) | Own shared native OpenXR session, input, frame, view, swapchain, and submission contracts. |
| [`n:build:target:android`](android/README.md) | Own offline Android application packaging and verified deployment. |
| [`n:build:target:android-xr`](android-xr/README.md) | Own Android ARM64 OpenXR host generation, Gradle packaging, and APK validation. |
| [`n:build:target:pcvr`](pcvr/README.md) | Own Windows x64 OpenXR host generation, executable packaging, and validation. |
| [`n:build:target:host-native`](host-native/README.md) | Own local native and embedded Node contract proof on the build host. |
<!-- End generated domain guide. -->
