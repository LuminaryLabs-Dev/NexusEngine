import { defineCoreDomainManifest } from "../domain-manifest.js";
import { atomicKit, domainNode, manifestShell } from "../manifest-input.js";

const proofReferences = ["tests/core-domains/core-xr-rig.mjs", "tests/sequence-production.mjs"];
const forbiddenResponsibilities = ["native device session creation", "rendering", "collision response", "device polling loops"];
const entries = [
  ["xr-rig-kit", "rig", "xrRig", "createXRRigKit", "Track poses and movement, and deliver normalized input to Interaction."],
  ["hand-input-adapter-kit", "hand-input-adapter", "handInputAdapter", "createHandInputAdapterKit", "Normalize desktop, gamepad, touch and simulated input."],
  ["webxr-hand-adapter-dsk", "webxr-hand-adapter-dsk", "webxrHandAdapterDsk", "createWebxrHandAdapterDsk", "Sample WebXR controllers, joints and haptic requests."],
  ["openxr-hand-adapter-dsk", "openxr-hand-adapter-dsk", "openxrHandAdapterDsk", "createOpenxrHandAdapterDsk", "Normalize located OpenXR poses from a native host."],
];

export const xrDomainManifest = defineCoreDomainManifest(manifestShell({
  root: domainNode({
    id: "xr-domain", domainPath: "n:xr", label: "XR",
    responsibility: "Own portable XR session transitions and frame timing. Normalize tracked player state and device samples for optional immersive and flat applications.",
    owns: ["session state", "frame sequence", "rig state", "tracking samples", "locomotion intent"], forbiddenResponsibilities,
    provides: ["n:xr"], proofReferences
  }),
  subdomains: entries.map(([id, key, label, , responsibility]) => domainNode({
    id: id + "-domain", domainPath: "n:xr:" + key, parentDomainPath: "n:xr",
    label, responsibility, owns: [label], forbiddenResponsibilities,
    provides: ["xr:" + key], proofReferences
  })),
  publicEntry: { subpath: "./domains/xr", module: "./src/core-domains/xr/index.js" },
  publicKits: entries.map(([id, key, apiName, exportName, responsibility]) => atomicKit({
    id, apiName, responsibility, domainPath: "n:xr:" + key, version: "0.1.0",
    provides: ["xr:" + key], module: "./src/core-domains/xr/kits/" + id + "/index.js",
    exportName, publicSubpath: "./domains/xr/" + key, proofReferences
  }))
}), {
  "xr-rig-kit": { activation: ["tracking"], methods: { recenter: ["origin"], resume: [], snapshot: [], suspend: [], worldPose: ["local"] } },
});

export default xrDomainManifest;
