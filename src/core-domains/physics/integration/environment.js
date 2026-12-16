import { sha256Integrity } from "../../../foundation/sha256.js";
import { prepareHeightfield, slopeContact } from "../surfaces/surfaces.js";
import { dotVector, subtractVector } from "../detection/detection-math.js";
import { identity, index, finite, vector, byId, detached, requireValue as check, canonical } from "./integration-contracts.js";

// Live samplers recheck the Body lifetime. Portable plans restored from a
// checkpoint are rebound by passing the host explicitly to prepareTerrain.
const terrainOwners=new WeakMap();
export function selectSupport(candidates) {
  return candidates.filter(c=>c && c.walkable && !c.sensor)
    .sort((a,b)=>Math.abs(a.gap)-Math.abs(b.gap) || byId(a,b))[0]??null;
}
export function sampleWorld(n,link,request) {
  const world=n.world.getWorldDefinition(identity(link.worldId));
  check(world?.surface?.id===identity(link.surfaceId),"stale world surface");
  if (world.surface.kind==="curved-horizon" && !link.curved) return null;
  return worldSupport(world.surface,request);
}
export function worldSupport(surface, {uv, foot, reach=0, layer=0, mask=[0], exclude=[], sensor=false, maxSlope}) {
  const id = identity(surface.id);
  check(finite(reach)>=0 && typeof sensor==="boolean","invalid surface filter");
  if (exclude.includes(id) || !mask.includes(index(layer))) return null;
  const frame = surface.sampleFrame(uv);
  const point = vector(frame.position);
  const slope = slopeContact(vector(frame.normal),maxSlope);
  check(slope.normal[1]>0, "inverted support frame");
  const gap = finite(dotVector(subtractVector(vector(foot),point),slope.normal));
  return gap>reach ? null : detached({id,point,...slope,gap,sensor,penetration:Math.max(0,-gap)});
}

export function terrainPlan(cell,generation) {
  check(cell?.active!==false && cell?.bounds, "missing terrain cell");
  const {minX,minZ,maxX,maxZ}=cell.bounds, r=index(cell.resolution);
  const dx=(maxX-minX)/r, dz=(maxZ-minZ)/r;
  check(r>=2 && cell.samples.length===(r+1)**2 && dx>0 && dz>0,"invalid terrain lattice");
  const id=identity(cell.id), prefix="terrain:"+id+":"+index(generation);
  const samples=cell.samples.map(({x,z,height},i)=>{
    check(Math.abs(finite(x)-(minX+dx*(i%(r+1))))<=1e-9 &&
      Math.abs(finite(z)-(minZ+dz*Math.floor(i/(r+1))))<=1e-9,"unordered samples");
    return finite(height);
  });
  const contentHash=sha256Integrity(canonical([minX,minZ,dx,dz,r,samples]));
  return detached({id,generation,contentHash,bodyId:prefix+":body",colliderId:prefix+":collider",proxyId:prefix+":proxy",
    position:[minX,0,minZ],shape:{id:prefix+":shape",type:"heightfield",columns:r+1,rows:r+1,cellSize:[dx,dz],samples}});
}

export function planCells(cells,generation) {
  return detached([...cells].sort(byId).map(c=>terrainPlan(c,generation)));
}
export function prepareTerrain(plans,n) {
  const entries=[...plans].sort(byId).map(plan=>({plan,sample:prepareHeightfield(plan.shape)}));
  return (foot,reach=0,maxSlope)=>{
    const [x,y,z]=vector(foot);
    check(finite(reach)>=0,"invalid terrain reach");
    for (const {plan,sample} of entries) {
      if (plan.bodyGeneration!==undefined) {
        const owner=n??terrainOwners.get(plan);
        check(owner && owner.physicsBodyRegistry.generation(plan.bodyId)===plan.bodyGeneration,"expired terrain sampler");
      }
      const hit=sample(x-plan.position[0],z-plan.position[2],maxSlope);
      if (hit) {
        const gap=y-hit.height;
        return gap>reach ? null : {...hit,gap,id:plan.id,bodyId:plan.bodyId,point:[x,hit.height,z],penetration:Math.max(0,-gap)};
      }
    }
    return null;
  };
}

// Activation belongs to a specific World generation. The caller retains
// ownership of the cell and material, including after a Physics unload.
export function activateTerrain(engine, plan, generation, materialId) {
  const {n}=engine, {id,bodyId,shape,colliderId,proxyId,position}=plan;
  check(canonical(terrainPlan(n.terrain.getCell(id),generation))===canonical(plan),"stale terrain activation");
  const registry=n.physicsBodyRegistry.getState();
  const prefix="terrain:"+id+":";
  check(!registry.order.some(k=>k.startsWith(prefix)) &&
    !Object.keys(registry.operationReceipts??{}).some(k=>k.startsWith(prefix) && Number(k.slice(prefix.length).split(":")[0])>=generation),
    "occupied or retired terrain generation");
  return engine.world.atomic(()=>{
    check(!n.physicsBodyRegistry.getBody(bodyId) && !n.shapeRegistry.hasShape(shape.id) &&
      !n.physicsColliderRegistry.hasCollider(colliderId) && !n.physicsSpatialPartition.hasProxy(proxyId),"terrain ownership conflict");
    const filter={layer:0,maskLayers:[0]};
    n.physicsBodyRegistry.defineBody({operationId:bodyId,body:{identity:{id:bodyId},type:{kind:"static"},pose:{position}}});
    n.shapeRegistry.defineShape({operationId:shape.id,shape});
    n.physicsColliderRegistry.defineCollider({operationId:colliderId,collider:{identity:{id:colliderId},
      attachment:{bodyId,shapeId:shape.id},material:{materialId},filter}});
    n.physicsSpatialPartition.defineProxy({operationId:proxyId,proxy:{id:proxyId,bodyId,colliderId,
      shapeId:shape.id,bounds:n.physicsBroadPhase.computeBounds(shape,{position}),filter}});
    const active=detached({...plan,bodyGeneration:index(n.physicsBodyRegistry.generation(bodyId))});
    terrainOwners.set(active,n);
    return active;
  });
}
export function releaseTerrain(engine,{bodyId,bodyGeneration,shape,colliderId,proxyId}) {
  const {n}=engine;
  check(n.physicsBodyRegistry.generation(bodyId)===index(bodyGeneration) &&
    n.physicsSpatialPartition.getProxy(proxyId)?.colliderId===colliderId &&
    n.physicsColliderRegistry.getCollider(colliderId)?.attachment.bodyId===bodyId,"lost terrain ownership");
  return engine.world.atomic(()=>{
    n.physicsSpatialPartition.removeProxy({operationId:"release:"+proxyId,proxyId});
    n.physicsColliderRegistry.removeCollider({operationId:"release:"+colliderId,colliderId});
    n.shapeRegistry.removeShape({operationId:"release:"+shape.id,shapeId:shape.id});
    n.physicsBodyRegistry.removeBody({operationId:"release:"+bodyId,bodyId});
  });
}
