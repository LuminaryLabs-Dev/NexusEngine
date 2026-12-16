import { contactPersistence } from "../contact/contacts.js";
import { identity, index, vector, quaternion, detached, unique, canonical, requireValue as check } from "../integration/integration-contracts.js";

export function detectInvalidState({bodies,contacts=[],joints=[],ok=true,steps=[]}) {
  const ids=unique(bodies);
  check(ok && steps.every(s=>s.islands.every(i=>i.converged)),"unconverged solve");
  for (const b of bodies) {
    vector(b.position); vector(b.velocity);
    if (b.angularVelocity) vector(b.angularVelocity);
    if (b.rotation!==undefined) {
      if (b.rotation?.length!==4 || b.rotation[0]!==0 || b.rotation[1]!==0 ||
        b.rotation[2]!==0 || b.rotation[3]!==1) quaternion(b.rotation);
      check(Math.abs(Math.hypot(...b.rotation)-1)<1e-8,"non-unit orientation");
    }
  }
  for (const c of contacts) check(c.a!==c.b && ids.has(c.a) && ids.has(c.b),"invalid contact reference");
  for (const j of joints) {
    const {bodyA,bodyB}=j.constraint??j;
    check(bodyA!==bodyB && ids.has(bodyA) && ids.has(bodyB),"invalid constraint reference");
  }
  return true;
}
export function boundaryTransition(position,bounds,wasOutside=false) {
  const p=vector(position),min=vector(bounds.min),max=vector(bounds.max);
  check(max.every((x,i)=>x>=min[i]),"inverted boundary");
  const outside=p.some((x,i)=>x<min[i] || x>max[i]);
  return {outside,event:outside===wasOutside?null:outside?"exit":"enter"};
}
export function recoverContacts(previous,current) {
  return detached({manifolds:current,events:contactPersistence(previous,current)});
}
export function respawnRequest(binding,request,last=null) {
  check(request.approved===true && (request.actorId===undefined || request.actorId===binding.actorId) && request.bodyId===binding.bodyId &&
    request.generation===binding.generation && request.epoch===binding.epoch,"unapproved or stale recovery");
  const next=detached({id:identity(request.id),sequence:index(request.sequence),bodyId:identity(request.bodyId),
    generation:index(request.generation),epoch:index(request.epoch),position:vector(request.position),
    rotation:quaternion(request.rotation)});
  if (last && (last.sequence>=next.sequence || last.id===next.id)) {
    check(canonical(last)===canonical(next),"conflicting recovery");
    return {apply:false,receipt:last};
  }
  return {apply:true,receipt:next};
}
export function simulationRecovery(binding,receipt) {
  const {id,sequence,position:[x,y,z]}=receipt;
  check(receipt.bodyId===binding.bodyId && receipt.epoch===binding.epoch &&
    receipt.generation===binding.generation,"stale recovery receipt");
  vector(receipt.position);
  return detached({operationId:JSON.stringify(["physics-recovery",binding.epoch,binding.generation,
    identity(binding.actorId),identity(id),index(sequence)]),subjectId:binding.actorId,point:{x,y,z}});
}
export function failureReceipt(key,phase,error,fatal=error instanceof AggregateError) {
  return detached({key,phase:identity(phase),fatal,reason:String(error.message??error).slice(0,1024),
    causes:Array.from(error.errors??[]).slice(0,8).map(e=>String(e.message??e).slice(0,512))});
}
