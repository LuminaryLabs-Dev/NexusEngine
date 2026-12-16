import { byId, frameKey, joinFrame, unique, canonical, detached, freeze, vector, finite, index, requireValue as check } from "../integration/integration-contracts.js";
import { bindActors, verifyBindings, resolveIntents, composePose } from "../integration/entities.js";
import { orderCommands, publishEvents } from "./execution.js";
import { contactFrame, prepareBodies } from "./scene.js";
import { captureCheckpoint, restoreCheckpoint } from "../determinism/state.js";
import { failureReceipt, detectInvalidState } from "../recovery/recovery.js";
import { commitReactions } from "../constraints/reactions.js";
import { resolveRig, actuator } from "../articulation/rig.js";

const ownerNames=["physicsInstallation","physicsStartup","physicsBodyRegistry","shapeRegistry","physicsMaterial",
  "physicsColliderRegistry","physicsSpatialPartition","physicsConstraintRegistry","terrain","object","actor",
  "spatial","motion","softRespawn","physicsStep"];

function updateAttachments(n,attachments,solved,key) {
  const moves=[];
  for (const {bodyId,generation,colliders} of attachments) {
    check(n.physicsBodyRegistry.generation(bodyId)===generation,"stale attachment generation");
    for (const {proxyId,colliderId,shapeId,pose} of colliders) {
      const proxy=n.physicsSpatialPartition.getProxy(proxyId);
      check(proxy?.colliderId===colliderId && proxy.bodyId===bodyId && proxy.shapeId===shapeId,"stale proxy");
      const shape=n.shapeRegistry.getShape(shapeId);
      const bounds=n.physicsBroadPhase.computeBounds(shape,composePose(solved.get(bodyId),pose));
      if (canonical(proxy.bounds)!==canonical(bounds)) moves.push({id:proxyId,expectedRevision:proxy.revision,bounds});
    }
  }
  if (moves.length) n.physicsSpatialPartition.commitBounds(moves);
}

function lifetimeMap(bindings,previous={}) {
  const map={...previous};
  for(const key of Object.keys(previous)) map[key]={...previous[key],active:false};
  for(const b of bindings) for (const key of [JSON.stringify(["actor",b.actorId]),JSON.stringify(["body",b.bodyId])]) {
    const old=previous[key];
    check(!old || b.generation>old.generation || (old.active && canonical(old.binding)===canonical(b)),
      "rebind requires a fresh generation");
    map[key]={active:true,generation:b.generation,binding:b};
  }

  return map;
}

export function createPhysicsPipeline(engine,options={}) {
  const {n}=engine,registry=n.physicsBodyRegistry,constraints=n.physicsConstraintRegistry;
  let epoch=index(options.epoch??0);
  const {worldId,providerId="core-solver",step=1/120,project=true,projectAll=false,
    pool,profiler,errors,contacts:sample,fault,participants=[]}=options;
  const gravity=vector(options.gravity??[0,-9.81,0]);
  check(finite(step)>0 && step<=1/15,"invalid pipeline clock");
  const scope={worldId,epoch,providerId,step};
  frameKey({...scope,stepId:0,topology:0});
  check(registry && constraints && n.physicsStep && n.physicsContactPersistence && n.physicsFixedStepSolver,
    "incomplete physics graph");
  function checkPeers(links,attachments) {
    check(!links.length || n.motion?.commitMotionFrame,"missing Motion projection");
    check(!project || !(projectAll || links.length) || n.spatial?.commitTransforms,"missing Spatial projection");
    check(!attachments.length || (n.physicsSpatialPartition && n.shapeRegistry && n.physicsBroadPhase),
      "missing collider projection");
  }
  checkPeers(options.links??[],options.attachments??[]);
  let state=detached({topology:index(options.topology??0),bindings:bindActors(n,options.links??[],epoch),
    attachments:options.attachments??[],rigs:options.rigs??[],manifolds:[],cursors:{},recoveries:{},commands:[],last:null,request:null});
  state=freeze({...state,lifetimes:lifetimeMap(state.bindings)});
  let pending=null, busy=false, suspended=false, failure=null, attempt=0;
  const owners=ownerNames.filter(id=>n[id]).map(id=>({id,capture:()=>n[id].getSnapshot(),restore:v=>n[id].loadSnapshot(v)}));
  owners.push(...participants,{id:"clock",capture:()=>engine.getTickSnapshot(),restore:v=>engine.loadTickSnapshot(v)},
    {id:"pipeline",capture:()=>state,restore:v=>{state=detached(v);}},
    {id:"pending-world",capture:()=>engine.world.capturePendingMutations(),
      restore:v=>engine.world.restorePendingMutations(v)});
  const idle=()=>check(!busy && !suspended,"physics step in flight or suspended");
  function fail(key,phase,error) {
    failure=failureReceipt(key,phase,error,phase==="restore" || error instanceof AggregateError);
    if (failure.fatal) suspended=true;
    try {errors?.add(failure);} catch { /* telemetry cannot mask the original cause */ }
    throw error;
  }
  function prepare(request) {
    idle();
    const cursor=registry.cursor(),stepId=index(request.stepId??cursor.stepId+1);
    const key=frameKey({...scope,topology:state.topology,stepId});
    // Retained input is part of the checkpoint. Caller iteration order
    // cannot distinguish retries of the same logical batch.
    const batch={...request,stepId};
    if (batch.commands) batch.commands=orderCommands(batch.commands);
    for (const field of ["contacts","actuators","respawn"]) {
      if (batch[field]) batch[field]=[...batch[field]].sort(byId);
    }
    const input=detached(batch);
    if (stepId===cursor.stepId) {
      check(state.last && canonical(input)===canonical(state.request) && cursor.bodyRevision===state.last.receipt.bodyRevision &&
        state.topology===state.last.receipt.topology,"conflicting tick retry");
      return {retry:state.last};
    }
    check(stepId===cursor.stepId+1 && n.physicsStep.getState().nextStepId===stepId,"physics cursor mismatch");
    busy=true;
    try {
      verifyBindings(n,state.bindings,epoch);
      const commands=orderCommands([...state.commands,...(input.commands??[])]);
      for (const c of commands) check((c.worldId===undefined || c.worldId===worldId) &&
        (c.stepId===undefined || c.stepId===stepId),"command scope mismatch");
      const intents=resolveIntents(state.bindings,commands,state.cursors);
      const rows=registry.listMotion({loads:true}),records=constraints.listRecords();
      const {bodies,recoveries}=prepareBodies(rows,gravity,step,state.bindings,intents,input.respawn??[],state.recoveries);
      const extra=(input.actuators??[]).map(command=>actuator(resolveRig(n,state.rigs,command.articulationId,command.generation),command));
      unique(input.actuators??[],r=>r.jointId);
      const contacts=sample?[...sample(bodies,key,input)].sort(byId):input.contacts??[];
      const {manifolds,changes}=contactFrame(contacts,new Set(bodies.map(b=>b.id)),state.manifolds);
      const solver={step,tickId:stepId,bodies,contacts,joints:[...records,...extra]};
      return {key,input,cursor,rows,records,solver,recoveries,intents,manifolds,changes,attempt:++attempt,frame:engine.clock.frame};
    } catch(error) {busy=false;fail(key,"prepare",error);}
  }

  // Only the enclosing Engine transaction may write the authoritative owners.
  engine.scheduler.addSystem("simulate",()=>{
    if (!pending) return;
    const {key,rows,records,solution,changes}=pending, {stepId}=key;
    check(engine.clock.delta===step && engine.clock.frame===pending.frame+1,"engine clock changed");
    verifyBindings(n,state.bindings,epoch);
    const solved=unique(solution.bodies),updates=[],transforms=Object.create(null);
    for (const {id,revision,kind,status} of rows) {
      if (status!=="active" || kind==="static") continue;
      const b=solved.get(id);
      check(b,"missing solved body");
      const pose={position:b.position,rotation:b.rotation};
      updates.push({bodyId:id,expectedRevision:revision,pose,velocity:{linear:b.velocity,angular:b.angularVelocity},
        sleeping:false,idleSeconds:0,consumeImpulses:true});
      if (project && projectAll) transforms[id]={...pose,scale:[1,1,1]};
    }
    const body=registry.commitStep({stepId,updates});
    fault?.("body");
    const breaks=commitReactions(constraints,records,solution.steps[0]);
    fault?.("constraints");
    updateAttachments(n,state.attachments,solved,key);
    fault?.("proxies");
    const results=state.bindings.map(link=>{
      const b=solved.get(link.bodyId),[x,y,z]=b.position;
      const target=link.objectId??link.actorId;
      check(!Object.hasOwn(transforms,target) || target===link.bodyId,"conflicting spatial targets");
      transforms[target]={position:b.position,rotation:b.rotation,scale:link.scale};
      return {actorId:link.actorId,bodyId:link.bodyId,position:{x,y,z}};
    });
    if (profiler) pending.allocations={bodyRows:rows.length,solverBodies:solved.size,updates:updates.length,
      manifolds:pending.manifolds.length,transforms:Object.keys(transforms).length,motionResults:results.length};
    if (project && (projectAll || results.length)) pending.projection=n.spatial.commitTransforms("physics",worldId,transforms);
    fault?.("spatial");
    if (results.length) n.motion.commitMotionFrame({tickId:stepId,results});
    if (results.length) pending.motion=n.motion.getState().sequence;
    fault?.("motion");
    const lifecycle=n.physicsStep.commitFrame({operationId:JSON.stringify([worldId,epoch,stepId]),providerId,stepId,
      frame:{...key,bodyRevision:body.bodyRevision}});
    fault?.("lifecycle");
    const receipt=joinFrame(key,solution,body,lifecycle,updates.map(b=>b.bodyId));
    const events=publishEvents(key,changes,breaks);
    const {islands,joints}=solution.steps[0];
    pending.output=freeze({receipt,events,contacts:pending.manifolds.length,results,
      solver:{ticks:solution.ticks,islands:islands.length,iterations:islands.reduce((sum,s)=>sum+s.iterations,0),
        residual:islands.reduce((value,s)=>Math.max(value,s.residual),0),breaks:breaks.length,
        reactions:joints.map(({id,impulse,angularImpulse,evaluation})=>({id,impulse,angularImpulse,...evaluation.measurement}))}});
  });

  engine.registerTickCheckpoint({id:"nexus.physics.pipeline",capture:()=>state,restore:before=>{state=before;},
    verify(){
      if (!pending) return;
      const receipt=pending.output?.receipt, cursor=registry.cursor();
      check(receipt && cursor.stepId===receipt.stepId && cursor.bodyRevision===receipt.bodyRevision &&
        canonical(n.physicsStep.getLastCompleted()?.frame)===canonical({...pending.key,bodyRevision:cursor.bodyRevision}),
        "late mutation of physics frame");
      if (pending.projection!==undefined) check(n.spatial.descriptorRevision()===pending.projection,"late Spatial write");
      if (pending.motion!==undefined) check(n.motion.getState().sequence===pending.motion,"late Motion write");
      verifyBindings(n,state.bindings,epoch);
    }});
  for (const participant of participants) engine.registerTickCheckpoint(participant);

  function commit(draft,solution) {
    check(canonical(registry.cursor())===canonical(draft.cursor) && engine.clock.frame===draft.frame &&
      canonical(constraints.listRecords())===canonical(draft.records),"stale solver input");
    check(solution.ok && solution.ticks===1 && !solution.dropped,"unconverged solve");
    if (solution.steps[0]?.tickId!==draft.key.stepId) throw new TypeError("Stale solution");
    // Body validates the complete finite pose and velocity on commit. Worker
    // replies cross a trust boundary and need a separate check before writes.
    if (draft.external) detectInvalidState(solution);
    pending={...draft,solution};
    engine.tick(step);
    const last=pending.output;
    state=freeze({...state,last,request:draft.input,manifolds:draft.manifolds,commands:[],cursors:draft.intents.next,recoveries:draft.recoveries});
    failure=null;
    return last;
  }
  function run(request,parallel) {
    const start=profiler?performance.now():0;
    const draft=prepare(request);
    if (draft.retry) return draft.retry;
    const ready=profiler?performance.now():0;
    function finish(solution) {
      const solved=profiler?performance.now():0;
      try {
        const output=commit(draft,solution);
        if (profiler) {
          const end=performance.now();
          try {
            profiler.record({total:end-start,prepare:ready-start,solve:solved-ready,commit:end-solved,allocations:pending.allocations,
              lanes:parallel && pool ? pool.trace() : []});
          } catch { /* diagnostics cannot undo or hide a successful Engine tick */ }
        }
        return output;
      } catch(error) {fail(draft.key,"commit",error);}
      finally {pending=null; busy=false;}
    }
    function reject(error) {busy=false;fail(draft.key,"solve",error);}
    if (parallel && pool) {
      draft.external=true;
      let dispatched;
      try {dispatched=pool.dispatch(draft.key,draft.attempt,draft.solver);}
      catch(error) {return reject(error);}
      return Promise.resolve(dispatched).then(finish,reject);
    }
    let solution;
    try {solution=n.physicsFixedStepSolver.solveCoupled(draft.solver);}
    catch(error) {return reject(error);}
    return finish(solution);
  }
  return Object.freeze({
    step:(request={})=>run(request,false),
    async stepAsync(request={}) {return run(request,true);},
    latest:(expected=epoch)=>{check(expected===epoch,"expired output reader");return state.last;},read:()=>state,failure:()=>failure,
    enqueue(commands) {idle();state=freeze({...state,commands:orderCommands([...state.commands,...commands])});},
    rebind({links=state.bindings,attachments=state.attachments,rigs=state.rigs}={}) {
      idle();
      checkPeers(links,attachments);
      const bindings=bindActors(n,links,epoch);
      const lifetimes=lifetimeMap(bindings,state.lifetimes);
      state=detached({...state,bindings,lifetimes,attachments,rigs,topology:index(state.topology+1)});
    },
    reset(links=[]) {
      idle();
      checkPeers(links,[]);
      const next=index(epoch+1),bindings=bindActors(n,links,next);
      const replacement=detached({bindings,lifetimes:lifetimeMap(bindings),topology:index(state.topology+1),
        attachments:[],rigs:[],manifolds:[],cursors:{},recoveries:{},commands:[],last:null,request:null});
      if (project && n.spatial) engine.world.atomic(()=>n.spatial.removeDescriptor("physics",worldId));
      epoch=scope.epoch=next;
      state=replacement;
      failure=null;
      return epoch;
    },
    checkpoint() {idle();return captureCheckpoint(scope,owners);},
    restore(snapshot) {
      check(!busy,"physics step in flight");
      try {
        const digest=restoreCheckpoint(scope,owners,snapshot);
        verifyBindings(n,state.bindings,epoch);
        attempt++; failure=null; suspended=false;
        return digest;
      } catch(error) {fail(null,"restore",error);}
    }
  });
}
