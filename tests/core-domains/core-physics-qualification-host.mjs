import {createRuntimeLifecycleKit,createRealtimeKit,createSequenceKit} from "nexusengine/domains/runtime";
import {createEngine} from "nexusengine";
import * as p from "nexusengine/domains/physics";
import * as w from "nexusengine/domains/world";
import * as s from "nexusengine/domains/spatial";
import * as obj from "nexusengine/domains/object";
import * as a from "nexusengine/domains/actor";
import * as sim from "nexusengine/domains/simulation";
import {createSoftRespawnKit} from "nexusengine/domains/simulation/recovery/soft-respawn";
import {createMotionKit} from "nexusengine/domains/simulation/motion";
export {p,w,s,obj,a,sim};
export function physics(){
  return ["Contracts","Lifecycle","World","Body","Shape","Material","Collider","Detection","Queries","Contact",
    "Constraints","Surfaces","Solver","Integration","Execution","Determinism","Recovery","Articulation","Provider","Diagnostics"]
    .flatMap(name=>p["createPhysics"+name+"Domain"](name==="Body"?{registry:{eventState:"receipt"}}:{}));
}
export function peers(){
  return [createRuntimeLifecycleKit(),createRealtimeKit(),createSequenceKit(),s.createSpatialKit({eventState:'receipt'}),s.createTransformMathKit(),
    s.createQuaternionMathKit(),obj.createObjectRegistryKit(),obj.createObjectShapeKit(),a.createActorRegistryKit(),
    sim.createSimulationKit(),createSoftRespawnKit(),createMotionKit({frameHistoryLimit:2}),w.createWorldDomain(),w.createTerrainKit({
      origin:{x:10,z:20},chunkSize:4,resolution:2,layers:[w.terrainLayers.flat({height:3})]})];
}
export function host(){
  return createEngine({domainKits:false,tick:{atomic:true,sequenceFrameMetadata:"clock"},kits:[...peers(),...physics()]});
}
export function boot(engine) {
  const {n}=engine,providerId="core-solver";
  n.physicsInstallation.install({operationId:"install",providerId});
  n.physicsStartup.begin({operationId:"start"});
  n.physicsStartup.complete({operationId:"ready",providerReceipt:{providerId,ready:true}});
  return n;
}
