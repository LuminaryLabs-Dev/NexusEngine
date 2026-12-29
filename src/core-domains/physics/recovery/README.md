<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics Recovery · `n:physics:recovery`

Isolate invalid frames and apply approved recovery with stable identity.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:recovery contact-recovery-kit` from the checkout root. Look for `createContactRecoveryKit` and its public entry.

- Required tokens — `n:physics`
- Optional tokens — None declared
- Contract evidence — [core-physics-qualification-public.mjs](../../../../tests/core-domains/core-physics-qualification-public.mjs)

Public entry   `nexusengine/domains/physics/recovery`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`contact-recovery-kit`](kits/contact-recovery-kit/index.js) | `createContactRecoveryKit` from `nexusengine/domains/physics/recovery/contact-recovery` | None declared |
| [`invalid-state-detection-kit`](kits/invalid-state-detection-kit/index.js) | `createInvalidStateDetectionKit` from `nexusengine/domains/physics/recovery/invalid-state-detection` | None declared |
| [`kill-boundary-kit`](kits/kill-boundary-kit/index.js) | `createKillBoundaryKit` from `nexusengine/domains/physics/recovery/kill-boundary` | None declared |
| [`physics-failure-receipt-kit`](kits/physics-failure-receipt-kit/index.js) | `createPhysicsFailureReceiptKit` from `nexusengine/domains/physics/recovery/physics-failure-receipt` | None declared |
| [`soft-respawn-contract-kit`](kits/soft-respawn-contract-kit/index.js) | `createSoftRespawnContractKit` from `nexusengine/domains/physics/recovery/soft-respawn-contract` | None declared |

For a Sequence, inspect `physicsContactRecovery.recoverContacts` from `contact-recovery-kit`. Match its ports before binding a step.

- Inputs — `previous (data)`, `current (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — external backend ownership, gameplay policy.
<!-- End generated domain guide. -->
