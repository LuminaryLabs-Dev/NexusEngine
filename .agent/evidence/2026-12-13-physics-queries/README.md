# Physics Queries development proof

Reproduce with the source and consumer commits in [validation.json](validation.json).
The 77 records are development results. Candidate review, physical hardware,
production game migration and release approval remain separate.

## Engine

Use Node 24.24.0 and the locked installation. Run the public query test,
then run the clean consumer outside the workspace.

```sh
npm ci --ignore-scripts --no-audit --no-fund
node tests/core-domains/core-physics-queries.mjs
export NEXUSENGINE_VALIDATION_EVIDENCE="$(mktemp -d)"
node scripts/validate-clean-consumer.mjs
npm pack --ignore-scripts --pack-destination "$NEXUSENGINE_VALIDATION_EVIDENCE"
sha256sum "$NEXUSENGINE_VALIDATION_EVIDENCE"/*.tgz "$NEXUSENGINE_VALIDATION_EVIDENCE"/clean-*/*.tgz
```

The test resolves all factories through public imports and tests them with
and without prerequisites. It also applies a 55-Kit composition, checks
provider tokens, and compares seeded casts to a separate distance solver.
The two installed package directories were checked file by file against
the tarball with no symlink or out-of-root resolutions. The archive still
uses the development package version 0.0.4. Use the hash for identity.

## The Open Above

Use a disposable archive of LuminaryLabs-Publish/TheOpenAbove at the recorded
commit. Replace its NexusEngine dependency with the absolute file path of the
tarball using a file dependency, set three to 0.186.1 and run npm install
with scripts disabled. Copy query-probe.js to src/ and verify.mjs to the
game root. Apply these three edits to src/parasail/parasail-app.js only
in the disposable copy.

1. Import `{clearance,cameraCheck}` from `../query-probe.js`.
2. Replace `flight.y<=terrainHeight(flight.x,flight.z)+20` with
   `clearance(flight,terrainHeight(flight.x,flight.z))<=20`.
3. Call `cameraCheck(camera,flight)` immediately after camera.position.lerp.

Build with the installed Vite CLI. Serve the resulting dist directory with
Vite preview on 127.0.0.1 port 4498 and run `node verify.mjs` with
NEXUS_CHROMIUM_EXECUTABLE set to Chromium. The test uses SwiftShader, a
local box at the actual terrain sample, and an injected midpoint sphere.
Timing can change tick counts. Check the assertions and both browser sizes.
This exercise leaves the original game repository unchanged.
