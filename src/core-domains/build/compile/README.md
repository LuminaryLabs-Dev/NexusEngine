<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Compile · `n:build:compile`

Own deterministic Rust lowering, JavaScript fallback descriptors, runtime ABI, and native link plans.

[Build exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:build:compile compiler-driver-kit` from the checkout root. Look for `createCompilerDriverKit` and its public entry.

- Required tokens — `n:build`
- Optional tokens — None declared
- Contract evidence — [domain-tree.mjs](../tests/domain-tree.mjs), [full-build-loop.mjs](../tests/full-build-loop.mjs)

Public entry   `nexusengine/domains/build/compile`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`compiler-driver-kit`](kits/compiler-driver-kit/index.js) | `createCompilerDriverKit` from `nexusengine/domains/build/compile/compiler-driver` | `build:build-approval`, `build:isolated-stage`, `build:process-execution`, `build:toolchain-resolution` |
| [`rust-lowering-kit`](kits/rust-lowering-kit/index.js) | `createRustLoweringKit` from `nexusengine/domains/build/compile/rust-lowering` | `n:build:compile` |
| [`javascript-fallback-kit`](kits/javascript-fallback-kit/index.js) | `createJavascriptFallbackKit` from `nexusengine/domains/build/compile/javascript-fallback` | `n:build:compile` |
| [`runtime-abi-kit`](kits/runtime-abi-kit/index.js) | `createRuntimeAbiKit` from `nexusengine/domains/build/compile/runtime-abi` | `n:build:ir` |
| [`native-runtime-link-kit`](kits/native-runtime-link-kit/index.js) | `createNativeRuntimeLinkKit` from `nexusengine/domains/build/compile/native-runtime-link` | `n:build:compile` |
| [`web-module-linker-kit`](kits/web-module-linker-kit/index.js) | `createWebModuleLinkerKit` from `nexusengine/domains/build/compile/web-module-linker` | `build:process-execution`, `n:build:compile` |

If installation reports `build:build-approval` missing, check the provider in [`n:build:orchestration`](../orchestration/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — application runtime ownership, authored product behavior, project source mutation.
<!-- End generated domain guide. -->
