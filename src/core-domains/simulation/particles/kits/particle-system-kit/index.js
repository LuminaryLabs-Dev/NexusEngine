import { createDomainKit } from "../../../../domain-kit.js";
import { normalizeParticleDefinition, normalizeParticleConfig, createParticleState, launchEffect, stepParticles, frameOf, sampleParticles, validateParticleState } from "./contracts.js";

export { normalizeParticleDefinition, normalizeParticleConfig, createParticleState, sampleParticles } from "./contracts.js";

/** A pure operation: normalize a data-only nested definition, not a live runtime. */
export function createParticleDefinitionOperation(id = "particle-definition") {
  return { id, version:"1", pure:true, inputs:{definition:"object"}, outputs:{definition:"object"},
    execute:({definition})=>({definition:normalizeParticleDefinition(definition)}) };
}

/** Compose one child definition at a declared activation boundary. Pure operation. */
export function createParticleCompositionOperation(id = "particle-compose") {
  return { id, version:"1", pure:true, inputs:{base:"object",child:"object",trigger:"object"}, outputs:{definition:"object"},
    execute:({base,child,trigger})=>({definition:normalizeParticleDefinition({...base,children:[...(base.children??[]),{...trigger,definition:child}]})}) };
}

function playParticles(effect, target, run) {
  const origin = effect.origin ?? target.position;
  if (!origin) throw TypeError("Particle playback requires a world position");
  const { instanceId } = run.engine.n.particleSystem.launch({
    operationId: run.operationId, origin, definition: effect.definition ?? effect,
  }).result;
  return { kind: "particles", instanceId, definitionId: (effect.definition ?? effect).id, origin };
}

const emitOperation = {
  id: "particles.emit", version: "1", effect: "particles", play: playParticles,
  inputs: { origin: "vector3", velocity: "vector3", temperature: "number" },
  optionalInputs: { definition: "object", velocityScale: "number" },
  outputs: { system: "object" },
  execute({ origin, velocity, temperature, ...overrides }, run) {
    const settings = { ...run.context.particles, ...overrides };
    if (!settings?.definition) throw TypeError("Expected a particle definition");
    const definition = normalizeParticleDefinition(settings.definition);
    // Offset the authored velocity distribution without replacing its spread.
    const scale = settings.velocityScale ?? 1;
    if (!Number.isFinite(scale)) throw TypeError("Expected finite velocity scale");
    for (const emitter of definition.emitters) {
      for (const bound of ["min", "max"])
        emitter.velocity[bound] = emitter.velocity[bound].map((v,i) => v + velocity[i] * scale);
    }
    const system = { kind: "particles", origin, temperature, definition: normalizeParticleDefinition(definition) };
    return { system };
  },
};

const scheduled = new WeakMap();
function simulate(world,clock) {
  if(clock?.delta>0)scheduled.get(world)?.(clock.delta);
}
const active=s=>Boolean(s.instances.length||s.pending.length||s.particles.length);
const root=i=>i.rootId??i.id;
const defaults=()=>({driver:null,paused:false,held:[],remainder:0});

function control(state,clock,{action,instanceId}) {
  if(!instanceId) {
    if(action==="pause"||action==="resume") clock.paused=action==="pause";
    else if(action==="manual"||action==="auto")clock.driver=action;
    else if(action==="stop"){
      state.instances=[];state.particles=[];state.pending=[];
      Object.assign(clock,defaults());
    } else if(action==="reset") {
      Object.assign(state,createParticleState(state.config));
      Object.assign(clock,defaults());
    } else throw TypeError("Invalid particle action");
    return;
  }
  const members=new Set(state.instances.filter(i=>root(i)===instanceId).map(i=>i.id));
  const pending=p=>(p.rootId??p.parentId)===instanceId;
  if(!members.size&&!state.pending.some(pending))throw TypeError("Unknown effect instance");
  clock.held=clock.held.filter(x=>x!==instanceId);
  if(action==="pause")clock.held.push(instanceId);
  else if(action==="stop"){
    state.instances=state.instances.filter(i=>!members.has(i.id));
    state.particles=state.particles.filter(p=>!members.has(p.instanceId));
    state.pending=state.pending.filter(p=>!pending(p));
  } else if(action!=="resume")throw TypeError("Invalid instance action");
}

// Keep provider code and graphics contexts out of portable simulation.
function particleKernel(compute) {
  const graph="particle-integrate";
  if(!compute?.getProvider()?.synchronous)throw Error("Missing synchronous particle compute provider");
  if(!compute.getKernel(graph))compute.registerKernel({id:graph,entryPoint:"integrate"});
  if(!compute.getGraph(graph))compute.registerGraph({id:graph,nodes:[{id:"advance",kernelId:graph,reads:[],writes:[]}]});
  return (batch,delta)=>{
    const data=new Float32Array(batch.length*10);
    batch.forEach(({p,e,acceleration},i)=>data.set([...p.position,...p.velocity,...acceleration,e.drag],i*10));
    const result=compute.executeGraphSync(graph,{data,delta});
    const values=result.outputs.data;
    if(result.status!=="completed"||!(values instanceof Float32Array)||values.length!==batch.length*6||!values.every(Number.isFinite))
      throw Error("Invalid particle integration response");
    return batch.map((_,i)=>({position:Array.from(values.subarray(i*6,i*6+3)),velocity:Array.from(values.subarray(i*6+3,i*6+6))}));
  };
}

const controls=[
  {id:"particles.sample",method:"sample",version:"1",inputs:{definition:"object",ticks:"integer"},
    optionalInputs:{origin:"vector3",config:"object",stride:"integer",contacts:"object",worlds:"object"},
    outputs:{frames:"array",events:"array"},pure:true,
    execute:(args,run)=>run.engine.n.particleSystem.sample(args)},
  {id:"particles.launch",method:"launch",version:"1",inputs:{definition:"object"},optionalInputs:{origin:"vector3",anchor:"string"},outputs:{instanceId:"string"},
    execute:(args,run)=>run.engine.n.particleSystem.launch({...args,operationId:run.operationId}).result},
  {id:"particles.control",method:"control",version:"1",inputs:{action:"string"},optionalInputs:{instanceId:"string"},outputs:{tick:"integer"},
    execute:(args,run)=>run.engine.n.particleSystem.control({...args,operationId:run.operationId}).result},
  {id:"particles.frame",method:"frame",version:"1",inputs:{},outputs:{frame:"object"},
    execute:(_,run)=>({frame:run.engine.n.particleSystem.frame()})},
  {id:"particles.advance",method:"advance",version:"1",inputs:{},optionalInputs:{contacts:"array"},outputs:{tick:"integer",live:"integer",events:"array"},
    execute:(args,run)=>run.engine.n.particleSystem.advance({...args,operationId:run.operationId}).result}
];
export function createParticleSystemKit(config={}) {
  const normalized=normalizeParticleConfig(config);
  return createDomainKit({manifestId:"particle-system-kit",
    operations:[createParticleDefinitionOperation(),createParticleCompositionOperation(),emitOperation,...controls,...(config.operations ?? [])],id:"particle-system-kit",domain:"particle-system",
    domainPath:"n:simulation:particles",parentDomainPath:"n:simulation",apiName:"particleSystem",
    requires:["n:simulation","n:spatial","spatial:vector-math"],provides:["n:simulation:particles","simulation:particle-system"],
    systems:[simulate],eventState:"delta",
    dataTypes:[{id:"particles.definition",version:"1",validate(value){normalizeParticleDefinition(value);return true;}}],
    config:normalized,initialState:{particleState:createParticleState(normalized)},eventNames:["configured","updated","reset","snapshotLoaded","advanced","launched"],
    createApi({engine,world,baseApi,readState,realtimeEvents,commitStream}) {
      const dispatch=events=>{
        for(const e of events) if(e.event!=="tick")realtimeEvents.dispatch("particles."+e.event,e);
      };
      const math=()=>engine.n.vectorMath;
      let readWorld=null,integrate=null;
      scheduled.set(world,delta=>{
        const current=readState(), state=current.particleState;
        if(!active(state)||current.playback?.paused||current.playback?.driver==="manual")return;
        const playback=structuredClone(current.playback??defaults());
        playback.driver="auto";
        playback.remainder+=delta;
        const dt=normalized.tickSeconds;
        let steps=Math.min(128,Math.floor((playback.remainder+1e-12)/dt));
        const next=steps?structuredClone(state):state;
        const events=[];
        const space=readWorld?.()??{};
        let elapsed=0;
        while(steps-->0 && active(next)){
          for(const e of stepParticles(next,[],math(),playback.held,{...space,elapsed},integrate))events.push(e);
          elapsed+=dt;
          playback.remainder=Math.max(0,playback.remainder-dt);
        }
        if(!active(next))Object.assign(playback,defaults());
        commitStream(current,{particleState:next,playback},{tick:next.tick,events},"advanced");
        dispatch(events);
      });
      const raw = () => {throw new TypeError("Use typed particle commands");};
      return {
        update:raw,configure:raw,applyCommand:raw,setDescriptor:raw,removeDescriptor:raw,
        loadSnapshot(snapshot={}) {
          if(Object.keys(snapshot).length===0)return baseApi.loadSnapshot(snapshot);
          validateParticleState(snapshot.particleState,normalized);
          const c=snapshot.playback;
          if(c && (!["auto","manual",null].includes(c.driver)||typeof c.paused!=="boolean"||
            !Number.isFinite(c.remainder)||c.remainder<0||!Array.isArray(c.held)||c.held.some(id=>typeof id!=="string")))
            throw TypeError("Invalid playback snapshot");
          return baseApi.loadSnapshot(snapshot);
        },
        bindWorld(reader) {
          if(reader!==null && typeof reader!=="function")throw TypeError("Expected a particle world reader");
          readWorld=reader;
        },
        useCompute(enabled=true) {
          integrate=enabled?particleKernel(engine.n.compute):null;
        },
        launch(command) {
          let launched;
          const receipt=baseApi.applyCommand(command,(state,request)=>{
            const next=state.particleState;
            const instanceId=launchEffect(next,request.definition,request.origin,null,null,request);
            launched={instanceId,tick:next.tick};
            return {patch:{particleState:next},result:{instanceId},events:[{name:"launched",payload:{instanceId}}]};
          });
          if(launched)realtimeEvents.dispatch("particles.launch",launched);
          return receipt;
        },
        control(command) {
          let change;
          const receipt=baseApi.applyCommand(command,(state,request)=>{
            const playback=state.playback??defaults(), next=state.particleState;
            control(next,playback,request);
            change={instanceId:request.instanceId??null,action:request.action,tick:next.tick};
            return {patch:{particleState:next,playback},result:{tick:next.tick}};
          });
          if(change)realtimeEvents.dispatch("particles."+change.action,change);
          return receipt;
        },
        advance(command) {
          let emitted;
          const receipt=baseApi.applyCommand(command,(state,request)=>{
            const next=state.particleState, playback=state.playback??defaults();
            if(playback.driver==="auto")throw Error("Select manual particle control before advancing");
            playback.driver="manual";
            const events=emitted=playback.paused?[]:stepParticles(next,request.contacts??[],math(),playback.held,readWorld?.(),integrate);
            return {patch:{particleState:next,playback},result:{tick:next.tick,live:next.particles.length,events},events:[{name:"advanced",payload:{tick:next.tick,events}}]};
          });
          if(emitted)dispatch(emitted);
          return receipt;
        },
        get tickSeconds() { return normalized.tickSeconds; },
        hasWork() {return active(readState().particleState);},
        frame() {return frameOf(readState().particleState);},
        sample(args) {return sampleParticles({...args,config:args.config??normalized},math(),integrate);}
      };
    }
  });
}
export default createParticleSystemKit;
