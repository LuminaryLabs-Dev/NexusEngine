import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const { kits } = JSON.parse(await readFile(new URL("../../docs/generated/CORE-CATALOG.json", import.meta.url)));
const owners = {
  "n:camera": ["camera-binding", "camera-jitter", "camera-projection", "camera-reprojection",
    "camera-view", "camera-viewport", "multiview-camera", "stereo-camera"],
  "n:material": ["material-contract", "material-binding", "material-parameter", "texture-binding",
    "sampler-binding", "material-instance", "material-variant", "material-validation", "material-cache"],
  "n:physics": ["physics-domain-contract"],
  "n:physics:contracts": ["physics-provider-contract"],
  "n:render": ["render-domain-contract"],
  "n:render:contracts": ["shader-schema"]
};
for (const [domain, names] of Object.entries(owners)) {
  for (const name of names) {
    const id = name + "-kit";
    const records = kits.filter(k => k.id === id);
    assert.equal(records.length, 1, id);
    const [{domainPath, source, provides, apiName}] = records;
    assert.equal(domainPath, domain, id);
    assert.deepEqual(kits.filter(k => k.apiName === apiName).map(k => k.id), [id]);
    // Domain markers can describe several services. Operation tokens are exclusive.
    for (const token of provides.filter(t => !t.startsWith("n:"))) {
      assert.deepEqual(kits.filter(k => k.provides.includes(token)).map(k => k.id), [id], token);
    }
    const entry = await import("nexusengine" + source.publicSubpath.slice(1));
    const factory = entry[source.exportName];
    assert.equal(factory().id, id);
    const owner = await import("nexusengine/domains/" + domain.split(":")[1]);
    assert.equal(owner[source.exportName], factory, id);
  }
}
