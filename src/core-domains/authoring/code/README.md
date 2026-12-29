<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Code · `n:authoring:code`

Own editable code documents and revision-bound language intelligence contracts.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:code code-document-kit` from the checkout root. Look for `createCodeDocumentKit` and its public entry.

- Required tokens — `n:authoring:project`
- Optional tokens — None declared
- Contract evidence — [toolchain-code.mjs](../../../../tests/toolchain-code.mjs)

Public entry   `nexusengine/domains/authoring/code`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`code-document-kit`](kits/code-document-kit/index.js) | `createCodeDocumentKit` from `nexusengine/domains/authoring/code/code-document` | `n:authoring:project` |

If installation reports `n:authoring:project` missing, check the provider in [`n:authoring:project`](../project/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — compiler execution, filesystem ownership, language-server processes.

| Domain | Responsibility |
| --- | --- |
| [`n:authoring:code:intelligence`](README.md#domain-authoring-code-intelligence) | Own revision-bound language service requests. |

<a id="domain-authoring-code-intelligence"></a>

## Code Intelligence · `n:authoring:code:intelligence`

Own revision-bound language service requests.

Parent   [`n:authoring:code`](README.md)   ·   [Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:code:intelligence code-intelligence-kit` from the checkout root. Look for `createCodeIntelligenceKit` and its public entry.

- Required tokens — `authoring:code-document`
- Optional tokens — None declared
- Contract evidence — [toolchain-code.mjs](../../../../tests/toolchain-code.mjs)

This address has no same-name package export. Follow [`n:authoring:code`](README.md) or a listed Kit import.

| Kit | Public export | Requires |
| --- | --- | --- |
| [`code-intelligence-kit`](kits/code-intelligence-kit/index.js) | `createCodeIntelligenceKit` from `nexusengine/domains/authoring/code/code-intelligence` | `authoring:code-document` |

If installation reports `authoring:code-document` missing, check the provider in [`n:authoring:code`](README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — provider processes.
<!-- End generated domain guide. -->
