const text = { type: "string", minLength: 1 },
  number = { type: "number" },
  revision = {
    type: "integer",
    minimum: 0,
    description:
      "Current target revision; 0 only for a document created earlier in this same transaction.",
  };
const tuple = (n) => ({
    type: "array",
    minItems: n,
    maxItems: n,
    items: number,
  }),
  ids = { type: "array", uniqueItems: true, items: text },
  object = { type: "object" };
// Discoverable contracts mirror the existing native normalizers. They describe
// portable authored data; host/provider schema restrictions belong in adapters.
const closed = (properties, required = []) => ({
  type: "object",
  properties,
  required,
  additionalProperties: false,
});
const nullable = (value) => ({ anyOf: [value, { type: "null" }] });
const ranged = (min, max) => ({ type: "number", minimum: min, maximum: max });
const transform = closed({
  translation: tuple(3),
  rotation: {
    ...tuple(4),
    description: "Quaternion [x,y,z,w], not Euler angles.",
  },
  scale: tuple(3),
});
const textureBinding = closed(
  {
    imageId: text,
    uvSet: { type: "integer", enum: [0] },
    wrapS: { enum: ["REPEAT", "CLAMP_TO_EDGE", "MIRRORED_REPEAT"] },
    wrapT: { enum: ["REPEAT", "CLAMP_TO_EDGE", "MIRRORED_REPEAT"] },
    magFilter: { enum: ["LINEAR", "NEAREST"] },
    minFilter: { enum: ["LINEAR", "NEAREST"] },
  },
  ["imageId"],
);
const graphNode = {
  anyOf: [
    closed({ id: text, type: { enum: ["constant"] }, value: tuple(4) }, [
      "id",
      "type",
      "value",
    ]),
    closed(
      {
        id: text,
        type: { enum: ["checker", "noise"] },
        scale: ranged(0.001, 10000),
        seed: { type: "integer", minimum: 0, maximum: 4294967295 },
        a: tuple(4),
        b: tuple(4),
      },
      ["id", "type", "scale", "a", "b"],
    ),
    closed(
      {
        id: text,
        type: { enum: ["multiply", "mix"] },
        a: text,
        b: text,
        factor: ranged(0, 1),
      },
      ["id", "type", "a", "b"],
    ),
  ],
};
const materialContent = closed({
  baseColor: { ...tuple(4), items: ranged(0, 1) },
  metallic: ranged(0, 1),
  roughness: ranged(0, 1),
  emissive: { ...tuple(3), items: ranged(0, 1) },
  normalScale: ranged(0, 10),
  occlusionStrength: ranged(0, 1),
  alphaMode: { enum: ["OPAQUE", "MASK", "BLEND"] },
  alphaCutoff: ranged(0, 1),
  doubleSided: { type: "boolean" },
  textures: closed(
    Object.fromEntries(
      ["baseColor", "metallicRoughness", "normal", "occlusion", "emissive"].map(
        (key) => [key, textureBinding],
      ),
    ),
  ),
  graph: nullable(
    closed(
      {
        nodes: { type: "array", maxItems: 256, items: graphNode },
        output: text,
      },
      ["nodes", "output"],
    ),
  ),
});
const assemblyNode = closed(
  {
    id: text,
    name: text,
    parent: nullable(text),
    transform,
    meshId: nullable(text),
    materials: ids,
    rigId: nullable(text),
    skinId: nullable(text),
    shapeId: nullable(text),
    animationIds: ids,
    visible: { type: "boolean" },
    export: { type: "boolean" },
    collection: text,
  },
  ["id", "name"],
);
const assemblyContent = closed(
  {
    nodes: { type: "array", maxItems: 100000, items: assemblyNode },
    units: closed(
      {
        metersPerUnit: ranged(1e-6, 1e6),
        upAxis: { enum: ["Y"] },
        handedness: { enum: ["right"] },
      },
      ["metersPerUnit", "upAxis", "handedness"],
    ),
    variants: {
      type: "array",
      items: closed({ id: text, visibleNodes: ids }, ["id", "visibleNodes"]),
    },
    cameras: {
      type: "array",
      items: closed(
        {
          id: text,
          nodeId: text,
          yfov: ranged(0.001, Math.PI - 0.001),
          near: ranged(1e-6, 1e9),
          far: ranged(1e-6, 1e12),
        },
        ["id", "nodeId", "yfov", "near", "far"],
      ),
    },
    lights: {
      type: "array",
      items: closed(
        {
          id: text,
          nodeId: text,
          type: { enum: ["directional", "point", "spot"] },
          color: { ...tuple(3), items: ranged(0, 1) },
          intensity: ranged(0, 1e9),
          range: ranged(1e-6, 1e9),
        },
        ["id", "nodeId", "type", "color", "intensity"],
      ),
    },
  },
  ["nodes"],
);
const requiredByOperation = {
  "code.set": ["id", "content"],
  "code.delete": ["id", "expectedRevision"],
  "code.edit": ["id", "expectedRevision", "edits"],
  "code.apply-edits": ["documents"],
  "code.rename": ["id", "expectedRevision", "path"],
  "importing.commit": ["documents", "provenance"],
  "mesh.create": ["id", "mesh"],
  "mesh.cube": ["id"],
  "mesh.primitive": ["id", "parameters"],
  "mesh.replace": ["id", "expectedRevision", "mesh"],
  "mesh.transform": ["id", "expectedRevision"],
  "mesh.topology": ["id", "expectedRevision", "parameters"],
  "mesh.attribute": ["id", "expectedRevision", "attribute"],
  "editing.select": ["id", "meshId", "mode", "ids"],
  "editing.object-select": ["id", "assemblyId", "ids"],
  "editing.modify": ["id", "expectedRevision", "action"],
  "workspace.open": ["id", "expectedRevision", "documentId"],
  "workspace.close": ["id", "expectedRevision", "documentId"],
  "curve.point": ["id", "expectedRevision", "point"],
  "curve.sweep": ["id", "outputId"],
  "sculpt.stroke": ["id", "expectedRevision", "parameters"],
  "uv.project": ["id", "expectedRevision"],
  "uv.unwrap": ["id", "expectedRevision"],
  "uv.pack": ["id", "expectedRevision"],
  "uv.transform": ["id", "expectedRevision"],
  "uv.seams": ["id", "expectedRevision", "edges"],
  "paint.fill": ["id", "expectedRevision", "layerId", "color"],
  "paint.stroke": ["id", "expectedRevision", "parameters"],
  "paint.bake": ["id", "expectedRevision", "materialId", "layerId"],
  "paint.bake-normal": ["id", "expectedRevision", "materialId", "layerId"],
  "paint.vertex-color": ["id", "expectedRevision", "values"],
  "rig.bone": ["id", "expectedRevision", "bone"],
  "rig.remove-bone": ["id", "expectedRevision", "boneId"],
  "skin.bind": ["id", "meshId", "rigId"],
  "skin.weights": ["id", "expectedRevision", "values"],
  "skin.paint": ["id", "expectedRevision", "boneId", "stroke"],
  "skin.smooth": ["id", "expectedRevision"],
  "skin.mirror": ["id", "expectedRevision", "parameters"],
  "skin.lock": ["id", "expectedRevision", "boneIds"],
  "animation.shape": ["id", "meshId", "keys"],
  "animation.key": ["id", "expectedRevision", "clipId", "trackId"],
  "animation.retarget": ["id", "outputId", "targetRigId", "mapping"],
  "animation.bake-constraints": ["id", "expectedRevision", "clipId"],
  "animation.bake-morph": ["id", "expectedRevision", "clipId"],
  "assembly.node": ["id", "expectedRevision", "node"],
  "assembly.duplicate": ["id", "expectedRevision", "nodeId", "newId"],
  "assembly.remove-node": ["id", "expectedRevision", "nodeId"],
  "assembly.scatter": ["id", "expectedRevision", "parameters"],
  "domain-composition.node": ["id", "expectedRevision", "node"],
  "domain-composition.remove-node": ["id", "expectedRevision", "nodeId"],
  "modifier.entry": ["id", "expectedRevision", "entry"],
  "modifier.reorder": ["id", "expectedRevision", "order"],
  "modifier.remove": ["id", "expectedRevision", "entryId"],
  "modifier.apply": ["id", "expectedRevision", "meshRevision"],
};
const numericFields = new Set(["size", "strength", "sampleRate", "removeTime"]),
  vectorFields = {
    translation: 3,
    rotation: 4,
    scale: 3,
    pivot: 3,
    color: 4,
    coordinateFrame: 16,
  },
  arrayFields = new Set(["ids", "edges", "boneIds", "order", "keys"]);
// A primitive has one contract per shape. Use these same field sets at execution.
const dimension = { ...ranged(1e-6, 1e9) },
  unit = { ...dimension, default: 1 };
const integer = (minimum, maximum) => ({ type: "integer", minimum, maximum });
const segments = { ...integer(3, 512), default: 32 },
  rings = { ...integer(3, 512), default: 16 };
const size = { ...dimension, default: 2 },
  subdivisions = { ...integer(1, 512), default: 1 };
const grid = { size, widthSegments: subdivisions, depthSegments: subdivisions };
const disc = { radius: unit, segments };
const cylinder = {
  ...disc,
  height: size,
  topRadius: {
    ...ranged(0, 1e9),
    description:
      "Defaults to the base radius for cylinders and zero for cones.",
  },
};
const plateExtent = ranged(1e-5, 1e6);
const shapes = {
  box: { size, width: dimension, height: dimension, depth: dimension },
  plane: grid,
  grid,
  circle: disc,
  disc,
  cylinder,
  cone: cylinder,
  sphere: { ...disc, rings, height: dimension },
  torus: {
    ...disc,
    rings,
    height: dimension,
    minorRadius: {
      type: "number",
      minimum: 1e-6,
      default: 0.35,
      description: "At most 0.999999 times the major radius.",
    },
  },
  loft: {
    sections: {
      type: "array",
      minItems: 2,
      maxItems: 33331,
      items: { type: "array", minItems: 3, maxItems: 512, items: tuple(3) },
      description:
        "Matching ordered XYZ rings. Closed lofts need at least three rings. (ring count + 2) times section size must fit 100000 vertices.",
    },
    closed: { type: "boolean", default: false },
    bevel: { ...ranged(0, 0.45), default: 0 },
  },
  branchPlate: {
    width: { ...plateExtent, default: 1 },
    height: { ...plateExtent, default: 1 },
    depth: { ...plateExtent, default: 0.1 },
    count: { ...integer(2, 64), default: 2 },
    web: { ...ranged(0.01, 0.99), default: 0.35 },
    gap: { ...ranged(0.01, 0.99), default: 0.4 },
  },
};
export function primitiveFields(type) {
  return Object.hasOwn(shapes, type)
    ? ["type", ...Object.keys(shapes[type])]
    : null;
}
const primitiveSchema = {
  type: "object",
  required: ["type"],
  properties: { type: { enum: Object.keys(shapes) } },
  oneOf: Object.entries(shapes).map(([type, fields]) => {
    const spec = closed(
      { type: { enum: [type] }, ...fields },
      type === "loft" ? ["type", "sections"] : ["type"],
    );
    if (type === "loft")
      spec.allOf = [
        {
          if: { properties: { closed: { const: true } }, required: ["closed"] },
          then: {
            properties: {
              sections: { type: "array", minItems: 3 },
              bevel: { const: 0 },
            },
          },
        },
      ];
    return spec;
  }),
};
const selected = { ...ids, minItems: 1 },
  single = { ...selected, maxItems: 1 },
  faces = { faces: selected };
const topologyProfiles = {
  delete: faces,
  extract: faces,
  duplicate: { ...faces, offset: tuple(3) },
  split: { ...faces, offset: tuple(3) },
  triangulate: { faces: ids },
  weld: {
    pairs: {
      type: "array",
      minItems: 1,
      items: { type: "array", items: text, minItems: 2, maxItems: 2 },
    },
    tolerance: { ...ranged(0, 1e6), default: 1e-6 },
  },
  fill: { boundary: { ...ids, minItems: 3 } },
  extrude: { ...faces, offset: tuple(3) },
  inset: { faces: single, factor: { ...ranged(1e-6, 0.999999), default: 0.8 } },
  "subdivide-edge": { edges: selected, segments: integer(2, 64) },
  bridge: {
    pairs: {
      type: "array",
      items: { ...ids, minItems: 3 },
      minItems: 2,
      maxItems: 2,
    },
  },
  knife: { faces: single, vertices: { ...ids, minItems: 2, maxItems: 2 } },
  dissolve: { edges: { ...selected, minItems: 1, maxItems: 256, uniqueItems: true } },
  "loop-cut": { edges: single, segments: integer(2, 32) },
  bevel: { edges: selected, width: { ...ranged(1e-6, 1e6), default: 0.1 } },
};
const topologySchema = {
  type: "object",
  properties: { operation: { enum: Object.keys(topologyProfiles) } },
  required: ["operation"],
  oneOf: Object.entries(topologyProfiles).map(([operation, fields]) => {
    const required = Object.keys(fields).filter(
      (k) =>
        ["faces", "edges", "pairs", "boundary", "vertices"].includes(k) &&
        !["triangulate", "bevel"].includes(operation),
    );
    return closed(
      { operation: { enum: [operation] }, prefix: text, ...fields },
      ["operation", ...required],
    );
  }),
};
export function topologyFields(operation) {
  return Object.hasOwn(topologyProfiles, operation)
    ? ["operation", "prefix", ...Object.keys(topologyProfiles[operation])]
    : ["operation"];
}
const nested = {
  "mesh.primitive": primitiveSchema,
  "mesh.topology": topologySchema,
  "assembly.scatter": {
    type: "object",
    required: ["surfaceNodeId", "prototypeNodeId", "count", "prefix"],
    additionalProperties: false,
    properties: {
      surfaceNodeId: text,
      prototypeNodeId: text,
      count: { type: "integer", minimum: 1, maximum: 10000 },
      seed: { type: "integer", minimum: 0, maximum: 4294967295, default: 0 },
      prefix: text,
      minDistance: { ...ranged(0, 1e6), default: 0 },
      normalYMin: { ...number, minimum: -1, maximum: 1, default: -1 },
      offset: { ...ranged(-1e6, 1e6), default: 0 },
      scaleRange: { ...tuple(2), items: ranged(1e-6, 1e6) },
      densityAttribute: text,
      spacingGroup: text,
    },
  },
  "skin.smooth": {
    type: "object",
    additionalProperties: false,
    properties: {
      vertices: ids,
      iterations: { type: "integer", minimum: 1, maximum: 32, default: 1 },
      factor: { ...number, minimum: 0, maximum: 1, default: 0.5 },
    },
  },
  "skin.mirror": {
    type: "object",
    required: ["boneMap"],
    additionalProperties: false,
    properties: {
      axis: { enum: [0, 1, 2], default: 0 },
      direction: { enum: [-1, 1], default: 1 },
      tolerance: { ...number, minimum: 1e-9, maximum: 1, default: 1e-5 },
      boneMap: { type: "object", additionalProperties: text },
    },
  },
};
// Map-shaped inputs deliberately use additionalProperties. Their keys are authored IDs.
const list = (items, minItems = 0, maxItems) => ({
  type: "array",
  items,
  minItems,
  ...(maxItems === undefined ? {} : { maxItems }),
});
const dict = (additionalProperties) => ({
  type: "object",
  additionalProperties,
});
const choices = (...values) => ({ enum: values });
const bool = { type: "boolean" },
  positive = { type: "number", minimum: 0 },
  natural = { type: "integer", minimum: 0 },
  axis = choices(0, 1, 2),
  ratio = ranged(0, 1),
  xyz = tuple(3),
  rgba = { ...tuple(4), items: ratio };
const reference = closed({ id: text, kind: text }, ["id", "kind"]);
const attribute = closed(
  {
    id: text,
    domain: choices("vertex", "edge", "corner", "face"),
    arity: integer(1, 16),
    values: dict(list(number, 1, 16)),
  },
  ["id", "domain", "arity", "values"],
);
const mesh = closed(
  {
    vertices: list(
      closed({ id: text, position: xyz }, ["id", "position"]),
      0,
      200000,
    ),
    faces: list(
      closed({ id: text, vertices: list(text, 3), corners: list(text, 3) }, [
        "id",
        "vertices",
      ]),
      0,
      300000,
    ),
    attributes: list(attribute),
  },
  ["vertices", "faces"],
);
const stroke = closed(
  {
    radius: dimension,
    strength: ranged(-10, 10),
    spacing: ranged(0.001, 1),
    falloff: choices("constant", "linear", "smooth"),
    symmetry: { ...list(axis, 0, 3), uniqueItems: true },
    samples: list(
      closed({ position: xyz, pressure: ratio }, ["position"]),
      1,
      10000,
    ),
  },
  ["samples"],
);
const point = closed({ id: text, position: xyz, in: xyz, out: xyz }, [
  "id",
  "position",
]);
const layer = closed(
  {
    id: text,
    opacity: ratio,
    blend: choices("normal", "multiply", "add"),
    color: rgba,
    tiles: {
      ...dict({ type: "string", pattern: "^[0-9a-f]{32768}$" }),
      description:
        "Map x:y tile coordinates to lowercase hexadecimal RGBA8 data for 64 by 64 pixels.",
    },
  },
  ["id", "opacity", "blend", "color", "tiles"],
);
const image = closed(
  {
    width: integer(1, 4096),
    height: integer(1, 4096),
    colorSpace: choices("srgb", "linear"),
    layers: list(layer, 1, 16),
  },
  ["width", "height", "colorSpace", "layers"],
);
const bone = closed(
  {
    id: text,
    name: text,
    parent: nullable(text),
    rest: transform,
    length: ranged(1e-6, 1e6),
  },
  ["id", "name", "parent"],
);
const constraint = {
  oneOf: Object.entries({
    limit: { min: xyz, max: xyz, rotationAngle: ranged(0, Math.PI) },
    copy: { targetId: text },
    "look-at": { target: xyz },
    ik: {
      chain: { ...ids, minItems: 2, maxItems: 16 },
      target: xyz,
      iterations: natural,
      tolerance: positive,
    },
  }).map(([type, x]) =>
    closed({ type: choices(type), boneId: text, ...x }, [
      "type",
      "boneId",
      ...Object.keys(x).filter(
        (k) => !["rotationAngle", "iterations", "tolerance"].includes(k),
      ),
    ]),
  ),
};
const weights = dict(
  list(closed({ boneId: text, weight: ratio }, ["boneId", "weight"]), 1, 32),
);
const matrix = tuple(16),
  digest = { type: "string", pattern: "^sha256:[0-9a-f]{64}$" };
const skin = closed(
  {
    meshId: text,
    rigId: text,
    meshTopologyHash: digest,
    rigRestHash: digest,
    meshBindMatrix: matrix,
    inverseBindMatrices: dict(matrix),
    weights,
    locked: ids,
    unweightedPolicy: choices("reject"),
  },
  [
    "meshId",
    "rigId",
    "meshTopologyHash",
    "rigRestHash",
    "meshBindMatrix",
    "inverseBindMatrices",
    "weights",
  ],
);
const rate = integer(1, 240),
  components = list(number, 1, 4);
const key = closed(
  {
    time: positive,
    value: components,
    inTangent: components,
    outTangent: components,
  },
  ["time", "value"],
);
const track = closed(
  {
    id: text,
    target: text,
    property: choices("translation", "rotation", "scale", "weight"),
    interpolation: choices("STEP", "LINEAR", "CUBICSPLINE"),
    keys: list(key, 1),
  },
  ["id", "target", "property", "interpolation", "keys"],
);
const clip = closed(
  {
    id: text,
    name: text,
    duration: ranged(0, 86400),
    tracks: list(track),
    bake: closed({
      rigHash: digest,
      sampleRate: rate,
      maximumTranslationError: positive,
      maximumAngleError: positive,
      maximumScaleError: positive,
    }),
  },
  ["id", "name", "duration", "tracks"],
);
const animation = closed(
  {
    rigId: nullable(text),
    shapeId: nullable(text),
    clips: list(clip, 1),
    poses: list(closed({ id: text, bones: dict(transform) }, ["id", "bones"])),
    arrangements: list(
      closed(
        { clipId: text, start: number, in: number, out: number, speed: number },
        ["clipId"],
      ),
    ),
  },
  ["clips"],
);
const modifierParameters = {
  mirror: { axis, offset: number, tolerance: ranged(1e-12, 0.1), merge: bool },
  array: { count: integer(1, 1024), offset: xyz },
  subdivision: { levels: integer(1, 4) },
  solidify: { thickness: ranged(1e-6, 1e6) },
  smooth: { iterations: integer(1, 64), factor: ratio, preserveBoundary: bool },
  shrinkwrap: { targetId: text, offset: ranged(-1e6, 1e6), strength: ratio },
  deform: {
    mode: choices("twist", "taper", "bend"),
    axis,
    amount: ranged(-1000, 1000),
  },
  boolean: {
    targetId: text,
    operation: choices("union", "difference", "intersection"),
    tolerance: ranged(1e-10, 0.01),
    materialOffset: integer(0, 65535),
  },
  decimation: { ratio: ranged(0.05, 1), preserveBoundary: bool },
  remesh: { iterations: integer(1, 3), relaxation: ranged(0, 0.5) },
};
export const modifierTypes = Object.freeze(Object.keys(modifierParameters));
export function modifierFields(type) {
  return Object.hasOwn(modifierParameters, type)
    ? Object.keys(modifierParameters[type])
    : null;
}
const entry = {
  oneOf: Object.entries(modifierParameters).map(([type, fields]) =>
    closed(
      {
        id: text,
        type: choices(type),
        enabled: bool,
        parameters: closed(fields, fields.targetId ? ["targetId"] : []),
      },
      fields.targetId ? ["id", "type", "parameters"] : ["id", "type"],
    ),
  ),
};
const compositionNode = closed(
  {
    id: text,
    kind: text,
    registryId: text,
    parentNodeId: nullable(text),
    order: natural,
    enabled: bool,
    labelOverride: nullable(text),
    config: {
      type: "object",
      description:
        "Use the configuration schema of the selected trusted registry entry.",
    },
  },
  ["id"],
);
const steps = list(
  closed(
    {
      id: text,
      operations: list(
        closed(
          {
            id: text,
            args: {
              type: "object",
              description: "Use the referenced command inputSchema.",
            },
          },
          ["id"],
        ),
        1,
        256,
      ),
    },
    ["id", "operations"],
  ),
);
const instanceScale = {
  ...xyz,
  items: { anyOf: [ranged(-1e9, -1e-9), ranged(1e-9, 1e9)] },
  description:
    "Effective XYZ scale. Absolute components must be between 1e-9 and 1e9.",
};
const packing = {
  resolution: { ...integer(16, 8192), default: 1024 },
  padding: { ...integer(1, 128), default: 4 },
};
const projection = closed({
  method: {
    ...choices("planar", "face", "cylindrical", "spherical", "toroidal"),
    default: "planar",
  },
  axis,
  instanceScale,
  scale: ranged(1e-9, 1e9),
  majorRadius: ranged(1e-9, 1e9),
});
projection.allOf = [
  {
    if: { properties: { method: { const: "face" } }, required: ["method"] },
    then: { not: { required: ["axis"] } },
  },
  {
    if: { required: ["majorRadius"] },
    then: {
      properties: { method: { const: "toroidal" } },
      required: ["method"],
    },
  },
];
const contracts = {
  "animation.bake-constraints": { sampleRate: rate },
  "animation.bake-morph": { sampleRate: rate },
  "animation.set": { content: animation },
  "animation.key": { key },
  "animation.retarget": {
    mapping: dict(text),
    parameters: closed({ scale: ranged(1e-6, 1e6), sampleRate: rate }),
  },
  "animation.shape": {
    keys: list(
      closed({ id: text, weight: number, deltas: dict(xyz) }, ["id", "deltas"]),
    ),
  },
  "brush.set": { content: stroke },
  "code.set": {
    content: closed(
      {
        path: text,
        language: { type: "string", pattern: "^[a-z][a-z0-9.+#-]{0,31}$" },
        text: { type: "string", maxLength: 1048576 },
        encoding: choices("utf-8"),
        lineEnding: choices("lf", "crlf", "preserve"),
      },
      ["path", "language", "text"],
    ),
  },
  "curve.point": { point },
  "curve.set": {
    content: closed(
      {
        type: choices("polyline", "bezier"),
        closed: bool,
        points: list(point, 2, 10000),
        resolution: integer(1, 256),
        tolerance: ranged(1e-8, 1e3),
      },
      ["type", "closed", "points"],
    ),
  },
  "curve.sweep": {
    parameters: closed({
      radius: ranged(1e-6, 1e6),
      sides: integer(3, 256),
      caps: bool,
    }),
  },
  "domain-composition.node": { node: compositionNode },
  "domain-composition.set": {
    content: closed(
      {
        schema: text,
        id: text,
        revision: natural,
        registryHash: text,
        rootNodeId: text,
        nodes: list(compositionNode, 1, 1024),
      },
      ["id", "rootNodeId", "nodes"],
    ),
  },
  "mesh.attribute": { attribute },
  "mesh.create": { mesh },
  "mesh.replace": { mesh },
  "mesh.cube": { size },
  "mesh.transform": {
    selection: closed(
      { mode: choices("object", "vertex", "edge", "face"), ids },
      ["mode"],
    ),
  },
  "modifier.entry": { entry },
  "modifier.set": {
    content: closed({ meshId: text, stack: list(entry, 0, 32) }, [
      "meshId",
      "stack",
    ]),
  },
  "paint.set": { content: image },
  "paint.fill": { color: rgba },
  "paint.bake-normal": { strength: ranged(0, 10) },
  "paint.stroke": {
    parameters: closed(
      { layerId: text, stroke, color: rgba, cloneOffset: tuple(2) },
      ["layerId", "stroke"],
    ),
  },
  "paint.vertex-color": { values: dict(rgba) },
  "publishing.set": {
    content: closed(
      {
        assemblyId: text,
        variantId: nullable(text),
        maxInfluences: choices(4),
        allowWeightReduction: bool,
        smooth: bool,
        sharpAngle: number,
        focusMeshIds: list(text, 1, 20),
      },
      ["assemblyId"],
    ),
  },
  "rig.bone": { bone },
  "rig.set": {
    content: closed(
      { bones: list(bone, 1, 512), constraints: list(constraint, 0, 512) },
      ["bones"],
    ),
  },
  "sculpt.stroke": {
    parameters: closed(
      {
        mode: choices("grab", "inflate", "smooth", "flatten", "mask"),
        stroke,
        offset: xyz,
        normal: xyz,
        planePoint: xyz,
        layerStrength: ratio,
      },
      ["mode", "stroke"],
    ),
  },
  "sequence.set": {
    content: closed({
      before: steps,
      during: steps,
      after: steps,
      maxAttempts: integer(1, 16),
    }),
  },
  "skin.bind": {
    parameters: closed({
      power: ranged(1, 8),
      smoothing: integer(0, 16),
      maxInfluences: integer(1, 32),
      meshBindMatrix: matrix,
    }),
  },
  "skin.paint": { stroke },
  "skin.set": { content: skin },
  "skin.weights": { values: weights },
  "uv.project": { parameters: projection },
  "uv.pack": { parameters: closed({ ...packing, separateFaces: bool }) },
  "uv.transform": {
    parameters: closed({
      faces: ids,
      translation: tuple(2),
      scale: tuple(2),
      rotation: number,
      pivot: tuple(2),
    }),
  },
  "uv.unwrap": { parameters: closed({ ...packing, instanceScale }) },
  "workspace.set": {
    content: closed(
      {
        open: list(reference),
        active: nullable(text),
        mode: choices(
          "object",
          "vertex",
          "edge",
          "face",
          "sculpt",
          "paint",
          "pose",
          "animation",
        ),
        views: list(
          closed({ id: text, kind: text, name: text }, ["id", "kind", "name"]),
        ),
        tool: nullable(text),
      },
      ["open", "active", "mode", "views", "tool"],
    ),
  },
};

export function authoringToolInputSchema(id, fields) {
  const required = (
      id.endsWith(".set")
        ? ["id", "content"]
        : id.endsWith(".delete")
          ? ["id", "expectedRevision"]
          : (requiredByOperation[id] ?? ["id"])
    ).filter((field) => fields.includes(field)),
    properties = Object.fromEntries(
      fields.map((field) => [
        field,
        field === "expectedRevision" || field === "meshRevision"
          ? revision
          : vectorFields[field]
            ? tuple(vectorFields[field])
            : arrayFields.has(field)
              ? field === "keys"
                ? { type: "array", items: object }
                : ids
              : numericFields.has(field)
                ? number
                : field === "proportionalRadius"
                  ? { ...number, minimum: 0 }
                  : field === "parameters"
                    ? (nested[id] ?? {
                        ...object,
                        description: `Parameters for ${id}; call preview to validate its documented profile.`,
                      })
                    : [
                          "content",
                          "mesh",
                          "attribute",
                          "selection",
                          "point",
                          "bone",
                          "node",
                          "entry",
                          "key",
                          "mapping",
                          "values",
                          "stroke",
                          "reference",
                        ].includes(field)
                      ? object
                      : text,
      ]),
    );
  if (id === "material.set" && properties.content)
    properties.content = materialContent;
  if (id === "assembly.set" && properties.content)
    properties.content = assemblyContent;
  if (id === "assembly.node" && properties.node) properties.node = assemblyNode;
  if (id.startsWith("code.")) {
    if (properties.edits)
      properties.edits = {
        type: "array",
        maxItems: 10000,
        items: {
          type: "object",
          required: ["start", "end", "text"],
          additionalProperties: false,
          properties: {
            start: { type: "integer", minimum: 0 },
            end: { type: "integer", minimum: 0 },
            text: { type: "string" },
          },
        },
      };
    if (properties.documents)
      properties.documents = list(
        closed(
          {
            id: text,
            expectedRevision: { ...revision, minimum: 1 },
            edits: authoringToolInputSchema("code.edit", ["edits"]).properties
              .edits,
          },
          ["id", "expectedRevision", "edits"],
        ),
        1,
        256,
      );
    if (
      properties.expectedRevision &&
      (id === "code.edit" || id === "code.rename")
    )
      properties.expectedRevision = { ...revision, minimum: 1 };
  }
  if (id === "importing.commit") {
    properties.documents = {
      type: "array",
      minItems: 1,
      maxItems: 10000,
      items: {
        type: "object",
        required: ["id", "kind", "content"],
        additionalProperties: false,
        properties: { id: text, kind: text, content: object },
      },
    };
    properties.provenance = {
      type: "object",
      properties: {
        format: text,
        provider: text,
        profile: text,
        sourceHash: text,
        resourceHashes: {
          description: "Provider resource hashes bound to the import request.",
        },
      },
      description: "Import provider and source identities.",
    };
  }
  if (properties.mode)
    properties.mode = { enum: ["object", "vertex", "edge", "face"] };
  if (properties.action)
    properties.action = {
      enum: [
        "add",
        "remove",
        "toggle",
        "expand",
        "contract",
        "connected",
        "loop",
        "ring",
      ],
    };
  if (Object.hasOwn(contracts, id))
    for (const [field, schema] of Object.entries(contracts[id]))
      if (Object.hasOwn(properties, field)) properties[field] = schema;
  return {
    type: "object",
    additionalProperties: false,
    required,
    properties,
    ...(id === "animation.key"
      ? { oneOf: [{ required: ["key"] }, { required: ["removeTime"] }] }
      : {}),
  };
}
export function authoringToolOwnership(id, declared) {
  const domain = id.split(".")[0];
  if (id === "code.apply-edits")
    return { reads: ["code"], writes: ["code"], atomic: true };
  if (id === "importing.commit")
    return {
      reads: ["project"],
      writes: [
        "mesh",
        "material",
        "image",
        "rig",
        "skin",
        "shape",
        "animation",
        "assembly",
      ],
      atomic: true,
    };
  if (id === "curve.sweep")
    return { reads: ["curve"], writes: ["mesh"], atomic: true };
  if (id === "animation.shape")
    return { reads: ["mesh"], writes: ["shape"], atomic: true };
  if (id === "paint.vertex-color")
    return { reads: ["mesh"], writes: ["mesh"], atomic: true };
  if (["mesh", "uv", "sculpt"].includes(domain))
    return { reads: ["mesh"], writes: ["mesh"], atomic: true };
  if (domain === "modifier" && id.endsWith(".apply"))
    return {
      reads: ["modifier", "mesh"],
      writes: ["modifier", "mesh"],
      atomic: true,
    };
  if (domain === "editing")
    return {
      reads: ["mesh", "assembly", "selection", "object-selection"],
      writes:
        id === "editing.object-select" ? ["object-selection"] : ["selection"],
      atomic: true,
    };
  if (
    declared?.reads &&
    declared?.writes &&
    !["skin", "animation", "paint", "assembly"].includes(domain)
  )
    return declared;
  return {
    reads: {
      skin: ["skin", "mesh", "rig"],
      animation: ["animation", "rig", "shape"],
      paint: ["image", "material"],
      assembly: [
        "assembly",
        "mesh",
        "material",
        "rig",
        "skin",
        "shape",
        "animation",
      ],
    }[domain] ?? [domain],
    writes: [domain === "paint" ? "image" : domain],
    atomic: true,
  };
}

// Direct APIs are read-only with respect to Project. These are not operation IDs.
const helper = (
  api,
  method,
  relatedTo,
  signature,
  description,
  options,
  result,
) => ({
  id: api + "." + method,
  api,
  method,
  relatedTo,
  signature,
  description,
  options,
  result,
  writes: [],
  execution: "direct-api",
  documentation: "AUTHORING.md#direct-authoring-helpers",
});
const { sections, closed: join, bevel } = shapes.loft;
const helpers = [
  helper(
    "authoringAssembly",
    "inspect",
    "assembly.set",
    "(id, options?)",
    "Inspect coincident static meshes, local signed volumes and included world bounds in meters. Two million triangle limit. Animated, skinned and shape-bound nodes are listed separately.",
    closed({ variantId: nullable(text) }),
    "boundsMeters, coincident, orientation, excluded, triangles, instances",
  ),
  helper(
    "authoringMesh",
    "loftSections",
    "mesh.primitive",
    "({rings, closed?, bevel?})",
    "Connect matching XYZ sections. Closed sections require three rings and no end bevel.",
    closed({ rings: sections, closed: join, bevel }, ["rings"]),
    "mesh",
  ),
  helper(
    "authoringMesh",
    "branchPlate",
    "mesh.primitive",
    "(options?)",
    "Create a connected web with branches spaced along X, extending along Z with thickness along Y.",
    closed(shapes.branchPlate),
    "mesh",
  ),
  helper(
    "authoringMesh",
    "fitSurface",
    "mesh.transform",
    "(child, parent, options?)",
    "Sample vertex-to-triangle distances in shared coordinates. Does not solve penetration or edge-edge minima.",
    closed({ clearance: number, maxDistance: positive }),
    "translation, distance, normal",
  ),
  helper(
    "authoringMesh",
    "seatOnSurface",
    "mesh.transform",
    "(child, parent, options?)",
    "Place a mesh from a signed axis. Check the resulting contact and clearance.",
    closed({
      axis,
      sign: choices(-1, 1),
      anchor: { ...tuple(2), items: ranged(-1, 1) },
      clearance: positive,
    }),
    "mesh, translation, normal",
  ),
  helper(
    "authoringUV",
    "inspect",
    "uv.project",
    "(mesh, options?)",
    "Inspect islands, overlap and triangle stretch with optional effective XYZ scale.",
    closed({ instanceScale }),
    "UV diagnostics",
  ),
  helper(
    "authoringPaint",
    "bakeSubstrate",
    "paint.set",
    "(options?)",
    "Generate deterministic repeating image documents. Occlusion represents local relief only.",
    closed({
      pattern: choices(
        "grain",
        "brush",
        "mineral",
        "weave",
        "coat",
        "pores",
        "mould",
        "clear",
        "glaze",
      ),
      resolution: { ...integer(64, 1024), multipleOf: 64, default: 128 },
      seed: integer(0, 2147483647),
      relief: ratio,
      roughness: ratio,
      metallic: ratio,
    }),
    "baseColor, metallicRoughness, normal",
  ),
];
export function relatedAuthoringHelpers(id) {
  return helpers.filter((item) => item.relatedTo === id);
}
