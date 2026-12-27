import { createSeededRandom, sampleRange } from "../../../../../foundation/seeded-random.js";
import { prepareMeshSurface, sampleMeshSurface } from "nexusengine/domains/authoring/assembly";
import { transformPoint } from "nexusengine/domains/authoring/assembly";
import { sweepQuery, sweepMovingQuery } from "nexusengine/domains/physics/queries";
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

// Local acceleration uses immutable samples from the start of the substep.
// A fixed search budget also bounds dense or coincident particles.
function neighbors(particles,emitters) {
  const groups=new Map(), velocity=new Map();
  for(const p of particles) {
    const spec=emitters.get(p.instanceId).get(p.emitterId).neighbors;
    if(!spec)continue;
    const key=spec.group??p.instanceId+"/"+p.emitterId;
    if(!groups.has(key))groups.set(key,{cells:new Map(),radius:0,entries:[]});
    const group=groups.get(key);
    group.radius=Math.max(group.radius,spec.radius);
    group.entries.push({p,spec});
  }
  for(const {cells,radius,entries} of groups.values()) {
    for(const entry of entries) {
      entry.cell=entry.p.position.map(n=>Math.floor(n/radius));
      const key=entry.cell.join();
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(entry);
    }
    for(const {cell:[x,y,z],p,spec} of entries) {
      let limit=spec.limit,density=0;
      const samples=[], dv=[0,0,0], center=[0,0,0];
      search:for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
        for(const {p:other,spec:peer} of cells.get([x+i,y+j,z+k].join())??[]){
          if(other===p)continue;
          if(limit--===0)break search;
          if(!(spec.mask & peer.layer) || !(peer.mask & spec.layer))continue;
          const dx=other.position.map((v,t)=>v-p.position[t]),r=Math.hypot(...dx);
          if(r===0||r>=spec.radius)continue;
          const w=1-r/spec.radius;
          density+=w*w;
          samples.push({dx,r,w});
          for(let t=0;t<3;t++)center[t]+=dx[t]*w*w;
        }
      }
      // Local density and curvature approximations. These coefficients control
      // art-directed particle response and do not solve incompressibility.
      const pressure=spec.pressure*Math.max(0,density-spec.restDensity);
      for(const {dx,r,w} of samples) {
        const gain=w*(spec.strength-pressure*w+spec.cohesion*(1-w))/r;
        for(let t=0;t<3;t++)dv[t]+=dx[t]*gain;
      }
      if(density)for(let t=0;t<3;t++)dv[t]+=spec.surfaceTension*center[t]/density;
      velocity.set(p,dv);
    }
  }
  return velocity;
}

function dynamics(e) {
  const extra={};
  if(e.wind!==undefined)extra.wind=vec(e.wind,"wind");
  if(e.surface) {
    fields(e.surface,["mesh","normalYMin","offset","densityAttribute","normalSpeed"],"surface");
    prepareMeshSurface(e.surface.mesh,e.surface);
    extra.surface={...structuredClone(e.surface),normalSpeed:number(e.surface.normalSpeed??0,"surface normal speed")};
  }
  if(e.neighbors) {
    const n=e.neighbors;
    fields(n,["radius","strength","limit","group","layer","mask","pressure","cohesion","surfaceTension","restDensity"],"neighbors");
    extra.neighbors={radius:number(n.radius,"neighbor radius",1e-6),strength:number(n.strength??0,"neighbor strength"),
      ...(n.group==null?{}:{group:id(n.group,"group")}),layer:integer(n.layer??1,"layer",1,0x7fffffff),
      mask:integer(n.mask??0x7fffffff,"mask",0,0x7fffffff),pressure:number(n.pressure??0,"pressure",0,1e6),
      restDensity:number(n.restDensity??1,"rest density",0,128),cohesion:number(n.cohesion??0,"cohesion",0,1e6),
      surfaceTension:number(n.surfaceTension??0,"surface tension",0,1e6),
      limit:integer(n.limit??32,"neighbor sample limit",1,128)};
  }
  if(e.collision) {
    const c=e.collision;
    fields(c,["colliders","radius","bounce","friction","kill","world","filter"],"collision");
    if((c.world!==undefined&&typeof c.world!=="boolean")||(!c.world && !Array.isArray(c.colliders))||!Array.isArray(c.colliders??[])||(c.colliders??[]).length>64 || (c.kill!=null&&typeof c.kill!=="boolean"))
      throw TypeError("Invalid particle colliders");
    const radius=number(c.radius??0.01,"collision radius",1e-6);
    const colliders=structuredClone(c.colliders??[]);
    for(const collider of colliders)if(collider.velocity)vec(collider.velocity,"collider velocity");
    sweepQuery(colliders,{shape:{id:"particle",type:"sphere",radius},origin:zero,end:zero,filter:c.filter});
    extra.collision={colliders,radius,...(c.world?{world:true}:{}),...(c.filter?{filter:structuredClone(c.filter)}:{}),bounce:number(c.bounce??0,"bounce",0,1),
      friction:number(c.friction??0,"friction",0,1),kill:c.kill??false};
  }
  if(e.style!==undefined)extra.style=normalizeParticleStyle(e.style);
  return extra;
}

export function normalizeParticleDefinition(input) {
  let count=0;const seen=new WeakSet();
  function visit(d,depth) {
    fields(d,["id","emitters","children"],"Particle definition");
    if(seen.has(d)||depth>16||++count>maxNodes) throw new RangeError("Particle definition nesting budget exceeded");
    seen.add(d);
    const name=id(d.id,"definition id");
    if(!Array.isArray(d.emitters)||d.emitters.length>64||!Array.isArray(d.children??[])||(d.children??[]).length>64) throw new RangeError("Invalid particle definition members");
    const emitters=sort(d.emitters.map(e=>{
      fields(e,["id","layer","startTick","intervalTicks","bursts","count","lifetimeTicks","position","velocity","acceleration","drag","field","neighbors","wind","style","collision","surface"],"Emitter");
      const field=e.field==null?null:spatial.restore(e.field).descriptor;
      if(field&&(field.dimensions!==3||field.output!=="vector")) throw new TypeError("Particle acceleration field must be a 3D vector expression");
      return {id:id(e.id,"emitter id"),layer:integer(e.layer??0,"layer",-10000,10000),
        startTick:integer(e.startTick??0,"start tick"),intervalTicks:integer(e.intervalTicks??1,"interval",1),
        bursts:integer(e.bursts??1,"bursts",1),count:integer(e.count??1,"count",1,10000),
        lifetimeTicks:integer(e.lifetimeTicks??60,"lifetime",1),
        position:range(e.position??pointRange,"position"),velocity:range(e.velocity??pointRange,"velocity"),
        acceleration:vec(e.acceleration??zero,"acceleration"),drag:number(e.drag??0,"drag",0,1),field,...dynamics(e)};
    }));
    if(new Set(emitters.map(e=>e.id)).size!==emitters.length) throw new TypeError("Duplicate emitter ID");
    const children=sort((d.children??[]).map(c=>{
      fields(c,["id","event","emitter","atTick","delayTicks","maxActivations","definition","inheritVelocity","normalSpeed"],"Child activation");
      if(!["birth","death","contact","tick"].includes(c.event)) throw new TypeError("Invalid child event");
      if(c.emitter!=null&&!emitters.some(e=>e.id===c.emitter)) throw new TypeError("Unknown child emitter");
      if(c.event==="tick"&&c.emitter!=null) throw new TypeError("Tick route cannot filter emitter");
      if(c.event!=="tick"&&c.atTick!=null) throw new TypeError("Only tick routes have atTick");
      return {id:id(c.id,"child route"),event:c.event,emitter:c.emitter??null,
        atTick:c.event==="tick"?integer(c.atTick??0,"route tick"):null,
        delayTicks:integer(c.delayTicks??1,"route delay",1),
        ...(c.inheritVelocity==null?{}:{inheritVelocity:number(c.inheritVelocity,"inherited velocity")}),
        ...(c.normalSpeed==null?{}:{normalSpeed:number(c.normalSpeed,"contact normal speed")}),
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
export function launchEffect(state,definition,origin,parentId=null,rootId=null,source={}) {
  if(state.instances.length>=state.config.maxInstances) throw new RangeError("Particle instance budget exceeded");
  integer(state.nextInstance,"instance sequence",1,Number.MAX_SAFE_INTEGER-1);
  const instance={id:"i"+state.nextInstance++,parentId,definition:normalizeParticleDefinition(definition),
    origin:vec(origin??zero,"origin"),startTick:state.tick,activations:{}};
  if(rootId)instance.rootId=rootId;
  if(source.velocity)instance.velocity=vec(source.velocity,"inherited velocity");
  if(source.anchor!=null) {
    if(typeof source.anchor!=="string" || !source.anchor || source.anchor.length>512)throw Error("Invalid particle anchor");
    instance.anchor=source.anchor;
  }
  state.instances.push(instance);return instance.id;
}
export function stepParticles(state,contacts,math,paused=[],world={},integrate) {
  const {config,tick}=state;
  integer(tick,"simulation tick",0,Number.MAX_SAFE_INTEGER-1_000_001);
  const dt=config.tickSeconds, events=[];
  const xyz=v=>[v.x,v.y,v.z], obj=v=>math.vec3(...v);
  const add=(a,b)=>xyz(math.add(obj(a),obj(b)));
  const scale=(a,k)=>xyz(math.scale(obj(a),k));
  const addEvent=(instance,event,particle=null,hit=null)=>{
    if(events.length>=config.maxEvents) throw new RangeError("Particle event budget exceeded");
    events.push({tick,instanceId:instance.id,event,particleId:particle?.id??null,position:(particle?.position??instance.origin).slice(),...(hit?{hit}: {})});
    for(const route of instance.definition.children) {
      if(route.event!==event||route.emitter!==null&&route.emitter!==particle?.emitterId||event==="tick"&&tick-instance.startTick!==route.atTick) continue;
      const n=has(instance.activations,route.id)?instance.activations[route.id]:0;if(n>=route.maxActivations)continue;
      if(state.pending.length>=config.maxPending)throw new RangeError("Particle pending budget exceeded");
      instance.activations[route.id]=n+1;
      const inherited=route.inheritVelocity!=null||route.normalSpeed!=null ?
        {velocity:add(scale(particle?.velocity??zero,route.inheritVelocity??0),scale(hit?.normal??zero,route.normalSpeed??0))}:{};
      state.pending.push({...inherited,dueTick:tick+route.delayTicks,parentId:instance.id,rootId:instance.rootId??instance.id,definition:route.definition,origin:(particle?.position??instance.origin).slice()});
    }
  };
  const frozen=new Set(paused);
  for(const pending of state.pending)if(frozen.has(pending.rootId??pending.parentId))pending.dueTick++;
  const due=state.pending.filter(x=>x.dueTick===tick);
  state.pending=state.pending.filter(x=>x.dueTick>tick);
  for(const p of due)launchEffect(state,p.definition,p.origin,p.parentId,p.rootId??p.parentId,p);
  const owner=new Map(state.instances.map(i=>[i.id,i]));
  const inactive=i=>frozen.has(i.rootId??i.id);
  const known=new Set(state.particles.map(p=>p.id));
  if(!Array.isArray(contacts)||new Set(contacts).size!==contacts.length||contacts.some(p=>!known.has(p)))throw new TypeError("Invalid contact particle ID");
  const contactSet=new Set(contacts);
  for(const p of state.particles)if(contactSet.has(p.id)&&!inactive(owner.get(p.instanceId)))addEvent(owner.get(p.instanceId),"contact",p);
  for(const i of state.instances) {
    if(inactive(i)){i.startTick++;continue;}
    const age=tick-i.startTick;addEvent(i,"tick");
    for(const e of i.definition.emitters) {
      const offset=age-e.startTick;
      if(offset<0||offset%e.intervalTicks||offset/e.intervalTicks>=e.bursts)continue;
      const surface=e.surface && prepareMeshSurface(e.surface.mesh,e.surface);
      const matrix=i.anchor && world.matrices?.[i.anchor];
      for(let j=0;j<e.count;j++) {
        if(state.particles.length>=config.maxParticles)throw new RangeError("Particle capacity exceeded");
        integer(state.nextParticle,"particle sequence",1,Number.MAX_SAFE_INTEGER-1);
        const pid="p"+state.nextParticle++;
        const rng=createSeededRandom(JSON.stringify([config.seed,i.id,e.id,tick,j]));
        const p={id:pid,instanceId:i.id,emitterId:e.id,layer:e.layer,ageTicks:0,lifetimeTicks:e.lifetimeTicks,position:add(i.origin,sample(rng,e.position)),velocity:sample(rng,e.velocity)};
        if(surface) {
          let drawn;
          for(let k=0;!drawn&&k<200;k++)drawn=sampleMeshSurface(surface,()=>rng.next());
          if(!drawn)throw RangeError("Particle surface has insufficient eligible density");
          p.position=add(p.position,drawn.point);
          p.velocity=add(p.velocity,scale(drawn.triangle.normal,e.surface.normalSpeed));
        }
        if(i.velocity)p.velocity=add(p.velocity,i.velocity);
        if(matrix) {
          const base=transformPoint(matrix,zero);
          p.velocity=add(transformPoint(matrix,p.velocity),scale(base,-1));
          p.position=transformPoint(matrix,p.position);
        }
        state.particles.push(p);addEvent(i,"birth",p);
      }
    }
  }
  const alive=[];
  const fields=new Map();
  const emitters=new Map(state.instances.map(i=>[i.id,new Map(i.definition.emitters.map(e=>[e.id,e]))]));
  const forces=neighbors(state.particles,emitters),batch=[];
  for(const p of state.particles) {
    const i=owner.get(p.instanceId),e=emitters.get(p.instanceId).get(p.emitterId);
    if(inactive(i)){alive.push(p);continue;}
    let acceleration=e.acceleration;
    if(e.field) {
      if(!fields.has(e.field.hash))fields.set(e.field.hash,spatial.restore(e.field));
      acceleration=add(acceleration,fields.get(e.field.hash).sample(p.position));
    }
    if(e.wind) acceleration=add(acceleration,e.wind);
    if(forces.has(p))acceleration=add(acceleration,forces.get(p));
    batch.push({p,i,e,acceleration});
  }
  const accelerated=integrate && batch.length ? integrate(batch,dt) : null;
  if(integrate && batch.length && (!Array.isArray(accelerated)||accelerated.length!==batch.length))
    throw Error("Particle provider returned an incomplete batch");
  for(let index=0;index<batch.length;index++) {
    const {p,i,e,acceleration}=batch[index];
    p.velocity=vec(accelerated?accelerated[index].velocity:scale(add(p.velocity,scale(acceleration,dt)),1-e.drag),"updated velocity");
    const end=vec(accelerated?accelerated[index].position:add(p.position,scale(p.velocity,dt)),"updated position");
    const c=e.collision;
    let hit;
    if(c) {
      const request={shape:{id:"particle",type:"sphere",radius:c.radius},origin:p.position,end,surface:true,filter:c.filter};
      const local=c.colliders.some(v=>v.velocity) ? sweepMovingQuery(c.colliders,request,dt,dt*(tick-i.startTick)) : sweepQuery(c.colliders,request);
      const live=c.world && world.colliders?.length ? sweepMovingQuery(world.colliders,request,dt,world.elapsed??0) : null;
      hit=live && (!local || live.distance<local.distance)?live:local;
    }
    const relative=hit?.velocity?add(p.velocity,scale(hit.velocity,-1)):p.velocity;
    const vn=hit && math.dot(obj(hit.normal),obj(relative));
    if(hit && vn<0) {
      p.position=add(hit.surfacePoint,scale(hit.normal,c.radius+1e-7));
      const tangent=add(relative,scale(hit.normal,-vn));
      p.velocity=add(scale(tangent,1-c.friction),scale(hit.normal,-vn*c.bounce));
      if(hit.velocity)p.velocity=add(p.velocity,hit.velocity);
      if(!contactSet.has(p.id))addEvent(i,"contact",p,hit);
      if(c.kill){addEvent(i,"death",p);continue;}
    }else p.position=end;
    if(e.style?.trail) {
      const points=p.history??=[];
      points.push(p.position.slice());
      if(points.length>e.style.trail)points.shift();
    }
    p.ageTicks++;
    if(p.ageTicks>=p.lifetimeTicks)addEvent(i,"death",p);
    else alive.push(p);
  }
  state.particles=alive;
  const owners=new Set(alive.map(p=>p.instanceId));
  state.instances=state.instances.filter(i=>{
    const age=tick-i.startTick;
    return inactive(i)||owners.has(i.id)||i.definition.emitters.some(e=>age<e.startTick+(e.bursts-1)*e.intervalTicks)||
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
    fields(i,["id","rootId","parentId","definition","origin","startTick","activations","anchor","velocity"],"Instance");
    if(!generated(i.id,"i",value.nextInstance)||instanceIds.has(i.id)||i.parentId!==null&&!generated(i.parentId,"i",value.nextInstance))throw new TypeError("Invalid instance identity");
    if(i.velocity)vec(i.velocity,"inherited velocity");
    if(i.anchor!==undefined&&(typeof i.anchor!=="string"||!i.anchor||i.anchor.length>512))throw TypeError("Invalid anchor");
    const d=normalizeParticleDefinition(i.definition); vec(i.origin,"origin");integer(i.startTick,"start tick",0,value.tick);
    object(i.activations,"Activation counters");
    for(const [key,n] of Object.entries(i.activations)){
      const route=d.children.find(c=>c.id===key);if(!route)throw new TypeError("Unknown activation route");integer(n,"activations",0,route.maxActivations);
    }
    if(i.rootId!=null&&!generated(i.rootId,"i",value.nextInstance))throw TypeError("Invalid effect root");
    instanceIds.set(i.id,d);
  }
  for(const p of rows(value.particles,config.maxParticles,"Particles")){
    fields(p,["id","instanceId","emitterId","layer","ageTicks","lifetimeTicks","position","velocity","history"],"Particle");
    if(!generated(p.id,"p",value.nextParticle)||particleIds.has(p.id)||!instanceIds.has(p.instanceId))throw new TypeError("Invalid particle identity");
    particleIds.add(p.id);
    const e=instanceIds.get(p.instanceId).emitters.find(e=>e.id===p.emitterId);
    if(!e||p.layer!==e.layer||p.lifetimeTicks!==e.lifetimeTicks)throw new TypeError("Invalid particle emitter");
    if(p.history!==undefined){
      if(!Array.isArray(p.history)||!e.style?.trail||p.history.length>e.style.trail)throw TypeError("Invalid particle history");
      p.history.forEach(v=>vec(v,"history sample"));
    }
    integer(p.ageTicks,"particle age",0,p.lifetimeTicks-1);vec(p.position,"position");vec(p.velocity,"velocity");
  }
  for(const p of rows(value.pending,config.maxPending,"Pending")){
    fields(p,["dueTick","parentId","rootId","definition","origin","velocity"],"Pending activation");
    if(p.velocity)vec(p.velocity,"inherited velocity");
    if(p.rootId!=null&&!generated(p.rootId,"i",value.nextInstance))throw TypeError("Invalid pending root");
    if(!generated(p.parentId,"i",value.nextInstance))throw new TypeError("Invalid pending parent");
    integer(p.dueTick,"due tick",value.tick,Number.MAX_SAFE_INTEGER-1);normalizeParticleDefinition(p.definition);vec(p.origin,"origin");
  }
  return value;
}

// Portable visual controls are retained as data. Render evaluates the curves.
function normalizeParticleStyle(input) {
  fields(input,["size","color","opacity","rotation","spin","stretch","texture","mesh","sheet","trail","width","billboard","blend","material","parameters"],"particle style");
  const out=structuredClone(input);
  function curve(value,key,width=1,min=-Infinity,max=Infinity) {
    let time=-1;
    const sample=v=>width===1?number(v,key,min,max):vec(v,key).forEach(x=>number(x,key,min,max));
    if(!Array.isArray(value)||!Array.isArray(value[0]))return sample(value);
    if(!value.length||value.length>64)throw RangeError("Particle key count");
    for(const pair of value) {
      if(!Array.isArray(pair)||pair.length!==2||number(pair[0],key,0,1)<=time)throw TypeError("Unordered "+key);
      time=pair[0];sample(pair[1]);
    }
  }
  for(const key of ["size","color","opacity","rotation","stretch","width"])
    if(has(out,key))curve(out[key],key,key==="color"?3:1,key==="rotation"?-Infinity:0,key==="opacity"?1:Infinity);
  if(out.parameters!==undefined) {
    object(out.parameters,"parameters");
    for(const [key,value] of Object.entries(out.parameters))curve(value,key);
  }
  for(const key of ["texture","mesh","material"]) if(has(out,key))id(out[key],key);
  if(has(out,"spin"))number(out.spin,"spin");
  if(has(out,"trail"))integer(out.trail,"trail",0,64);
  if(has(out,"sheet")){
    fields(out.sheet,["columns","rows","cycles"],"sheet");
    for(const k of ["columns","rows"])integer(out.sheet[k],k,1,256);
    integer(out.sheet.cycles??1,"cycles",1,1000);
  }
  if(has(out,"billboard")&&typeof out.billboard!=="boolean")throw TypeError("Invalid billboard");
  if(has(out,"blend")&&!["normal","add","multiply"].includes(out.blend))throw TypeError("Invalid blend");
  return out;
}

export function frameOf(state) {
  const styles=new Map(state.instances.map(i=>[i.id,new Map(i.definition.emitters.map(e=>[e.id,e.style]))]));
  const particles=state.particles.map(p=>{
    const style=styles.get(p.instanceId).get(p.emitterId);
    return style?{...p,style}:p;
  }).sort((a,b)=>a.layer-b.layer||Number(a.id.slice(1))-Number(b.id.slice(1)));
  return structuredClone({tick:state.tick,particles});
}

export function sampleParticles({definition,origin,config,ticks,stride=1,contacts={},worlds={}},math,integrate) {
  integer(ticks,"sample ticks",1,10000);
  integer(stride,"sample stride",1,10000);
  const state=createParticleState(config);
  launchEffect(state,definition,origin);
  const frames=[],events=[];
  let samples=0, work=0;
  for(let index=1;index<=ticks;index++) {
    if((work+=state.particles.length)>2000000)throw RangeError("Simulation work limit");
    const next=state.instances.length||state.pending.length||state.particles.length
      ? stepParticles(state,contacts[state.tick]??[],math,[],worlds[state.tick],integrate) : [];
    for(const e of next)if(e.event!=="tick")events.push(e);
    if(events.length>100000)throw RangeError("Sample event limit");
    if(index%stride===0||index===ticks) {
      if((samples+=state.particles.length)>100000)throw RangeError("Sample size limit");
      frames.push(frameOf(state));
    }
  }
  return {frames,events};
}
