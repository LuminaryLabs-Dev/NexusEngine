# Camel Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:camel`
- Status: `experimental`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/camel`

## Try it

Check an experimental Camel workflow against the installed engine APIs before choosing a deployment host.

From the checkout root after [setup](../../../README.md#start-here), run the [example](tests/run-node-bridge.mjs).

```bash
node src/core-domains/camel/tests/run-node-bridge.mjs
```

Use Node 24 for the worker bridge. Follow `camel.execute` through the arithmetic case and then the delayed calls in `browser-suite.js`. The bridge loads the bundled WebAssembly artifact from disk.

**Expected result**   The arithmetic workflow returns 42. The delayed workflow returns 9 after three calls. This covers the Node bridge only. Browser and native runs require separate evidence.

**If it fails**   For a startup failure check the paired WebAssembly and integrity files. If a call is denied after startup, compare its API, path and operation with `allowCalls`.

Continue to [`n:runtime:data`](../runtime/data/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own bundled Camel execution and browser/native binding to the installed public Nexus API graph.

## Owns

- Camel execution receipts
- Camel invocations
- Camel runtime binding
- Camel source identity

## Does Not Own

- composition dependency planning
- game rules
- model weights
- other domain state

## Subdomains

None.

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `camel-runtime-kit` | `nexusengine/domains/camel/runtime` | Execute a pinned bundled Camel interpreter against shared Nexus instances. |

## Lifecycle

- Duplicate install: Return the installed Camel API without duplicate state or systems.
- Snapshot: Serialize Camel state and descriptors.
- Reset: Restore the configured Camel baseline.

## Public entry points

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [browser-evidence.json](validation/browser-evidence.json), [native-evidence.json](validation/native-evidence.json)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`camel-runtime-kit`](kits/runtime-kit/index.js) | `createCamelRuntimeKit` from `nexusengine/domains/camel/runtime` | None declared |

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.
