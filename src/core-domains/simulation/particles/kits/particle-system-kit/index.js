import { createDomainKit } from "../../../../domain-kit.js";
import { normalizeParticleDefinition, normalizeParticleConfig, createParticleState, launchEffect, stepParticles, validateParticleState } from "./contracts.js";

export { normalizeParticleDefinition, normalizeParticleConfig, createParticleState } from "./contracts.js";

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

export function createParticleSystemKit(config={}) {
  const normalized=normalizeParticleConfig(config);
  return createDomainKit({manifestId:"particle-system-kit",
    operations:[createParticleDefinitionOperation(),createParticleCompositionOperation(),emitOperation,...(config.operations ?? [])],id:"particle-system-kit",domain:"particle-system",
    domainPath:"n:simulation:particles",parentDomainPath:"n:simulation",apiName:"particleSystem",
    requires:["n:simulation","n:spatial","spatial:vector-math"],provides:["n:simulation:particles","simulation:particle-system"],
    config:normalized,initialState:{particleState:createParticleState(normalized)},eventNames:["configured","updated","reset","snapshotLoaded","advanced","launched"],
    createApi({engine,baseApi}) {
      const raw = () => {throw new TypeError("Use typed particle commands");};
      return {
        update:raw,configure:raw,applyCommand:raw,setDescriptor:raw,removeDescriptor:raw,
        loadSnapshot(snapshot={}) {
          if(Object.keys(snapshot).length===0)return baseApi.loadSnapshot(snapshot);
          validateParticleState(snapshot.particleState,normalized);
          return baseApi.loadSnapshot(snapshot);
        },
        launch(command) {
          return baseApi.applyCommand(command,(state,request)=>{
            const next=state.particleState;const instanceId=launchEffect(next,request.definition,request.origin);
            return {patch:{particleState:next},result:{instanceId},events:[{name:"launched",payload:{instanceId}}]};
          });
        },
        advance(command) {
          return baseApi.applyCommand(command,(state,request)=>{
            const next=state.particleState;
            const events=stepParticles(next,request.contacts??[],engine.n.vectorMath);
            return {patch:{particleState:next},result:{tick:next.tick,live:next.particles.length,events},events:[{name:"advanced",payload:{tick:next.tick,events}}]};
          });
        },
        get tickSeconds() { return normalized.tickSeconds; },
        hasWork() {
          const { instances, particles, pending } = baseApi.getState().particleState;
          return Boolean(instances.length || particles.length || pending.length);
        },
        frame() {
          const state=baseApi.getState().particleState;
          return {tick:state.tick,particles:state.particles.slice().sort((a,b)=>a.layer-b.layer||Number(a.id.slice(1))-Number(b.id.slice(1)))};
        }
      };
    }
  });
}
export default createParticleSystemKit;
