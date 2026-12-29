# Harness Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:harness`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/harness`

## Try it

Route a request for context to an available implementation and respect the caller's permission.

From the checkout root after [setup](../../../README.md#start-here), run the [example](../../../tests/core-kits/core-harness-routing-fallback-smoke.mjs).

```bash
node tests/core-kits/core-harness-routing-fallback-smoke.mjs
```

Follow `createDecisionRouter` as it resolves `memory.retrieve` to `memory.one` through `implements`. Keep the discovered capability fixed and compare the two authorization callbacks.

**Expected result**   The authorized route names `memory.one`. Denying the same request returns `UNAUTHORIZED` before any action runs.

**If it fails**   For an unavailable route, compare the requested ID with the advertised ID and `implements`. For a denied route, inspect the authorization decision.

Continue to [`n:policy`](../policy/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own reusable harness capability composition contracts.

## Owns

- harness capability composition

## Does Not Own

- agent continuation
- inference transport
- tool execution

## Subdomains

| Path | Responsibility |
| --- | --- |
| [`n:harness:routing`](routing/README.md) | Resolve model decisions to registered capabilities without executing them. |

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `decision-routing-kit` | `nexusengine/domains/harness/routing` | Validate and resolve capability route requests. |

## Lifecycle

- Duplicate install: Return the installed Harness API without duplicate state or systems.
- Snapshot: Serialize Harness state and descriptors.
- Reset: Restore the configured Harness baseline.

## Public entry points

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [core-agent-inference-routing-smoke.mjs](../../../tests/core-kits/core-agent-inference-routing-smoke.mjs)

This address groups responsibilities. It has no directly registered Kit.
