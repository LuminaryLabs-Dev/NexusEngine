# Interaction Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:interaction`
- Status: `stable-candidate`
- Registry SHA-256: `e91a2c026a3fa09c63328a9a3e4b629284aecf648616335164ddada61b9b286a`
- Public entry: `nexusengine/domains/interaction`

## Try it

Choose a nearby target while leaving completed or lost targets alone.

From the checkout root after [setup](../../../README.md#start-here), run the [example](tests/restored-interaction-behaviors.mjs).

```bash
node src/core-domains/interaction/tests/restored-interaction-behaviors.mjs
```

Ask `n.assistanceTargets.nearest` from the origin with `a` and `b` equally far away. Compare the result with a command to complete the already lost target.

**Expected result**   The tie selects `a`. Completing `lost` fails as a terminal action. The fixture also checks that inspecting nearby affordances leaves their snapshot unchanged.

**If it fails**   If an apparently close target cannot be used, inspect its terminal state and the query coordinates before widening the interaction range.

Continue to [`n:interaction:assistance-target`](assistance-target/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own targets, affordances, activation progress, semantic requirements, prompts, and completion results.

## Owns

- activation state
- affordances
- interaction results
- interaction targets

## Does Not Own

- UI rendering
- device polling
- game dialogue
- physics hit testing

## Subdomains

| Path | Responsibility |
| --- | --- |
| [`n:interaction:input`](input/README.md) | Own semantic input actions, axes, contexts, bindings, dead zones, and adapter contracts. |
| [`n:interaction:assistance-target`](assistance-target/README.md) | Own assistance target urgency, attachment, completion, loss, and deterministic selection. |
| [`n:interaction:environmental-affordance`](environmental-affordance/README.md) | Own portable affordance proximity and activation state. |
| [`n:interaction:request`](request/README.md) | Own portable request queue and fulfillment boundaries. |
| [`n:interaction:request:queue`](request/queue/README.md) | Own queued request patience, fulfillment, expiry, and effect descriptors. |
| [`n:interaction:request:fulfillment`](request/fulfillment/README.md) | Own spatial request destination, deadline, completion, expiry, and reward state. |
| [`n:interaction:transfer-zone`](transfer-zone/README.md) | Own portable transfer-zone acceptance, dwell, capacity, occupancy, and completion state. |

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `interaction-kit` | `nexusengine/domains/interaction/runtime` | Manage interaction targets, affordances, activation, and results. |
| `input-contract-kit` | `nexusengine/domains/interaction/input` | Register action sets and normalize semantic input actions, axes, contexts, and bindings. |
| `assistance-target-kit` | `nexusengine/domains/interaction/assistance-target` | Own assistance target urgency, attachment, terminal completion, loss, and deterministic selection. |
| `environmental-affordance-kit` | `nexusengine/domains/interaction/environmental-affordance` | Own read-only affordance proximity queries and exact-once activation progress. |
| `request-queue-kit` | `nexusengine/domains/interaction/request/queue` | Own deterministic queued requests, patience, fulfillment, expiry, and portable effect descriptors. |
| `request-fulfillment-kit` | `nexusengine/domains/interaction/request/fulfillment` | Own spatial request destinations, deadlines, completion, expiry, and reward totals. |
| `transfer-zone-kit` | `nexusengine/domains/interaction/transfer-zone` | Own accepted types, dwell, capacity, occupancy, and exact-once transfer completions. |
| `occupant-request-adapter-kit` | `nexusengine/domains/interaction/adapters/occupant-request` | Translate Occupant Flow need records into exact-once Request Queue entries. |
| `transport-request-adapter-kit` | `nexusengine/domains/interaction/adapters/transport-request` | Translate Transport Route arrivals into exact-once Request Queue fulfillment commands. |
| `request-economy-adapter-kit` | `nexusengine/domains/interaction/adapters/request-economy` | Translate fulfilled or expired Request Queue outcomes into exact-once Economy transactions. |

## Lifecycle

- Duplicate install: Return the installed Interaction API without duplicate state or systems.
- Snapshot: Serialize Interaction state and descriptors.
- Reset: Restore the configured Interaction baseline.

## Public entry points

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [core-interaction-kit-smoke.mjs](../../../tests/core-kits/core-interaction-kit-smoke.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`interaction-kit`](kits/interaction-kit/index.js) | `createInteractionKit` from `nexusengine/domains/interaction/runtime` | None declared |

For a Sequence, inspect `interaction.resolveCommands` from `interaction-kit`. Match its ports before binding a step.

- Inputs — `commands (array)`, `bindings (object)`
- Optional inputs — None declared
- Outputs — `value (array)`

Inspect the [operation catalog](../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.
