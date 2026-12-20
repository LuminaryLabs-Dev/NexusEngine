// Native declarations are intentionally independent of evidence and host policy.
// Entries cover only built-in IDs. Extensions supply their own descriptions.
const documents = {
  animation: [
    "animation",
    "Use unique clips in seconds with a rig or shape source.",
  ],
  assembly: [
    "assembly",
    "Use a right-handed Y-up hierarchy with unique node IDs and existing document references.",
  ],
  brush: [
    "brush",
    "Use 1–10000 ordered pressure samples and distinct symmetry axes.",
  ],
  code: [
    "code",
    "Use relative portable paths and at most 1048576 UTF-16 code units of UTF-8 source.",
  ],
  curve: [
    "curve",
    "Use 2–10000 control points, at least three for a closed curve.",
  ],
  "domain-composition": [
    "composition tree",
    "References must resolve against the trusted registry.",
  ],
  material: [
    "PBR material",
    "Only UV set zero and supported graph nodes are accepted. Bake procedural color before export.",
  ],
  modifier: [
    "modifier stack",
    "At most 32 entries. The mesh stays editable until apply.",
  ],
  paint: [
    "image",
    "Use 1–16 layers with 64×64 RGBA8 tiles, up to 4096 pixels per axis.",
  ],
  publishing: [
    "publishing profile",
    "References an assembly. Four delivery influences per vertex.",
  ],
  rig: ["rig", "Use 1–512 bones with unique IDs and acyclic rest transforms."],
  sequence: [
    "sequence",
    "Finite before, during and after steps. Execution requires explicit advancement.",
  ],
  skin: [
    "skin",
    "Topology, bind matrices and rig rest identity must agree with the linked sources.",
  ],
  workspace: [
    "workspace",
    "Open documents and views are references. The active document must be open.",
  ],
};
const commands = {
  "animation.bake-constraints": [
    "Sample rig constraints into clip tracks.",
    "Continuous skeletal tracks only. Sample rate is 1–240 Hz.",
  ],
  "animation.bake-morph": [
    "Resample morph weights in a clip.",
    "Sample rate is 1–240 Hz. Sampled weight error must stay within 0.001.",
  ],
  "animation.key": [
    "Insert, replace or remove a track key at a time in seconds.",
    "Key dimensions must match the property. Editing invalidates previous bake evidence.",
  ],
  "animation.retarget": [
    "Map animation from a source rig to a new animation document.",
    "Requires a one-to-one rest-aligned bone mapping.",
  ],
  "animation.shape": [
    "Author relative vertex displacement keys.",
    "Keys bind to a specific mesh topology.",
  ],
  "assembly.node": [
    "Insert or replace one assembly node by ID.",
    "Parent references must resolve without cycles.",
  ],
  "assembly.duplicate": [
    "Copy an assembly instance with a new ID.",
    "Referenced mesh and material documents remain shared.",
  ],
  "assembly.remove-node": [
    "Remove one assembly node.",
    "Resolve remaining child, camera, light and variant references in the transaction.",
  ],
  "assembly.scatter": [
    "Place deterministic copies of a prototype on a mesh surface.",
    "Static prototype only. Density, spacing and orientation filters can prevent placement.",
  ],
  "code.edit": [
    "Apply a list of source replacements.",
    "Offsets use UTF-16 code units. Overlaps and split surrogate pairs reject.",
  ],
  "code.apply-edits": [
    "Apply revision-bound edits across source documents atomically.",
    "Use distinct documents and nonoverlapping UTF-16 ranges.",
  ],
  "code.rename": [
    "Change the path of an existing code document.",
    "Use a portable relative path. This does not rewrite imports.",
  ],
  "curve.point": [
    "Update a control point by ID.",
    "Point coordinates and handles use curve-local XYZ.",
  ],
  "curve.sweep": [
    "Sweep a tube along a curve into a new mesh.",
    "Use 3–256 sides. Avoid cusps and keep the generated mesh within 100000 vertices.",
  ],
  "domain-composition.node": [
    "Insert or replace a composition node.",
    "Registry identity, parents and configuration must remain valid.",
  ],
  "domain-composition.remove-node": [
    "Remove a composition node by ID.",
    "The remaining composition must form a valid tree.",
  ],
  "editing.select": [
    "Record a selection on a mesh.",
    "Element IDs must still exist in the selected domain.",
  ],
  "editing.object-select": [
    "Select assembly instances by node ID.",
    "References assembly nodes, not source mesh vertices.",
  ],
  "editing.modify": [
    "Change a saved mesh selection using adjacency or explicit IDs.",
    "Loop and ring traversal depend on quad connectivity.",
  ],
  "importing.commit": [
    "Commit staged canonical documents and return provenance.",
    "Import providers decode bytes separately. All references must resolve together.",
  ],
  "mesh.create": [
    "Create a mesh from indexed polygon data.",
    "Use unique vertices, faces and corners with consistent winding.",
  ],
  "mesh.replace": [
    "Replace an existing mesh at its current revision.",
    "Reconcile dependent selections, skin and shape sources in the same transaction.",
  ],
  "mesh.cube": [
    "Create a cube centered on the origin.",
    "Size is the full edge length in document units.",
  ],
  "mesh.primitive": [
    "Create a mesh from a shape-specific profile.",
    "Choose exactly one parameter branch by type. Loft rings require matching point counts.",
  ],
  "mesh.attribute": [
    "Add or replace a named mesh attribute.",
    "Reserved names have fixed element domains and arities.",
  ],
  "mesh.transform": [
    "Transform selected geometry in a pivot or coordinate frame.",
    "Rotation is an XYZW quaternion. The resulting polygons must remain valid.",
  ],
  "modifier.entry": [
    "Insert or update a modifier entry.",
    "Each type accepts only its own parameters.",
  ],
  "modifier.remove": [
    "Remove a modifier entry by ID.",
    "Edits the stack without baking evaluated geometry.",
  ],
  "modifier.reorder": [
    "Set the modifier evaluation order.",
    "Provide a complete permutation of entry IDs.",
  ],
  "paint.bake": [
    "Bake material graph color into a layer.",
    "Synchronous baking is limited to one megapixel.",
  ],
  "paint.bake-normal": [
    "Bake a tangent normal layer from material height.",
    "Strength is between 0 and 10. Use a linear target for normals.",
  ],
  "paint.fill": [
    "Fill a layer with a constant RGBA color.",
    "Replaces existing pixel tiles for the target layer.",
  ],
  "paint.stroke": [
    "Paint or clone pixels on an image layer.",
    "Use pixel-space brush samples and a layer ID.",
  ],
  "paint.vertex-color": [
    "Update mesh vertex colors.",
    "RGBA components must be in [0,1]. The target is a mesh.",
  ],
  "rig.bone": [
    "Insert or update a bone by ID.",
    "Parents must resolve and cannot form cycles.",
  ],
  "rig.remove-bone": [
    "Remove a bone by ID.",
    "Resolve dependent constraints, weights and animation targets.",
  ],
  "sculpt.stroke": [
    "Apply a brush displacement or mask to a mesh.",
    "Fixed topology. Unsupported polygon deformation rejects.",
  ],
  "skin.bind": [
    "Generate weights from mesh vertices and rig segments.",
    "Use 1–32 influences. Binding records topology and rest identities.",
  ],
  "skin.weights": [
    "Edit influences by vertex ID.",
    "Weights must be valid for the rig. Locked influences are protected.",
  ],
  "skin.paint": [
    "Paint the weight of one bone with a brush.",
    "The selected influence must be unlocked.",
  ],
  "skin.lock": [
    "Set locked bone influences.",
    "Use distinct bone IDs from the bound rig.",
  ],
  "skin.mirror": [
    "Transfer weights to reflected vertices.",
    "Requires a bone mapping and vertices within mirror tolerance.",
  ],
  "skin.smooth": [
    "Diffuse weights across adjacent vertices.",
    "Use 1–32 iterations. Locked influences are preserved.",
  ],
  "uv.project": [
    "Generate corner UVs from mesh positions.",
    "Use instanceScale for a flat scaled instance. Face projection may overlap.",
  ],
  "uv.pack": [
    "Pack existing UV islands into padded cells.",
    "Resolution and padding must leave a positive cell interior.",
  ],
  "uv.seams": [
    "Replace the seam edge set.",
    "Use mesh edge IDs. Seams affect island discovery.",
  ],
  "uv.transform": [
    "Transform UVs around a pivot.",
    "Rotation uses radians. A zero scale is invalid.",
  ],
  "uv.unwrap": [
    "Project faces and pack each face separately.",
    "Uses face projection and grid packing. No conformal seam solver.",
  ],
  "workspace.open": [
    "Open an existing document reference in a workspace.",
    "The target document must exist.",
  ],
  "workspace.close": [
    "Close a document reference in a workspace.",
    "The source document is retained.",
  ],
};
for (const [domain, [name, limit]] of Object.entries(documents)) {
  commands[domain + ".set"] = [
    "Create or replace a " + name + " document.",
    limit,
  ];
  commands[domain + ".delete"] = [
    "Delete a " + name + " document.",
    "Supply the current revision and resolve inbound dependencies before commit.",
  ];
}
export function nativeOperationProfile(id) {
  if (!Object.hasOwn(commands, id)) return undefined;
  const [description, limit] = commands[id];
  return [
    { id, version: 1, description, limitations: [limit], verifierRefs: [] },
  ];
}
