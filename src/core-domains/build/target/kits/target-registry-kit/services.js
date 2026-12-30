import {defineBuildDeviceProfile,resolveBuildDeviceProfiles,matchBuildDeviceProfile} from "./device-profiles.js";
export * from "./device-profiles.js";
import {
  BUILD_TARGET_PROVIDER_SCHEMA, contentIntegrity,
  clone,
  requirePlainObject,
  requireText,
  sortedUnique
} from "../../../contracts.js";

export function defineBuildTargetProvider(input = {}) {
  requirePlainObject(input, "Build target provider");
  const id = requireText(input.id, "Build target id");
  if (typeof input.plan !== "function" || typeof input.execute !== "function") {
    throw new TypeError(`Build target ${id} requires plan and execute functions.`);
  }
  return Object.freeze({
    schema: BUILD_TARGET_PROVIDER_SCHEMA,
    id,
    implementation:contentIntegrity([input.plan,input.execute,input.validate].map(fn=>fn?.toString()??"").join("\n")),
    ...(input.bindingsForProfile && {bindingsForProfile:input.bindingsForProfile}),
    bindings:Object.freeze((input.bindings??[]).map(port=>{
      if(!port.version||port.contract!==port.capability+"/"+port.version||
        !Array.isArray(port.requires)||!port.requires.every(s=>typeof s==="string"&&s))
        throw TypeError("Invalid provider contract on "+id);
      return Object.freeze({...port,capability:requireText(port.capability,"capability"),
        provider:requireText(port.provider,"provider"),requires:Object.freeze([...port.requires])});
    })),
    label: requireText(input.label ?? id, `Build target ${id} label`),
    environments: Object.freeze(sortedUnique(input.environments ?? [])),
    capabilities: Object.freeze(sortedUnique(input.capabilities ?? [])),
    sourceRecords: Object.freeze(clone(input.sourceRecords ?? [])),
    plan: input.plan,
    execute: input.execute,
    validate: typeof input.validate === "function" ? input.validate : async () => ({ ok: true })
  });
}

export function createTargetRegistryService(config = {}) {
  if (!Array.isArray(config.providers ?? [])) throw new TypeError("Build target providers must be an explicit array.");
  const providers = new Map();
  const deviceProfiles=(config.deviceProfiles??[]).map(defineBuildDeviceProfile);
  if(new Set(deviceProfiles.map(p=>p.id)).size!==deviceProfiles.length)throw new Error("Duplicate device profile id");

  function register(input) {
    const provider = defineBuildTargetProvider(input);
    const existing = providers.get(provider.id);
    if (existing && existing !== provider) throw new TypeError(`Build target collision: ${provider.id}.`);
    providers.set(provider.id, provider);
    return publicRecord(provider);
  }

  function publicRecord(provider) {
    if (!provider) return null;
    return Object.freeze({
      schema: provider.schema,
      id: provider.id,
      label: provider.label,
      bindings: provider.bindings, implementation:provider.implementation,
      environments: provider.environments,
      capabilities: provider.capabilities,
      sourceRecords: provider.sourceRecords
    });
  }

  for (const provider of config.providers ?? []) register(provider);

  return Object.freeze({
    register,
    listDeviceProfiles(){return structuredClone(deviceProfiles);},
    resolveDeviceProfiles(ids,options){return resolveBuildDeviceProfiles(deviceProfiles,ids,options);},
    matchDevice:matchBuildDeviceProfile,
    get(id) { return providers.get(String(id)) ?? null; },
    list() { return Object.freeze([...providers.values()].sort((left, right) => left.id.localeCompare(right.id)).map(publicRecord)); },
    reset() {
      providers.clear();
      for (const provider of config.providers ?? []) register(provider);
      return this.list();
    }
  });
}

export default createTargetRegistryService;

// Contracts belong to the target that actually links or hosts the implementation.
export function binding(capability, provider, requires=[], required=false) {
  return {capability,provider,requires,required,version:"1",contract:capability+"/1"};
}
export const browserBindings = [
  binding("runtime:browser","esm"),binding("runtime:rust","WebAssembly",["runtime:browser"]),
  ...["document","navigator","storage","window"].map(key=>binding("browser:"+key,"browser",["runtime:browser"])),
  binding("graphics:draw","WebGL",["runtime:browser"]),
  binding("xr:session","WebXR",["browser:navigator","graphics:draw"]),
  binding("audio:playback","WebAudio",["runtime:browser"])
];
export function xrBindings(graphics) {
  return [binding("runtime:rust","rustc"),binding("runtime:quickjs-ng","quickjs-ng"),
    binding("graphics:draw",graphics),binding("xr:session","OpenXR",["graphics:draw"],true),
    binding("xr:input","OpenXR",["xr:session"],true)];
}
