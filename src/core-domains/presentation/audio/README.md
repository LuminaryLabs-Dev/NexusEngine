<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Presentation Audio · `n:presentation:audio`

Own audio cue, music, ambience, mix, volume, and spatial audio descriptors.

[Presentation exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:presentation:audio audio-descriptor-kit` from the checkout root. Look for `createAudioKit` and its public entry.

- Required tokens — `n:presentation`
- Optional tokens — None declared
- Contract evidence — [core-domain-kits-smoke.mjs](../../../../tests/core-domain-kits-smoke.mjs)

Public entry   `nexusengine/domains/presentation/audio`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`audio-descriptor-kit`](kits/audio-kit/index.js) | `createAudioKit` from `nexusengine/domains/presentation/audio` | `n:presentation` |

If installation reports `n:presentation` missing, check the provider in [`n:presentation`](../README.md) before changing the consumer.

For a Sequence, inspect `audio.getDescriptors` from `audio-descriptor-kit`. Match its ports before binding a step.

- Inputs — `type (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — audio device access, audio playback, authored music.
<!-- End generated domain guide. -->
