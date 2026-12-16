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
