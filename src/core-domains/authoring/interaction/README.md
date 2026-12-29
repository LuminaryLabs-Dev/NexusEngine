<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Interaction · `n:authoring:interaction`

Define interaction behavior and scenario acceptance using existing native Authoring operations.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:interaction authoring-interaction-kit` from the checkout root. Look for `createAuthoringInteractionKit` and its public entry.

- Required tokens — `n:authoring:project`
- Optional tokens — None declared
- Contract evidence — [core-authoring-creative-harnesses.mjs](../../../../tests/core-domains/core-authoring-creative-harnesses.mjs)

Public entry   `nexusengine/domains/authoring/interaction`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-interaction-kit`](index.js) | `createAuthoringInteractionKit` from `nexusengine/domains/authoring/interaction` | `n:authoring:project` |

If installation reports `n:authoring:project` missing, check the provider in [`n:authoring:project`](../project/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — agent lifecycle, direct source mutation, host tool execution, inference transport, renderer implementation.
<!-- End generated domain guide. -->
