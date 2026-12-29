import assert from "node:assert/strict";
import { PHYSICS_CONSTRAINT_KIT_MANIFESTS } from "nexusengine/domains/physics/constraints";
import { createEngine } from "nexusengine";
import { createPhysicsContractsDomain } from "nexusengine/domains/physics/contracts";
import { createPhysicsBodyDomain } from "nexusengine/domains/physics/body";
import { createCompositionDomain, createCompositionMcpProvider } from "nexusengine/domains/composition";
import { createMcpDomain } from "nexusengine/domains/mcp";
import { descriptor } from "../helpers/physics-constraints-fixture.mjs";

const { n: control } = createEngine({ kits: [...createCompositionDomain(), ...createMcpDomain()] });
const deny = () => assert.fail("Write during discovery");
control.mcp.registerProvider(createCompositionMcpProvider({
  composition: control.composition,
  host: { captureSnapshot: deny, restoreSnapshot: deny, preflight: deny, apply: deny }
}));
const discover = async (tool, args) => (await control.mcp.callTool(tool, args)).structuredContent;
const listed = await discover("kits_list", { domainId: "physics-constraints-domain" });
assert.deepEqual(listed.kits.map(k => k.id).sort(), PHYSICS_CONSTRAINT_KIT_MANIFESTS.map(k => k.id).sort());

const kits = [];
for (const manifest of PHYSICS_CONSTRAINT_KIT_MANIFESTS) {
  const { explanation } = await discover("kit_explain", { id: manifest.id });
  for (const token of manifest.requires) assert.ok(explanation.dependencies.some(d => d.token === token), token);
  const entry = await import(`nexusengine${manifest.source.publicSubpath.slice(1)}`);
  assert.equal(typeof entry[manifest.source.exportName], "function", manifest.source.publicSubpath);
  kits.push(entry[manifest.source.exportName]());
}
assert.equal(kits.length, 12);
const engine = createEngine({ kits: [...createPhysicsContractsDomain(), ...createPhysicsBodyDomain(), ...kits] });
for (const id of ["a", "b"]) engine.n.physicsBodyRegistry.defineBody({ operationId: `body-${id}`, body: { identity: { id } } });
const registry = engine.n.physicsConstraintRegistry;
for (const { id, apiName } of PHYSICS_CONSTRAINT_KIT_MANIFESTS) {
  if (!id.endsWith("-constraint-kit")) continue;
  const type = id.slice(0, -"-constraint-kit".length);
  const input = descriptor(type, type);
  const normalized = engine.n[apiName].normalize(input);
  registry.defineConstraint({ operationId: "public-" + type, constraint: input });
  assert.deepEqual(registry.getConstraint(type).parameters, normalized.parameters, type);
}
assert.equal(registry.getConstraint("distance").parameters.maximumDistance, 1);
const policy = engine.n.physicsConstraintBreak.normalize({ enabled: true, force: 5 });
assert.equal(engine.n.physicsConstraintBreak.evaluate(policy, { force: 4 }).shouldBreak, false);
assert.equal(engine.n.physicsConstraintBreak.evaluate(policy, { force: 5 }).shouldBreak, true);
console.log("Constraints public exports: all twelve factories discovered, installed and exercised");
