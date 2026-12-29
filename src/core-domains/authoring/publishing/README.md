<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Publishing · `n:authoring:publishing`

Own publishing authoring contracts and operations.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:publishing authoring-publishing-service-kit` from the checkout root. Look for `createAuthoringPublishingServiceKit` and its public entry.

- Required tokens — `n:authoring:assembly`, `n:authoring:project`
- Optional tokens — None declared
- Contract evidence — [core-authoring-integration.mjs](../../../../tests/core-domains/core-authoring-integration.mjs)

Public entry   `nexusengine/domains/authoring/publishing`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-publishing-service-kit`](kits/authoring-publishing-service-kit/index.js) | `createAuthoringPublishingServiceKit` from `nexusengine/domains/authoring/publishing` | `n:authoring:assembly`, `n:authoring:project` |

If installation reports `n:authoring:assembly` missing, check the provider in [`n:authoring:assembly`](../assembly/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — platform implementation, runtime playback.

| Domain | Responsibility |
| --- | --- |
| [`n:authoring:publishing:export`](export/README.md) | Own canonical publishing export operations, default providers, diagnostics and source-safe lifecycle. |
<!-- End generated domain guide. -->
