import { modifyAuthoringSelection } from "../../src/core-domains/authoring/editing/selection.js";
import assert from "node:assert/strict";
import { authoringFixture, near } from "../helpers/authoring-fixture.mjs";
import {
  triangulateAuthoringPolygon,
  normalizeAuthoringMesh,
} from "../../src/core-domains/authoring/mesh/geometry.js";
import {
  meshEdges,
  editAuthoringTopology,
} from "../../src/core-domains/authoring/mesh/topology.js";
import { evaluateAuthoringMesh } from "../../src/core-domains/authoring/mesh/evaluate.js";
import {
  selectGeometry,
  validateSelection,
} from "../../src/core-domains/authoring/mesh/inspection.js";
const { engine: e, project: p, command, edit, unchanged } = authoringFixture(),
  mesh = e.n.authoringMesh;
for (const type of [
  "box",
  "grid",
  "disc",
  "circle",
  "cylinder",
  "cone",
  "sphere",
  "torus",
]) {
  const parameters = { type };
  if (["disc", "circle", "cone", "cylinder", "sphere", "torus"].includes(type))
    parameters.segments = 8;
  if (["sphere", "torus"].includes(type)) parameters.rings = 8;
  command("mesh.primitive", { id: type, parameters });
  assert.deepEqual(
    p.getDocument(type).content,
    mesh.createPrimitive(parameters),
  );
  const evaluated = mesh.evaluate(type);
  assert.ok(evaluated.positions.every(Number.isFinite));
  for (let i = 0; i < evaluated.normals.length; i += 3)
    near(Math.hypot(...evaluated.normals.slice(i, i + 3)), 1);
  if (!["grid", "disc", "circle"].includes(type)) {
    let volume = 0;
    for (let i = 0; i < evaluated.positions.length; i += 9) {
      const [a, b, c] = [0, 3, 6].map((j) =>
        evaluated.positions.slice(i + j, i + j + 3),
      );
      volume +=
        a[0] * (b[1] * c[2] - b[2] * c[1]) +
        a[1] * (b[2] * c[0] - b[0] * c[2]) +
        a[2] * (b[0] * c[1] - b[1] * c[0]);
    }
    assert.ok(volume > 0, `${type} winding must be outward`);
  }
}
assert.equal(mesh.inspect("torus").vertices, 64);
assert.equal(mesh.inspect("box").edges, 12);
const cube = p.getDocument("box").content;
const boxRevision = p.getDocument("box").revision;
const boxBounds = { min: [-100, -100, -100], max: [100, 100, 100] };
const boundedSelection = selectGeometry(e, {
  meshId: "box",
  expectedRevision: boxRevision,
  mode: "face",
  bounds: boxBounds,
});
assert.deepEqual(
  new Set(boundedSelection.ids),
  new Set(cube.faces.map((f) => f.id)),
);
assert.deepEqual(
  validateSelection(e, boundedSelection).ids,
  boundedSelection.ids,
);
assert.throws(
  () =>
    selectGeometry(e, {
      meshId: "box",
      expectedRevision: boxRevision,
      mode: "face",
      bounds: boxBounds,
      ids: ["f1"],
    }),
  /Bounds require/,
);
assert.throws(
  () =>
    selectGeometry(e, {
      meshId: "box",
      expectedRevision: boxRevision,
      mode: "face",
      bounds: { min: [100, 100, 100], max: [101, 101, 101] },
    }),
  /no complete faces/,
);
assert.throws(
  () =>
    selectGeometry(e, {
      meshId: "box",
      expectedRevision: boxRevision - 1,
      mode: "face",
      bounds: boxBounds,
    }),
  /Stale/,
);
const withNormals = structuredClone(cube);
withNormals.attributes.push({
  id: "normal",
  domain: "corner",
  arity: 3,
  values: Object.fromEntries(
    withNormals.faces.flatMap((f) => f.corners.map((c) => [c, [0, 2, 0]])),
  ),
});
const authored = evaluateAuthoringMesh(withNormals);
for (let i = 0; i < authored.normals.length; i += 3)
  assert.deepEqual(authored.normals.slice(i, i + 3), [0, 1, 0]);
delete withNormals.attributes.at(-1).values[withNormals.faces[0].corners[0]];
assert.throws(() => normalizeAuthoringMesh(withNormals), /cover every corner/);
edit("mesh.attribute", {
  id: "box",
  attribute: {
    id: "color",
    domain: "vertex",
    arity: 4,
    values: Object.fromEntries(cube.vertices.map((v) => [v.id, [1, 0, 0, 1]])),
  },
});
edit("uv.unwrap", { id: "box", parameters: { resolution: 1024, padding: 4 } });
const textured = p.getDocument("box").content;
for (const operation of [
  "triangulate",
  "delete",
  "extract",
  "duplicate",
  "split",
  "extrude",
  "inset",
]) {
  const parameters = {
    operation,
    faces: ["f1"],
    ...(["extrude", "duplicate", "split"].includes(operation)
      ? { offset: [0, 0, 1] }
      : {}),
    prefix: operation,
  };
  const direct = mesh.editTopology(textured, parameters);
  edit("mesh.topology", { id: "box", outputId: operation, parameters });
  assert.deepEqual(p.getDocument(operation).content, direct.mesh);
  const colors = direct.mesh.attributes.find((a) => a.id === "color");
  assert.equal(Object.keys(colors.values).length, direct.mesh.vertices.length);
  const uv = direct.mesh.attributes.find((a) => a.id === "uv0");
  assert.equal(
    Object.keys(uv.values).length,
    direct.mesh.faces.reduce((n, f) => n + f.corners.length, 0),
  );
}
assert.equal(mesh.inspect("extrude").vertices, 12);
assert.equal(mesh.inspect("extrude").faces, 10);
const edges = [...meshEdges(textured).keys()];
edit("mesh.topology", {
  id: "box",
  outputId: "subedge",
  parameters: { operation: "subdivide-edge", edges: [edges[0]], segments: 3 },
});
assert.equal(mesh.inspect("subedge").vertices, 10);
const open = mesh.editTopology(cube, {
  operation: "delete",
  faces: ["f1"],
}).mesh;
const fill = mesh.editTopology(open, {
  operation: "fill",
  boundary: cube.faces[1].vertices,
}).mesh;
assert.equal(fill.faces.length, 6);
const concave = [
  [0, 0, 0],
  [2, 0, 0],
  [2, 2, 0],
  [1, 1, 0],
  [0, 2, 0],
];
assert.equal(triangulateAuthoringPolygon(concave).triangles.length, 3);
assert.throws(() =>
  triangulateAuthoringPolygon([
    [0, 0, 0],
    [2, 2, 0],
    [0, 2, 0],
    [2, 0, 0],
  ]),
);
unchanged(() =>
  edit("mesh.topology", {
    id: "box",
    parameters: { operation: "extrude", faces: ["f1"], offset: [0, 0, 0] },
  }),
);
command("editing.select", {
  id: "selection",
  meshId: "box",
  mode: "face",
  ids: ["f1"],
});
unchanged(() =>
  edit("mesh.topology", {
    id: "box",
    parameters: { operation: "delete", faces: ["f1"] },
  }),
);
const curve = {
  type: "bezier",
  closed: false,
  points: [
    { id: "a", position: [0, 0, 0], out: [0, 0.5, 0] },
    { id: "b", position: [1, 1, 0], in: [0.5, 1, 0] },
  ],
  resolution: 4,
  tolerance: 0.01,
};
command("curve.set", { id: "curve", content: curve });
command("curve.sweep", {
  id: "curve",
  outputId: "tube",
  parameters: { radius: 0.1, sides: 8 },
});
assert.deepEqual(
  p.getDocument("tube").content,
  e.n.authoringCurve.sweepContent(curve, { radius: 0.1, sides: 8 }),
);
assert.ok(mesh.inspect("tube").faces > 10);
command("workspace.set", {
  id: "workspace",
  content: e.n.authoringWorkspace.empty(),
});
edit("workspace.open", { id: "workspace", documentId: "tube" });
edit("workspace.close", { id: "workspace", documentId: "tube" });
assert.equal(p.getDocument("workspace").content.open.length, 0);
assert.equal(p.getDocument("tube").kind, "mesh");
command("mesh.primitive", {
  id: "sculpt",
  parameters: { type: "grid", widthSegments: 4, depthSegments: 4 },
});
edit("mesh.topology", {
  id: "sculpt",
  parameters: { operation: "triangulate" },
});
const original = p.getDocument("sculpt");
const stroke = {
  radius: 0.75,
  strength: 0.25,
  spacing: 0.2,
  falloff: "smooth",
  symmetry: [],
  samples: [{ position: [0, 0, 0], pressure: 1 }],
};
edit("sculpt.stroke", {
  id: "sculpt",
  parameters: { mode: "grab", stroke, offset: [0, 1, 0] },
});
near(mesh.inspect("sculpt").bounds.max[1], 0.25);
p.undo({ requestId: "undo-sculpt", epoch: 1 });
assert.equal(p.getDocument("sculpt").hash, original.hash);
const uv = e.n.authoringUV.inspect(textured);
assert.equal(uv.degenerate, 0);
assert.equal(uv.islands, 6);
const evalMesh = mesh.evaluateContent(textured);
assert.equal(evalMesh.positions.length / 3, 36);
assert.equal(evalMesh.tangents.length, 144);
console.log(
  "Authoring geometry: primitive orientation, concave triangulation, mapped topology, dependency rollback, curves, workspaces, sculpt, UVs and evaluated corners passed.",
);

// Chained welds retain numeric interpolation order and independent corner data.
{
  const positions = [
    [0, 0, 0],
    [1, 0, 0],
    [1, 0, 1],
    [0, 0, 0],
    [1, 0, 1],
    [0, 0, 1],
    [0, 0, 0],
  ];
  const input = {
    vertices: positions.map((position, i) => ({ id: "w" + i, position })),
    faces: [
      { id: "wa", vertices: ["w0", "w1", "w2"], corners: ["a0", "a1", "a2"] },
      { id: "wb", vertices: ["w3", "w4", "w5"], corners: ["b0", "b1", "b2"] },
    ],
    attributes: [
      {
        id: "weight",
        domain: "vertex",
        arity: 1,
        values: Object.fromEntries(positions.map((_, i) => ["w" + i, [i]])),
      },
      {
        id: "uv0",
        domain: "corner",
        arity: 2,
        values: {
          a0: [0, 0],
          a1: [1, 0],
          a2: [1, 1],
          b0: [2, 0],
          b1: [2, 1],
          b2: [0, 1],
        },
      },
    ],
  };
  const before = JSON.stringify(input),
    result = editAuthoringTopology(input, {
      operation: "weld",
      pairs: [
        ["w3", "w6"],
        ["w6", "w0"],
        ["w4", "w2"],
      ],
      tolerance: 0,
    }).mesh;
  command("mesh.create", { id: "unwelded", mesh: input });
  edit("mesh.topology", {
    id: "unwelded",
    parameters: {
      operation: "weld",
      pairs: [
        ["w3", "w6"],
        ["w6", "w0"],
        ["w4", "w2"],
      ],
      tolerance: 0,
    },
  });
  assert.deepEqual(p.getDocument("unwelded").content, result);
  assert.equal(result.vertices.length, 4);
  assert.deepEqual(result.faces[1].vertices, ["w0", "w2", "w5"]);
  near(result.attributes[0].values.w0[0], 3);
  near(result.attributes[0].values.w2[0], 3);
  assert.deepEqual(result.attributes[1], input.attributes[1]);
  assert.equal(JSON.stringify(input), before);
  assert.throws(
    () =>
      editAuthoringTopology(input, {
        operation: "weld",
        pairs: [
          ["w0", "w3"],
          ["w3", "w0"],
        ],
        tolerance: 0,
      }),
    /Cyclic weld mapping/,
  );
}

{
  const grid = p.getDocument("grid").content;
  const ids = [...meshEdges(grid).keys()];
  const selection = { mode: "edge", ids: ids.slice(0, 1) };
  const edit = (action, ids) =>
    modifyAuthoringSelection(grid, selection, { action, ids }).ids;
  assert.deepEqual(edit("toggle", ids.slice(0, 2)), [ids[1]]);
  assert.deepEqual(edit("remove", [ids[0]]), []);
  assert.deepEqual(edit("add", [ids[1]]), ids.slice(0, 2).sort());
  assert.throws(() => edit("toggle", ["missing"]));
  assert.ok(edit("ring").length > 1);
  assert.ok(edit("loop").includes(ids[0]));
  assert.deepEqual(selection.ids, [ids[0]]);
}

// Contract discovery and direct APIs must agree with authored geometry.
{
  const {
    engine: { n },
    project,
    command,
    unchanged,
  } = authoringFixture();
  const plate = n.authoringMesh.branchPlate({
    width: 3,
    height: 2,
    depth: 0.25,
  });
  for (const [axis, extent] of [3, 0.25, 2].entries()) {
    const values = plate.vertices.map((v) => v.position[axis]);
    near(Math.max(...values) - Math.min(...values), extent);
  }
  const parameters = { type: "box", size: 2, height: 7 };
  command("mesh.primitive", { id: "tall", parameters });
  for (const invalid of [
    { type: "sphere", size: 3 },
    { type: "box", rings: 4 },
    { type: "grid", radius: 2 },
  ])
    unchanged(() =>
      command("mesh.primitive", { id: "invalid", parameters: invalid }),
    );
  const rings = [0, 1].map((y) =>
    [
      [0, y, 0],
      [1, y, 0],
      [1, y, 1],
      [0, y, 1],
    ].reverse(),
  );
  command("mesh.primitive", {
    id: "sections",
    parameters: { type: "loft", sections: rings },
  });
  command("assembly.set", {
    id: "scene",
    content: {
      units: { metersPerUnit: 0.1, upAxis: "Y", handedness: "right" },
      nodes: [
        { id: "a", name: "First", meshId: "tall" },
        { id: "b", name: "Duplicate", meshId: "tall" },
        {
          id: "c",
          name: "Offset",
          meshId: "tall",
          transform: { translation: [4, 0, 0] },
        },
        { id: "d", name: "Loft", meshId: "sections" },
      ],
    },
  });
  const before = project.getSnapshot();
  const report = n.authoringAssembly.inspect("scene");
  assert.deepEqual(report.coincident, [{ first: "a", duplicate: "b" }]);
  assert.ok(
    report.orientation.every((o) => o.closed && o.localSignedVolume > 0),
  );
  near(report.boundsMeters.size[1], 0.7);
  near(report.boundsMeters.size[0], 0.6);
  assert.deepEqual(project.getSnapshot(), before);
  for (const helper of project.helpers()) {
    assert.equal(typeof n[helper.api][helper.method], "function");
    assert.ok(!project.tools().some((t) => t.id === helper.id));
  }
  assert.ok(
    project.helpers().some((h) => h.id === "authoringAssembly.inspect"),
  );
  assert.throws(() => n.authoringMesh.branchPlate({ branches: 5 }));
  assert.throws(() => n.authoringMesh.loftSections({ rings, typo: 1 }));
  const box = project.getDocument("tall").content;
  assert.throws(() => n.authoringUV.inspect(box, { instanceSize: [1, 1, 1] }));
  const uv = (scale) =>
    n.authoringUV
      .project(box, { method: "spherical", scale })
      .attributes.find((a) => a.semantic === "uv" || a.id === "uv0");
  const unit = uv(1),
    twice = uv(2);
  assert.ok(unit && twice);
  for (const [id, pair] of Object.entries(unit.values))
    pair.forEach((value, i) => near(twice.values[id][i], 2 * value));
}

// Run the remaining topology selectors through revision-checked Project edits.
{
  const { project, command, edit } = authoringFixture();
  const create = (id, mesh) => command("mesh.create", { id, mesh });
  const apply = (id, parameters) => {
    edit("mesh.topology", { id, parameters });
    return project.getDocument(id).content;
  };
  create("open", open);
  assert.equal(
    apply("open", { operation: "fill", boundary: cube.faces[1].vertices }).faces
      .length,
    6,
  );
  create("bevel", cube);
  assert.equal(
    apply("bevel", { operation: "bevel", width: 0.1 }).faces.length,
    18,
  );
  create("loop", cube);
  assert.equal(
    apply("loop", { operation: "loop-cut", edges: [edges[0]], segments: 3 })
      .faces.length,
    14,
  );
  const plane = mesh.createPrimitive({ type: "plane" });
  create("plane", plane);
  const face = plane.faces[0];
  const cut = apply("plane", {
    operation: "knife",
    faces: [face.id],
    vertices: [face.vertices[0], face.vertices[2]],
  });
  const shared = [...meshEdges(cut).values()].find(
    (edge) => edge.uses.length === 2,
  );
  assert.equal(
    apply("plane", { operation: "dissolve", edges: [shared.id] }).faces.length,
    1,
  );
  const rings = [0, 1].map((y) => [
    [0, y, 0],
    [1, y, 0],
    [1, y, 1],
    [0, y, 1],
  ]);
  const solid = mesh.loftSections({ rings });
  const [lower, upper] = solid.faces;
  create("caps", { ...solid, faces: [lower, upper] });
  const joined = apply("caps", {
    operation: "bridge",
    pairs: [[...lower.vertices].reverse(), upper.vertices],
  });
  assert.ok(
    [...meshEdges(joined).values()].every((edge) => edge.uses.length === 2),
  );
}
// Large disconnected surfaces remain editable as one bounded mesh document.
{
 const vertices=[],faces=[];
 for(let i=0;i<50000;i++){const ids=[0,1,2].map(j=>'large-v'+(i*3+j));const x=i*2;vertices.push({id:ids[0],position:[x,0,0]},{id:ids[1],position:[x+1,0,0]},{id:ids[2],position:[x,0,1]});faces.push({id:'large-f'+i,vertices:ids,corners:ids.map(id=>id+'c')});}
 const large=normalizeAuthoringMesh({vertices,faces,attributes:[]});assert.equal(large.vertices.length,150000);assert.equal(large.faces.length,50000);
}
