<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Project · `n:authoring:project`

Own editable project contracts and operations.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:project authoring-project-document-kit` from the checkout root. Look for `createAuthoringProjectDocumentKit` and its public entry.

- Required tokens — `n:authoring`
- Optional tokens — None declared
- Contract evidence — [core-authoring-foundation.mjs](../../../../tests/core-domains/core-authoring-foundation.mjs)

Public entry   `nexusengine/domains/authoring/project`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-project-document-kit`](kits/authoring-project-document-kit/index.js) | `createAuthoringProjectDocumentKit` from `nexusengine/domains/authoring/project` | `n:authoring` |

If installation reports `n:authoring` missing, check the provider in [`n:authoring`](../README.md) before changing the consumer.

For a Sequence, inspect `authoring.animation.bake-constraints` from `authoring-project-document-kit`. Match its ports before binding a step.

- Inputs — `args (object)`
- Optional inputs — `requestId (string)`, `epoch (integer)`
- Outputs — `receipt (object)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — platform implementation, runtime playback.
<!-- End generated domain guide. -->
