# Factory Domain

This file is generated from the Domain manifest. Do not edit it directly.

- Path: `n:factory`
- Status: `stable-candidate`
- Registry SHA-256: `36a6501adfb5b4c9639f3066254fe91e2769d3be62dab33f0af5a7c686a57028`
- Public entry: `nexusengine/domains/factory`

## Responsibility

Resolve production sequences, collect typed outputs and verify replay receipts.

## Owns

- Producer contracts and production receipts

## Does Not Own

- Execution clocks
- Generator implementations
- Viewer controls

## Subdomains

None.

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `factory-kit` | `nexusengine/domains/factory/producer` | Resolve production sequences, collect typed outputs and verify replay receipts. |

## Lifecycle

- Duplicate install: Return the installed Factory API without duplicate state or systems.
- Snapshot: Serialize Factory state and descriptors.
- Reset: Restore the configured Factory baseline.
