<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Agent · `n:authoring:agent`

Provide evidence-driven Authoring guidance to goal-bound Workers.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:agent authoring-agent-kit` from the checkout root. Look for `createAuthoringAgentKit` and its public entry.

- Required tokens — `n:authoring:project`
- Optional tokens — None declared
- Contract evidence — [core-authoring-agent.mjs](../../../../tests/core-domains/core-authoring-agent.mjs)

Public entry   `nexusengine/domains/authoring/agent`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-agent-kit`](index.js) | `createAuthoringAgentKit` from `nexusengine/domains/authoring/agent` | `n:authoring:project` |

If installation reports `n:authoring:project` missing, check the provider in [`n:authoring:project`](../project/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — agent execution loop, direct source mutation, host tools, inference transport, renderer implementation, worker assignment ownership.
<!-- End generated domain guide. -->
