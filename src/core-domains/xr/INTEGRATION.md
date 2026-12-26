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
