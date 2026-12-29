import {contentIntegrity, stableJson, requirePlainObject, requireText} from "../../../contracts.js";
const text=(value,label)=>requireText(value,label);
function strings(value,label){if(!Array.isArray(value)||value.some(item=>typeof item!=="string"||!item.trim()))throw new TypeError(label+" must be an array of nonempty strings");return [...new Set(value)].sort();}
export function defineBuildDeviceProfile(input){
 requirePlainObject(input,"Device profile");
 const id=text(input.id,"Device profile id"),target=text(input.target,"Device profile target"),architecture=text(input.architecture,"Device profile architecture");
 if(!/^[a-z0-9][a-z0-9-]{0,63}$/.test(id))throw new TypeError("Invalid device profile id");
 const packaging=input.packaging??{};requirePlainObject(packaging,"Device packaging");
 for(const [key,value]of Object.entries(packaging)){if(!/^[a-zA-Z][a-zA-Z0-9]*$/.test(key)||!(typeof value==="string"||typeof value==="boolean"||Number.isFinite(value)||Array.isArray(value)&&value.every(v=>typeof v==="string")))throw new TypeError("Invalid device packaging requirement: "+key);}
 const optional=input.optionalCapabilities??{};requirePlainObject(optional,"Optional capabilities");for(const [name,fallback] of Object.entries(optional)){if(!/^[a-z0-9][a-z0-9-]{0,63}$/.test(name))throw new TypeError("Invalid optional capability name");text(fallback,"Capability fallback");}
 const value={schema:"nexusengine.build-device-profile/1",id,target,architecture,requiredCapabilities:strings(input.requiredCapabilities??[],"Required capabilities"),optionalCapabilities:optional,packaging,deviceModels:strings(input.deviceModels??[],"Device models"),qualification:"declared-unverified"};
 return JSON.parse(stableJson(value));
}
export function resolveBuildDeviceProfiles(profiles,ids,{target,architecture}={}){
 const selected=strings(ids,"Device profile selection");if(!selected.length)throw new TypeError("At least one device profile is required");
 const found=selected.map(id=>{const p=profiles.find(p=>p.id===id);if(!p)throw new Error("Unknown device profile: "+id);return defineBuildDeviceProfile(p);});
 const first=found[0];target??=first.target;architecture??=first.architecture;
 const packaging=Object.create(null),optionalCapabilities=Object.create(null);
 for(const p of found){if(p.target!==target||p.architecture!==architecture)throw new Error("Incompatible device target/architecture: "+p.id);
  for(const [key,value]of Object.entries(p.packaging)){const old=packaging[key];if(old===undefined)packaging[key]=value;else if(Array.isArray(old)&&Array.isArray(value))packaging[key]=[...new Set([...old,...value])].sort();else if(stableJson(old)!==stableJson(value))throw new Error("Conflicting packaging requirement: "+key);}
  for(const [key,value]of Object.entries(p.optionalCapabilities)){if(optionalCapabilities[key]!==undefined&&optionalCapabilities[key]!==value)throw new Error("Conflicting capability fallback: "+key);optionalCapabilities[key]=value;}
 }
 const value={schema:"nexusengine.build-device-resolution/1",target,architecture,profileIds:selected,profiles:found,requiredCapabilities:[...new Set(found.flatMap(p=>p.requiredCapabilities))].sort(),optionalCapabilities,packaging,qualification:"declared-unverified"};
 return Object.freeze({...value,integrity:contentIntegrity(stableJson(value))});
}
export function matchBuildDeviceProfile(resolution,{model,architecture}){
 if(!model||architecture!==resolution.architecture)throw new Error("Device architecture or identity does not match selected profiles");
 const matches=resolution.profiles.filter(p=>p.deviceModels.includes(model));if(matches.length!==1)throw new Error("Unknown or ambiguous device model: "+model);
 return Object.freeze({profileId:matches[0].id,model,architecture,qualification:"identity-matched; runtime-unverified"});
}
