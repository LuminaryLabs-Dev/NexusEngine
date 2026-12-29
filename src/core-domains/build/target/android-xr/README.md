<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Android XR Target · `n:build:target:android-xr`

Own Android ARM64 OpenXR host generation, Gradle packaging, and APK validation.

Parent   [`n:build:target`](../README.md)   ·   [Build exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:build:target:android-xr android-xr-target-kit` from the checkout root. Look for `createAndroidXrTargetKit` and its public entry.

- Required tokens — `n:build:target`
- Optional tokens — None declared
- Contract evidence — [prove-native-package.mjs](../../../../../scripts/prove-native-package.mjs), [openxr-package-source.mjs](../../tests/openxr-package-source.mjs)

Public entry   `nexusengine/domains/build/target/android-xr`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`android-xr-target-kit`](kits/android-xr-target-kit/index.js) | `createAndroidXrTargetKit` from `nexusengine/domains/build/target/android-xr/android-xr-target` | `build:openxr-input`, `build:openxr-render`, `n:build:compile`, `n:build:target:openxr`, `n:build:toolchain` |

If installation reports `build:openxr-input` missing, check the provider in [`n:build:target:openxr`](../openxr/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — application runtime ownership, authored product behavior, project source mutation.
<!-- End generated domain guide. -->
