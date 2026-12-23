import { createSeededRandom, sampleRange } from "../../../../../foundation/seeded-random.js";
import { spatial } from "../../../../spatial/index.js";

const object = (v, label) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new TypeError(label + " requires a record");
  return v;
};
const fields = (v, allowed, label) => {
  object(v,label);
  if (Object.keys(v).some(k => !allowed.includes(k))) throw new TypeError(label + " has an unknown field");
};
const id = (v,label) => {
  if (typeof v !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(v)) throw new TypeError("Invalid " + label);
  return v;
};
const number = (v,label,min=-Infinity,max=Infinity) => {
  if (!Number.isFinite(v) || v<min || v>max) throw new RangeError("Invalid " + label);
  return v;
};
const integer = (v,label,min=0,max=1_000_000) => {
  if (!Number.isSafeInteger(v)) throw new RangeError("Invalid " + label);
  return number(v,label,min,max);
};
const vec = (v,label) => {
  if (!Array.isArray(v) || v.length!==3) throw new TypeError("Invalid " + label);
  return v.map(n=>number(n,label));
};
const range = (v,label) => {
  fields(v,["min","max"],label);
  const min=vec(v.min,label),max=vec(v.max,label);
  if(min.some((x,i)=>x>max[i])) throw new RangeError("Reversed " + label);
  return {min,max};
};
const zero = [0,0,0];
const compare = (a,b) => a<b?-1:a>b?1:0;
const sample = (r,b) => b.min.map((x,i)=>sampleRange(r,x,b.max[i]));
const pointRange = {min:zero,max:zero};
const has = (r,k) => Object.hasOwn(r,k);
const sort = rows => rows.slice().sort((a,b)=>compare(a.id,b.id));
const maxNodes=128;

export function normalizeParticleDefinition(input) {
  let count=0;const seen=new WeakSet();
  function visit(d,depth) {
    fields(d,["id","emitters","children"],"Particle definition");
    if(seen.has(d)||depth>16||++count>maxNodes) throw new RangeError("Particle definition nesting budget exceeded");
    seen.add(d);
    const name=id(d.id,"definition id");
    if(!Array.isArray(d.emitters)||d.emitters.length>64||!Array.isArray(d.children??[])||(d.children??[]).length>64) throw new RangeError("Invalid particle definition members");
    const emitters=sort(d.emitters.map(e=>{
      fields(e,["id","layer","startTick","intervalTicks","bursts","count","lifetimeTicks","position","velocity","acceleration","drag","field"],"Emitter");
      const field=e.field==null?null:spatial.restore(e.field).descriptor;
      if(field&&(field.dimensions!==3||field.output!=="vector")) throw new TypeError("Particle acceleration field must be a 3D vector expression");
      return {id:id(e.id,"emitter id"),layer:integer(e.layer??0,"layer",-10000,10000),
        startTick:integer(e.startTick??0,"start tick"),intervalTicks:integer(e.intervalTicks??1,"interval",1),
        bursts:integer(e.bursts??1,"bursts",1),count:integer(e.count??1,"count",1,10000),
        lifetimeTicks:integer(e.lifetimeTicks??60,"lifetime",1),
        position:range(e.position??pointRange,"position"),velocity:range(e.velocity??pointRange,"velocity"),
        acceleration:vec(e.acceleration??zero,"acceleration"),drag:number(e.drag??0,"drag",0,1),field};
    }));
    if(new Set(emitters.map(e=>e.id)).size!==emitters.length) throw new TypeError("Duplicate emitter ID");
    const children=sort((d.children??[]).map(c=>{
      fields(c,["id","event","emitter","atTick","delayTicks","maxActivations","definition"],"Child activation");
      if(!["birth","death","contact","tick"].includes(c.event)) throw new TypeError("Invalid child event");
      if(c.emitter!=null&&!emitters.some(e=>e.id===c.emitter)) throw new TypeError("Unknown child emitter");
      if(c.event==="tick"&&c.emitter!=null) throw new TypeError("Tick route cannot filter emitter");
      if(c.event!=="tick"&&c.atTick!=null) throw new TypeError("Only tick routes have atTick");
      return {id:id(c.id,"child route"),event:c.event,emitter:c.emitter??null,
        atTick:c.event==="tick"?integer(c.atTick??0,"route tick"):null,
        delayTicks:integer(c.delayTicks??1,"route delay",1),
        maxActivations:integer(c.maxActivations??1,"child budget",1,10000),definition:visit(c.definition,depth+1)};
    }));
    if(new Set(children.map(c=>c.id)).size!==children.length) throw new TypeError("Duplicate child route");
    seen.delete(d);return {id:name,emitters,children};
  }
  const normalized=visit(input,0);
  if(JSON.stringify(normalized).length>262144)throw new RangeError("Particle definition byte budget exceeded");
  return normalized;
}
export function normalizeParticleConfig(config={}) {
  fields(config,["seed","tickSeconds","maxParticles","maxInstances","maxPending","maxEvents"],"Particle config");
  if(!["string","number"].includes(typeof(config.seed??"particles"))||typeof config.seed==="number"&&!Number.isFinite(config.seed)) throw new TypeError("Invalid seed");
  return {seed:String(config.seed??"particles"),tickSeconds:number(config.tickSeconds??1/60,"tickSeconds",1/10000,1),
    maxParticles:integer(config.maxParticles??4096,"particle budget",1,100000),maxInstances:integer(config.maxInstances??128,"instance budget",1,10000),
    maxPending:integer(config.maxPending??4096,"pending budget",1,10000),maxEvents:integer(config.maxEvents??8192,"event budget",1,100000)};
}
export function createParticleState(config={}) {
  return {config:normalizeParticleConfig(config),tick:0,nextInstance:1,nextParticle:1,instances:[],particles:[],pending:[]};
}
export function launchEffect(state,definition,origin,parentId=null) {
  if(state.instances.length>=state.config.maxInstances) throw new RangeError("Particle instance budget exceeded");
  integer(state.nextInstance,"instance sequence",1,Number.MAX_SAFE_INTEGER-1);
  const instance={id:"i"+state.nextInstance++,parentId,definition:normalizeParticleDefinition(definition),
    origin:vec(origin??zero,"origin"),startTick:state.tick,activations:{}};
  state.instances.push(instance);return instance.id;
}
export function stepParticles(state,contacts,math) {
  const {config,tick}=state;
  integer(tick,"simulation tick",0,Number.MAX_SAFE_INTEGER-1_000_001);
  const dt=config.tickSeconds, events=[];
  const xyz=v=>[v.x,v.y,v.z], obj=v=>math.vec3(...v);
  const add=(a,b)=>xyz(math.add(obj(a),obj(b)));
  const scale=(a,k)=>xyz(math.scale(obj(a),k));
  const addEvent=(instance,event,particle=null)=>{
    if(events.length>=config.maxEvents) throw new RangeError("Particle event budget exceeded");
    events.push({tick,instanceId:instance.id,event,particleId:particle?.id??null,position:(particle?.position??instance.origin).slice()});
    for(const route of instance.definition.children) {
      if(route.event!==event||route.emitter!==null&&route.emitter!==particle?.emitterId||event==="tick"&&tick-instance.startTick!==route.atTick) continue;
      const n=has(instance.activations,route.id)?instance.activations[route.id]:0;if(n>=route.maxActivations)continue;
      if(state.pending.length>=config.maxPending)throw new RangeError("Particle pending budget exceeded");
      instance.activations[route.id]=n+1;
      state.pending.push({dueTick:tick+route.delayTicks,parentId:instance.id,definition:route.definition,origin:(particle?.position??instance.origin).slice()});
    }
  };
  const due=state.pending.filter(x=>x.dueTick===tick);
  state.pending=state.pending.filter(x=>x.dueTick>tick);
  for(const p of due)launchEffect(state,p.definition,p.origin,p.parentId);
  const owner=new Map(state.instances.map(i=>[i.id,i]));
  const known=new Set(state.particles.map(p=>p.id));
  if(!Array.isArray(contacts)||new Set(contacts).size!==contacts.length||contacts.some(p=>!known.has(p)))throw new TypeError("Invalid contact particle ID");
  const contactSet=new Set(contacts);
  for(const p of state.particles)if(contactSet.has(p.id))addEvent(owner.get(p.instanceId),"contact",p);
  for(const i of state.instances) {
    const age=tick-i.startTick;addEvent(i,"tick");
    for(const e of i.definition.emitters) {
      const offset=age-e.startTick;
      if(offset<0||offset%e.intervalTicks||offset/e.intervalTicks>=e.bursts)continue;
      for(let j=0;j<e.count;j++) {
        if(state.particles.length>=config.maxParticles)throw new RangeError("Particle capacity exceeded");
        integer(state.nextParticle,"particle sequence",1,Number.MAX_SAFE_INTEGER-1);
        const pid="p"+state.nextParticle++;
        const rng=createSeededRandom(JSON.stringify([config.seed,i.id,e.id,tick,j]));
        const p={id:pid,instanceId:i.id,emitterId:e.id,layer:e.layer,ageTicks:0,lifetimeTicks:e.lifetimeTicks,position:add(i.origin,sample(rng,e.position)),velocity:sample(rng,e.velocity)};
        state.particles.push(p);addEvent(i,"birth",p);
      }
    }
  }
  const alive=[];
  const fields=new Map();
  for(const p of state.particles) {
    const i=owner.get(p.instanceId),e=i.definition.emitters.find(e=>e.id===p.emitterId);
    let acceleration=e.acceleration;
    if(e.field) {
      if(!fields.has(e.field.hash))fields.set(e.field.hash,spatial.restore(e.field));
      acceleration=add(acceleration,fields.get(e.field.hash).sample(p.position));
    }
    p.velocity=vec(scale(add(p.velocity,scale(acceleration,dt)),1-e.drag),"updated velocity");
    p.position=vec(add(p.position,scale(p.velocity,dt)),"updated position");
    p.ageTicks++;
    if(p.ageTicks>=p.lifetimeTicks)addEvent(i,"death",p);
    else alive.push(p);
  }
  state.particles=alive;
  const owners=new Set(alive.map(p=>p.instanceId));
  state.instances=state.instances.filter(i=>{
    const age=tick-i.startTick;
    return owners.has(i.id)||i.definition.emitters.some(e=>age<e.startTick+(e.bursts-1)*e.intervalTicks)||
      i.definition.children.some(c=>c.event==="tick"&&age<c.atTick);
  });
  state.tick++;return events;
}


// Validate a saved particle state before publishing it to the engine resource.
export function validateParticleState(value, config) {
  fields(value,["config","tick","nextInstance","nextParticle","instances","particles","pending"],"Particle snapshot");
  if(JSON.stringify(normalizeParticleConfig(value.config))!==JSON.stringify(config))throw new TypeError("Particle snapshot configuration mismatch");
  integer(value.tick,"snapshot tick",0,Number.MAX_SAFE_INTEGER-1_000_001);
  integer(value.nextInstance,"instance sequence",1,Number.MAX_SAFE_INTEGER-1);
  integer(value.nextParticle,"particle sequence",1,Number.MAX_SAFE_INTEGER-1);
  const rows=(v,limit,label)=>{if(!Array.isArray(v)||v.length>limit)throw new RangeError(label+" budget exceeded");return v;};
  const instanceIds=new Map(),particleIds=new Set();
  const generated=(v,prefix,next)=>typeof v==="string"&&v.startsWith(prefix)&&/^[1-9][0-9]*$/.test(v.slice(1))&&Number.isSafeInteger(Number(v.slice(1)))&&Number(v.slice(1))<next;
  for(const i of rows(value.instances,config.maxInstances,"Instances")){
    fields(i,["id","parentId","definition","origin","startTick","activations"],"Instance");
    if(!generated(i.id,"i",value.nextInstance)||instanceIds.has(i.id)||i.parentId!==null&&!generated(i.parentId,"i",value.nextInstance))throw new TypeError("Invalid instance identity");
    const d=normalizeParticleDefinition(i.definition); vec(i.origin,"origin");integer(i.startTick,"start tick",0,value.tick);
    object(i.activations,"Activation counters");
    for(const [key,n] of Object.entries(i.activations)){
      const route=d.children.find(c=>c.id===key);if(!route)throw new TypeError("Unknown activation route");integer(n,"activations",0,route.maxActivations);
    }
    instanceIds.set(i.id,d);
  }
  for(const p of rows(value.particles,config.maxParticles,"Particles")){
    fields(p,["id","instanceId","emitterId","layer","ageTicks","lifetimeTicks","position","velocity"],"Particle");
    if(!generated(p.id,"p",value.nextParticle)||particleIds.has(p.id)||!instanceIds.has(p.instanceId))throw new TypeError("Invalid particle identity");
    particleIds.add(p.id);
    const e=instanceIds.get(p.instanceId).emitters.find(e=>e.id===p.emitterId);
    if(!e||p.layer!==e.layer||p.lifetimeTicks!==e.lifetimeTicks)throw new TypeError("Invalid particle emitter");
    integer(p.ageTicks,"particle age",0,p.lifetimeTicks-1);vec(p.position,"position");vec(p.velocity,"velocity");
  }
  for(const p of rows(value.pending,config.maxPending,"Pending")){
    fields(p,["dueTick","parentId","definition","origin"],"Pending activation");
    if(!generated(p.parentId,"i",value.nextInstance))throw new TypeError("Invalid pending parent");
    integer(p.dueTick,"due tick",value.tick,Number.MAX_SAFE_INTEGER-1);normalizeParticleDefinition(p.definition);vec(p.origin,"origin");
  }
  return value;
}
