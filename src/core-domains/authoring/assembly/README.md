<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Assembly · `n:authoring:assembly`

Own assembly authoring contracts and operations.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:assembly authoring-assembly-service-kit` from the checkout root. Look for `createAuthoringAssemblyServiceKit` and its public entry.

- Required tokens — `n:authoring:animation`, `n:authoring:material`, `n:authoring:mesh`, `n:authoring:project`, `n:authoring:rig`, `n:authoring:skin`
- Optional tokens — None declared
- Contract evidence — [core-authoring-integration.mjs](../../../../tests/core-domains/core-authoring-integration.mjs)

Public entry   `nexusengine/domains/authoring/assembly`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-assembly-service-kit`](kits/authoring-assembly-service-kit/index.js) | `createAuthoringAssemblyServiceKit` from `nexusengine/domains/authoring/assembly` | `n:authoring:animation`, `n:authoring:material`, `n:authoring:mesh`, `n:authoring:project`, `n:authoring:rig`, `n:authoring:skin` |

If installation reports `n:authoring:animation` missing, check the provider in [`n:authoring:animation`](../animation/README.md) before changing the consumer.

For a Sequence, inspect `scene.compose` from `authoring-assembly-service-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `geometry (object)`, `particles (object)`, `nodes (array)`, `instances (array)`, `meshes (object)`, `materials (object)`, `effects (array)`, `lights (array)`, `components (object)`, `cameras (array)`, `animations (object)`
- Outputs — `scene (object)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — platform implementation, runtime playback.
<!-- End generated domain guide. -->
