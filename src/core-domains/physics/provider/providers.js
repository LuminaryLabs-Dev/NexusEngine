import { negotiateRuntime, createRuntimeProvider } from "../contracts/kits/physics-provider-contract-kit/runtime.js";
import { identity, finite, detached, canonical, requireValue as check, byId, compare } from "../integration/integration-contracts.js";

export function providerCapabilities(provider,{fixedDelta=1/120,priority=0,environments=provider.capabilities?.environments??[]}={}) {
  const profile=negotiateRuntime(provider,{fixedDelta,fallback:"projected"});
  if (profile.version!==null) identity(profile.version);
  check(!profile.native.some(k=>profile.projected.includes(k)),"contradictory constraint routes");
  const measurement=profile.breakMeasurement;
  check([null,"core-coupled-joint-impulse","core-projected-joint-impulse","native-joint-impulse"].includes(measurement),
    "unknown reaction measurement");
  check(Array.isArray(environments),"invalid provider environments");
  return detached({id:identity(profile.providerId),priority:finite(priority),profile,snapshots:true,
    environments:[...new Set(environments.map(identity))].sort()});
}
export function supportsProvider({profile:p,environments=[]},request={}) {
  const {constraints=[],queries=[],shapes=[],native=[],projected=false,deterministic=false,fixedDelta=p.fixedDelta}=request;
  return (!request.environment || environments.includes(request.environment)) && (request.version===undefined || request.version===p.version) && fixedDelta===p.fixedDelta && (!deterministic || p.deterministic) &&
    (!request.breakMeasurement || request.breakMeasurement===p.breakMeasurement) &&
    native.every(k=>p.native.includes(k) && !p.breakMeasurement?.startsWith("core-")) &&
    constraints.every(k=>p.native.includes(k) || (projected && p.projected.includes(k))) &&
    shapes.every(k=>p.shapes.includes(k)) && queries.every(k=>p.queries.includes(k));
}
const ordered=(a,b)=>byId(a,b) || compare(a.profile.version??"",b.profile.version??"");
const providerKey=(id,version)=>JSON.stringify([id,version]);
export function selectProvider(entries,request={}) {
  const eligible=entries.filter(d=>supportsProvider(d,request));
  check(eligible.length,"no eligible physics provider");
  const rank=d=>Number(d.id===request.preferred);
  return detached(eligible.sort((a,b)=>rank(b)-rank(a) || b.priority-a.priority || ordered(a,b))[0]);
}
export function providerHealth(id,phase,error=null) {
  check(["registered","starting","ready","busy","failed","recovering","degraded","resetting","disposed"].includes(phase),"invalid provider phase");
  return detached({id:identity(id),phase,ready:phase==="ready",reason:error?String(error.message??error):null});
}

// Only portable descriptors enter snapshots. Host handles never cross a job,
// checkpoint or package boundary. Opening a provider is always explicit.
export function createProviderRegistry() {
  const entries=new Map(),handles=new Map(),health=new Map();
  const starting=new Set();
  const set=(key,phase,error)=>health.set(key,providerHealth(JSON.parse(key)[0],phase,error));
  function resolve(id,version) {
    if (version!==undefined) return providerKey(id,version);
    const matching=[...health.keys()].filter(k=>JSON.parse(k)[0]===id);
    check(matching.length<=1,"select a provider version");
    return matching[0];
  }
  function register(provider,options={}) {
    const descriptor=providerCapabilities(provider,options),id=providerKey(descriptor.id,descriptor.profile.version),old=entries.get(id);
    check(!starting.has(id),"provider starting");
    const hostEnvironments=options.environments!==undefined;
    if (old?.provider===provider && old.hostEnvironments===hostEnvironments &&
        canonical(old.descriptor)===canonical(descriptor)) return descriptor;
    check(!old || (options.replace && !handles.has(id)),"provider conflict or in use");
    if (old && old.provider!==provider) old.provider.dispose();
    entries.set(id,{provider,descriptor,hostEnvironments});
    set(id,"registered");
    return descriptor;
  }
  function list(){return detached([...entries.values()].map(e=>e.descriptor).sort(ordered));}
  function remove(name,version) {
    const id=resolve(name,version);
    check(!starting.has(id) && !handles.has(id),"provider in use");
    const entry=entries.get(id);
    if (!entry) return false;
    entry.provider.dispose(); entries.delete(id); health.delete(id); return true;
  }
  function open(request={}) {
    const d=selectProvider(list().filter(x=>{
      const key=providerKey(x.id,x.profile.version);
      return !handles.has(key) && !starting.has(key);
    }),request);
    const {profile}=d,id=providerKey(d.id,profile.version),{provider,hostEnvironments}=entries.get(id);
    check(canonical(providerCapabilities(provider,{...profile,priority:d.priority,environments:hostEnvironments?d.environments:undefined}))===canonical(d),"changed provider");
    starting.add(id); set(id,"starting");
    let runtime;
    try {
      runtime=createRuntimeProvider(provider,{...request,fixedDelta:profile.fixedDelta,fallback:request.projected?"projected":"reject"});
      runtime.initialize();
    } catch(error) {
      set(id,"failed",error); entries.delete(id); provider.dispose(); throw error;
    } finally {starting.delete(id);}
    set(id,"ready");
    function run(operation,restoring=false) {
      check(handles.get(id)===handle && (health.get(id).ready || (restoring && health.get(id).phase==="failed")),"provider unavailable");
      set(id,restoring?"recovering":"busy");
      let live=true;
      try {
        const {initialize,dispose,...session}=runtime;
        for (const [name,member] of Object.entries(session)) {
          if (typeof member==="function") session[name]=(...args)=>{
            check(live,"expired provider operation");
            return member(...args);
          };
        }
        const value=operation(Object.freeze(session));
        check(!value?.then,"asynchronous runtime");
        set(id,"ready"); return value;
      } catch(error) {set(id,"failed",error);throw error;}
      finally {live=false;}
    }
    const handle=Object.freeze({id:d.id,profile:detached(runtime.getProfile()),run:operation=>run(operation),
      health:()=>handles.get(id)===handle?health.get(id):providerHealth(d.id,"disposed"),
      reset:()=>run(r=>{set(id,"resetting");return r.reset();}),
      capture:()=>run(r=>r.getSnapshot()),restore:snapshot=>run(r=>r.loadSnapshot(snapshot),true),
      dispose(){
        if (handles.get(id)!==handle) return false;
        check(!["busy","recovering","resetting"].includes(health.get(id).phase),"provider busy");
        handles.delete(id); entries.delete(id); set(id,"disposed"); return runtime.dispose();
      }});
    handles.set(id,handle);
    return handle;
  }
  return Object.freeze({register,list,open,remove,health:(name,version)=>health.get(resolve(name,version))??null,
    dispose(){for (const handle of handles.values()) handle.dispose();for (const id of entries.keys()) remove(...JSON.parse(id));}});
}

// Resubmission may only follow a successful restore on a compatible runtime.
// Cross-backend checkpoints need an explicit, provider-owned conversion.
export function withFallback(handle,submit,retry) {
  const checkpoint=handle.capture();
  try {return handle.run(submit);}
  catch(error) {
    try {handle.restore(checkpoint);}
    catch(restore) {throw new AggregateError([error,restore],"provider recovery failed");}
    if (!retry) throw error;
    return retry(detached(checkpoint),error);
  }
}

// Backends supply measured joint impulses in SI units, never motor targets.
// Require a complete set from one provider revision and one fixed step.
export function nativeReactions(profile, records, frame) {
  check(profile.breakMeasurement==="native-joint-impulse" &&
    identity(frame.providerId)===identity(profile.providerId) &&
    identity(frame.version)===identity(profile.version),"native provider mismatch");
  check(Number.isSafeInteger(frame.stepId) && frame.stepId>=0 &&
    frame.deltaSeconds===profile.fixedDelta && finite(frame.deltaSeconds)>0,"invalid native step");
  const enabled=new Map();
  for(const {constraint:c,status,revision} of records) {
    if(status!=="enabled") continue;
    const kind=c.type==="distance" && c.parameters.minimumDistance===0?"distance-rope":c.type;
    check(profile.native.includes(kind) && !profile.projected?.includes(kind) &&
      !enabled.has(identity(c.id)) && Number.isSafeInteger(revision) && revision>=0,"invalid native constraint");
    enabled.set(c.id,revision);
  }
  function magnitude(impulse) {
    check(Array.isArray(impulse) && impulse.length===3,"expected three impulse components");
    return finite(Math.hypot(...impulse.map(finite))/frame.deltaSeconds);
  }
  const measurements=frame.impulses.map(row=>{
    check(enabled.has(row.id) && row.revision===enabled.get(row.id) &&
      row.tickId===frame.stepId,"stale native measurement");
    enabled.delete(row.id);
    return {id:row.id,tickId:frame.stepId,force:magnitude(row.linear),torque:magnitude(row.angular)};
  });
  check(!enabled.size,"missing native measurement");
  return detached(measurements.sort(byId));
}
