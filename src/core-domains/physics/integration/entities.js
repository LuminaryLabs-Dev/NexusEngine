import { normalizeShape } from "../shape/shape-contracts.js";
import { rotateVector, addVector } from "../detection/detection-math.js";
import { product } from "../solver/coupled-joint.js";
import { identity, vector, quaternion, requireValue as check, canonical, detached, unique, index, compare } from "./integration-contracts.js";

const origin = [0,0,0];
export function rigidPose(transform = {}) {
  const scale = vector(transform.scale ?? [1,1,1]);
  check(scale.every(x => x > 0 && x === scale[0]), "unsupported collision scale");
  return {position:vector(transform.position ?? origin), rotation:quaternion(transform.rotation)};
}
export function composePose(parent, local) {
  const a = rigidPose(parent), b = rigidPose(local);
  return {position:vector(addVector(a.position,rotateVector(b.position,a.rotation))),
    rotation:product(a.rotation,b.rotation)};
}
export function projectTransforms(targets) {
  unique(targets, t => identity(t.targetId));
  return detached(Object.fromEntries(targets.map(({targetId,pose,scale=[1,1,1]}) =>
    [targetId,{...rigidPose(pose),scale:vector(scale)}])));
}

export function bootstrapBody(n,{body,operationId,transform}) {
  const id=identity(body.identity.id);
  const existing=n.physicsBodyRegistry.getRecord(id);
  if (existing) return detached(existing);
  return detached(n.physicsBodyRegistry.defineBody({operationId,body:{...body,pose:rigidPose(transform)}}).result.record);
}

// The object descriptor specifies attachment offsets. Only caller-supplied
// collision records encode dimensions. Render scale never resizes a shape.
export function planObject(object, records, provider = "local") {
  identity(object.id);
  const parts = unique(object.parts ?? []), poses = new Map(), visiting = new Set();
  const pose = id => {
    if (poses.has(id)) return poses.get(id);
    check(parts.has(id) && !visiting.has(id), "missing or cyclic part " + id);
    visiting.add(id);
    const p = parts.get(id);
    const result = composePose(p.parentId == null ? {} : pose(p.parentId), p.transform);
    visiting.delete(id);
    poses.set(id,result);
    return result;
  };
  const shapes = new Map(), attachments = [];
  function add(partId, ref, local) {
    if (!ref) return;
    const key = identity(ref.descriptorId);
    check((ref.provider ?? provider) === provider && Object.hasOwn(records,key), "unresolved collision " + key);
    const source = records[key];
    check(!ref.contentHash || ref.contentHash === source.contentHash, "collision content changed");
    const shape = normalizeShape(source.shape);
    check(!shapes.has(shape.id) || canonical(shapes.get(shape.id)) === canonical(shape), "conflicting collision shape");
    shapes.set(shape.id,shape);
    attachments.push({partId,shapeId:shape.id,pose:local});
  }
  add(null,object.collision,rigidPose());
  for (const id of [...parts.keys()].sort()) add(id,parts.get(id).collision,pose(id));
  return detached({objectId:object.id,contentHash:object.contentHash ?? canonical(object),
    shapes:[...shapes.values()],attachments});
}

export function bindActors(n, links, epoch) {
  index(epoch);
  unique(links, b => identity(b.actorId));
  unique(links, b => identity(b.bodyId));
  for (const link of links) {
    check((link.epoch===undefined || link.epoch===epoch) && (link.bodyGeneration===undefined ||
      link.bodyGeneration===n.physicsBodyRegistry.generation(link.bodyId)), "stale binding generation");
  }
  if (!links.length) return Object.freeze([]);
  check(n.actor && (!links.some(b=>b.objectId!=null) || n.object), "missing binding peer");
  const actorSequence = n.actor.getState().sequence;
  const bindings = links.map(({actorId,bodyId,objectId=null,embodimentId=objectId,generation}) => {
    const actor = n.actor.get(actorId), body = n.physicsBodyRegistry.getBody(bodyId);
    check(actor?.status === "active" && actor.embodimentId === embodimentId, "missing or mismatched actor");
    check(body?.lifecycle.status === "active" && body.type.kind !== "static", "inactive body");
    const object = objectId === null ? null : n.object.get(identity(objectId));
    check(objectId === null || object, "missing object");
    return {actorId,bodyId,objectId,embodimentId,generation:index(generation),epoch,
      bodyGeneration:index(n.physicsBodyRegistry.generation(bodyId)),actorSequence,
      objectHash:object?.contentHash ?? null,scale:object?.transform.scale ?? [1,1,1]};
  });
  unique(bindings.filter(b=>b.objectId !== null), b=>b.objectId);
  return detached(bindings.sort((a,b)=>compare(a.actorId,b.actorId)));
}
export function verifyBindings(n, bindings, epoch) {
  if (!bindings.length) return;
  check(canonical(bindActors(n,bindings,epoch)) === canonical(bindings), "stale binding generation");
}

// The returned cursor is a draft. A rejected tick must not consume an intent.
export function resolveIntents(bindings, commands, cursors = {}) {
  unique(bindings,b=>identity(b.bodyId));
  const byActor = unique(bindings,b=>b.actorId), next = {...cursors}, velocities = new Map();
  const ordered = commands.map(c=>{
    const b = byActor.get(identity(c.actorId));
    check(b && b.bodyId === c.bodyId && b.generation === c.generation && b.epoch === c.epoch,
      "stale or ambiguous motion intent");
    return {actorId:c.actorId, bodyId:b.bodyId, generation:b.generation, epoch:b.epoch,
      sequence:index(c.sequence), velocity:vector(c.velocity)};
  }).sort((a,b)=>compare(a.actorId,b.actorId) || a.sequence-b.sequence);
  for (const intent of ordered) {
    const key = JSON.stringify([intent.epoch,intent.actorId,intent.generation]);
    const prev = next[key];
    if (prev && prev.sequence >= intent.sequence) {
      check(canonical(prev) === canonical(intent), "stale or conflicting intent");
      continue;
    }
    next[key] = intent;
    velocities.set(intent.bodyId,intent.velocity);
  }
  return {next,velocities};
}
