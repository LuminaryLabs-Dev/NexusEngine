# Policy Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:policy`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/policy`

## Try it

Keep the decision to allow a change separate from the operation that performs it.

From the checkout root after [setup](../../../README.md#start-here), run the [example](../composition/tests/composition-mcp-smoke.mjs).

```bash
node src/core-domains/composition/tests/composition-mcp-smoke.mjs
```

Follow the authorization boundary in the Composition MCP test. Submit the same prepared placement plan without authorization and then with the fixture's approval. In a host using `createPolicyKit`, the host can retrieve its configured rule with `n.policy.getPolicy(name)` and evaluate it for that decision.

**Expected result**   The first apply is refused even with a matching plan ID. The authorized fixture returns a receipt covering `n:object:placement`. This test supplies its own callback.

**If it fails**   Check who authorizes the exact plan. Installing the Policy Kit alone does not connect a rule to every tool. Keep the test's unconditional approval confined to the fixture.

Continue to [`n:mcp`](../mcp/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own product-neutral permission, guard, sandbox, and runtime safety decisions.

## Owns

- allowed actions
- blocked actions
- guards
- permissions
- sandbox rules

## Does Not Own

- application approval UI
- business policy
- identity provider
- platform sandbox implementation

## Subdomains

None.

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `policy-kit` | `nexusengine/domains/policy/guard` | Evaluate declarative runtime safety and permission rules. |

## Lifecycle

- Duplicate install: Return the installed Policy API without duplicate state or systems.
- Snapshot: Serialize Policy state and descriptors.
- Reset: Restore the configured Policy baseline.

## Public entry points

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [core-domain-kits-smoke.mjs](../../../tests/core-domain-kits-smoke.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`policy-kit`](kits/policy-kit/index.js) | `createPolicyKit` from `nexusengine/domains/policy/guard` | None declared |

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.
