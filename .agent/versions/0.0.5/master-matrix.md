# NexusEngine 0.0.5 Master Goal Matrix

> Use the existing `0.0.5` development branch under `contract.json`.
> Keep `main` and hosted workflows unchanged. Historical rollups describe
> earlier revisions. Use independent evidence against the exact candidate
> before promoting any requirement or publishing a release.

This is a deterministic strong-model execution projection over the detailed matrix. It does not replace detailed node state or evidence.

## Scale

- Master nodes: 74
- Executable work packages: 67
- Detailed nodes represented exactly once: 3343
- Detailed atomic nodes covered exactly once: 3268
- Completed packages: 28
- Active packages: 1
- Pending packages: 38
- Dependency-ready packages: 9
- Detailed matrix SHA-256: `d039090d38631fbd7a1f152a6e0a131b8ad41255ecef6ca6cf3bef9a0e90a21d`

## Execution Contract

1. Select one dependency-ready master package.
2. Treat all referenced `detailedNodeIds` as one coherent implementation and proof batch.
3. Update each detailed node independently from direct evidence.
4. Regenerate this master matrix to project the new child state.
5. Promote a master package only when every referenced detailed node is complete.
6. Keep `0.0.4` unchanged; push `main` and create immutable `0.0.5` only after their exact approvals; then validate The Open Above against lock-resolved `main`.

## Current Eligible Packages

- `n:physics/constraints`: in_progress, 84 detailed actions
- `n:render/geometry`: pending, 63 detailed actions
- `n:render/lighting`: pending, 84 detailed actions
- `n:render/pipeline`: pending, 112 detailed actions
- `n:render/camera`: pending, 56 detailed actions
- `NexusEngine-Kits/n:physics/reference`: pending, 28 detailed actions
- `NexusEngine-Kits/n:physics/rapier`: pending, 35 detailed actions
- `NexusEngine-Kits/n:physics/physx`: pending, 35 detailed actions
- `goal-checklist-kit-c-contract-and-ownership`: pending, 1 detailed actions

## Domain Rollup

| Domain | Packages | Status | Owner |
|---|---:|---|---|
| `n:physics` | 21 | in_progress | `physics-core-owner` |
| `n:render` | 25 | in_progress | `render-core-owner` |
| `providers` | 9 | pending | `provider-owner` |
| `integration` | 7 | pending | `composition-owner` |
| `consumer` | 2 | pending | `showcase-owner` |
| `release` | 3 | pending | `release-owner` |

## Work Packages

| Package | Detailed nodes | Status | Dependencies |
|---|---:|---|---:|
| `n:physics/contracts` | 42 | completed | 0 |
| `n:physics/lifecycle` | 42 | completed | 1 |
| `n:physics/world` | 49 | completed | 2 |
| `n:physics/body` | 91 | completed | 2 |
| `n:physics/shape` | 98 | completed | 1 |
| `n:physics/collider` | 84 | completed | 3 |
| `n:physics/material` | 42 | completed | 1 |
| `n:physics/detection` | 77 | completed | 2 |
| `n:physics/contact` | 84 | completed | 1 |
| `n:physics/solver` | 91 | completed | 4 |
| `n:physics/constraints` | 84 | in_progress | 1 |
| `n:physics/articulation` | 56 | completed | 3 |
| `n:physics/surfaces` | 63 | completed | 3 |
| `n:physics/queries` | 77 | completed | 2 |
| `n:physics/integration` | 49 | completed | 5 |
| `n:physics/execution` | 56 | completed | 2 |
| `n:physics/determinism` | 56 | completed | 3 |
| `n:physics/recovery` | 35 | completed | 3 |
| `n:physics/provider` | 42 | completed | 4 |
| `n:physics/diagnostics` | 56 | completed | 3 |
| `n:render/contracts` | 49 | completed | 0 |
| `n:render/lifecycle` | 42 | completed | 1 |
| `n:render/device` | 63 | completed | 2 |
| `n:render/surface` | 63 | completed | 1 |
| `n:render/resource` | 70 | completed | 1 |
| `n:render/buffer` | 56 | completed | 1 |
| `n:render/texture` | 77 | completed | 2 |
| `n:render/geometry` | 63 | pending | 2 |
| `n:render/shader` | 91 | completed | 1 |
| `n:render/material` | 63 | completed | 2 |
| `n:render/lighting` | 84 | pending | 1 |
| `n:render/pipeline` | 112 | pending | 4 |
| `n:render/frame` | 84 | pending | 2 |
| `n:render/scene` | 77 | pending | 3 |
| `n:render/visibility` | 63 | pending | 2 |
| `n:render/camera` | 56 | pending | 1 |
| `n:render/animation` | 56 | pending | 1 |
| `n:render/effects` | 70 | pending | 2 |
| `n:render/postprocess` | 77 | pending | 2 |
| `n:render/bridge` | 70 | pending | 3 |
| `n:render/provider` | 49 | pending | 4 |
| `n:render/capture` | 42 | pending | 2 |
| `n:render/xr` | 49 | pending | 2 |
| `n:render/diagnostics` | 77 | pending | 2 |
| `NexusEngine-Kits/n:physics/reference` | 28 | pending | 3 |
| `NexusEngine-Kits/n:physics/rapier` | 35 | pending | 2 |
| `NexusEngine-Kits/n:physics/physx` | 35 | pending | 2 |
| `NexusEngine-Kits/n:render/headless` | 35 | pending | 2 |
| `NexusEngine-Kits/n:render/webgl2` | 49 | pending | 3 |
| `NexusEngine-Kits/n:render/threejs` | 49 | pending | 2 |
| `NexusEngine-Kits/n:render/openxr` | 49 | pending | 2 |
| `NexusEngine-Kits/n:render/android-xr` | 35 | pending | 1 |
| `NexusEngine-Kits/n:render/pcvr` | 35 | pending | 1 |
| `goal-checklist-kit-c-contract-and-ownership` | 1 | pending | 0 |
| `goal-checklist-kit-i-implementation` | 1 | pending | 1 |
| `goal-checklist-kit-l-lifecycle` | 1 | pending | 1 |
| `goal-checklist-kit-p-direct-proof` | 1 | pending | 1 |
| `goal-checklist-kit-g-composition-provider-proof` | 1 | pending | 1 |
| `goal-checklist-kit-d-documentation-and-exports` | 1 | pending | 1 |
| `goal-checklist-kit-r-release-integrity` | 1 | pending | 1 |
| `goal-checklist-physics-domain` | 4 | pending | 3 |
| `goal-checklist-render-domain` | 4 | pending | 4 |
| `goal-checklist-existing-domain-integration` | 3 | pending | 3 |
| `goal-checklist-the-open-above` | 3 | pending | 1 |
| `goal-checklist-version-freeze-and-main-continuation` | 4 | pending | 2 |
| `goal-final-completion-gate` | 13 | pending | 1 |
| `goal-checklist-open-above-main-validation-loop` | 3 | pending | 1 |
