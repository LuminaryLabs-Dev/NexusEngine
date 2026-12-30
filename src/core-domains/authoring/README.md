# Authoring Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:authoring`
- Status: `stable-candidate`
- Registry SHA-256: `282a6b2fc87185a80b7a0ef95ded85a69525336867d999dd8badf9a8f8f3921d`
- Public entry: `nexusengine/domains/authoring`

## Try it

Preserve authored shading when an editable mesh leaves a project and returns.

From the checkout root after [setup](../../../README.md#start-here), run the [example](../../../tests/core-domains/core-authoring-roundtrip.mjs).

```bash
node tests/core-domains/core-authoring-roundtrip.mjs
```

In the first FBX case, prepare the building assembly, export it and import the bytes and resources into a new engine. Compare the corner normals from the two prepared meshes.

**Expected result**   The normal arrays have equal lengths. Each component differs by less than `1e-6` and the importer reports no `IMPORTED_NORMALS_REEVALUATED` warning.

**If it fails**   Check the imported assembly ID, corner order and import warnings before adjusting a material. A changed normal can alter shading even with identical vertex positions.

Continue to [`n:authoring:publishing:export`](publishing/export/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own canonical headless creation, import, editing, validation, persistence and publishing with default format implementations.

## Owns

- editable source contracts
- source mutation protocols

## Does Not Own

- Editor-owned source semantics
- renderers
- runtime playback
- unmediated platform handles in portable source

## Subdomains

| Path | Responsibility |
| --- | --- |
| [`n:authoring:code`](code/README.md) | Own editable code documents and revision-bound language intelligence contracts. |
| [`n:authoring:code:intelligence`](code/README.md#domain-authoring-code-intelligence) | Own revision-bound language service requests. |
| [`n:authoring:design`](design/README.md) | Define layout, intent and reusable scene structures using existing native Authoring operations. |
| [`n:authoring:art`](art/README.md) | Select modeling approaches and review editable visual assets using existing native Authoring operations. |
| [`n:authoring:interaction`](interaction/README.md) | Define interaction behavior and scenario acceptance using existing native Authoring operations. |
| [`n:authoring:craft`](craft/README.md) | Coordinate discipline quality and targeted revision directions using existing native Authoring operations. |
| [`n:authoring:agent`](agent/README.md) | Provide evidence-driven Authoring guidance to goal-bound Workers. |
| [`n:authoring:create`](create/README.md) | Own canonical create operations, default providers, diagnostics and source-safe lifecycle. |
| [`n:authoring:importing`](importing/README.md) | Own canonical importing operations, default providers, diagnostics and source-safe lifecycle. |
| [`n:authoring:persistence`](persistence/README.md) | Own canonical persistence operations, default providers, diagnostics and source-safe lifecycle. |
| [`n:authoring:publishing:export`](publishing/export/README.md) | Own canonical publishing export operations, default providers, diagnostics and source-safe lifecycle. |
| [`n:authoring:validation`](validation/README.md) | Own canonical validation operations, default providers, diagnostics and source-safe lifecycle. |
| [`n:authoring:modifier`](modifier/README.md) | Own modifier authoring contracts and operations. |
| [`n:authoring:publishing`](publishing/README.md) | Own publishing authoring contracts and operations. |
| [`n:authoring:sequence`](sequence/README.md) | Own sequence authoring contracts and operations. |
| [`n:authoring:domain-composition`](domain-composition/README.md) | Own domain-composition authoring contracts and operations. |
| [`n:authoring:assembly`](assembly/README.md) | Own assembly authoring contracts and operations. |
| [`n:authoring:animation`](animation/README.md) | Own animation authoring contracts and operations. |
| [`n:authoring:skin`](skin/README.md) | Own skin authoring contracts and operations. |
| [`n:authoring:rig`](rig/README.md) | Own rig authoring contracts and operations. |
| [`n:authoring:paint`](paint/README.md) | Own paint authoring contracts and operations. |
| [`n:authoring:material`](material/README.md) | Own material authoring contracts and operations. |
| [`n:authoring:uv`](uv/README.md) | Own uv authoring contracts and operations. |
| [`n:authoring:curve`](curve/README.md) | Own curve authoring contracts and operations. |
| [`n:authoring:sculpt`](sculpt/README.md) | Own sculpt authoring contracts and operations. |
| [`n:authoring:brush`](brush/README.md) | Own brush authoring contracts and operations. |
| [`n:authoring:workspace`](workspace/README.md) | Own workspace authoring contracts and operations. |
| [`n:authoring:project`](project/README.md) | Own editable project contracts and operations. |
| [`n:authoring:mesh`](mesh/README.md) | Own editable mesh contracts and operations. |
| [`n:authoring:editing`](editing/README.md) | Own editable editing contracts and operations. |

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `code-document-kit` | `nexusengine/domains/authoring/code/code-document` | Own revisioned source-code document operations. |
| `code-intelligence-kit` | `nexusengine/domains/authoring/code/code-intelligence` | Own revision-bound language intelligence requests and proposed edits. |
| `authoring-design-kit` | `nexusengine/domains/authoring/design` | Define layout, intent and reusable scene structures. |
| `authoring-art-kit` | `nexusengine/domains/authoring/art` | Select modeling approaches and review editable visual assets. |
| `authoring-interaction-kit` | `nexusengine/domains/authoring/interaction` | Define interaction behavior and scenario acceptance. |
| `authoring-craft-kit` | `nexusengine/domains/authoring/craft` | Coordinate discipline quality and targeted revision directions. |
| `authoring-agent-kit` | `nexusengine/domains/authoring/agent` | Provide evidence-driven methods and review contracts to Authoring Workers. |
| `authoring-create-service-kit` | `nexusengine/domains/authoring/create/create-service` | Route creation requests to existing typed Project operations without owning duplicate content. |
| `authoring-import-registry-kit` | `nexusengine/domains/authoring/importing/import-registry` | Own trusted canonical importer discovery and provider selection. |
| `authoring-import-validation-kit` | `nexusengine/domains/authoring/importing/import-validation` | Validate a complete staged canonical import against the existing Project writer. |
| `authoring-import-commit-kit` | `nexusengine/domains/authoring/importing/import-commit` | Commit validated imported documents atomically through Project with source guards. |
| `authoring-import-service-kit` | `nexusengine/domains/authoring/importing/import-service` | Decode external bytes into editable documents and orchestrate staged import. |
| `authoring-project-package-kit` | `nexusengine/domains/authoring/persistence/project-package` | Encode and verify content-addressed Project snapshots, historical documents and image tiles. |
| `authoring-storage-provider-registry-kit` | `nexusengine/domains/authoring/persistence/storage-provider-registry` | Own canonical memory, filesystem and IndexedDB storage provider registration. |
| `authoring-save-kit` | `nexusengine/domains/authoring/persistence/save` | Persist a captured Project package with generation conflict protection. |
| `authoring-load-kit` | `nexusengine/domains/authoring/persistence/load` | Verify a stored package before atomically restoring the sole Project source authority. |
| `authoring-persistence-service-kit` | `nexusengine/domains/authoring/persistence/persistence-service` | Expose provider-neutral save and load without an Editor dependency. |
| `authoring-export-registry-kit` | `nexusengine/domains/authoring/publishing/export/export-registry` | Own canonical GLB, FBX and USDZ exporter selection and availability. |
| `authoring-export-capability-kit` | `nexusengine/domains/authoring/publishing/export/export-capability` | Inspect the exact delivery packet against a declared format profile. |
| `authoring-export-validation-kit` | `nexusengine/domains/authoring/publishing/export/export-validation` | Parse encoded artifacts and report native validation separately from external proof. |
| `authoring-export-receipt-kit` | `nexusengine/domains/authoring/publishing/export/export-receipt` | Own bounded idempotent export operation receipts; never serialize executable providers. |
| `authoring-export-service-kit` | `nexusengine/domains/authoring/publishing/export/export-service` | Orchestrate encode, native validation, source-guarded publication and export receipts. |
| `authoring-document-validation-kit` | `nexusengine/domains/authoring/validation/document-validation` | Validate an existing document through canonical Project schemas and reference invariants. |
| `authoring-project-validation-kit` | `nexusengine/domains/authoring/validation/project-validation` | Expose read-only validation of the complete current Project. |
| `authoring-delivery-validation-kit` | `nexusengine/domains/authoring/validation/delivery-validation` | Expose read-only publishing preparation diagnostics. |
| `authoring-format-validation-kit` | `nexusengine/domains/authoring/validation/format-validation` | Expose export compatibility and artifact validation through canonical providers. |
| `authoring-validation-report-kit` | `nexusengine/domains/authoring/validation/validation-report` | Provide the public Authoring validation facade and normalized reports. |
| `authoring-modifier-service-kit` | `nexusengine/domains/authoring/modifier` | Own modifier source operations. |
| `authoring-publishing-service-kit` | `nexusengine/domains/authoring/publishing` | Own publishing source operations. |
| `authoring-sequence-service-kit` | `nexusengine/domains/authoring/sequence` | Own sequence source operations. |
| `authoring-domain-composition-service-kit` | `nexusengine/domains/authoring/domain-composition` | Own domain-composition source operations. |
| `authoring-assembly-service-kit` | `nexusengine/domains/authoring/assembly` | Own assembly source operations, modular placement and footprint clearance. |
| `authoring-animation-service-kit` | `nexusengine/domains/authoring/animation` | Own animation source operations. |
| `authoring-skin-service-kit` | `nexusengine/domains/authoring/skin` | Own skin source operations. |
| `authoring-rig-service-kit` | `nexusengine/domains/authoring/rig` | Own rig source operations. |
| `authoring-paint-service-kit` | `nexusengine/domains/authoring/paint` | Own paint source operations. |
| `authoring-material-service-kit` | `nexusengine/domains/authoring/material` | Own material source operations. |
| `authoring-uv-service-kit` | `nexusengine/domains/authoring/uv` | Own uv source operations. |
| `authoring-curve-service-kit` | `nexusengine/domains/authoring/curve` | Own curve source operations. |
| `authoring-sculpt-service-kit` | `nexusengine/domains/authoring/sculpt` | Own sculpt source operations. |
| `authoring-brush-service-kit` | `nexusengine/domains/authoring/brush` | Own brush source operations. |
| `authoring-workspace-service-kit` | `nexusengine/domains/authoring/workspace` | Own workspace source operations. |
| `authoring-domain-contract-kit` | `nexusengine/domains/authoring/contract` | Own contract Authoring contracts and operations. |
| `authoring-project-document-kit` | `nexusengine/domains/authoring/project` | Own project Authoring contracts and operations. |
| `authoring-mesh-document-kit` | `nexusengine/domains/authoring/mesh` | Own mesh Authoring contracts and operations. |
| `authoring-editing-session-kit` | `nexusengine/domains/authoring/editing` | Own editing Authoring contracts and operations. |

## Lifecycle

- Duplicate install: Return the installed Authoring API without duplicate state or systems.
- Snapshot: Serialize Authoring state and descriptors.
- Reset: Restore the configured Authoring baseline.

## Indexed package access

See [indexed and chunked packages](../../../docs/AUTHORING-PACKAGES.md) for the existing Persistence Kits’ v1/v2 readers, explicit chunked saves, host compatibility and remaining lazy-store limitations.

## Public entry points

- Required tokens — `n:runtime`
- Optional tokens — None declared
- Contract evidence — [core-authoring-foundation.mjs](../../../tests/core-domains/core-authoring-foundation.mjs), [core-authoring-geometry.mjs](../../../tests/core-domains/core-authoring-geometry.mjs), [core-authoring-integration.mjs](../../../tests/core-domains/core-authoring-integration.mjs), [core-authoring-modeling.mjs](../../../tests/core-domains/core-authoring-modeling.mjs), [core-authoring-public.mjs](../../../tests/core-domains/core-authoring-public.mjs), [core-authoring-surfaces-rig.mjs](../../../tests/core-domains/core-authoring-surfaces-rig.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-domain-contract-kit`](kits/authoring-domain-contract-kit/index.js) | `createAuthoringDomainContractKit` from `nexusengine/domains/authoring/contract` | `n:runtime` |

If installation reports `n:runtime` missing, check the provider in [`n:runtime`](../runtime/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.
