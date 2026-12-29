# Diagnostics Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:diagnostics`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/diagnostics`

## Try it

Find out whether an interrupted collection task counted an extra item.

From the checkout root after [setup](../../../README.md#start-here), run the [example](../../../tests/sequence-node-runtime-smoke.mjs).

```bash
node tests/sequence-node-runtime-smoke.mjs
```

Watch the `collect` Sequence save after item one, cancel and restore. Submit `two`, `three` and `extra`. Compare `diagnostics.mark` with the single `GameFinished` event.

**Expected result**   `n.diagnostics.getState().lastMark.count` is 3. The event names `three` as the last item and the engine clock is still at frame 0.

**If it fails**   If the mark differs from the event, inspect the watch completion condition and the state bound to the mark. A duplicate notification can also come from an old subscription.

Continue to [`n:runtime:realtime`](../runtime/realtime/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own renderer-neutral telemetry, health, determinism, performance, replay, and debug evidence descriptors.

## Owns

- debug descriptors
- determinism evidence
- health state
- performance counters
- telemetry descriptors

## Does Not Own

- debug overlay rendering
- developer UI
- log transport
- platform profiling implementation

## Subdomains

None.

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `diagnostics-kit` | `nexusengine/domains/diagnostics/runtime` | Collect serializable telemetry, runtime health, determinism, and performance evidence. |
| `debug-descriptor-kit` | `nexusengine/domains/diagnostics/debug` | Record renderer-neutral rays, markers, scalars, and capture packets for diagnostics. |
| `debug-draw-descriptor-kit` | `nexusengine/domains/diagnostics/debug-draw` | Create stateless renderer-neutral debug draw descriptors. |

## Lifecycle

- Duplicate install: Return the installed Diagnostics API without duplicate state or systems.
- Snapshot: Serialize Diagnostics state and descriptors.
- Reset: Restore the configured Diagnostics baseline.

## Public entry points

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [core-domain-kits-smoke.mjs](../../../tests/core-domain-kits-smoke.mjs), [core-debug-kit-smoke.mjs](../../../tests/core-kits/core-debug-kit-smoke.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`diagnostics-kit`](kits/diagnostics-kit/index.js) | `createDiagnosticsKit` from `nexusengine/domains/diagnostics/runtime` | None declared |
| [`debug-descriptor-kit`](kits/debug-descriptor-kit/index.js) | `createDebugDescriptorKit` from `nexusengine/domains/diagnostics/debug` | None declared |
| [`debug-draw-descriptor-kit`](kits/debug-draw-kit.js) | `createDebugDrawDescriptorKit` from `nexusengine/domains/diagnostics/debug-draw` | None declared |

For a Sequence, inspect `diagnostics.getDescriptors` from `diagnostics-kit`. Match its ports before binding a step.

- Inputs — `type (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.
