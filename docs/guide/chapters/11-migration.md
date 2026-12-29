# Migrating to 0.0.8

Check the package and runtime versions before moving a project. A kit, provider
or saved data format can keep its own version across engine upgrades.

```js
import { NEXUS_ENGINE_VERSION } from "nexusengine";

console.log(NEXUS_ENGINE_VERSION); // 0.0.8
```

## Bring forward an existing project

1. Keep the previous package, lockfile and saved data for rollback. Install
   the exact 0.0.8 package in an isolated copy of the project.
2. Resolve imports through the package exports. The Domain Index lists
   the current owners. The Restored Behavior Migration appendix maps
   older imports to their replacements.
3. Keep working 0.0.7 JavaScript and Sequence definitions. For a portable
   project, point `nexusengineBuild.document` in the project package.json
   to the entry `.nexus` file. Include linked documents and assets.
4. Check the Build plan for the selected target. Inspect which calculations
   use native code, which need a provider and which use JavaScript.
5. Compare observable results with the previous version. Exercise loading,
   input, recording, replay and recovery before changing the live dependency.

## Sequence and factories

Use `engine.n.sequence.lint` to check a definition and `prepare` to reuse it.
A factory runs the same definition with `{ record: true }`. Keep its receipt,
inputs and locked dependencies together. Use `reproduce` to check replay.
When a project calls a kit directly, it can continue to do so without Sequence.

## Physics imports

The historical world physics helper and the simulation provider API share a
name. Use `createWorldContactKit` and `createSoftRespawnKit` for the old
world contact and respawn behavior. Use `createPhysicsKit` from
`nexusengine/domains/simulation/physics` for the simulation contract.

For physics queries, install the required physics kits and
`createPhysicsQueriesDomain()`. Supply current scene shapes and poses when
querying after a restore. The historical guide at
`docs/guide/chapters/11-migration-0.0.5.md` preserves the original import
mapping and the query table for projects upgrading from earlier versions.
