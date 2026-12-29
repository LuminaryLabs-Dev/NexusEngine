# XR integration

Use the public entry from a host application. The rig is opt-in. No device sessions are created during import.

```js
import { createEngine } from "nexusengine";
import { createXRRigKit, sampleDesktop } from "nexusengine/domains/xr";

const engine = createEngine({ kits: [createXRRigKit()] });
const rig = engine.n.xrRig;
rig.update(sampleDesktop({keys: ["KeyF"], targetId: "button"}));
const released = rig.update(sampleDesktop({targetId: "button"}));
rig.dispose();
```

Use createXRRig(options) for standalone instances. Pass input from sampleDesktop, sampleTouch, sampleGamepad, sampleWebXR or sampleOpenXR. Submit complete successive frames using metres, seconds and XYZW rotations. Signal loss of tracking and reacquire after restore. Core interaction resolves simultaneous hand ownership. Hosts supply hit testing, collision resolution, comfort controls, device sessions and rendering. OpenXR samples require a native host. Simulated acceptance does not establish headset performance or comfort.

Migrated from NexusEngine-Kits-Archive at 5451893f98a89d1c3310ae4a5974de9ee39511c4. Run node tests/core-domains/core-xr-rig.mjs for installed and standalone checks.

## Interaction and Realtime

Subscribe to `engine.n.realtime.events` for interaction events. The rig uses
Interaction's frame reducer even when running without the optional Sequence kit.
An accepted press belongs to one interactor. Tracking loss cancels the hold.
Reconnecting or loading a save requires releasing the held trigger before
another press. A repeated identical frame publishes nothing.

```js
const stop = engine.n.realtime.events.subscribe("interaction.activate", ({payload}) => {
  onActivate(payload.playerId, payload.interactorId, payload.targetId);
});
// Call stop() when this consumer is removed.
```

## Sequence interaction

Install Interaction and pass a stable player ID to the rig, for example
`createXRRigKit({ playerId: "pilot" })`. Bind that player and the target to
`interaction.watch`. The default action is `activate`. Use `action` to listen for
`select`, `grab`, `release`, `cancel`, `hover-enter` or `hover-exit` instead.
Bind `hand` only to require a particular interactor. The payload retains both
playerId and interactorId. A release over the selected target activates it.
A grab or a tracking loss does not. Standalone rigs return events as before.
An installed rig publishes its own transitions. Do not send the same sample
through Interaction a second time.


## Migrating the OpenXR build services

Build stages the native files and generates headers for both platform targets. Runtime callers should migrate as follows.

| Former Build operation | Runtime owner |
| --- | --- |
| openxrRuntime.transition, beginFrame, snapshot, reset | Call `createXRSession(options)` from `nexusengine/domains/xr`. Use the returned session for each operation. |
| openxrInput.registerActionSet, snapshot, reset | Install `createInputKit()` from `nexusengine/domains/interaction/input`. Use `n.input.registerActionSet` and `n.input.getDescriptors("actionSets")`. Use Input snapshots for restore. Remove individual sets with `removeDescriptor` since Input reset clears all input state. |
| openxrRender.createFrameSubmission | Install the Render contracts and XR compositor. Use `n.renderXrCompositor.createFrameSubmission`. |

The host supplies the predicted display time and shouldRender flag to beginFrame. Skip stereo rendering when shouldRender is false. Native handles remain the host's responsibility.

## Native stereo project assets

For Android XR and Windows D3D11, declare a JSON asset in the project package, for example `"nexusengineBuild":{"assets":["scene.json"],"xrScene":"scene.json"}`. The scene contains a `meshes` array. Each mesh supplies flat XYZ `positions` in local-space metres, zero-based triangle `indices` and a linear RGB `color` in [0,1]. The build expands up to one million indexed vertices. Both eyes use the runtime pose and field of view. An empty scene submits zero layers.

## Lowered native frames

Set both `nexusengineBuild.entries` targets to the same game module. For the five-parameter entry, declare a nonempty `xrScene` with enough expanded vertices for every write. Select `strict-native` to require generated Rust. Export the entry with the five parameters in this order.

```js
export const nexusBuildMode = "native";
export function nexusFrame(dt, input, state, vertices, haptics) {
  const distance = input.left.stickX * dt;
  state[0] = state[0] + distance;
  vertices[0] = state[0];
  haptics[2] = input.right.trigger > 0.8 ? 0.25 : 0;
  haptics[3] = 20;
}
```

The provider validates ABI version 1 and resolves `nexus_frame_v1`. It invokes the generated function once per active frame before stereo submission. The first delta after startup or resume is zero. State and vertices survive suspension and are released with the session.

- `dt` is elapsed seconds. Each side of `input` provides numeric connected, tracked, x/y/z, qx/qy/qz/qw, select, trigger, grip, stickX, stickY, primary, secondary and click. Check tracking before consuming a pose.
- `state` holds zero-initialized double precision values. `vertices` holds single precision XYZ, RGB and texel XY in expanded triangle order. The native frame contract supports fixed geometry capacity. Keep the negative texel sentinel for untextured assets.
- Write left amplitude and duration in milliseconds to haptics slots 0 and 1, right to 2 and 3. These reset each frame. A positive duration with zero amplitude requests a stop.
- Export optional synchronous `start(state)`, `pause(state)`, `resume(state)` and `shutdown(state)` in the entry module. The host dispatches them through `nexus_lifecycle_v1`. Start runs before the first active frame. Pause and resume follow suspension. Shutdown runs during cleanup after a successful start.
- Use numeric arithmetic, initialized top-level function constants, comparisons in ternaries or if/else, Math.abs, and nonrecursive exported numeric functions with numeric constants and conditional early returns. Relative named imports can use aliases. Use literal indices or a single bounded loop such as `for (let i=0; i<24; i++) vertices[i]=0;`. The compiler expands constant loops up to 1,024 iterations. Loops with a runtime upper bound fail the frame if they exceed 1,024 iterations. Function-level numeric let bindings can be reassigned. Nested loops remain unsupported.

## Dynamic mesh and texture

Append resources and pixels to the frame parameters to select nexus_frame_resources_v2. The initial scene is optional. The host grows the vertex and pixel buffers on demand and zero-fills new storage. Both arrays accept runtime integer indices. Reads within the resource limits and beyond the allocated length return zero. The host reuses capacity across frames and frees the buffers when the session ends.

Set resources[0] to the number of active vertices, a multiple of three. Set it to zero to hide geometry. Slots 1 and 2 hold texture width and height. Set both to zero to remove the texture. Use row-major RGBA bytes in pixels, with integer texel coordinates in each vertex. The frame can use up to one million vertices and a texture up to 16 MiB and 4,096 pixels per side. Invalid indices, dimensions and allocation failures fail the frame.

## Core Physics

Import named operations from `nexusengine/domains/physics/solver/` followed by the listed subpath.

| Subpath | Export |
| --- | --- |
| restitution-solver | restitutionSolver |
| impulse-solver | impulseSolver |
| constraint-solver | constraintSolver |
| contact-resolution | contactResolution |
| fixed-step-solver | advanceSpherePair |

Bind pair results to a function-level const. Pass literal bodies with three-component position and velocity arrays and inverseMass, or pass a previous pair’s a and b fields. Read position and velocity components by index. Contact rows accept normal, friction, restitution and threshold. Sphere steps accept shapeA and shapeB with string id and radius, positive step and the same material fields. The lowering covers linear body pairs. Angular motion, arbitrary shape worlds, dynamic object graphs and general JavaScript execution remain unsupported. XR targets reject interpreted entries. Web and host execution retain their own runtime selection.
