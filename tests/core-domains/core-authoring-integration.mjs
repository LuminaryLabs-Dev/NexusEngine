import assert from "node:assert/strict";
import { authoringFixture, near } from "../helpers/authoring-fixture.mjs";
import {
  transformAuthoringMesh,
  createAuthoringCube,
} from "../../src/core-domains/authoring/mesh/geometry.js";
import { booleanAuthoringMesh } from "../../src/core-domains/authoring/modifier/boolean.js";
const { engine: e, project: p, command, edit, unchanged } = authoringFixture();
command("mesh.cube", { id: "cube" });
command("mesh.create", {
  id: "target",
  mesh: transformAuthoringMesh(createAuthoringCube(), {
    translation: [0.7, 0.4, 0.2],
  }),
});
const volume = (m) => {
  const data = e.n.authoringMesh.evaluateContent(m).positions;
  let sum = 0;
  for (let i = 0; i < data.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((j) => data.slice(i + j, i + j + 3));
    sum +=
      a[0] * (b[1] * c[2] - b[2] * c[1]) +
      a[1] * (b[2] * c[0] - b[0] * c[2]) +
      a[2] * (b[0] * c[1] - b[1] * c[0]);
  }
  return sum / 6;
};
for (const [operation, expected] of Object.entries({
  intersection: 1.3 * 1.6 * 1.8,
  union: 16 - 1.3 * 1.6 * 1.8,
  difference: 8 - 1.3 * 1.6 * 1.8,
})) {
  const result = booleanAuthoringMesh(
    p.getDocument("cube").content,
    p.getDocument("target").content,
    { operation },
  );
  near(volume(result), expected, 1e-7);
}
const modifiers = [
  ["array", { count: 3, offset: [3, 0, 0] }],
  ["subdivision", { levels: 2 }],
  ["smooth", { iterations: 1, factor: 0.1 }],
  ["solidify", { thickness: 0.1 }],
  ["deform", { mode: "twist", amount: 0.1 }],
  ["boolean", { targetId: "target", operation: "intersection" }],
  ["decimation", { ratio: 0.7 }],
  ["remesh", { iterations: 1, relaxation: 0.1 }],
];
for (const [type, parameters] of modifiers) {
  const id = `modifier:${type}`;
  command("modifier.set", {
    id,
    content: { meshId: "cube", stack: [{ id: "m", type, parameters }] },
  });
  const sourceHash = p.getDocument("cube").hash,
    evaluated = e.n.authoringModifier.evaluate(id);
  assert.equal(p.getDocument("cube").hash, sourceHash);
  assert.ok(evaluated.mesh.vertices.length > 0);
  edit("modifier.apply", {
    id,
    meshRevision: p.getDocument("cube").revision,
    outputId: `out:${type}`,
  });
  assert.deepEqual(p.getDocument(`out:${type}`).content, evaluated.mesh);
}
command("mesh.create", {
  id: "half",
  mesh: transformAuthoringMesh(createAuthoringCube(), {
    translation: [1, 0, 0],
  }),
});
command("modifier.set", {
  id: "mirror",
  content: {
    meshId: "half",
    stack: [{ id: "m", type: "mirror", parameters: { axis: 0, merge: true } }],
  },
});
const mirrored = e.n.authoringModifier.evaluate("mirror").mesh;
near(volume(mirrored), 16);
assert.equal(mirrored.vertices.length, 12);
command("mesh.primitive", {
  id: "plane",
  parameters: { type: "grid", size: 1 },
});
edit("mesh.transform", { id: "plane", translation: [0, 3, 0] });
command("modifier.set", {
  id: "fit",
  content: {
    meshId: "plane",
    stack: [
      {
        id: "m",
        type: "shrinkwrap",
        parameters: { targetId: "cube", offset: 0.1 },
      },
    ],
  },
});
e.n.authoringModifier
  .evaluate("fit")
  .mesh.vertices.forEach((v) => near(v.position[1], 1.1));
const definition = {
  before: [
    {
      id: "prepare",
      operations: [{ id: "mesh.cube", args: { id: "sequence-a" } }],
    },
  ],
  during: [
    {
      id: "edit",
      operations: [{ id: "mesh.cube", args: { id: "sequence-b", size: 3 } }],
    },
  ],
  after: [
    {
      id: "finish",
      operations: [{ id: "mesh.cube", args: { id: "sequence-c" } }],
    },
  ],
};
command("sequence.set", { id: "sequence", content: definition });
const run = e.n.authoringSequence.start("sequence", { runId: "run" });
assert.deepEqual(run.status().active, ["prepare"]);
run.advance("prepare");
const beforeTicks = run.snapshot();
for (let i = 0; i < 100; i++) {
  e.tick();
  run.tick(1 / 60);
}
assert.deepEqual(run.snapshot(), beforeTicks);
assert.throws(() => run.advance("finish"), {
  code: "AUTHORING_SEQUENCE_TARGET",
});
run.advance("edit");
const first = run.advance("finish");
assert.equal(run.status().state, "finished");
assert.equal(run.status().released, true);
assert.deepEqual(run.advance("finish"), first);
assert.equal(e.n.authoringMesh.inspect("sequence-b").bounds.max[0], 1.5);
assert.equal(run.snapshot().active, null);
assert.equal(run.snapshot().receipts.length, 3);
assert.equal(run.snapshot().state, "finished");
assert.equal(beforeTicks.phase, "during");
assert.equal(beforeTicks.active, "edit");
const cancelled = e.n.authoringSequence.createExecution(definition, {
  runId: "cancel",
});
cancelled.cancel();
assert.equal(cancelled.status().state, "cancelled");
assert.equal(cancelled.status().released, true);
assert.throws(() => cancelled.advance("prepare"));
const failed = e.n.authoringSequence.createExecution(
  {
    during: [
      {
        id: "bad",
        operations: [
          {
            id: "mesh.primitive",
            args: { id: "failmesh", parameters: { type: "bad" } },
          },
        ],
      },
      {
        id: "later",
        operations: [{ id: "mesh.cube", args: { id: "must-not-exist" } }],
      },
    ],
  },
  { runId: "fail" },
);
assert.throws(() => failed.advance("bad"));
assert.equal(failed.status().state, "failed");
assert.throws(() => p.getDocument("must-not-exist"));
command("material.set", {
  id: "material",
  content: { baseColor: [0.8, 0.2, 0.1, 1], roughness: 0.3 },
});
command("assembly.set", {
  id: "assembly",
  content: {
    nodes: [
      { id: "parent", name: "Group", transform: { translation: [2, 0, 0] } },
      {
        id: "object",
        name: "Cube",
        parent: "parent",
        meshId: "cube",
        materials: ["material"],
        transform: { translation: [0, 1, 0] },
      },
    ],
  },
});
const assembly = e.n.authoringAssembly.evaluate("assembly");
assert.deepEqual(
  assembly.nodes.find((n) => n.id === "object").worldMatrix.slice(12, 15),
  [2, 1, 0],
);
const packet = e.n.authoringPublishing.prepare({ assemblyId: "assembly" });
assert.equal(packet.schema, "nexusengine.authoring-delivery/1");
assert.equal(packet.meshes.length, 1);
assert.equal(packet.materials[0].presentation.roughness, 0.3);
assert.equal(
  packet.objects.find((o) => o.id === "object").geometry.descriptorId,
  "cube",
);
assert.ok(Object.isFrozen(packet.meshes[0].positions));
assert.ok(packet.assets.some((a) => a.id === "cube"));
const signature = packet.hash;
edit("mesh.transform", { id: "cube", translation: [0, 0, 0.1] });
assert.notEqual(
  e.n.authoringPublishing.prepare({ assemblyId: "assembly" }).hash,
  signature,
);
unchanged(() =>
  edit("assembly.node", {
    id: "assembly",
    node: { id: "parent", name: "Parent", parent: "object" },
  }),
);
const registry = e.n.authoringDomainComposition.discover(),
  domain = registry.domains.find((d) => d.domainPath === "n:spatial"),
  kit = registry.kits.find((k) => k.id === "spatial-vector-math-kit");
assert.ok(domain && kit);
const tree = {
  id: "composition",
  rootNodeId: "root",
  nodes: [
    { id: "root", kind: "domain", registryId: domain.id },
    { id: "vector", kind: "kit", registryId: kit.id, parentNodeId: "root" },
  ],
};
command("domain-composition.set", { id: "composition", content: tree });
const plan = e.n.authoringDomainComposition.plan("composition");
assert.equal(plan.ok, true);
unchanged(() =>
  edit("domain-composition.node", {
    id: "composition",
    node: {
      id: "missing",
      kind: "kit",
      registryId: "does-not-exist",
      parentNodeId: "root",
    },
  }),
);
console.log(
  "Authoring integration: ten modifier algorithms, analytical CSG volumes, Runtime Sequence causality/failure/cancel, assemblies, public Object/Asset/Presentation delivery and Composition planning passed.",
);
// Exercise document lifecycles through the public preview and commit path.
{
  const { project: p } = authoringFixture();
  const run = (id, args) => {
    const req = {
        requestId: "op-" + p.context().clock + "-" + id,
        epoch: p.context().epoch,
        operations: [{ id, args }],
      },
      snapshot = p.getSnapshot();
    assert.throws(() =>
      p.execute({
        ...req,
        operations: [{ id, args: { ...args, notARealField: 1 } }],
      }),
    );
    assert.deepEqual(p.getSnapshot(), snapshot);
    const prev = p.preview(req);
    assert.deepEqual(p.getSnapshot(), snapshot);
    const receipt = p.acceptPreview(prev);
    assert.deepEqual(p.execute(req), receipt);
    assert(p.validate().valid);
  };
  const rev = (id) => p.getDocument(id).revision;
  const edit = (cmd, id, a = {}) =>
    run(cmd, { id, expectedRevision: rev(id), ...a });
  const set = (domain, id, content) => run(domain + ".set", { id, content });

  run("mesh.cube", { id: "base" });
  const brush = { radius: 2, samples: [{ position: [0, 1, 0] }] };
  // brush
  {
    set("brush", "stamp", brush);
    edit("brush.delete", "stamp");
  }
  // curve
  {
    set("curve", "curve", {
      type: "polyline",
      closed: false,
      points: [
        { id: "a", position: [0, 0, 0] },
        { id: "b", position: [0, 2, 0] },
      ],
    });
    edit("curve.point", "curve", { point: { id: "b", position: [1, 2, 0] } });
    edit("curve.delete", "curve");
  }
  // code
  {
    set("code", "src", { path: "a.js", language: "js", text: "abc" });
    edit("code.edit", "src", { edits: [{ start: 0, end: 1, text: "z" }] });
    run("code.apply-edits", {
      documents: [
        {
          id: "src",
          expectedRevision: rev("src"),
          edits: [{ start: 1, end: 2, text: "y" }],
        },
      ],
    });
    edit("code.rename", "src", { path: "b.js" });
    edit("code.delete", "src");
  }
  // compose
  {
    set("domain-composition", "comp", {
      id: "comp",
      nodes: [{ id: "root", kind: "domain", registryId: "spatial-domain" }],
      rootNodeId: "root",
    });
    edit("domain-composition.node", "comp", {
      node: {
        id: "vector",
        kind: "kit",
        parentNodeId: "root",
        registryId: "spatial-vector-math-kit",
      },
    });
    edit("domain-composition.remove-node", "comp", { nodeId: "vector" });
    edit("domain-composition.delete", "comp");
  }
  // selections
  {
    run("editing.select", {
      id: "selected",
      meshId: "base",
      mode: "vertex",
      ids: ["v0"],
    });
    edit("editing.modify", "selected", { action: "add", ids: ["v1"] });
    set("assembly", "pick", {
      nodes: [{ id: "a", name: "Main", meshId: "base" }],
    });
    run("editing.object-select", {
      id: "nodes",
      assemblyId: "pick",
      ids: ["a"],
    });
  }
  // assembly
  {
    set("assembly", "scene", {
      nodes: [{ id: "instance", name: "Cube", meshId: "base" }],
    });
    edit("assembly.node", "scene", { node: { id: "pivot", name: "Pivot" } });
    edit("assembly.duplicate", "scene", { nodeId: "instance", newId: "clone" });
    edit("assembly.remove-node", "scene", { nodeId: "clone" });
    set("publishing", "deliver", { assemblyId: "scene" });
    edit("publishing.delete", "deliver");
    edit("assembly.delete", "scene");
  }
  // modifier
  {
    set("modifier", "stack", { meshId: "base", stack: [] });
    edit("modifier.entry", "stack", { entry: { id: "one", type: "array" } });
    edit("modifier.entry", "stack", {
      entry: { id: "two", type: "subdivision" },
    });
    edit("modifier.entry", "stack", {
      entry: { id: "one", type: "array", enabled: false },
    });
    assert.deepEqual(
      p.getDocument("stack").content.stack.map((e) => e.id),
      ["one", "two"],
    );
    edit("modifier.reorder", "stack", { order: ["two", "one"] });
    edit("modifier.remove", "stack", { entryId: "two" });
    edit("modifier.delete", "stack");
  }
  // paint
  {
    set("material", "mat", {
      graph: {
        nodes: [{ id: "a", type: "constant", value: [0.2, 0.2, 0.2, 1] }],
        output: "a",
      },
    });
    set("paint", "height", {
      width: 16,
      height: 16,
      colorSpace: "linear",
      layers: [
        {
          id: "one",
          color: [1, 1, 1, 1],
          blend: "normal",
          opacity: 1,
          tiles: {},
        },
      ],
    });
    edit("paint.fill", "height", { layerId: "one", color: [0.1, 0.2, 0.3, 1] });
    edit("paint.bake-normal", "height", { layerId: "one", materialId: "mat" });
    edit("paint.delete", "height");
    edit("material.delete", "mat");
  }
  edit("paint.vertex-color", "base", { values: { v0: [1, 0, 1, 1] } });
  const root = { id: "root", name: "Root", parent: null, rest: {} };
  // rig
  {
    set("rig", "arm", { bones: [root] });
    edit("rig.bone", "arm", { bone: { ...root, id: "tip", parent: "root" } });
    edit("rig.remove-bone", "arm", { boneId: "tip" });
    edit("rig.delete", "arm");
  }
  // skin
  {
    set("rig", "r", { bones: [root, { ...root, id: "tip", parent: "root" }] });
    run("skin.bind", { id: "skin", meshId: "base", rigId: "r" });
    run("skin.set", { id: "copy", content: p.getDocument("skin").content });
    edit("skin.paint", "copy", { boneId: "root", stroke: brush });
    edit("skin.delete", "copy");
  }
  // animation
  {
    run("animation.shape", {
      id: "face",
      meshId: "base",
      keys: [{ id: "raise", weight: 0, deltas: { v0: [0, 0.1, 0] } }],
    });
    set("animation", "anim", {
      shapeId: "face",
      clips: [
        {
          id: "clip",
          name: "Raise",
          duration: 1,
          tracks: [
            {
              id: "track",
              target: "raise",
              property: "weight",
              interpolation: "LINEAR",
              keys: [
                { time: 0, value: [0] },
                { time: 1, value: [1] },
              ],
            },
          ],
        },
      ],
    });
    edit("animation.key", "anim", {
      clipId: "clip",
      trackId: "track",
      key: { time: 0.5, value: [0.5] },
    });
    edit("animation.bake-morph", "anim", { clipId: "clip", sampleRate: 4 });
    edit("animation.delete", "anim");
  }
  // uv
  {
    edit("uv.project", "base", {
      parameters: { method: "face", instanceScale: [2, 1, 3] },
    });
    edit("uv.seams", "base", { edges: [] });
    edit("uv.transform", "base", { parameters: { rotation: 0.45 } });
    edit("uv.pack", "base", {
      parameters: { padding: 4, separateFaces: true },
    });
  }
  // workspace
  {
    set("workspace", "w", {
      active: null,
      mode: "object",
      open: [],
      tool: null,
      views: [],
    });
    edit("workspace.delete", "w");
  }
  // sequence
  {
    set("sequence", "seq", {
      during: [
        { id: "s", operations: [{ id: "mesh.cube", args: { id: "new" } }] },
      ],
    });
    edit("sequence.delete", "seq");
  }
}

// Direct placement and the installed Sequence share scene.compose's exact
// hierarchy. A local connector aligns at the pivot even after slot scaling.
{
  const scene = {
    assembly: { nodes: [
      { id: "pivot", name: "Pivot", transform: { translation: [1, 0, 0] } },
      { id: "part", name: "Part", parent: "pivot", meshId: "unit" },
    ] },
    meshes: { unit: createAuthoringCube({ size: 1 }) },
    components: { part: { custom: { label: "source" } } },
  };
  const module = { id: "panel", scene, tags: ["wall"], connector: { position: [1, 0, 0] } };
  const slot = (id, x, z = 0) => ({ id, position: [x, 2, z], size: [1, 1], tags: ["wall"] });
  const input = {
    modules: [module], seed: 9,
    slots: [
      { ...slot("first", 0), size: [2, 1], yaw: Math.PI / 2, scale: [2, 1, 1] },
      slot("join", 0, 1.5), slot("overlap", 0, -1.4), slot("road", 4),
      slot("end", 4, 2.9), slot("reserve", 8), slot("small", 10),
      { ...slot("wrong", 12), tags: ["floor"] }, slot("omitted", 14),
    ],
    paths: [{ id: "trail", width: 1, points: [[4, 0, -2], [4, 0, 2]] }],
    regions: [{ id: "park", position: [9, 0, 0], size: [1, 1], yaw: Math.PI / 4 }],
    overrides: {
      first: { moduleId: "panel", overrides: { part: { name: "Custom" } } },
      small: { overrides: { part: { transform: { scale: [2, 1, 1] } } } },
      omitted: { active: false },
    },
  };
  const source = structuredClone(input), before = p.getSnapshot();
  const direct = e.n.authoringAssembly.place(input);
  assert.deepEqual(direct.instances.map(x => x.id), ["first", "join"]);
  assert.deepEqual(direct.rejected.map(x => x.reason),
    ["neighbor", "path", "path", "region", "size", "tags", "disabled"]);
  assert.equal(direct.rejected[0].blocker, "first");
  assert.equal(direct.rejected[2].blocker, "trail");
  assert(Object.isFrozen(direct.instances[0].scene.assembly.nodes));
  assert.deepEqual(input, source);
  assert.equal(e.n.authoringAssembly.place({ ...input, clearance: 0.01 }).rejected[0].id, "join");
  const doc = {
    id: "StructuralAssembly", version: "1", inputs: { modules: "array", slots: "array" },
    steps: [
      { id: "layout", use: "assembly.place", bind: {
        modules: "input.modules", slots: "input.slots", seed: { value: input.seed },
        paths: { value: input.paths }, regions: { value: input.regions }, overrides: { value: input.overrides },
      } },
      { id: "built", use: "scene.compose", bind: { instances: "layout.instances" } },
    ],
    outputs: { scene: "built.scene", placed: "layout.placements", rejected: "layout.rejected" },
  };
  const { outputs, receipt } = await e.n.sequence.run(doc, { slots: input.slots, modules: input.modules }, { record: true });
  assert.deepEqual(outputs.placed, direct.placements);
  assert.deepEqual(outputs.rejected, direct.rejected);
  assert.deepEqual((await e.n.sequence.reproduce(receipt)).outputs, outputs);
  const part = outputs.scene.instances.find(n => n.id === "first/part");
  assert.equal(part.name, "Custom");
  part.worldMatrix.slice(12, 15).forEach((v, i) => near(v, input.slots[0].position[i]));
  assert.equal(outputs.scene.instances.find(n => n.id === "join/part").name, "Part");
  assert.equal(outputs.scene.components["first/part"].custom.label, "source");
  assert.deepEqual(Object.keys(outputs.scene.meshes), ["unit"]);
  const varied = {
    slots: Array.from({ length: 12 }, (_, i) => slot("slot" + i, 3 * i)),
    modules: [module, { ...module, id: "narrow", scaleRange: [0.5, 0.9], weight: 2 }],
  };
  const choose = (seed, options = varied) => e.n.authoringAssembly.place({ ...options, seed }).placements;
  assert.deepEqual(choose(41), choose(41));
  assert.notDeepEqual(choose(41), choose(42));
  assert.deepEqual(choose(41).slice(1), choose(41, { ...varied, slots: varied.slots.slice(1) }));
  const forced = { ...input, slots: input.slots.map(s => ({ ...s, required: s.id === "road" })) };
  assert.throws(() => e.n.authoringAssembly.place(forced), { code: "AUTHORING_PLACEMENT_BLOCKED" });
  await assert.rejects(e.n.sequence.run(doc, { slots: forced.slots, modules: forced.modules }));
  assert.throws(() => e.n.authoringAssembly.place({ ...input, slots: [...input.slots, input.slots[0]] }));
  assert.throws(() => e.n.authoringAssembly.place({ ...input, overrides: { first: { moduleId: "absent" } } }));
  assert.throws(() => e.n.authoringAssembly.place({ ...input, overrides: { first: { overrides: { absent: {} } } } }));
  assert.deepEqual(p.getSnapshot(), before);
}
