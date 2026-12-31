import { emitFunctions, symbolFor } from "./functions.js";
import {NEXUS_ENGINE_VERSION} from "../../../../../release.js";
import {nativeLibraryManifest} from './native-library-manifest.js';
import {lowerApplication,lowerApplicationBundle} from "./application.js";
import {nativeValueRuntime} from "./native-values.js";
import {rustIdentifier,rustString} from "./identifiers.js";
import {checkedFunctions,checkedRuntime} from "./checked.js";
import {lowerFrames,frameFunctions} from "./frame.js";
import { mkdir, writeFile,readFile,realpath,unlink } from "node:fs/promises";
import path from "node:path";

import { contentIntegrity, stableJson,assertInside } from "../../../contracts.js";

// Direct callers of the public numeric IR may supply a single expression.
function functionRecord(fn) {
  if(fn.functions)return fn;
  function bind(e) {
    if(e.kind==="parameter"){
      const index=fn.parameters.indexOf(e.name);
      if(index<0)throw TypeError("Unknown numeric parameter "+e.name);
      return {kind:"local",type:"number",index};
    }
    if(e.kind==="number"&&Number.isFinite(e.value))return {...e,type:"number"};
    if(e.kind==="unary"&&["+","-"].includes(e.operator))return {...e,value:bind(e.value)};
    if(e.kind==="binary"&&["+","-","*","/","%"].includes(e.operator))
      return {...e,left:bind(e.left),right:bind(e.right)};
    throw TypeError("Unsupported numeric expression");
  }
  const ir={params:fn.parameters.map(()=>({type:"number"})),result:"number",locals:[],expression:bind(fn.expression)};
  const key=contentIntegrity(stableJson(ir));
  return {...fn,key,functions:[{key,...ir,dependencies:[]}]};
}

function loweredFunctions(executionIr) {
  return executionIr.operations.flatMap((operation) => (operation.nativeFunctions ?? []).map((definition) => {
    const identity = `${operation.modulePath}\0${definition.name}`;
    const suffix = contentIntegrity(identity).slice("sha256:".length, "sha256:".length + 12);
    const symbol = `${rustIdentifier(`nexus_${operation.modulePath}_${definition.name}`)}_${suffix}`;
    const parameterSymbols = new Map(definition.parameters.map((name, index) => [name, `nexus_arg_${index}_${rustIdentifier(name)}`]));
    const parameters = definition.parameters.map((name) => `${parameterSymbols.get(name)}: f64`).join(", ");
    let offset=0;
    const names=[...parameterSymbols.values()];
    const operands=definition.fields?.map(fields=>{
      if(!fields)return names[offset++];
      const tuple=names.slice(offset,offset+fields.length);
      offset+=fields.length;
      return "["+tuple.join(",")+"]";
    })??names;
    const call=symbolFor(definition.key)+"("+operands.join(",")+")";
    const signature=definition.batch
      ? "(data: *const f64, size: usize) -> f64 { let values=if size==0 { Vec::new() } else { unsafe { std::slice::from_raw_parts(data,size) }.to_vec() }; "+symbolFor(definition.key)+"(values) }"
      : definition.result==="xyz"
      ? "("+[parameters,"out: *mut f64"].filter(Boolean).join(", ")+") { let v="+call+"; unsafe { std::ptr::copy_nonoverlapping(v.as_ptr(),out,3); } }"
      : "("+parameters+") -> f64 { "+call+" }";
    return Object.freeze({
      ...(definition.fields&&{fields:definition.fields,args:definition.args,owner:definition.owner,version:definition.version,result:definition.result}),
      modulePath: operation.modulePath,
      name: definition.name,
      symbol,
      parameters: definition.parameters,
      ...(definition.sourcePath&&{sourcePath:definition.sourcePath,sourceHash:definition.sourceHash}),
      ...(definition.captures&&{captures:definition.captures}),
      ...(definition.batch&&{batch:true}),...(definition.region&&{region:true}),implementation:definition.key, start:definition.start,end:definition.end,
      source: `#[no_mangle]\npub extern "C" fn ${symbol}${signature}`
    });
  })).sort((left, right) => `${left.modulePath}:${left.name}`.localeCompare(`${right.modulePath}:${right.name}`));
}

export function createRustLoweringService() {
  function lower(executionIr, classification) {
    const select = predicate => ({...executionIr,operations:executionIr.operations.map(op=>({...op,
      nativeFunctions:(op.nativeFunctions??[]).filter(predicate)}))});
    const graph = select(fn=>!fn.checked && !fn.frameFunction);
    graph.operations=graph.operations.map(op=>({...op,nativeFunctions:op.nativeFunctions.map(functionRecord)}));
    const checked=checkedFunctions(select(fn=>fn.checked),classification);
    const frames=select(fn=>fn.frameFunction);
    const helpers=frameFunctions(frames);
    const functions=[...loweredFunctions(graph),...checked,...helpers];
    const implementations = emitFunctions(graph.operations.flatMap(op=>op.nativeFunctions));
    const functionModules = new Set(functions.map(record=>record.modulePath));
    const application = lowerFrames(frames,helpers,functionModules);
    const nativeModules = classification.modules.filter((module) => ["native", "native-adapter"].includes(module.mode));
    const unsupported = classification.modules.filter((module) => module.mode === "unsupported"
      || (["native", "native-adapter"].includes(module.mode) && !functionModules.has(module.modulePath)));
    const operations = executionIr.operations.map((operation) => ({
      id: operation.id,
      modulePath: operation.modulePath,
      capabilities: operation.capabilities
    }));
    const source = (executionIr.operations.length ? "" : "pub mod nexus_values;\n") + application.source + (checked.length ? checkedRuntime : "") + `pub const NEXUS_BUILD_ABI_VERSION: u32 = 1;\n\n#[derive(Debug, Clone, Copy)]\npub struct NexusOperation { pub id: &'static str, pub module: &'static str }\n\npub static OPERATIONS: &[NexusOperation] = &[\n${operations.map((operation) => `    NexusOperation { id: ${rustString(operation.id)}, module: ${rustString(operation.modulePath)} },`).join("\n")}\n];\n\n#[no_mangle]\npub extern "C" fn nexus_validate_package() -> u32 { NEXUS_BUILD_ABI_VERSION }\n\n${implementations}\n\n${functions.map((record) => record.source).join("\n\n")}\n`;
    const payload = {
      ...(application.frame && {frame:application.frame}),
      schema: "nexusengine.rust-lowering/1",
      sourceExecutionIrHash: executionIr.contentHash,
      semanticParity: (nativeModules.length > 0 || executionIr.document?.native.available===true) && unsupported.length === 0 && (executionIr.document?.native.available!==false),
      unsupportedModules: unsupported.map((module) => module.modulePath),
      semanticProofs: Object.freeze(nativeModules.map((module) => Object.freeze({
        modulePath: module.modulePath,
        sourceAstHash: module.sourceAstHash,
        status: functionModules.has(module.modulePath) ? "compiler-validated" : "unsupported"
      }))),
      exports: Object.freeze(functions.filter(fn=>fn.exported!==false).map(({ source: _source, ...record }) => record)),
      ...(!executionIr.operations.length && {valueRuntimeIntegrity: contentIntegrity(nativeValueRuntime)}),
      sourceIntegrity: contentIntegrity(source)
    };
    return Object.freeze({ ...payload, source, contentHash: contentIntegrity(stableJson(payload)) });
  }

  async function writeGenerated(filename,content){try{if((await readFile(filename)).equals(Buffer.from(content)))return;}catch(error){if(error.code!=='ENOENT')throw error;}await writeFile(filename,content);}
  async function write(stage, result,options={}) {
    options ??= {};
    const crateTypes=options.crateTypes??['cdylib','rlib','staticlib'];
    if(!Array.isArray(crateTypes)||!crateTypes.length||new Set(crateTypes).size!==crateTypes.length||crateTypes.some(type=>!['cdylib','rlib','staticlib'].includes(type)))throw new Error('Invalid native library output types');
    const dependencies=[];
    for(const source of result.nativeSources??[]){
      if(!/^[a-z0-9_-]+$/.test(source.package)||!/^\d+\.\d+\.\d+$/.test(source.exactVersion))throw new Error('Invalid native library identity');
      const supplied=options.nativeDependencies?.find(item=>item.record.id===source.id);
      if(!supplied)throw new Error('Materialized native library is required: '+source.id);
      const root=await realpath(stage),dependency=assertInside(root,await realpath(supplied.path),'Native library');
      const receipt=JSON.parse(await readFile(path.join(dependency,'nexusengine-source.json'),'utf8'));
      if(receipt.source.id!==source.id||receipt.source.integrity!==source.integrity||receipt.archiveIntegrity!==source.integrity||receipt.source.exactVersion!==source.exactVersion)throw new Error('Native library source identity mismatch: '+source.id);
      dependencies.push({source,path:path.relative(path.join(root,'generated-runtime'),dependency).split(path.sep).join('/')});
    }
    if(result.units?.length){
      const dir=path.join(stage,'generated-runtime','units');
      await mkdir(dir,{recursive:true});
      for(const {name,identity,source} of result.units){
        if(!/^nx_module_\d+_unit_\d+$/.test(name)||identity!==contentIntegrity(source))throw Error('Invalid generated unit');
        await writeGenerated(path.join(dir,name+'.rs'),source);
      }
      await writeGenerated(path.join(dir,'application.rs'),[
        'pub use nexus_generated_runtime::*;',
        ...result.units.map(u=>'extern crate '+u.name+' as _;')
      ].join('\n'));
    }
    const sourceRoot = path.join(stage, "generated-runtime", "src");
    await mkdir(sourceRoot, { recursive: true });
    const libraries=nativeLibraryManifest(dependencies,result.nativeLibraries);
    await writeGenerated(path.join(stage, "generated-runtime", "Cargo.toml"), `[package]\nname = "nexus_generated_runtime"\nversion = "${NEXUS_ENGINE_VERSION}"\nedition = "2021"\n\n[lib]\ncrate-type = ${JSON.stringify(crateTypes)}\npath = "src/lib.rs"\n\n[workspace]\n${libraries.manifest}`);
    await writeGenerated(path.join(stage, "generated-runtime", "Cargo.lock"),libraries.lock);
    if(dependencies.length)await writeGenerated(path.join(stage,'generated-runtime','native-sources.json'),JSON.stringify(dependencies,null,2)+'\n');
    const extra=options?.xr ? (await readFile(new URL("./values.rs",import.meta.url),"utf8"))+"\n"+options.native+"\n"+options.xr+"\n" : "";
    await writeGenerated(path.join(sourceRoot, "lib.rs"), extra+result.source);
    await writeGenerated(path.join(sourceRoot,"nexus_values.rs"),nativeValueRuntime);
    await writeGenerated(path.join(stage, "generated-runtime", "exports.json"), `${JSON.stringify(result.exports, null, 2)}\n`);
    return path.join(stage, "generated-runtime");
  }

  return Object.freeze({ lower, write,compileRustArchive,application:lowerApplication,applicationBundle:lowerApplicationBundle });
}

export default createRustLoweringService;

// All units are emitted with the same Rust toolchain, target and panic ABI.
// Cross-unit references use Rust symbols resolved at link time.
export async function compileRustArchive({run,tools,lowered,crate,triple,linker}){
  const units=lowered.units??[];
  const output=path.join(crate,'target',triple,'release');
  const archive=path.join(output,'libnexus_generated_runtime.a');
  const rustc=tools.tools.rustc.path;
  await run(tools.tools.cargo.path,['build','--offline','--locked','--release','--target',triple,'-j','2'],crate,{
    RUSTC:rustc,CARGO_TARGET_AARCH64_LINUX_ANDROID_LINKER:linker,
    CARGO_TARGET_DIR:path.join(crate,'target'),RUSTFLAGS:'-Awarnings -Cpanic=abort',CARGO_PROFILE_RELEASE_OPT_LEVEL:'1'
  });
  if(!units.length)return archive;
  const dir=path.join(crate,'units');
  const flags=['--edition=2021','--target',triple,'-Awarnings','-Cpanic=abort','-Cdebuginfo=0',
    '-L','dependency='+path.join(output,'deps'),'-L','dependency='+dir,
    '--extern','nexus_generated_runtime='+path.join(output,'libnexus_generated_runtime.rlib')];
  const libraries=[],outputs=[];
  // Match the Cargo job limit. Give oversized module initializers the whole
  // budget and settle both processes before releasing a failed build stage.
  for(let i=0;i<units.length;){
    const batch=[units[i++]];
    if(batch[0].source.length<=600*1024&&units[i]?.source.length<=600*1024)batch.push(units[i++]);
    const results=await Promise.allSettled(batch.map(async({name})=>{
      if(!/^nx_module_\d+_unit_\d+$/.test(name))throw Error('Invalid generated unit');
      const library=path.join(dir,'lib'+name+'.rlib');
      await run(rustc,[...flags,'--crate-type=rlib','-Ccodegen-units=1','-Cdebug-assertions=no','--crate-name',name,
        path.join(dir,name+'.rs'),'-o',library],crate);
      return {name,library};
    }));
    for(const result of results){
      if(result.status==='rejected')throw result.reason;
      const {name,library}=result.value;
      libraries.push('--extern',name+'='+library);
      outputs.push(library);
    }
  }
  await run(rustc,[...flags,...libraries,'--crate-type=staticlib','--crate-name','nexus_application',
    path.join(dir,'application.rs'),'-o',archive],crate);
  for(const output of outputs)await unlink(output);
  return archive;
}
