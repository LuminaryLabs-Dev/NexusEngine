import {createDomainKit,createDomainDescriptor} from "../src/core-domains/domain-kit.js";
import assert from "node:assert/strict";
import {
  createEngine,
  createDataKit,
  createInputKit,
  createRenderBatchKit,
  createReflectionKit,
  createInteractionKit
} from "./helpers/public-package-surface.mjs";

const descriptor = createDomainDescriptor("release-check", {
  owns: ["release check"],
  doesNotOwn: ["host state"],
  services: ["audit"]
});
assert.equal(descriptor.version, "0.0.4");
assert.equal(descriptor.stability, "stable-candidate");
assert.equal(descriptor.domain, "release-check");
assert.throws(() => createDomainDescriptor("core-release-check"), /retired core-/);

const customKit = createDomainKit({
  domain: "release-custom",
  services: ["audit"],
  descriptors: { audit: { release: { version: "0.0.4" } } },
  config: { enabled: true }
});

const customEngine = createEngine({ kits: [customKit] });
assert.equal(customEngine.n.releaseCustom.getSnapshot().version, "0.0.4");
assert.equal(customEngine.n.releaseCustom.getConfig().enabled, true);
customEngine.n.releaseCustom.configure({ enabled: false });
assert.equal(customEngine.n.releaseCustom.getConfig().enabled, false);
customEngine.n.releaseCustom.setDescriptor("audit", "gate", { pass: true });
assert.equal(customEngine.n.releaseCustom.getDescriptors("audit").gate.pass, true);
customEngine.n.releaseCustom.reset();
assert.equal(customEngine.n.releaseCustom.getSnapshot().sequence, 0);

const coreFactories = [
  createDataKit,
  createInputKit,
  createRenderBatchKit,
  createReflectionKit,
  createInteractionKit
];
const kits = coreFactories.map(factory => factory());
const engine = createEngine({ kits });
for (const kit of kits) {
  assert.ok(engine.kits.some(installed => installed.id === kit.id));
  assert.equal(kit.metadata.kind, "domain-service-kit");
  assert.equal(kit.metadata.version, "0.0.4");
  assert.equal(kit.metadata.stability, "stable-candidate");
  assert.ok(kit.provides.length > 0);
  const api = engine.n[kit.metadata.apiName];
  assert.equal(typeof api.getSnapshot, "function");
  assert.equal(typeof api.reset, "function");
  assert.equal(typeof api.loadSnapshot, "function");
  assert.equal(api.getSnapshot().version, "0.0.4");
}

console.log("Core Kit contracts ok");
