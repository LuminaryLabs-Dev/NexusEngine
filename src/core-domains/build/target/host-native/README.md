# Native host target

`n:build:target:host-native` builds and executes local Rust or Rust/Node contract
proofs. It is build-time only. It does not produce Android, XR, Flatpak, or a
redistributable Node runtime package.

Use `nexusengine/domains/build/target/host-native` through the existing Build
domain and MCP provider. See [the host build guide](https://github.com/LuminaryLabs-Dev/NexusEngine/blob/main/docs/BUILD-NATIVE-HOST.md)
for contracts, toolchain preflight, profiles, recovery, and limitations.

<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
## Native Host · `n:build:target:host-native`

Own local native and embedded Node contract proof on the build host.

Parent   [`n:build:target`](../README.md)   ·   [Build exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:build:target:host-native host-native-target-kit` from the checkout root. Look for `createHostNativeTargetKit` and its public entry.

- Required tokens — `n:build:target`
- Optional tokens — None declared
- Contract evidence — [host-native.mjs](../../tests/host-native.mjs)

Public entry   `nexusengine/domains/build/target/host-native`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`host-native-target-kit`](kits/host-native-target-kit/index.js) | `createHostNativeTargetKit` from `nexusengine/domains/build/target/host-native/host-native-target` | `build:process-execution`, `build:runtime-abi`, `build:rust-lowering`, `build:toolchain-discovery`, `n:build:target` |

If installation reports `build:process-execution` missing, check the provider in [`n:build:toolchain`](../../toolchain/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — application runtime ownership, authored product behavior, project source mutation.
<!-- End generated domain guide. -->
