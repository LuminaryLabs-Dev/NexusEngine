import { planObject, composePose } from "./entities.js";
import { canonical, identity, index, detached, requireValue as check } from "./integration-contracts.js";
import { normalizeShape } from "../shape/shape-contracts.js";

export function attachObject(engine,{objectId,bodyId,materialId,generation,attachmentGeneration=0,records,provider}) {
  const {n}=engine;
  const plan=planObject(n.object.get(identity(objectId)),records,provider);
  const body=n.physicsBodyRegistry.getBody(identity(bodyId));
  check(body && n.physicsBodyRegistry.generation(bodyId)===index(generation),"stale object attachment");
  index(attachmentGeneration);
  const shapes=new Map(plan.shapes.map(s=>[s.id,s]));
  return engine.world.atomic(()=>{
    for (const shape of shapes.values()) {
      if (n.shapeRegistry.hasShape(shape.id)) {
        check(canonical(normalizeShape(n.shapeRegistry.getShape(shape.id)))===canonical(shape),"shape already owned");
      } else n.shapeRegistry.defineShape({operationId:JSON.stringify(["attach",objectId,generation,attachmentGeneration,shape.id]),shape});
    }
    const colliders=plan.attachments.map(({partId,shapeId,pose})=>{
      const id=JSON.stringify([objectId,generation,attachmentGeneration,partId]),filter={layer:0,maskLayers:[0]};
      const colliderId="collider:"+id,proxyId="proxy:"+id;
      check(!n.physicsColliderRegistry.getState().operationReceipts?.["release:"+colliderId],
        "retired attachment requires a new generation");
      n.physicsColliderRegistry.defineCollider({operationId:colliderId,collider:{identity:{id:colliderId},
        attachment:{bodyId,shapeId},pose,material:{materialId},filter}});
      const bounds=n.physicsBroadPhase.computeBounds(shapes.get(shapeId),composePose(body.pose,pose));
      n.physicsSpatialPartition.defineProxy({operationId:proxyId,proxy:{id:proxyId,colliderId,bodyId,shapeId,filter,bounds}});
      return {colliderId,proxyId,shapeId,pose};
    });
    return detached({objectId,bodyId,generation,attachmentGeneration,colliders,contentHash:plan.contentHash});
  });
}

export function detachObject(engine,attachment,{retire=[]}={}) {
  const {n}=engine, {bodyId,generation,colliders}=attachment;
  check(n.physicsBodyRegistry.generation(bodyId)===generation,"stale object attachment");
  return engine.world.atomic(()=>{
    const released=new Set();
    for (const {proxyId,colliderId,shapeId} of colliders) {
      const proxy=n.physicsSpatialPartition.getProxy(proxyId),collider=n.physicsColliderRegistry.getCollider(colliderId);
      if (!proxy && !collider) continue;
      check(proxy?.colliderId===colliderId && collider?.attachment.bodyId===bodyId &&
        collider.attachment.shapeId===shapeId,"lost attachment ownership");
      n.physicsSpatialPartition.removeProxy({operationId:"release:"+proxyId,proxyId});
      n.physicsColliderRegistry.removeCollider({operationId:"release:"+colliderId,colliderId});
      released.add(shapeId);
    }
    const retained=n.physicsColliderRegistry.listColliders();
    for (const shapeId of retire) {
      check(colliders.some(c=>c.shapeId===shapeId),"foreign shape");
      if (released.has(shapeId) && n.shapeRegistry.hasShape(shapeId) && !retained.some(c=>c.attachment.shapeId===shapeId))
        n.shapeRegistry.removeShape({operationId:JSON.stringify(["retire",bodyId,generation,attachment.attachmentGeneration,shapeId]),shapeId});
    }
  });
}

export function unbindActor(bindings,actorId,generation) {
  if (!bindings.some(b=>b.actorId===actorId)) return detached(bindings);
  check(bindings.some(b=>b.actorId===actorId && b.generation===generation),"stale unbind");
  return detached(bindings.filter(b=>b.actorId!==actorId));
}
