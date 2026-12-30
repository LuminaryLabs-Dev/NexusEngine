import {contentIntegrity,stableJson} from "../../../contracts.js";

// Resolve only implementations furnished by the selected target. Project data
// can request a capability, but cannot install a provider or a linker.
export function createCapabilityResolutionService(config = {}) {
  const substitutions=new Map(Object.entries(config.substitutions??{}));
  function resolve(classification,target,options={}) {
    const {provider=config.registry?.get(target),bundle,execution,requirements=[]}=options;
    const ports=provider?.bindingsForProfile?.(options.profile,options)??provider?.bindings??[];
    const requested=new Map(), resolved=new Map(), missing=new Set(), active=new Set();
    function request(spec) {
      const {capability,version="1"}=typeof spec==="string"?{capability:spec}:spec;
      if(typeof capability!=="string"||!capability||typeof version!=="string"||!version)
        throw TypeError("Invalid target capability request");
      if(requested.has(capability)&&requested.get(capability)!==version)missing.add(capability);
      requested.set(capability,version);
    }
    for(const m of classification.modules)for(const effect of m.effects??[])request(effect);
    for(const spec of requirements)request(spec);
    for(const op of bundle?.manifest.operations??[])if(op.capability)request(op.capability);
    for(const port of ports)if(port.required)request(port.capability);
    if(bundle?.manifest.graphics&&ports.some(p=>p.capability==="graphics:draw"))request("graphics:draw");
    if(bundle?.manifest.xr&&ports.some(p=>p.capability==="xr:session"))request("xr:session");
    if(ports.length&&execution?.groups.some(g=>g.mode==="native"||g.mode==="hybrid"))request("runtime:rust");
    if(ports.length)for(const runtime of execution?.runtimes??[])request("runtime:"+runtime);
    function select(capability,version) {
      if(active.has(capability)){missing.add(capability);return;}
      if(resolved.has(capability)){
        if(resolved.get(capability).version!==version)missing.add(capability);
        return;
      }
      const preference=substitutions.get(target+":"+capability);
      const choices=ports.filter(p=>(p.capability===capability||
        (p.capability==="node:*"&&capability.startsWith("node:")))&&p.version===version&&
        (!preference||preference===p.provider));
      if(choices.length!==1){missing.add(capability);return;}
      const port=choices[0];
      active.add(capability);
      for(const need of port.requires)select(need,"1");
      active.delete(capability);
      if(port.requires.some(dep=>missing.has(dep)))missing.add(capability);
      if(!missing.has(capability))resolved.set(capability,{...port,capability,contract:capability+"/"+port.version});
    }
    for(const [key,version] of [...requested].sort())select(key,version);
    const sites=classification.modules.flatMap(m=>(m.sites??[]).map(s=>({...s,module:m.modulePath,
      provider:resolved.get(s.capability)?.provider??null})));
    const bindings=[...resolved.values()];
    return Object.freeze({target,sites,requested:[...requested.keys()].sort(),resolved:bindings,
      missing:[...missing].sort(),ok:!missing.size,
      fingerprint:contentIntegrity(stableJson({target,bindings,source:provider?.implementation}))});
  }
  return Object.freeze({resolve});
}
export default createCapabilityResolutionService;
