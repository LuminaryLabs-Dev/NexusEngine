import { addVector as add, scaleVector as mul } from "../detection/detection-math.js";
import { indexedTransitions, contactPair, contactNormal } from "../contact/contacts.js";
import { rotateTensor } from "../solver/tensor.js";
import { product } from "../solver/coupled-joint.js";
import { identity, vector, unique, requireValue as check } from "../integration/integration-contracts.js";
import { respawnRequest } from "../recovery/recovery.js";

// Copies from listMotion are scratch records. The registry retains impulses
// until a successful commit and owns all persistent poses.
export function prepareBodies(rows,gravity,step,bindings,intents,requests,receipts) {
  const recovery=new Map(), next={...receipts};
  unique(requests,r=>r.bodyId);
  const recoveryBindings=requests.length ? unique(bindings,b=>b.bodyId) : null;
  for (const req of requests) {
    const b=recoveryBindings.get(req.bodyId);
    check(b,"unbound recovery");
    const key=JSON.stringify([b.bodyId,b.epoch,b.generation]);
    const {apply,receipt}=respawnRequest(b,req,next[key]);
    if (apply) {next[key]=receipt;recovery.set(req.bodyId,receipt);}
  }
  const bodies=[];
  for (const row of rows) {
    if (row.status!=="active") continue;
    const {id,force:f,damping,inverseMass:m,inversePrincipal:p,inertiaOrientation}=row;
    const b={id,position:row.position,rotation:row.rotation,velocity:row.velocity,angularVelocity:row.angularVelocity,
      inverseMass:m,inverseInertia:p[0]};
    if (p[0]!==p[1] || p[0]!==p[2]) Object.assign(b,{inversePrincipal:p,inertiaOrientation});
    if (recovery.has(id)) {
      const r=recovery.get(id);
      b.position=r.position; b.rotation=r.rotation; b.velocity=[0,0,0]; b.angularVelocity=[0,0,0];
    }
    if (intents.velocities.has(id)) b.velocity=intents.velocities.get(id);
    if (row.kind==="dynamic") {
      const v=b.velocity;
      const drag=damping.linear?Math.exp(-step*damping.linear):1;
      b.velocity=[0,0,0];
      for (let i=0;i<3;i++) b.velocity[i]=(v[i]+step*(gravity[i]+m*f.force[i])+m*f.linearImpulse[i])*drag;
      if (f.angularImpulse.some(Boolean) || f.torque.some(Boolean)) {
        const impulse=add(f.angularImpulse,mul(f.torque,step));
        b.angularVelocity=add(b.angularVelocity,rotateTensor(p,product(b.rotation,inertiaOrientation),impulse));
      }
      if (damping.angular) b.angularVelocity=mul(b.angularVelocity,Math.exp(-step*damping.angular));
    }
    if (row.kind==="kinematic") b.position=add(b.position,mul(b.velocity,step));
    bodies.push(b);
  }
  return {bodies,recoveries:next};
}

export function contactFrame(contacts,bodyIds,previous) {
  unique(contacts);
  let stable=previous.length===contacts.length;
  const manifolds=contacts.map((c,i)=>{
    check(c.a!==c.b && bodyIds.has(c.a) && bodyIds.has(c.b),"invalid contact endpoint");
    const prior=previous[i];
    const simple=c.proxyAId===undefined && c.proxyBId===undefined && c.colliderAId===undefined && c.colliderBId===undefined;
    let pair,forward;
    if (simple && prior?.implicit && prior.id===c.id && prior.a===c.a && prior.b===c.b) {
      pair=prior.pair;
      forward=prior.forward;
    } else {
      stable=false;
      const proxyAId=c.proxyAId??JSON.stringify([c.id,c.a]),proxyBId=c.proxyBId??JSON.stringify([c.id,c.b]);
      pair=contactPair({proxyAId,proxyBId,colliderAId:c.colliderAId??identity(c.a),colliderBId:c.colliderBId??identity(c.b)});
      forward=pair.proxyAId===proxyAId;
    }
    const depth=c.depth??0,sensor=c.sensor??false;
    check(Number.isFinite(depth) && depth>=0 && typeof sensor==="boolean","invalid manifold");
    if (prior?.sensor!==sensor) stable=false;
    const normal=contactNormal(c.normal);
    const point=Object.freeze({point:Object.freeze(vector(c.point??[0,0,0])),depth,
      normal:Object.freeze(forward?normal:normal.map(x=>-x||0))});
    const row=Object.freeze({id:c.id,a:c.a,b:c.b,implicit:simple,forward,pair:Object.freeze(pair),sensor,points:Object.freeze([point])});
    return row;
  });
  Object.freeze(manifolds);
  if (stable) return {manifolds,changes:manifolds.map(manifold=>({phase:"stay",sensor:manifold.sensor,manifold}))};
  const before=unique(previous,m=>m.pair.key),after=unique(manifolds,m=>m.pair.key);
  return {manifolds,changes:indexedTransitions(before,after)};
}
