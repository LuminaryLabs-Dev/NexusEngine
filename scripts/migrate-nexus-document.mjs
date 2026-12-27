// One-time migration of authored data. No compatibility code is installed.
import { readFileSync } from "node:fs";
import { CORE_DOMAIN_CATALOG } from "nexusengine";
import { parseNexusDocument } from "nexusengine/domains/runtime/sequence";
const read = file => JSON.parse(readFileSync(file,"utf8"));
const [file, extra] = process.argv.slice(2);
const document = parseNexusDocument(read(file));
if (extra) {
  const profile=read(extra);
  if (profile.id!==document.id || profile.version!==document.version) throw Error("Mismatched presentation");
  for(const key of ["defaults","context","playback","assets"])
    if(profile[key]) document[key]={...profile[key],...document[key]};
  for(const key of ["imports","definitions"])
    if(profile[key]) document[key]=[...(document[key]??[]),...profile[key]];
  if(profile.display) document.display??=profile.display;
}
const signatures = new Map(CORE_DOMAIN_CATALOG.kits.flatMap(kit=>
  Object.entries(kit.methods??{}).map(([name,fields])=>[kit.apiName+"."+name,fields])));
function migrate(def) {
  for (const step of def.steps??[]) {
    const fields=signatures.get(step.use), args=step.bind?.args;
    if(!fields || !args) continue;
    const items=Array.isArray(args.value)?args.value.map(value=>({value})):args.items;
    if (!Array.isArray(items)) throw Error("Bind the dynamic list explicitly with sequence.read at "+step.id);
    if(fields.record) {
      const values=items[0]?.value;
      if(!values || items.length!==1) throw Error("Expand record at "+step.id);
      step.bind=Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value}]));
    } else {
      if (items.length>fields.length) throw Error("Excess parameters at "+step.id);
      step.bind=Object.fromEntries(items.map((item,i)=>[fields[i].replace(/\?$/,""),item]));
    }
  }
  for(const child of def.definitions??[])migrate(child);
}
function events(value) {
  if(!value || typeof value!=="object")return;
  if(value.sequence && value.bind)for(const [key,ref] of Object.entries(value.bind))
    if(typeof ref==="string" && !ref.includes("."))value.bind[key]="event."+ref;
  for(const child of Object.values(value))events(child);
}
migrate(document);
events(document);
console.log(JSON.stringify(parseNexusDocument(document),null,2));
