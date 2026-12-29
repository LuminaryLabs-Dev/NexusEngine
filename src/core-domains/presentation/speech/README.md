<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Presentation Speech · `n:presentation:speech`

Own provider-neutral speech requests, voices, utterance lifecycle, and synthesis result contracts.

[Presentation exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:presentation:speech speech-contract-kit` from the checkout root. Look for `createSpeechKit` and its public entry.

- Required tokens — `n:presentation`
- Optional tokens — None declared
- Contract evidence — [core-speech-domain-smoke.mjs](../../../../tests/core-domains/core-speech-domain-smoke.mjs)

Public entry   `nexusengine/domains/presentation/speech`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`speech-contract-kit`](kits/speech-kit/index.js) | `createSpeechKit` from `nexusengine/domains/presentation/speech` | `n:presentation` |

If installation reports `n:presentation` missing, check the provider in [`n:presentation`](../README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — audio playback, model runtime, network fetch, subtitle UI.
<!-- End generated domain guide. -->
