# Lighting Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:lighting`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/lighting`

## Try it

Distinguish an unlit surface from one whose light is blocked by a shadow.

From the checkout root after [setup](../../../README.md#start-here), run the [example](../../../tests/core-domains/core-render-execution.mjs).

```bash
node tests/core-domains/core-render-execution.mjs
```

Create the `sun` descriptor with direction `[0,-1,0]`. Use the upward normal in the render fixture and compare the two shadow samples at receiver depth 0.6.

**Expected result**   The material's red channel is 0.8 in full light. The two visibility samples give 0 and 0.8. Reversing the normal removes the directional contribution.

**If it fails**   Check light direction, normal orientation and depth comparison independently. This calculation exercises binding math. Confirm the final pixels in the intended renderer.

Continue to [`n:render`](../render/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own portable light definitions, reflection policy, negotiation and observation records.

## Owns

- Own portable light definitions, reflection policy, negotiation and observation records.

## Does Not Own

- application presets
- provider handles
- renderer execution

## Subdomains

None.

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `lighting-descriptor-kit` | `nexusengine/domains/lighting/descriptions` | Own portable lighting descriptions. |
| `reflection-descriptor-kit` | `nexusengine/domains/lighting/reflection` | Describe renderer-neutral reflection probes, plans, and update policy. |

## Lifecycle

- Duplicate install: Return the installed Lighting API without duplicate state or systems.
- Snapshot: Serialize Lighting state and descriptors.
- Reset: Restore the configured Lighting baseline.

## Public entry points

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [core-graphics-domain-smoke.mjs](../../../tests/core-domains/core-graphics-domain-smoke.mjs), [core-graphics-kit-smoke.mjs](../../../tests/core-kits/core-graphics-kit-smoke.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`lighting-descriptor-kit`](kits/lighting-descriptor-kit/index.js) | `createLightingDescriptorKit` from `nexusengine/domains/lighting/descriptions` | None declared |
| [`reflection-descriptor-kit`](reflection/index.js) | `createReflectionKit` from `nexusengine/domains/lighting/reflection` | None declared |

For a Sequence, inspect `lighting.describe` from `lighting-descriptor-kit`. Match its ports before binding a step.

- Inputs — `light (object)`
- Optional inputs — None declared
- Outputs — `light (object)`

Inspect the [operation catalog](../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.
