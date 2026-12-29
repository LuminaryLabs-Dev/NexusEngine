# Presentation Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:presentation`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/presentation`

## Try it

Keep a widescreen scene legible inside a square output without stretching it.

From the checkout root after [setup](../../../README.md#start-here), run the [example](../../../tests/core-kits/core-presentation-domain-smoke.mjs).

```bash
node tests/core-kits/core-presentation-domain-smoke.mjs
```

Set the reference aspect to 16:9, use `contain` and cap the pixel ratio at 2. Follow `n.presentationOutput.setSurface` for a 1000 × 1000 CSS surface reporting a ratio of 3.

**Expected result**   The viewport measures 1000 × 562.5 CSS pixels with space above and below. The render pixel ratio is 2.

**If it fails**   Compare the CSS surface, the visible viewport and the render dimensions separately. Use the resolved viewport when positioning controls.

Continue to [`n:spatial:layout`](../spatial/layout/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own renderer-neutral presentation descriptors and output policy contracts.

## Owns

- output policy contracts
- presentation capability registry
- presentation descriptors

## Does Not Own

- DOM implementation
- audio playback
- authored visual presets
- renderer implementation

## Subdomains

| Path | Responsibility |
| --- | --- |
| [`n:presentation:output`](output/README.md) | Own surface, safe-area, viewport, aspect, bar, and render-resolution policy. |
| [`n:presentation:animation`](animation/README.md) | Own animation, pose, blend, rig, and timeline descriptors. |
| [`n:presentation:audio`](audio/README.md) | Own audio cue, music, ambience, mix, volume, and spatial audio descriptors. |
| [`n:presentation:ui`](ui/README.md) | Own renderer-neutral HUD, menu, prompt, notification, focus, selection, accessibility, and scale descriptors. |
| [`n:presentation:speech`](speech/README.md) | Own provider-neutral speech requests, voices, utterance lifecycle, and synthesis result contracts. |
| [`n:presentation:capture`](capture/README.md) | Own observation requests, view sets, framing, capture jobs, progress, and result contracts. |
| [`n:presentation:sky`](sky/README.md) | Own generic sky, atmosphere, cloud, horizon, and celestial descriptors. |

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `presentation-registry-kit` | `nexusengine/domains/presentation/registry` | Register renderer-neutral presentation capabilities and descriptors. |
| `presentation-output-kit` | `nexusengine/domains/presentation/output` | Calculate renderer-neutral surfaces, safe areas, viewports, aspect policy, and render resolution. |
| `animation-descriptor-kit` | `nexusengine/domains/presentation/animation` | Manage animation clips, poses, blends, transitions, and timeline descriptors. |
| `rig-transform-kit` | `nexusengine/domains/presentation/animation/rig` | Create neutral joint, limb, and rig transform descriptors. |
| `audio-descriptor-kit` | `nexusengine/domains/presentation/audio` | Manage renderer-neutral audio cues, mix groups, volume policy, and spatial audio descriptors. |
| `ui-descriptor-kit` | `nexusengine/domains/presentation/ui` | Manage renderer-neutral UI, focus, selection, prompt, notification, and accessibility descriptors. |
| `ui-scale-kit` | `nexusengine/domains/presentation/ui/scale` | Calculate deterministic reference-resolution and UI scale policy. |
| `speech-contract-kit` | `nexusengine/domains/presentation/speech` | Manage provider-neutral speech requests, voices, utterance lifecycle, and synthesis results. |
| `capture-contract-kit` | `nexusengine/domains/presentation/capture` | Manage observation requests, view sets, framing, capture jobs, progress, and result contracts. |
| `sky-descriptor-kit` | `nexusengine/domains/presentation/sky` | Create generic sky, horizon, atmosphere, cloud, and celestial descriptors. |

## Lifecycle

- Duplicate install: Return the installed Presentation API without duplicate state or systems.
- Snapshot: Serialize Presentation state and descriptors.
- Reset: Restore the configured Presentation baseline.

## Public entry points

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [core-presentation-domain-smoke.mjs](../../../tests/core-kits/core-presentation-domain-smoke.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`presentation-registry-kit`](kits/presentation-kit/index.js) | `createPresentationKit` from `nexusengine/domains/presentation/registry` | None declared |

For a Sequence, inspect `presentation.getGraph` from `presentation-registry-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.
