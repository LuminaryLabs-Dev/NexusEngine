import { resolveNexusBindings } from "nexusengine/domains/runtime/sequence";
import { describeSceneLights } from "nexusengine/domains/lighting";
import { describeSceneCamera } from "nexusengine/domains/camera";
import { normalizeAuthoringMaterial } from "nexusengine/domains/authoring/material";
import { particleShapes } from "nexusengine/domains/render/effects";
import { createSceneRuntime } from "./runtime.js";
import { compositionFor } from "./composition.js";
import { transformPoint, transformMatrix, multiplyMatrix } from "nexusengine/domains/authoring";
import { detectNarrowPhase } from "nexusengine/domains/physics";
import { advanceSchedule, createScheduleState } from "nexusengine/domains/runtime/schedule";

const zero = [0,0,0];
const clone = structuredClone;
const difference = (x,y) => x.map((v,i)=>v-y[i]);

// The configured runtime owns ticking, player authority, locomotion and world state.
// A scene only binds the authored instances to these existing services.
export function mountScene({engine, document, scene, actions, targets, options}) {
  const {n} = engine, bindings = scene?.components ?? {}, settings = document.playback ?? {};
  const presentation={
    camera:describeSceneCamera(settings), lights:describeSceneLights(settings.lights),
    shapes:particleShapes(settings.shapes),
    material:normalizeAuthoringMaterial(settings.material??{}),
    background:settings.backgroundColor??"#081325", exposure:settings.exposure??.83,
    textures:settings.textures??{}
  };
  if(!Number.isFinite(presentation.exposure)||presentation.exposure<0)throw TypeError("Invalid exposure");
  const nodes = new Map((scene?.instances ?? []).map(node=>[node.id,node]));
  const geometry = Object.fromEntries([...nodes].map(([id,node])=>{
    const position = transformPoint(node.worldMatrix,zero), shape=bindings[id]?.collider ?? {};
    return [id,{position,collisionPosition:position,halfExtents:shape.halfExtents ?? [.5,.5,.5],radius:shape.radius ?? .4}];
  }));
  const runtime = createSceneRuntime({native:true,sceneId:document.id,bindings,settings:{bounds:100,...settings},
    composition:compositionFor(bindings).tree},geometry,options.sampleSurface,undefined,engine);
  const particles = n.particleSystem, effects = scene?.effects ?? [], clips = scene?.animations ?? {};
  const subscriptions=[], pending=new Set();
  let message=settings.instructions??"", stopped=false;
  let serial=0, elapsed=0, frame=0, contacts=[], animationTime=0, playing=true, transforms={}, matrices={}, world=[];
  const state=runtime.state;
  const entries=Object.entries(bindings);
  const intervals=entries.filter(([,b])=>b.interval!=null);
  const cycles=intervals.map(([id,b])=>{
    if(!Number.isSafeInteger(b.interval)||b.interval<1)throw RangeError("Expected a positive number of ticks for "+id);
    return {id,interval:b.interval*(particles?.tickSeconds??1/60)};
  });
  let schedule=createScheduleState({cycles});
  const controller=entries.find(([,b])=>b.player)?.[0];
  const player=options.inputs?.player?.id ?? document.defaults?.player?.id ?? controller ?? "player";
  const positioned = id => matrices[id] ? transformPoint(matrices[id],zero) : zero;
  function pose(dt) {
    transforms=Object.create(null);
    for(const clip of Object.values(clips)){
      const {pose}=n.authoringAnimation.sampleClip(clip,animationTime % clip.duration);
      for (const [id,t] of Object.entries(pose)) transforms[id]={...transforms[id],...t};
    }
    if(controller && state.position) transforms[controller]={...transforms[controller],translation:state.position};
    for (const [id,translation] of Object.entries(state.platforms)) transforms[id]={...transforms[id],translation};
    const previous=matrices;
    matrices=Object.create(null);
    function visit(id) {
      if(matrices[id])return matrices[id];
      const node=nodes.get(id), local=transformMatrix({...node.transform,...transforms[id]});
      return matrices[id]=node.parent ? multiplyMatrix(visit(node.parent),local) : local;
    }
    for(const id of nodes.keys())visit(id);
    world=[];
    for (const [id,b] of entries) {
      if(!b.collider || b.sensor)continue;
      const position=positioned(id), last=dt && previous[id] ? transformPoint(previous[id],zero) : position;
      const velocity=dt ? difference(position,last).map(v=>v/dt) : zero;
      const scale=[0,1,2].map(axis=>Math.hypot(...difference(transformPoint(matrices[id],zero.map((_,i)=>+(i===axis))),position)));
      const shape={...b.collider,id};
      if(shape.radius)shape.radius*=Math.max(...scale);
      if(shape.halfExtents)shape.halfExtents=shape.halfExtents.map((v,i)=>v*scale[i]);
      world.push({id,shape,velocity,pose:{position:last,rotation:transforms[id]?.rotation??nodes.get(id).transform.rotation},
        ...(b.filter?{filter:b.filter}:{})});
    }
  }
  function emit(index) {
    const effect=effects[index];
    if(!particles || !effect?.definition)throw Error("Invalid particle effect " + index);
    const origin=effect.origin??zero, matrix=matrices[effect.nodeId];
    const receipt=particles.launch({operationId:"launch-"+(++serial),definition:effect.definition,
      origin,...(matrix?{anchor:effect.nodeId}:{})});
    return receipt.result.instanceId;
  }
  function emitAttached(id) {
    effects.forEach((effect,i)=>{
      if(effect.nodeId===id || (nodes.get(id)?.parent??null)===(effect.nodeId??null))emit(i);
    });
  }
  function action(id,command,payload) {
    if(!command||stopped)return;
    if(typeof command==="string"){message=command;return;}
    if(command.message!=null)message=String(command.message);
    if(command.messageField && typeof payload?.[command.messageField]==="string")
      message=payload[command.messageField];
    if(command.effect==="attached")emitAttached(id);
    else if(command.effect!=null)emit(command.effect);
    if(command.animation==="restart"){animationTime=0;playing=true;}
    if(command.animation==="toggle")playing=!playing;
    if(command.sequence){
      const args=resolveNexusBindings(command.bind,new Map([["event",payload],["input",command.inputs]]),command.inputs);
      const operation=actions.get(command.sequence).fork();
      pending.add(operation);
      operation.run(args).then(out=>{
        if(pending.has(operation))options.onResult?.(out,id);
      },err=>{
        if(pending.has(operation)&&err.name!=="AbortError")options.onError?.(err);
      }).finally(()=>pending.delete(operation));
    }
  }
  const listen=(type,fn)=>subscriptions.push(n.realtime.events.subscribe(type,({payload})=>{
    if(!stopped && !state.paused)fn(payload);
  }));
  listen("interaction.activate",payload=>action(payload.targetId,bindings[payload.targetId]?.onActivate,payload));
  if(entries.some(([,b])=>b.onEnter)) listen("physics.sensor.enter",payload=>{
    const pair=payload.pair;
    for(const id of [pair.colliderAId,pair.colliderBId])action(id,bindings[id]?.onEnter,payload);
  });
  for(const command of settings.events??[]) {
    if(!command?.type || typeof command.type!=="string")throw TypeError("Expected a playback event type");
    listen(command.type,payload=>{
      if(Object.entries(command.match??{}).every(([key,x])=>payload?.[key]===x))
        action(command.target??payload?.targetId,command,payload);
    });
  }
  function cancelActions(){
    const current=[...pending];
    pending.clear();
    for(const op of current)op.cancel();
  }
  let inputFrame=0;
  function activate(id, input={}) {
    if(stopped||state.paused||!nodes.has(id))return false;
    id=targets.get(id)??id;
    if(!nodes.has(id)||!nodes.get(id).included)return false;
    const b=bindings[id]??{};
    if(b.range!=null && (!state.position || Math.hypot(...difference(positioned(id),state.position))>b.range))return false;
    if(b.collectible)runtime.hit(id);
    const command={id:input.interactorId??player,playerId:input.playerId??player,targetId:id,intent:"select"};
    n.interaction.stepInteractor({...command,frame:++inputFrame,pressed:true});
    n.interaction.stepInteractor({...command,frame:++inputFrame,pressed:false});
    return true;
  }
  function selectNearest(){
    let target, nearest=Infinity;
    for(const [id,b] of entries){
      if(!b.interactive || !nodes.get(id)?.included)continue;
      const distance=state.position?Math.hypot(...difference(positioned(id),state.position)):0;
      if(distance<nearest){target=id;nearest=distance;}
    }
    return target && activate(target);
  }
  function sense() {
    if(!controller||!n.physicsContactPersistence)return;
    const next=[];
    for(const [id,b] of entries) {
      if(!b.sensor)continue;
      const pair={proxyAId:controller,proxyBId:id,colliderAId:player,colliderBId:id};
      const hit=detectNarrowPhase({shapeA:{id:controller,type:"sphere",radius:geometry[controller].radius},
        poseA:{position:state.position},shapeB:{id,...b.sensor},poseB:{position:positioned(id)}});
      if(hit?.intersects)next.push(n.physicsContactManifold.build(pair,[hit],true));
    }
    n.interaction.routeContacts(n.physicsContactPersistence.diff(contacts,next));
    contacts=next;
  }
  function snapshot() {
    if(pending.size)throw Error("Complete outstanding scene actions before saving");
    return clone({runtime:runtime.getSnapshot(),xr:n.xrRig?.getSnapshot(),particles:particles?.getSnapshot(),timers:n.schedule.getSnapshot(),
      serial,frame,inputFrame,elapsed,schedule,contacts,playing,animationTime,message,stopped,
      material:n.renderMaterialContract?.getSnapshot(),camera:n.camera.smoothing.getSnapshot()});
  }
  function restore(value) {
    cancelActions();
    message=value.message??settings.instructions??"";stopped=value.stopped??false;
    if(value.material)n.renderMaterialContract.loadSnapshot(value.material);
    if(value.camera)n.camera.smoothing.loadSnapshot(value.camera);
    runtime.loadSnapshot(value.runtime);
    if(n.xrRig)n.xrRig.loadSnapshot(value.xr);
    if(particles)particles.loadSnapshot(value.particles);
    n.schedule.loadSnapshot(value.timers);
    ({serial,frame,inputFrame,elapsed,schedule,contacts,playing,animationTime}=clone(value));
    pose(0);
  }
  pose(0);
  particles?.bindWorld(()=>({colliders:world,matrices}));
  for (const [i,effect] of effects.entries())if(effect.autoplay!==false)emit(i);
  const initial=snapshot();
  return {
    state, activate, snapshot, presentation,
    get message(){return message;},
    finish(outputs) {
      const result=settings.result;
      if(result && Object.hasOwn(outputs,result.output)) {
        const key=String(outputs[result.output]);
        if(Object.hasOwn(result.cases,key))action(null,result.cases[key],outputs);
      }
      options.onResult?.(outputs,document.id);
    },
    cancel(){
      stopped=true;cancelActions();message=settings.cancelMessage??"Cancelled";
    },
    get frame(){return {tick:frame,elapsed,transforms,particles:particles?.frame(),camera:runtime.camera()};},
    step(dt=1/60,input={}) {
      if(!Number.isFinite(dt)||dt<0||dt>.05)throw RangeError("Scene step must be between 0 and 0.05 seconds");
      if(stopped || state.paused || state.status!=="playing" || !dt)return state;
      elapsed+=dt;frame++;
      if(playing)animationTime+=dt;
      pose(dt);
      if(input.xr) {
        if(!n.xrRig)throw Error("Install XR with the xr option before supplying tracked input");
        n.xrRig.update(input.xr);
      } else if(input.targetId)activate(input.targetId,input);
      else if(input.activate)selectNearest();
      if(n.schedule.pendingTimers())n.schedule.advance({operationId:"timer-"+frame,delta:dt});
      if(cycles.length) {
        const next=advanceSchedule(schedule,{delta:dt});
        Object.assign(schedule,{elapsedSeconds:next.elapsedSeconds,cycles:next.cycles});
        for (const {id} of next.occurrences) {
          const binding=bindings[id];
          if(binding.effect!=null)emit(binding.effect);
          else emitAttached(id);
          n.realtime.events.dispatch("scene.interval",{id,tick:frame});
        }
      }
      runtime.step(dt,input);
      if(controller)transforms[controller].translation=state.position;
      sense();
      return state;
    },
    pause(value){if(state.paused!==value)runtime.pause();},
    reset(){restore(initial);},
    restore(value){
      const before=snapshot();
      try{restore(value);}catch(error){restore(before);throw error;}
    },
    dispose(){
      for(const unsubscribe of subscriptions)unsubscribe();
      cancelActions();
      particles?.bindWorld(null);
      n.xrRig?.dispose();
      runtime.state.paused=true;
    }
  };
}
