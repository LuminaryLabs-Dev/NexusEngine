// Host-only. Keep Bullet and its compiler out of Core and the consumer package.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {join,resolve} from "node:path";
import {fileURLToPath} from "node:url";

export const archiveHash="c45afb6399e3f68036ddb641c6bf6f552bf332d5ab6be62f7e6c54eda05ceb77";
const hash=file=>createHash("sha256").update(readFileSync(file)).digest("hex");
const version="3.25",id="bullet-constraints";
export function buildBullet(archive, workspace) {
  const file=resolve(archive), root=fileURLToPath(new URL(".",import.meta.url));
  assert.equal(hash(file),archiveHash,"Expected unmodified bulletphysics/bullet3 tag 3.25 source archive");
  execFileSync("tar",["-xzf",file,"-C",workspace,"bullet3-3.25/src","bullet3-3.25/LICENSE.txt"]);
  const build=join(workspace,"native-build");
  execFileSync("cmake",["-S",root,"-B",build,"-DCMAKE_BUILD_TYPE=Release",
    "-DBULLET_PHYSICS_SOURCE_DIR="+join(workspace,"bullet3-3.25")],{stdio:"inherit"});
  execFileSync("cmake",["--build",build,"--parallel","4","--target","nexus-bullet"],{stdio:"inherit"});
  const binary=join(build,"nexus-bullet");
  return {id,version,archiveHash,adapter:hash(import.meta.filename??fileURLToPath(import.meta.url)),
    bridge:hash(join(root,"bullet-provider.cpp")),binary,binarySha256:hash(binary)};
}

const zero=[0,0,0],unit=[0,0,0,1], kinds=["fixed","cone-twist","spring","limit","motor","drive"];
const blank=()=>({bodies:[],colliders:[],joints:[],frame:{stepId:-1,bodies:[],contacts:[],events:[]}});
function submitJoint(c,ids) {
  const p=c.parameters;
  const frame=f=>[...f.position,...f.rotation];
  const pair=[ids.indexOf(c.bodyA),ids.indexOf(c.bodyB)];
  assert(pair.every(i=>i>=0)&&kinds.includes(c.type));
  const args=[c.type,...pair,...frame(c.frames.bodyA),...frame(c.frames.bodyB)];
  if(c.type!=="fixed"){
    for(const axis of [p.axisA,p.axisB])assert.deepEqual(axis,[1,0,0],"Expected frame-local X axis");
    if(c.type!=="cone-twist")assert.equal(p.mode,"linear");
  }
  switch(c.type){
    case "cone-twist":
      assert.equal(p.twistMaximum,-p.twistMinimum,"Expected symmetric twist limits");
      args.push(p.coneAngle,p.twistMaximum);break;
    case "spring":args.push(p.rest,p.stiffness,p.damping);break;
    case "limit":args.push(p.minimum,p.maximum);break;
    case "motor":args.push(p.targetVelocity,p.maxForce);break;
    case "drive":
      assert(p.targetVelocity>0&&p.stiffness===0&&p.damping===0,"Expected velocity-limited position servo");
      args.push(p.targetPosition,p.targetVelocity,p.maxForce);break;
  }
  return args.concat(Number(c.collideConnected));
}

export function createBulletProvider(binary,n) {
  let state=blank(),profile;
  const provider={
    id,version,deterministic:true,
    capabilities:{constraints:kinds,queries:[],shapes:["sphere"],breakMeasurement:"native-joint-impulse"},
    initialize(){return {ready:true,providerId:id};},
    syncBodies(items){
      for(const {body:b} of items) {
        assert(["static","dynamic"].includes(b.type.kind)&&b.lifecycle.status==="active");
        assert.deepEqual(b.mass.centerOfMass,zero);assert.deepEqual(b.inertia.orientation,unit);
        assert(!b.damping.linear&&!b.damping.angular);
      }
      state.bodies=structuredClone(items);
    },
    syncColliders(items){
      for(const {collider:c,shape:s} of items)assert(s.type==="sphere"&&s.radius>0&&!c.sensor.enabled);
      assert.equal(new Set(items.map(r=>r.collider.attachment.bodyId)).size,items.length);
      state.colliders=structuredClone(items);
    },
    syncConstraints(items){
      const ids=state.bodies.map(r=>r.body.identity.id);
      const active=items.filter(x=>x.status==="enabled");
      for(const {constraint:c} of active)submitJoint(c,ids);
      state.joints=structuredClone(active);
    },
    submitMotionRequests(rows){assert.equal(rows.length,0,"Use body forces");},
    query(){throw Error("No query capability");},
    getFrame(){return structuredClone(state.frame);},
    getSnapshot(){return structuredClone(state);},
    loadSnapshot(s){state=structuredClone(s);},
    dispose(){state=blank();},reset(){state=blank();},
    step({stepId,deltaSeconds}){
      const {bodies,colliders,joints}=state;
      const ids=bodies.map(r=>r.body.identity.id);
      const attached=ids.map(id=>colliders.find(r=>r.collider.attachment.bodyId===id));
      const submission=[deltaSeconds,bodies.length,joints.length];
      for(const [i,{body:b}] of bodies.entries())submission.push(
        b.mass.kilograms,attached[i]?.shape.radius??0,...b.inertia.principal,
        ...b.pose.position,...b.pose.rotation,...b.velocity.linear,...b.velocity.angular,
        ...b.force.force,...b.force.torque,...b.force.linearImpulse,...b.force.angularImpulse);
      for(const {constraint:c} of joints)submission.push(...submitJoint(c,ids));
      const lines=execFileSync(binary,[],{input:submission.join(" ")+"\n",encoding:"utf8",timeout:10000}).trim().split("\n");
      assert.equal(lines.shift(),"325");
      function row(count) {
        const v=lines.shift().trim().split(/\s+/).map(Number);
        assert(v.length===count&&v.every(Number.isFinite),"Invalid native readback");
        return v;
      }
      for(const {body:b} of bodies) {
        const v=row(13);
        b.pose.position=v.slice(0,3);b.pose.rotation=v.slice(3,7);
        b.velocity.linear=v.slice(7,10);b.velocity.angular=v.slice(10);
        if(b.type.kind==="dynamic"){b.force.linearImpulse=zero;b.force.angularImpulse=zero;}
      }
      const impulses=joints.map(({constraint:c,revision})=>{
        const v=row(6);
        return {id:c.id,revision,tickId:stepId,linear:v.slice(0,3),angular:v.slice(3)};
      });
      const contacts=[],previous=new Map(state.frame.contacts.map(c=>[c.id,c]));
      while(lines.length) {
        const [i,j,...hit]=row(9);
        const colliderA=attached[i].collider.identity.id,colliderB=attached[j].collider.identity.id;
        contacts.push({id:JSON.stringify([colliderA,colliderB]),colliderA,colliderB,
          bodyA:ids[i],bodyB:ids[j],sensor:false,points:[{point:hit.slice(0,3),normal:hit.slice(3,6),impulse:hit[6]}]});
      }
      const events=contacts.map(c=>({...c,type:previous.delete(c.id)?"contact.stay":"contact.enter"}));
      for(const c of previous.values())events.push({...c,type:"contact.exit",points:[]});
      const frame={providerId:id,version,stepId,deltaSeconds,impulses,contacts,events,bodies:bodies.map(r=>structuredClone(r.body))};
      profile??=n.physicsProviderContract.negotiateRuntime(provider,{fixedDelta:deltaSeconds});
      frame.measurements=n.physicsProviderCapability.nativeReactions(profile,joints,frame);
      state.frame=frame;
      return structuredClone(frame);
    }
  };
  return provider;
}
