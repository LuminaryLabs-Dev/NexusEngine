<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Toolchain · `n:build:toolchain`

Own immutable toolchain sources, discovery, approved provisioning, isolated stages, and process execution.

[Build exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:build:toolchain toolchain-registry-kit` from the checkout root. Look for `createToolchainRegistryKit` and its public entry.

- Required tokens — `n:build`
- Optional tokens — None declared
- Contract evidence — [domain-tree.mjs](../tests/domain-tree.mjs), [full-build-loop.mjs](../tests/full-build-loop.mjs)

Public entry   `nexusengine/domains/build/toolchain`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`toolchain-registry-kit`](kits/toolchain-registry-kit/index.js) | `createToolchainRegistryKit` from `nexusengine/domains/build/toolchain/toolchain-registry` | `n:build:toolchain` |
| [`toolchain-resolution-kit`](kits/toolchain-resolution-kit/index.js) | `createToolchainResolutionKit` from `nexusengine/domains/build/toolchain/toolchain-resolution` | `build:toolchain-discovery`, `build:toolchain-registry` |
| [`toolchain-source-kit`](kits/toolchain-source-kit/index.js) | `createToolchainSourceKit` from `nexusengine/domains/build/toolchain/toolchain-source` | `n:build` |
| [`toolchain-discovery-kit`](kits/toolchain-discovery-kit/index.js) | `createToolchainDiscoveryKit` from `nexusengine/domains/build/toolchain/toolchain-discovery` | `n:build:toolchain` |
| [`toolchain-provision-kit`](kits/toolchain-provision-kit/index.js) | `createToolchainProvisionKit` from `nexusengine/domains/build/toolchain/toolchain-provision` | `build:source-cache`, `n:build:toolchain` |
| [`isolated-stage-kit`](kits/isolated-stage-kit/index.js) | `createIsolatedStageKit` from `nexusengine/domains/build/toolchain/isolated-stage` | `n:build:toolchain` |
| [`process-execution-kit`](kits/process-execution-kit/index.js) | `createProcessExecutionKit` from `nexusengine/domains/build/toolchain/process-execution` | `n:build:toolchain` |

If installation reports `n:build:toolchain` missing, check the provider in [`n:build:toolchain`](README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — application runtime ownership, authored product behavior, project source mutation.
<!-- End generated domain guide. -->
