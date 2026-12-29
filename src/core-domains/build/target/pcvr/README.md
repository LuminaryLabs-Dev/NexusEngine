<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# PCVR Target · `n:build:target:pcvr`

Own Windows x64 OpenXR host generation, executable packaging, and validation.

Parent   [`n:build:target`](../README.md)   ·   [Build exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:build:target:pcvr pcvr-target-kit` from the checkout root. Look for `createPcvrTargetKit` and its public entry.

- Required tokens — `n:build:target`
- Optional tokens — None declared
- Contract evidence — [prove-native-package.mjs](../../../../../scripts/prove-native-package.mjs), [openxr-package-source.mjs](../../tests/openxr-package-source.mjs)

Public entry   `nexusengine/domains/build/target/pcvr`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`pcvr-target-kit`](kits/pcvr-target-kit/index.js) | `createPcvrTargetKit` from `nexusengine/domains/build/target/pcvr/pcvr-target` | `build:openxr-input`, `build:openxr-render`, `n:build:compile`, `n:build:target:openxr`, `n:build:toolchain` |

If installation reports `build:openxr-input` missing, check the provider in [`n:build:target:openxr`](../openxr/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — application runtime ownership, authored product behavior, project source mutation.
<!-- End generated domain guide. -->
