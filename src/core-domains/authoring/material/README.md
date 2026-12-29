<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Material · `n:authoring:material`

Own material authoring contracts and operations.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:material authoring-material-service-kit` from the checkout root. Look for `createAuthoringMaterialServiceKit` and its public entry.

- Required tokens — `n:authoring:project`
- Optional tokens — None declared
- Contract evidence — [core-authoring-surfaces-rig.mjs](../../../../tests/core-domains/core-authoring-surfaces-rig.mjs)

Public entry   `nexusengine/domains/authoring/material`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-material-service-kit`](kits/authoring-material-service-kit/index.js) | `createAuthoringMaterialServiceKit` from `nexusengine/domains/authoring/material` | `n:authoring:project` |

If installation reports `n:authoring:project` missing, check the provider in [`n:authoring:project`](../project/README.md) before changing the consumer.

For a Sequence, inspect `material.describe` from `authoring-material-service-kit`. Match its ports before binding a step.

- Inputs — `parameters (object)`
- Optional inputs — None declared
- Outputs — `material (material)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — platform implementation, runtime playback.
<!-- End generated domain guide. -->
