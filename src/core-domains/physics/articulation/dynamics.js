import { articulationTree } from "./rig.js";
import { rotateTensor } from "../solver/tensor.js";
import { product } from "../solver/coupled-joint.js";
import { addVector as add,subtractVector as sub,crossVector as cross,dotVector as dot,
  scaleVector as mul,rotateVector as rotate,normalizeVector } from "../detection/detection-math.js";
import { vector, quaternion, finite, detached, requireValue as check } from "../integration/integration-contracts.js";

const zero=[0,0,0];
const transport=(omega,alpha,r)=>add(cross(alpha,r),cross(omega,cross(omega,r)));
const rotation=q=>quaternion(q && !Array.isArray(q)?[q.x,q.y,q.z,q.w]:q);

// Recursive Newton-Euler in world coordinates. Body origins are centres
// of mass. Poses describe the instant at which accelerations are requested.
export function articulatedBody(descriptor,{gravity=[0,-9.81,0],loads={},motion={}}={}) {
  const tree=articulationTree(descriptor), states=new Map();
  for (const [i,b] of tree.bodies.entries()) {
    const position=vector(b.transform?.position??b.position), q=rotation(b.transform?.rotation??b.rotation);
    const load=Object.hasOwn(loads,b.id)?loads[b.id]:{};
    const principal=vector(b.principal);
    check(principal.every(x=>x>0) && finite(b.mass)>=0,"unsupported link inertia");
    const s={id:b.id,position,q,omega:vector(b.angularVelocity??zero),alpha:vector(b.angularAcceleration??zero),
      acceleration:vector(b.acceleration??zero)};
    if (i) {
      const j=tree.joints[i-1],parent=states.get(j.parentBodyId);
      check(["hinge","slider","fixed"].includes(j.type),"unsupported inverse dynamics joint");
      const axis=vector(j.axis??[1,0,0]);
      check(Math.hypot(...axis)>0,"invalid joint axis");
      s.axis=rotate(normalizeVector(axis),product(parent.q,rotation(j.frames?.bodyA?.rotation)));
      s.anchor=add(position,rotate(vector(j.anchorB??zero),q));
      if (j.anchorA!==undefined) {
        const separation=sub(s.anchor,add(parent.position,rotate(vector(j.anchorA),parent.q)));
        check(Math.hypot(...(j.type==="slider"?cross(separation,s.axis):separation))<1e-8,"inconsistent articulated anchors");
      }
      const offset=sub(s.anchor,parent.position),arm=sub(position,s.anchor);
      const rates=Object.hasOwn(motion,j.id)?motion[j.id]:{};
      const speed=finite(rates.speed??0),accel=finite(rates.acceleration??0);
      const hinge=j.type==="hinge",slide=j.type==="slider";
      check(hinge || slide || (!speed && !accel),"locked joint motion");
      const relative=mul(s.axis,speed);
      s.omega=hinge?add(parent.omega,relative):parent.omega;
      s.alpha=hinge?add(parent.alpha,add(mul(s.axis,accel),cross(parent.omega,relative))):parent.alpha;
      const base=add(parent.acceleration,transport(parent.omega,parent.alpha,offset));
      s.acceleration=add(base,transport(s.omega,s.alpha,arm));
      if (slide) s.acceleration=add(s.acceleration,add(mul(s.axis,accel),mul(cross(parent.omega,relative),2)));
    }
    const orientation=product(q,rotation(b.inertiaOrientation));
    const inertia=v=>rotateTensor(principal,orientation,v);
    const force=vector(load.force??zero);
    s.force=sub(mul(sub(s.acceleration,vector(gravity)),b.mass),force);
    s.torque=sub(add(inertia(s.alpha),cross(s.omega,inertia(s.omega))),
      add(vector(load.torque??zero),cross(sub(vector(load.point??position),position),force)));
    states.set(b.id,s);
  }
  return detached({tree,links:[...states.values()]});
}
export function inverseDynamics(descriptor,options) {
  const {tree,links}=articulatedBody(descriptor,options);
  const states=new Map(structuredClone(links).map(s=>[s.id,s])),efforts=[];
  for (const j of [...tree.joints].reverse()) {
    const s=states.get(j.childBodyId),p=states.get(j.parentBodyId);
    const torque=add(s.torque,cross(sub(s.position,s.anchor),s.force));
    const effort=j.type==="fixed"?0:dot(s.axis,j.type==="hinge"?torque:s.force);
    efforts.push({id:j.id,effort,force:s.force,torque});
    p.force=add(p.force,s.force);
    p.torque=add(p.torque,add(s.torque,cross(sub(s.position,p.position),s.force)));
  }
  const {force,torque}=states.get(tree.root);
  return detached({efforts:efforts.reverse(),base:{force,torque}});
}
