<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics Contact · `n:physics:contact`

Contact witnesses, manifold orientation and deterministic contact or sensor transitions.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:contact contact-pair-kit` from the checkout root. Look for `createContactPairKit` and its public entry.

- Required tokens — `n:physics`, `physics:collision-detection-result`
- Optional tokens — None declared
- Contract evidence — [core-physics-foundations-integration.mjs](../../../../tests/core-domains/core-physics-foundations-integration.mjs), [core-physics-render-contact-geometry.mjs](../../../../tests/core-domains/core-physics-render-contact-geometry.mjs)

Public entry   `nexusengine/domains/physics/contact`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`contact-pair-kit`](kits/contact-pair-kit/index.js) | `createContactPairKit` from `nexusengine/domains/physics/contact/contact-pair` | None declared |
| [`contact-point-kit`](kits/contact-point-kit/index.js) | `createContactPointKit` from `nexusengine/domains/physics/contact/contact-point` | None declared |
| [`contact-normal-kit`](kits/contact-normal-kit/index.js) | `createContactNormalKit` from `nexusengine/domains/physics/contact/contact-normal` | None declared |
| [`contact-manifold-kit`](kits/contact-manifold-kit/index.js) | `createContactManifoldKit` from `nexusengine/domains/physics/contact/contact-manifold` | None declared |
| [`contact-persistence-kit`](kits/contact-persistence-kit/index.js) | `createContactPersistenceKit` from `nexusengine/domains/physics/contact/contact-persistence` | None declared |
| [`contact-impulse-kit`](kits/contact-impulse-kit/index.js) | `createContactImpulseKit` from `nexusengine/domains/physics/contact/contact-impulse` | None declared |
| [`contact-enter-kit`](kits/contact-enter-kit/index.js) | `createContactEnterKit` from `nexusengine/domains/physics/contact/contact-enter` | None declared |
| [`contact-stay-kit`](kits/contact-stay-kit/index.js) | `createContactStayKit` from `nexusengine/domains/physics/contact/contact-stay` | None declared |
| [`contact-exit-kit`](kits/contact-exit-kit/index.js) | `createContactExitKit` from `nexusengine/domains/physics/contact/contact-exit` | None declared |
| [`sensor-enter-kit`](kits/sensor-enter-kit/index.js) | `createSensorEnterKit` from `nexusengine/domains/physics/contact/sensor-enter` | None declared |
| [`sensor-stay-kit`](kits/sensor-stay-kit/index.js) | `createSensorStayKit` from `nexusengine/domains/physics/contact/sensor-stay` | None declared |
| [`sensor-exit-kit`](kits/sensor-exit-kit/index.js) | `createSensorExitKit` from `nexusengine/domains/physics/contact/sensor-exit` | None declared |

For a Sequence, inspect `physicsContactPair.normalize` from `contact-pair-kit`. Match its ports before binding a step.

- Inputs — `pair (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — solver integration and persistent provider state.
<!-- End generated domain guide. -->
