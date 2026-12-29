# NexusEngine Documentation

This page is the active documentation router.

## Learn NexusEngine

1. [NexusEngine Guide](NexusEngine-Guide.md): canonical combined book.
2. [NexusEngine Guide PDF](NexusEngine-Guide.pdf): generated reading copy.
3. [Current Architecture](CURRENT-ARCHITECTURE.md): live package and ownership shape.
4. [Kit Ownership](KIT-OWNERSHIP.md): Core admission and repository boundary.
5. [Build Domain](guide/building/README.md): project-immutable multi-target builds.
6. [Operations](OPERATIONS.md): validation, packaging, and release evidence.
7. [Contributing](../CONTRIBUTING.md): change and evidence workflow.
8. [Security](../SECURITY.md): trust boundaries and reporting limits.
9. [Visual Identity](VISUAL-IDENTITY.md): reusable repository assets.

The modular source for the guide is `guide/book.json` plus
`guide/chapters/*.md`. Generated guide files are not edited directly.

- [Local validation](LOCAL-VALIDATION.md): candidate local command hierarchy and hosted-validation migration.

## Contracts

- [Domain Addressability](DOMAIN-ADDRESSABILITY.md)
- [Kit Metadata Contract](KIT-METADATA-CONTRACT.md)
- [Generated Core API Reference](generated/API-REFERENCE.md)
- [Generated Domain Catalog](generated/CORE-CATALOG.json)
- [Generated Build API](generated/BUILD-API.md)
- [Generated Build Targets](generated/BUILD-TARGETS.md)
- [Experiment Workflow](how-to-experiment.md)
- [Visual Target Review](visual-target-review.md)
- [Authoring Harnesses](authoring-harnesses.md): Design, Art, Interaction, Craft and Agent Loop steps.

## Migration

- [Migrating to 0.0.8](guide/chapters/11-migration.md)
- [0.0.8 release scope](../RELEASE_0.0.8.md)

### Historical migration references

- [0.0.5 Render Contract Foundation](migrations/0.0.5-render-contracts.md)
- [0.0.5 Render Lifecycle](migrations/0.0.5-render-lifecycle.md)
- [0.0.5 Render Device](migrations/0.0.5-render-device.md)
- [0.0.5 Render Resource](migrations/0.0.5-render-resource.md)
- [0.0.5 Render Buffer](migrations/0.0.5-render-buffer.md)
- [0.0.5 Render Texture](migrations/0.0.5-render-texture.md)
- [0.0.5 Render Shader](migrations/0.0.5-render-shader.md)
- [0.0.5 Render Material](migrations/0.0.5-render-material.md)
- [0.0.5 Physics Integration](migrations/0.0.5-physics-integration.md)
- [0.0.5 Physics Execution](migrations/0.0.5-physics-execution.md)
- [0.0.5 Physics Determinism](migrations/0.0.5-physics-determinism.md)
- [0.0.5 Physics Recovery](migrations/0.0.5-physics-recovery.md)
- [0.0.5 Physics Articulation](migrations/0.0.5-physics-articulation.md)
- [0.0.5 Physics Provider](migrations/0.0.5-physics-provider.md)
- [0.0.5 Physics Diagnostics](migrations/0.0.5-physics-diagnostics.md)
- [0.0.5 Physics Contract Foundation](migrations/0.0.5-physics-contracts.md)
- [0.0.5 Physics Lifecycle Cutover](migrations/0.0.5-physics-lifecycle.md)
- [0.0.5 Physics Material Domain](migrations/0.0.5-physics-material.md)
- [0.0.5 Physics World Domain](migrations/0.0.5-physics-world.md)
- [0.0.5 Physics Contact](migrations/0.0.5-physics-contact.md)
- [0.0.5 Physics Surfaces](migrations/0.0.5-physics-surfaces.md)
- [0.0.5 Physics Constraints (development candidate)](migrations/0.0.5-physics-constraints.md)
- [0.0.5 Coupled Physics Solver](migrations/0.0.5-physics-solver.md)
- [Migration to 0.0.5](guide/chapters/11-migration-0.0.5.md)
- [Restored Behaviors](migrations/restored-behaviors.md)
- [Root Module Dispositions](migrations/root-module-dispositions.md)
- [Archived restoration audit](https://github.com/LuminaryLabs-Dev/NexusEngine/blob/0.0.5/.agent/archive/0.0.4/docs/audits/0.0.4-post-restoration-core-candidate-audit.md)
- [Frozen ProtoKit Extraction](protokit-extraction/README.md)
- [Retired ProtoKit Workflow](how-to-protokit.md)
- [Historical Documentation](legacy/README.md)

## Generated Truth

The catalog, package export map, ownership ledger, API reference, guide
appendices, MCP chapter resources, and release manifest are generated. Run
their check modes rather than editing generated files.

Suggestion inventories and historical evidence do not establish ownership or
override current source, manifests, tests, and this router.
