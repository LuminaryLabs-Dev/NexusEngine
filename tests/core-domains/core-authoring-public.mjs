import assert from "node:assert/strict";
import { createEngine } from "nexusengine";
import {
  createAuthoringDomain,
  authoringDomainManifest,
} from "nexusengine/domains/authoring";
const engine = createEngine({ kits: createAuthoringDomain() }),
  project = engine.n.authoringProject;
project.execute({
  requestId: "public-create",
  epoch: project.context().epoch,
  operations: [{ id: "mesh.cube", args: { id: "cube" } }],
});
const before = project.getSnapshot();
for (const manifest of authoringDomainManifest.publicKits) {
  const module = await import(
      `nexusengine/${manifest.source.publicSubpath.slice(2)}`
    ),
    factory = module[manifest.source.exportName];
  assert.equal(typeof factory, "function", manifest.id);
  const kit = factory();
  // Creative harnesses and the agent are opt-in. Exercise their public factories too.
  const optional = [
    "authoring-design-kit", "authoring-art-kit", "authoring-interaction-kit",
    "authoring-craft-kit", "authoring-agent-kit"
  ].includes(manifest.id);
  if (optional) engine.installKit(kit);
  assert.equal(kit.id, manifest.id);
  assert.ok(engine.n.ownersOf(manifest.domainPath).includes(manifest.id));
  assert.equal(engine.n.api(manifest.apiName).ownerKitId, manifest.id);
  const api = engine.n[manifest.apiName];
  if (manifest.id !== "authoring-project-document-kit") {
    const snapshot = api.getSnapshot();
    const identity = optional ? "id" : "kitId";
    assert.equal(snapshot[identity], manifest.id);
    assert.deepEqual(api.reset(), snapshot);
    assert.deepEqual(api.loadSnapshot(snapshot), snapshot);
    assert.throws(() => api.loadSnapshot({ ...snapshot, [identity]: "wrong" }));
  }
  engine.installKit(kit);
  assert.deepEqual(project.getSnapshot(), before);
}
const shared = project.getSnapshot({ immutable: true });
assert.ok(Object.isFrozen(shared));
assert.equal(
  shared.documents.cube.content.vertices,
  project.getDocument("cube").content.vertices,
);
assert.throws(
  () => (shared.documents.cube.content.vertices[0].position[0] = 42),
);
const copy = project.getSnapshot();
copy.documents.cube.content.vertices[0].position[0] = 42;
assert.notEqual(
  project.getDocument("cube").content.vertices[0].position[0],
  42,
);
assert.equal(authoringDomainManifest.publicKits.length, 46);
assert.throws(() => createAuthoringDomain({ unknown: true }));
engine.n.authoringSequence.dispose();
console.log(
  "Authoring public surface: all 46 factory imports, domain/API ownership, repeated installation and immutable/mutable snapshot isolation passed.",
);
