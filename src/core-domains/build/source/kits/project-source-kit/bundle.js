import {compileGraphicsScene} from '../../../../../../kits/render/graphics-language-kit/scene.js';
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createEngine,CORE_DOMAIN_CATALOG,CORE_REGISTRY_SHA256} from "nexusengine";
import {prepareNexus,requiresLivePlayback,precomputeSceneLighting} from "nexusengine/kits/simulation/configured-scene-runtime";
import {contentIntegrity,stableJson} from "../../../contracts.js";
import {classifyOperations,describeOperation} from "../../../classification/kits/portability-classifier-kit/operations.js";
import {lowerDocument,xrFrame} from "../../../compile/kits/rust-lowering-kit/document.js";

export async function inspectDocument(project,override) {
  const entry=override??project.buildConfig.document;
  if(entry && (!project.buildConfig.document || typeof entry!=="string" || !entry.endsWith(".nexus")))
    throw TypeError("Expected a configured .nexus entry");
  if (!entry) return;
  const files=new Map(project.files.map(f=>[f.path,f]));
  const resources=new Map();
  function read(file) {
    const item=files.get(file);
    if(!item || item.size>16_000_000)throw Error("Missing or oversized project resource "+file);
    resources.set(file,item.integrity);
    return JSON.parse(item.bytes.toString("utf8"));
  }
  function resolve(ref) {
    if(!ref.split("/").every(s=>/^[\w.-][\w. -]*$/.test(s)&&s!=="."&&s!==".."))
      throw Error("Invalid local resource "+ref);
    return read(path.posix.join(path.posix.dirname(entry),ref));
  }
  const host=createEngine();
  const {engine,document,links,prepared,uses,prepareScene}=await prepareNexus(host,read(entry),{
    resolveDocument:resolve,resolveAsset:resolve,compileOnly:true
  });
  const {plan,diagnostics}=engine.n.sequence.lint(document,{...links,describe:true});
  if(!plan)throw Error(diagnostics[0].message);
  const used=engine.n.sequence.discoverOperations().filter(o=>uses.has(o.id));
  const calculations=await classifyOperations(engine,used);
  const operations=used.map(o=>({...o,...describeOperation(calculations.get(o.id))})).sort((a,b)=>a.id.localeCompare(b.id));
  const catalog=CORE_DOMAIN_CATALOG.kits;
  const installed=new Set(engine.kits.map(k=>k.id));
  const base=new Set(host.kits.map(k=>k.id));
  const roles=new Set();
  const livePlayback=requiresLivePlayback(document);
  if (livePlayback || document.display || plan.outputs.scene) {
    for(const role of ["clock","sensors","particleView","particles"])roles.add(role);
    if(document.playback?.xr)roles.add("tracking");
  }
  const selected=new Set();
  function include(k) {
    if(!k || selected.has(k.id) || base.has(k.id)) return;
    selected.add(k.id);
    for(const token of k.requires) include(catalog.find(provider=>provider.provides.includes(token)));
  }
  for(const k of catalog) if(installed.has(k.id)||k.activation?.some(r=>roles.has(r))||
    (roles.size && k.id===engine.n.sequence.discoverOperations().find(o=>o.id==="animation.sample")?.owner))include(k);
  const kits=catalog.filter(k=>selected.has(k.id));
  let native,reason;
  try {
    if(livePlayback || document.display) throw Error("Presentation requires a runtime provider");
    native=lowerDocument(plan,calculations);
  } catch(error) {reason=error.message;}
  const manifest={entry,lock:prepared.lock,registry:CORE_REGISTRY_SHA256,
    resources:Object.fromEntries(resources),operations,inputs:plan.inputs,outputs:plan.outputs,
    kits:kits.map(k=>({id:k.id,requires:k.requires,source:k.source})),
    native:native?{available:true,digest:contentIntegrity(native)}:{available:false,reason}};
  const modules=project.buildConfig.modules;
  if(!Array.isArray(modules[entry]??[]))throw TypeError("Expected browser module names");
  manifest.browserModules=(modules[entry]??[]).map(name=>{
    if(!/^nexusengine\/domains\/[a-z][a-z0-9/-]*$/.test(name) || name.startsWith("nexusengine/domains/build"))
      throw Error("Expected public runtime domain export "+name);
    return name;
  });
  // Bake only finite, trusted geometry compositions. Planning a build must
  // never start an interaction, a production effect or arbitrary game code.
  let lightingRecords;
  if(document.playback?.lighting?.precompute && !document.graphics) {
    // Inspect only reachable assembly steps. Definitions for user actions
    // stay dormant. particles.emit constructs data, playback is separate.
    const {build,values}=prepareScene();
    const safe=new Set(["geometry.primitive","geometry.fracture","scene.compose","material.create",
      "material.describe","lighting.describe","particles.emit","sequence.read","sequence.select"]);
    function finite(node){
      if(!node.children)return safe.has(node.id);
      return node.definition.interval===undefined&&!node.definition.events?.length&&node.children.every(finite);
    }
    if(!build||!finite(build.identity))
      throw Error("Build lighting needs a finite static scene. Precompute the resolved scene separately for live games.");
    const result=await build.run(values);
    const scene=result.scene??Object.values(result).find(v=>v?.assembly?.nodes&&v?.meshes);
    if(!scene)throw Error("No authoring scene for lighting precomputation");
    lightingRecords=precomputeSceneLighting(scene,document.playback);
    manifest.lighting={records:lightingRecords.length,integrity:contentIntegrity(stableJson(lightingRecords))};
  }
  const data=JSON.stringify({document,documents:[...links.documents],assets:[...links.assets],lightingRecords});
  const graphics=document.graphics;
  let bindings=project.buildConfig.xr;
  if(graphics){
    const scene=compileGraphicsScene(graphics,document.playback);
    const positions=[...new Set(graphics.draws.map(d=>d.bind).filter(Boolean))];
    for(const name of positions)if(!Object.hasOwn(plan.outputs,name))throw Error("Missing graphics output "+name);
    manifest.graphics={positions,commands:graphics.draws.length,limitations:scene.limitations};
    bindings??={inputs:{},position:positions[0]};
  }
  const xr=native && bindings ? xrFrame(manifest,bindings) : null;
  if(xr)manifest.xr=bindings;
  const functions=new Map();
  for(const entry of calculations.values())for(const node of entry.graph?.functions??[])functions.set(node.key,node);
  // A mixed document retains its normal Sequence instance. Only verified
  // service calls with a representable ABI can be replaced in that instance.
  const bridges=[];
  for(const {id,owner,version,args,graph} of calculations.values()){
    if(!graph||!selected.has(owner))continue;
    const {params,result}=graph.functions.at(-1);
    if(!["number","xyz"].includes(result)||params.some(p=>!["number","xyz","xyzw"].includes(p.type)))continue;
    const fields=params.map(p=>p.type==="number"?null:p.type);
    const parameters=fields.flatMap((f,i)=>f?[...f].map(c=>"p"+i+c):["p"+i]);
    bridges.push({...graph,name:id,owner,version,args,fields,result,parameters});
  }
  const sites=new Map();
  for(const record of calculations.values()){
    for(const region of record.regions??[]){
      const id=region.sourcePath+"#"+region.start;
      if(!sites.has(id)){
        const site={...region,name:"site_"+contentIntegrity(id).slice(7,27)};
        sites.set(id,site);
        for(const node of region.functions)functions.set(node.key,node);
      }
    }
  }
  bridges.push(...sites.values());
  manifest.accelerated=bridges.map(f=>f.name);
  manifest.calculations=bridges.map(b=>({name:b.name,key:b.key,...(b.sourcePath&&{module:b.sourcePath,hash:b.sourceHash,start:b.start,end:b.end})}));
  // Only a self-contained frame can be driven synchronously by OpenXR.
  // Retain Sequence for state and events, and reject unresolved waits.
  let mixedFrame;
  if(!native && bindings && bridges.length && !document.display && !livePlayback &&
     Object.keys(plan.inputs).every(k=>Object.hasOwn(plan.defaults??{},k)||Object.hasOwn(bindings.inputs??{},k)) &&
     operations.every(op=>!["event lifecycle","asynchronous implementation","effect lifecycle","runtime handle","project transaction"].includes(op.reason))){
    const roles={pressed:"boolean",x:"number",y:"number",z:"number",dt:"number"};
    const positions=[...new Set([bindings.position,...(manifest.graphics?.positions??[])].filter(Boolean))];
    if(positions.length&&positions.every(k=>Object.hasOwn(plan.outputs,k))&&
      Object.entries(bindings.inputs??{}).every(([k,role])=>Object.hasOwn(roles,role)&&plan.inputs[k]===roles[role])){
      manifest.xr=bindings;
      mixedFrame={inputs:bindings.inputs??{},positions};
    }
  }
  const calculation={entry,operations,bridges,functions:[...functions.values()],native:manifest.native};
  return {manifest,calculation,native,data,xr,mixedFrame,identity:contentIntegrity(stableJson(manifest))};
}

// Static imports are chosen exclusively from the installed kit catalog.
// User documents provide data, never executable module names.
export function launcher(bundle,browser=false,bindings=[],backend="node") {
  const root=fileURLToPath(new URL("../../../../../../",import.meta.url));
  const imports=bundle.manifest.kits.map(({source},i)=>
    `import {${source.exportName} as f${i}} from ${JSON.stringify(path.join(root,source.module))};`);
  const extra=browser ? bundle.manifest.browserModules : [];
  extra.forEach((name,i)=>imports.push(`import * as m${i} from ${JSON.stringify(fileURLToPath(import.meta.resolve(name)))};`));
  if(bundle.manifest.graphics){
    const graphics=path.join(root,"kits/render/graphics-language-kit");
    imports.push(`import {compileGraphicsScene} from ${JSON.stringify(path.join(graphics,"scene.js"))};`);
    if(browser)imports.push(`import {createWebGLRenderer,mountGraphicsView} from ${JSON.stringify(path.join(graphics,"webgl.js"))};`);
  }
  bindings=bindings.filter(b=>b.fields);
  if(bindings.length){
    imports.push("import addon from 'nexus:calculations';");
    imports.push("const calls=new Map("+JSON.stringify(bindings.map(b=>[b.name,b]))+");");
    imports.push(adaptFactory.toString());
  }
  const pairs=bundle.manifest.kits.map(({id},i)=>"["+JSON.stringify(id)+","+(bindings.length?"adaptFactory(f"+i+",calls,addon)":"f"+i)+"]");
  const program=`import {createEngine} from ${JSON.stringify(path.join(root,"src/engine.js"))};
import {openNexus,prepareNexus} from ${JSON.stringify(path.join(root,"kits/simulation/configured-scene-runtime-kit/open.js"))};
${imports.join("\n")}
const host=createEngine(), bundle=JSON.parse(${JSON.stringify(bundle.data)});
const links={documents:new Map(bundle.documents),assets:new Map(bundle.assets),factories:new Map([${pairs}])};
const {prepared}=await prepareNexus(host,bundle.document,{...links,compileOnly:true});
globalThis.nexus=Object.freeze({
  ${bundle.manifest.graphics?"graphics:compileGraphicsScene(bundle.document.graphics,bundle.document.playback),"+(browser?"createWebGLRenderer,mountGraphicsView,":""):""}
  modules:Object.freeze({${extra.map((name,i)=>JSON.stringify(name)+":m"+i).join(",")}}),
  run:(inputs={},options={})=>prepared.run(inputs,options),
  open:(options={})=>openNexus(host,bundle.document,{lightingRecords:bundle.lightingRecords,...options,...links}),
  document:structuredClone(bundle.document)
});
`;
  if(backend!=="quickjs")return program;
  return program.replace("const host=createEngine()", "globalThis.__nexusReady=(async()=>{const host=createEngine()")+"})();";
}

function adaptFactory(factory,calls,addon) {
  return (...options)=>{
    const kit=factory(...options);
    if(!kit.operations)return kit;
    const operations=kit.operations.map(op=>{
      const binding=calls.get(op.id);
      if(!binding||kit.id!==binding.owner||op.version!==binding.version||!op.service)return op;
      return {...op,revision:JSON.stringify([op.revision,binding.implementation]),
        execute(values,run){
          // Sequence already owns a structured clone. Handles and callbacks
          // stay in the owning runtime and never cross the numeric boundary.
          const numbers=[];
          for(let i=0;i<binding.args.length;i++){
            const v=values[binding.args[i]],fields=binding.fields[i];
            if(fields){
              for(const field of fields)numbers.push(v?.[field]);
            }else numbers.push(v);
          }
          if(!numbers.every(Number.isFinite))return op.execute(values,run);
          return {value:addon[binding.symbol](...numbers)};
        }};
    });
    return Object.freeze({...kit,operations:Object.freeze(operations)});
  };
}
