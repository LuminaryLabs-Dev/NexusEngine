<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Android Target · `n:build:target:android`

Own offline Android application packaging and verified deployment.

Parent   [`n:build:target`](../README.md)   ·   [Build exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:build:target:android android-target-kit` from the checkout root. Look for `createAndroidTargetKit` and its public entry.

- Required tokens — `n:build:target`
- Optional tokens — None declared
- Contract evidence — [android-package.mjs](../../tests/android-package.mjs), [android-toolchain.mjs](../../tests/android-toolchain.mjs)

Public entry   `nexusengine/domains/build/target/android`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`android-target-kit`](kits/android-target-kit/index.js) | `createAndroidTargetKit` from `nexusengine/domains/build/target/android/android-target` | `build:execution-ir`, `build:ir-validation`, `build:kit-ir`, `build:process-execution`, `build:rust-lowering`, `build:toolchain-discovery`, `build:toolchain-provision`, `build:web-module-linker`, `n:build:target` |

If installation reports `build:execution-ir` missing, check the provider in [`n:build:ir`](../../ir/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — application runtime ownership, authored product behavior, project source mutation.
<!-- End generated domain guide. -->
