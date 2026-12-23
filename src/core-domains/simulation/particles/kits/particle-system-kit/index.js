import { createDomainKit } from "../../../../domain-kit.js";
import { normalizeParticleDefinition, normalizeParticleConfig, createParticleState, launchEffect, stepParticles, validateParticleState } from "./contracts.js";

export { normalizeParticleDefinition, normalizeParticleConfig, createParticleState } from "./contracts.js";

/** A pure Factory capability: normalize a data-only nested definition, not a live runtime. */
export function createParticleDefinitionOperation(id = "particle-definition") {
  return { id, version:"1", pure:true, inputs:{definition:"object"}, outputs:{definition:"object"},
    execute:({definition})=>({definition:normalizeParticleDefinition(definition)}) };
}

/** Compose one child definition at a declared activation boundary. Pure Factory operation. */
export function createParticleCompositionOperation(id = "particle-compose") {
  return { id, version:"1", pure:true, inputs:{base:"object",child:"object",trigger:"object"}, outputs:{definition:"object"},
    execute:({base,child,trigger})=>({definition:normalizeParticleDefinition({...base,children:[...(base.children??[]),{...trigger,definition:child}]})}) };
}

export function createParticleSystemKit(config={}) {
  const normalized=normalizeParticleConfig(config);
  return createDomainKit({manifestId:"particle-system-kit",id:"particle-system-kit",domain:"particle-system",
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
        frame() {
          const state=baseApi.getState().particleState;
          return {tick:state.tick,particles:state.particles.slice().sort((a,b)=>a.layer-b.layer||Number(a.id.slice(1))-Number(b.id.slice(1)))};
        }
      };
    }
  });
}
export default createParticleSystemKit;
