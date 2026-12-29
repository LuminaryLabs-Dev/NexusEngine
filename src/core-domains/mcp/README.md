# Model Context Protocol Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:mcp`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/mcp`

## Try it

Expose a tool with a typed argument and a separate authorization check.

From the checkout root after [setup](../../../README.md#start-here), run the [example](tests/mcp-contract-negative.mjs).

```bash
node src/core-domains/mcp/tests/mcp-contract-negative.mjs
```

Follow `defineMcpProvider` through a missing handler and a duplicate name. For the protected `write-state` fixture compare a missing authorization callback, a string argument and an authorized numeric argument.

**Expected result**   The invalid providers fail registration. The protected call rejects missing authorization and invalid input separately. The successful call returns `structuredContent.value` equal to 2.

**If it fails**   Check that MCP and the intended provider are installed on the calling engine. Then inspect permission, input schema and output schema in that order.

Continue to [`n:composition`](../composition/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own opt-in transport-neutral MCP contracts, provider registration, authorization, and protocol dispatch.

## Owns

- MCP provider contracts
- MCP registry state
- authorization gates
- prompt dispatch
- resource dispatch
- tool dispatch

## Does Not Own

- agent planning
- application tools
- automatic protocol exposure
- transport process lifecycle

## Subdomains

None.

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `mcp-registry-kit` | `nexusengine/domains/mcp/registry` | Register and dispatch schema-valid MCP providers through an explicit authorization boundary. |

## Lifecycle

- Duplicate install: Return the existing registry API when the manifest identity matches.
- Snapshot: Serialize provider metadata and authorization state without executable handlers.
- Reset: Restore the configured provider registry and authorization state.

## Public entry points

- Required tokens — None declared
- Optional tokens — `n:composition`
- Contract evidence — [mcp-contract-negative.mjs](tests/mcp-contract-negative.mjs), [mcp-registry-smoke.mjs](tests/mcp-registry-smoke.mjs), [node-stdio-smoke.mjs](tests/node-stdio-smoke.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`mcp-registry-kit`](kits/mcp-registry-kit/index.js) | `createMcpRegistryKit` from `nexusengine/domains/mcp/registry` | None declared |

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.
