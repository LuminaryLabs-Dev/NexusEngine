import { inspectAssemblyGeometry } from "./inspection.js";
import { scatterAuthoringInstances } from "./scatter.js";
import {
  registerDocumentService,
  reference,
  typedDocument,
} from "../contracts/services.js";
import {
  canonical,
  authoringError as error,
  requireFields,
  requireInteger,
  requireNumber,
  requireText,
  vector,
} from "../contracts/value.js";
import {
  normalizeTransform,
  transformMatrix,
  multiplyMatrix,
  identityMatrix,
} from "../contracts/transforms.js";
import { normalizeAuthoringMesh } from "../mesh/geometry.js";

export function normalizeAuthoringAssembly(c) {
  c = canonical(c);
  requireFields(
    c,
    ["nodes", "units", "variants", "cameras", "lights"],
    "assembly",
  );
  c.units ??= { metersPerUnit: 1, upAxis: "Y", handedness: "right" };
  requireFields(c.units, ["metersPerUnit", "upAxis", "handedness"], "units");
  requireNumber(c.units.metersPerUnit, "meters per unit", 1e-6, 1e6);
  if (c.units.upAxis !== "Y" || c.units.handedness !== "right")
    throw error(
      "AUTHORING_UNSUPPORTED_COORDINATES",
      "Source profile uses Y-up right-handed coordinates.",
    );
  if (!Array.isArray(c.nodes))
    throw error("AUTHORING_INVALID_ASSEMBLY", "Nodes required.");
  requireInteger(c.nodes.length, "nodes", 0, 100000);
  const byId = new Map();
  c.nodes = c.nodes.map((n) => {
    requireFields(
      n,
      [
        "id",
        "name",
        "parent",
        "transform",
        "meshId",
        "materials",
        "rigId",
        "skinId",
        "shapeId",
        "animationIds",
        "visible",
        "export",
        "collection",
      ],
      "assembly node",
    );
    requireText(n.id, "node ID");
    requireText(n.name, "node name");
    if (byId.has(n.id))
      throw error("AUTHORING_INVALID_ASSEMBLY", "Duplicate node.");
    n.parent ??= null;
    if (n.parent !== null) requireText(n.parent, "parent");
    n.transform = normalizeTransform(n.transform);
    for (const key of ["meshId", "rigId", "skinId", "shapeId"]) {
      n[key] ??= null;
      if (n[key] !== null) requireText(n[key], key);
    }
    for (const key of ["materials", "animationIds"]) {
      n[key] ??= [];
      if (!Array.isArray(n[key]))
        throw error("AUTHORING_INVALID_ASSEMBLY", "References must be arrays.");
      n[key].forEach((id) => requireText(id, key));
    }
    for (const key of ["visible", "export"]) {
      n[key] ??= true;
      if (typeof n[key] !== "boolean")
        throw error(
          "AUTHORING_INVALID_ASSEMBLY",
          "Visibility/export flags must be boolean.",
        );
    }
    n.collection ??= "default";
    requireText(n.collection, "collection");
    byId.set(n.id, n);
    return n;
  });
  const visited = new Set(),
    active = new Set();
  const visit = (id) => {
    if (!byId.has(id))
      throw error("AUTHORING_INVALID_ASSEMBLY", "Missing parent.");
    if (active.has(id))
      throw error("AUTHORING_INVALID_ASSEMBLY", "Hierarchy cycle.");
    if (visited.has(id)) return;
    active.add(id);
    const n = byId.get(id);
    if (n.parent !== null) visit(n.parent);
    active.delete(id);
    visited.add(id);
  };
  for (const n of c.nodes) visit(n.id);
  c.variants ??= [];
  if (
    !Array.isArray(c.variants) ||
    new Set(c.variants.map((v) => v.id)).size !== c.variants.length
  )
    throw error("AUTHORING_INVALID_ASSEMBLY", "Variants must have unique IDs.");
  for (const v of c.variants) {
    requireFields(v, ["id", "visibleNodes"], "variant");
    requireText(v.id, "variant ID");
    if (
      !Array.isArray(v.visibleNodes) ||
      v.visibleNodes.some((id) => !byId.has(id))
    )
      throw error("AUTHORING_INVALID_ASSEMBLY", "Variant node missing.");
  }
  c.cameras ??= [];
  c.lights ??= [];
  for (const camera of c.cameras) {
    requireFields(camera, ["id", "nodeId", "yfov", "near", "far"], "camera");
    requireText(camera.id, "camera ID");
    if (!byId.has(camera.nodeId))
      throw error("AUTHORING_INVALID_ASSEMBLY", "Camera node missing.");
    requireNumber(camera.yfov, "vertical FOV", 0.001, Math.PI - 0.001);
    requireNumber(camera.near, "near", 1e-6, 1e9);
    requireNumber(camera.far, "far", camera.near + 1e-6, 1e12);
  }
  for (const light of c.lights) {
    requireFields(
      light,
      ["id", "nodeId", "type", "color", "intensity", "range"],
      "light",
    );
    requireText(light.id, "light ID");
    if (
      !byId.has(light.nodeId) ||
      !["directional", "point", "spot"].includes(light.type)
    )
      throw error("AUTHORING_INVALID_ASSEMBLY", "Invalid light node/type.");
    vector(light.color).forEach((n) => requireNumber(n, "light color", 0, 1));
    requireNumber(light.intensity, "intensity", 0, 1e9);
    if (light.range !== undefined)
      requireNumber(light.range, "range", 1e-6, 1e9);
  }
  return c;
}
export function assemblyReferences(c) {
  return c.nodes.flatMap((n) => [
    ...(n.meshId ? [reference(n.meshId, "mesh")] : []),
    ...n.materials.map((id) => reference(id, "material")),
    ...(n.rigId ? [reference(n.rigId, "rig")] : []),
    ...(n.skinId ? [reference(n.skinId, "skin")] : []),
    ...(n.shapeId ? [reference(n.shapeId, "shape")] : []),
    ...n.animationIds.map((id) => reference(id, "animation")),
  ]);
}
export function validateAssemblyReferences(c, get) {
  for (const n of c.nodes) {
    if (n.skinId) {
      const skin = get(n.skinId).content;
      if (skin.meshId !== n.meshId || skin.rigId !== n.rigId)
        throw error(
          "AUTHORING_INVALID_ASSEMBLY",
          "Skin assignments must match mesh and rig.",
        );
    }
    if (n.shapeId && get(n.shapeId).content.meshId !== n.meshId)
      throw error(
        "AUTHORING_INVALID_ASSEMBLY",
        "Shape belongs to another mesh.",
      );
    for (const id of n.animationIds) {
      const animation = get(id).content;
      if (animation.rigId !== n.rigId || animation.shapeId !== n.shapeId)
        throw error(
          "AUTHORING_INVALID_ASSEMBLY",
          "Animation targets differ from node assignments.",
        );
    }
    if (n.meshId) {
      const material = get(n.meshId).content.attributes.find(
        (a) => a.id === "material",
      );
      if (
        material &&
        Object.values(material.values).some((v) => v[0] >= n.materials.length)
      )
        throw error(
          "AUTHORING_MATERIAL_SLOT_MISSING",
          "Mesh material slot has no assembly assignment.",
        );
    }
  }
}
export function evaluateAuthoringAssembly(input, { variantId = null } = {}) {
  const c = normalizeAuthoringAssembly(structuredClone(input)),
    byId = new Map(c.nodes.map((n) => [n.id, n])),
    matrices = Object.create(null),
    visibility = Object.create(null),
    variant =
      variantId === null ? null : c.variants.find((v) => v.id === variantId);
  if (variantId !== null && !variant)
    throw error("AUTHORING_ELEMENT_MISSING", "Variant missing.");
  const visit = (id) => {
    if (Object.hasOwn(matrices, id)) return;
    const n = byId.get(id);
    if (n.parent !== null) visit(n.parent);
    matrices[id] = multiplyMatrix(
      n.parent === null ? identityMatrix() : matrices[n.parent],
      transformMatrix(n.transform),
    );
    visibility[id] =
      n.visible &&
      n.export &&
      (n.parent === null || visibility[n.parent]) &&
      (!variant || variant.visibleNodes.includes(id) || !n.meshId);
  };
  for (const n of c.nodes) visit(n.id);
  return {
    nodes: c.nodes.map((n) => ({
      ...n,
      worldMatrix: matrices[n.id],
      included: visibility[n.id],
    })),
    units: c.units,
    cameras: c.cameras,
    lights: c.lights,
  };
}
// Keep the editable assembly schema intact. Effects reference a separate
// render layer and never enter the Project mesh or node tables.
export const composeSceneOperation = {
  id: "scene.compose", version: "1", pure: true,
  inputs: {}, optionalInputs: {
    geometry:"object", particles:"object", nodes:"array", instances:"array",
    meshes:"object", materials:"object", effects:"array", lights:"array",
    components:"object", cameras:"array", animations:"object",
  }, outputs: { scene: "object" },
  execute(input, {context}) {
    const {geometry,particles}=input;
    const nodes=[...(input.nodes??[])], effects=[...(input.effects??[])];
    const lights=[...(input.lights??context.assembly?.lights??[])];
    const cameras=[...(input.cameras??context.assembly?.cameras??[])];
    const components={...input.components}, meshes={},materials={},animations={};
    function mergeAsset(table,id,value) {
      requireText(id,"asset id");
      if (Object.hasOwn(table,id) && JSON.stringify(canonical(table[id]))!==JSON.stringify(canonical(value)))
        throw TypeError("Conflicting shared asset "+id);
      Object.defineProperty(table,id,{value,enumerable:true,configurable:true});
    }
    function merge(source, instance) {
      for (const [id,mesh] of Object.entries(source.meshes??{})) mergeAsset(meshes,id,normalizeAuthoringMesh(mesh));
      for (const [id,v] of Object.entries(source.materials??{})) mergeAsset(materials,id,v);
      for (const [id,clip] of Object.entries(source.animations??{})) {
        if(!instance)mergeAsset(animations,id,clip);
        else mergeAsset(animations,instance(id),{...clip,id:instance(clip.id),
          tracks:clip.tracks.map(t=>({...t,target:instance(t.target)}))});
      }
    }
    merge(input);
    if(geometry) {
      const pieces=geometry.pieces??[{mesh:geometry}];
      if(!Array.isArray(pieces)||!pieces.length)throw TypeError("Expected mesh instances");
      pieces.forEach(({mesh,translation=[0,0,0],scale=1},i)=>{
        const id="piece-"+i;
        mergeAsset(meshes,id,normalizeAuthoringMesh(mesh));
        nodes.push({id,name:id,meshId:id,transform:{translation,scale:[scale,scale,scale]}});
      });
    }
    if(particles) {
      if(!particles.definition) throw TypeError("Expected a particle definition");
      effects.push(particles);
    }
    for (const {id,scene,transform,parent=null,overrides={},active=true} of input.instances??[]) {
      requireText(id,"instance id");
      const child=normalizeAuthoringAssembly(scene.assembly);
      const ids=new Set(child.nodes.map(n=>n.id));
      const key=name=>id+"/"+name;
      for(const name of Object.keys(overrides)) if(!ids.has(name))throw TypeError("Unknown instance override "+name);
      merge(scene,key);
      nodes.push({id,name:id,parent,transform:transform??{},visible:active});
      for(const n of child.nodes) {
        const patch=overrides[n.id]??{};
        requireFields(patch,["name","transform","visible","materials","components","meshId"],"instance override");
        const {components:extra,...changes}=patch;
        const source=scene.components?.[n.id];
        if(extra||source) components[key(n.id)]={...source,...extra};
        nodes.push({...n,...changes,id:key(n.id),parent:n.parent?key(n.parent):id,transform:{...n.transform,...changes.transform}});
      }
      for(const [target,list] of [[lights,child.lights],[cameras,child.cameras]])
        for(const item of list)target.push({...item,id:key(item.id),nodeId:key(item.nodeId)});
      for(const effect of scene.effects??[])effects.push({...effect,nodeId:effect.nodeId?key(effect.nodeId):id});
    }
    const assembly=normalizeAuthoringAssembly({...context.assembly,nodes,lights,cameras});
    const known=new Set(nodes.map(n=>n.id));
    for(const id of [...Object.keys(components),...effects.map(e=>e.nodeId).filter(Boolean)])
      if(!known.has(id))throw TypeError("Missing scene node "+id);
    for (const node of assembly.nodes) {
      if(node.meshId && !Object.hasOwn(meshes,node.meshId)) throw TypeError("Missing mesh "+node.meshId);
      for(const material of node.materials)
        if(!Object.hasOwn(materials,material)) throw TypeError("Missing material "+material);
    }
    const scene={assembly,meshes,instances:evaluateAuthoringAssembly(assembly).nodes,effects};
    for (const [key,value] of Object.entries({components,materials,animations}))
      if(Object.keys(value).length)scene[key]=value;
    return {scene};
  },
};

export function installAuthoringAssemblyServices(project) {
  const register = registerDocumentService(project, {
    kind: "assembly",
    normalize: normalizeAuthoringAssembly,
    dependencies: assemblyReferences,
    validateReferences: validateAssemblyReferences,
    profile: "right-handed-y-up-shared-asset-hierarchies/1",
  });
  register("node", ["id", "expectedRevision", "node"], (tx, a) => {
    const d = typedDocument(tx, a.id, "assembly", a.expectedRevision),
      nodes = d.content.nodes.filter((n) => n.id !== a.node.id);
    nodes.push(a.node);
    tx.put({ ...d, content: { ...d.content, nodes } }, a.expectedRevision);
    return { id: d.id, nodeId: a.node.id };
  });
  register(
    "duplicate",
    ["id", "expectedRevision", "nodeId", "newId"],
    (tx, a) => {
      const d = typedDocument(tx, a.id, "assembly", a.expectedRevision),
        node = d.content.nodes.find((n) => n.id === a.nodeId);
      if (!node || d.content.nodes.some((n) => n.id === a.newId))
        throw error(
          "AUTHORING_INVALID_ASSEMBLY",
          "Missing source or duplicate new node ID.",
        );
      tx.put(
        {
          ...d,
          content: {
            ...d.content,
            nodes: [
              ...d.content.nodes,
              { ...node, id: a.newId, name: `${node.name} copy` },
            ],
          },
        },
        a.expectedRevision,
      );
      return { id: d.id, nodeId: a.newId };
    },
  );
  register("remove-node", ["id", "expectedRevision", "nodeId"], (tx, a) => {
    const d = typedDocument(tx, a.id, "assembly", a.expectedRevision);
    if (!d.content.nodes.some((n) => n.id === a.nodeId))
      throw error("AUTHORING_ELEMENT_MISSING", "Node missing.");
    tx.put(
      {
        ...d,
        content: {
          ...d.content,
          nodes: d.content.nodes.filter((n) => n.id !== a.nodeId),
        },
      },
      a.expectedRevision,
    );
    return { id: d.id };
  });
  register("scatter", ["id", "expectedRevision", "parameters"], (tx, a) => {
    const d = typedDocument(tx, a.id, "assembly", a.expectedRevision),
      result = scatterAuthoringInstances(
        d.content,
        (id) => tx.get(id),
        a.parameters,
      );
    tx.put(
      {
        ...d,
        content: { ...d.content, nodes: [...d.content.nodes, ...result.nodes] },
      },
      a.expectedRevision,
    );
    return {
      id: d.id,
      count: result.nodes.length,
      attempts: result.attempts,
      surfaceArea: result.surfaceArea,
      algorithm: result.algorithm,
    };
  });
  return {
    normalize: normalizeAuthoringAssembly,
    inspect(id, options = {}) {
      requireFields(options, ["variantId"], "assembly inspection");
      const source = project.getDocument(id);
      if (source.kind !== "assembly")
        throw error("AUTHORING_DEPENDENCY_KIND", "Expected an assembly.");
      const geometry = inspectAssemblyGeometry(
        evaluateAuthoringAssembly(source.content, options),
        (meshId) => project.getDocument(meshId).content,
      );
      return {
        id,
        revision: source.revision,
        context: project.context(),
        ...geometry,
      };
    },
    evaluateContent: evaluateAuthoringAssembly,
    evaluate: (id, options) =>
      evaluateAuthoringAssembly(project.getDocument(id).content, options),
  };
}
