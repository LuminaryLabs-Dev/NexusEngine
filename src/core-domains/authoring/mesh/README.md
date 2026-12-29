<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Mesh · `n:authoring:mesh`

Own editable mesh contracts and operations.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:mesh authoring-mesh-document-kit` from the checkout root. Look for `createAuthoringMeshDocumentKit` and its public entry.

- Required tokens — `n:authoring:project`
- Optional tokens — None declared
- Contract evidence — [core-authoring-geometry.mjs](../../../../tests/core-domains/core-authoring-geometry.mjs)

Public entry   `nexusengine/domains/authoring/mesh`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-mesh-document-kit`](kits/authoring-mesh-document-kit/index.js) | `createAuthoringMeshDocumentKit` from `nexusengine/domains/authoring/mesh` | `n:authoring:project` |

If installation reports `n:authoring:project` missing, check the provider in [`n:authoring:project`](../project/README.md) before changing the consumer.

For a Sequence, inspect `geometry.fracture` from `authoring-mesh-document-kit`. Match its ports before binding a step.

- Inputs — `region (object)`, `strength (number)`, `seed (integer)`
- Optional inputs — `source (object)`, `fragments (integer)`, `separation (number)`, `toughness (number)`
- Outputs — `mesh (object)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — platform implementation, runtime playback.
<!-- End generated domain guide. -->
