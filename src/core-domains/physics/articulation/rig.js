import { normalizeConstraintDescriptor } from "../constraints/constraints-contracts.js";
import { partitionIslands } from "../execution/execution.js";
import { solveJointRow } from "../solver/joint-row.js";
import { alignment, product, inverse } from "../solver/coupled-joint.js";
import { addVector as add, subtractVector as sub, dotVector as dot, crossVector as cross,
  rotateVector as rotate } from "../detection/detection-math.js";
import { vector, quaternion, identity, finite, index, unique, detached, byId, requireValue as check } from "../integration/integration-contracts.js";

// Simulation supplies portable physical descriptors. Auxiliary limits, motors
// and loop closures stay in the coupled solver outside the spanning tree.
export function articulationTree({id,bodies,joints}) {
  const nodes=unique(bodies), edges=unique(joints), parent=new Map(), children=new Map();
  for (const joint of [...edges.values()].sort(byId)) {
    const {childBodyId:b,parentBodyId:a}=joint;
    check(a!==b && nodes.has(a) && nodes.has(b) && !parent.has(b),"invalid articulation edge");
    check(!joint.articulationId || joint.articulationId===id,"foreign articulation edge");
    parent.set(b,joint);
    if (!children.has(a)) children.set(a,[]);
    children.get(a).push(joint);
  }
  const roots=[...nodes.keys()].filter(k=>!parent.has(k));
  check(roots.length===1,"expected a single root");
  const order=[roots[0]];
  for (let i=0;i<order.length;i++) for (const e of children.get(order[i])??[]) order.push(e.childBodyId);
  check(order.length===nodes.size,"disconnected cycle");
  return detached({id:identity(id),root:order[0],bodies:order.map(k=>nodes.get(k)),joints:order.slice(1).map(k=>parent.get(k))});
}

export function registerRig(n,rigs,descriptor,expected=0) {
  const tree=articulationTree(descriptor), current=rigs.find(r=>r.id===tree.id);
  check((current?.generation??0)===index(expected),"stale rig");
  const others=rigs.filter(r=>r!==current);
  unique([...others.flatMap(r=>r.bodies),...tree.bodies]);
  const bodies=tree.bodies.map(b=>({...b,generation:index(n.physicsBodyRegistry.generation(b.id))}));
  const joints=tree.joints.map(j=>{
    const record=n.physicsConstraintRegistry.getRecord(j.id);
    check(record?.status==="enabled" && record.constraint.bodyA===j.parentBodyId &&
      record.constraint.bodyB===j.childBodyId && record.constraint.type===j.type,"invalid rig binding");
    const {frames,parameters}=record.constraint;
    if (j.axis!==undefined) {
      const axis=vector(j.axis);
      check(Math.hypot(...axis)>0 && parameters.axisA &&
        axis.every((x,i)=>Math.abs(x/Math.hypot(...axis)-parameters.axisA[i])<1e-10),"inconsistent rig axis");
    }
    for (const [input,frame] of [[j.anchorA,frames.bodyA],[j.anchorB,frames.bodyB]]) {
      if (input!==undefined) check(vector(input).every((x,i)=>Math.abs(x-frame.position[i])<1e-10),"inconsistent rig anchor");
    }
    return {...j,revision:record.revision,axis:parameters.axisA??[1,0,0],
      anchorA:frames.bodyA.position,anchorB:frames.bodyB.position,frames,axisB:parameters.axisB??[1,0,0]};
  });
  return detached([...others,{...tree,bodies,joints,generation:index(expected+1)}].sort(byId));
}
export function resolveRig(n,rigs,id,generation) {
  const rig=rigs.find(r=>r.id===id);
  check(rig && rig.generation===index(generation) &&
    rig.bodies.every(b=>n.physicsBodyRegistry.generation(b.id)===b.generation) &&
    rig.joints.every(j=>n.physicsConstraintRegistry.getRecord(j.id)?.revision===j.revision),"stale articulation");
  return rig;
}
// Partition the full live graph. A closure or external support may connect
// the rig to another owner, while a shared static anchor is read-only.
export function compileArticulation(n,rigs,id,generation,contacts=[]) {
  const rig=resolveRig(n,rigs,id,generation);
  const members=new Set(rig.bodies.map(b=>b.id));
  const bodies=n.physicsBodyRegistry.listMotion({loads:true}).filter(b=>b.status==="active")
    .map(({id,position,rotation,velocity,angularVelocity,inverseMass,inversePrincipal,inertiaOrientation})=>{
      const body={id,position,rotation,velocity,angularVelocity,inverseMass};
      if (inversePrincipal.every(x=>x===inversePrincipal[0])) body.inverseInertia=inversePrincipal[0];
      else Object.assign(body,{inversePrincipal,inertiaOrientation});
      return body;
    });
  const active=new Set(bodies.map(b=>b.id));
  check(rig.bodies.every(b=>active.has(b.id)),"inactive rig member");
  const joints=n.physicsConstraintRegistry.listRecords();
  const links=new Set(rig.joints.map(j=>j.id));
  return detached(partitionIslands({bodies,joints,contacts}).filter(island=>
    island.ids.some(key=>members.has(key)) || island.joints.some(row=>links.has(row.constraint.id))));
}
export function jointState(descriptor,a,b,reaction=null,step=1/120) {
  const {parameters:p,frames,type}=normalizeConstraintDescriptor(descriptor);
  const qa=quaternion(a.rotation),qb=quaternion(b.rotation);
  const ra=rotate(frames.bodyA.position,qa),rb=rotate(frames.bodyB.position,qb);
  const delta=sub(add(vector(b.position),rb),add(vector(a.position),ra));
  const fa=product(qa,frames.bodyA.rotation),fb=product(qb,frames.bodyB.rotation);
  const axis=rotate(p.axisA??[1,0,0],fa);
  const wa=vector(a.angularVelocity??[0,0,0]),wb=vector(b.angularVelocity??[0,0,0]);
  const angular=type==="hinge" || p.mode==="angular";
  const q=product(product(fb,alignment(p.axisA??[1,0,0],p.axisB??[1,0,0])),inverse(fa));
  const velocity=angular ? sub(wb,wa) : sub(add(vector(b.velocity),cross(wb,rb)),add(vector(a.velocity),cross(wa,add(ra,delta))));
  check(finite(step)>0,"invalid effort interval");
  const effort=reaction===null?null:finite(dot(vector(angular?reaction.angularImpulse:reaction.impulse),axis)/step);
  return detached({axis,angular,effort,position:angular?2*Math.atan2(dot(q,axis),q[3]):dot(delta,axis),velocity:dot(velocity,axis)});
}
function coordinate(type,descriptor,state,enabled=true) {
  check(descriptor.type===type && typeof enabled==="boolean","wrong actuator type");
  const solved=solveJointRow(descriptor,state);
  return enabled?solved:{velocityA:state.velocityA,velocityB:state.velocityB,impulse:0,evaluation:null};
}
export const jointLimit=(d,s,on)=>coordinate("limit",d,s,on);
export const jointMotor=(d,s,on)=>coordinate("motor",d,s,on);
export const articulatedDrive=(d,s,on)=>coordinate("drive",d,s,on);

export function actuator(rig,request) {
  const joint=rig.joints.find(j=>j.id===request.jointId);
  check(joint && request.articulationId===rig.id && request.generation===rig.generation &&
    ["hinge","slider"].includes(joint.type),"unbound actuator");
  const angular=joint.type==="hinge", motor=request.mode==="velocity";
  check(motor || request.mode==="position","unsupported actuator mode");
  const parameters={mode:angular?"angular":"linear",axisA:vector(joint.axis),axisB:vector(joint.axisB??joint.axis),
    [angular?"maxTorque":"maxForce"]:finite(request.maximumForce),targetVelocity:finite(request.targetVelocity??0)};
  if (!motor) Object.assign(parameters,{targetPosition:finite(request.targetPosition),
    stiffness:finite(request.stiffness),damping:finite(request.damping)});
  return normalizeConstraintDescriptor({id:identity(request.id),bodyA:joint.parentBodyId,bodyB:joint.childBodyId,
    frames:joint.frames??{bodyA:{position:vector(joint.anchorA??[0,0,0])},bodyB:{position:vector(joint.anchorB??[0,0,0])}},
    type:motor?"motor":"drive",parameters});
}
