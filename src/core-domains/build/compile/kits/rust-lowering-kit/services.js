import { emitFunctions, symbolFor } from "./functions.js";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";

import { contentIntegrity, stableJson } from "../../../contracts.js";

function rustString(value) {
  return JSON.stringify(String(value));
}

function rustIdentifier(value) {
  const normalized = String(value).replace(/[^A-Za-z0-9_]/g, "_");
  const identifier = /^[A-Za-z_]/.test(normalized) ? normalized : `n_${normalized}`;
  const reserved = new Set([
    "Self", "abstract", "as", "async", "await", "become", "box", "break", "const", "continue",
    "crate", "do", "dyn", "else", "enum", "extern", "false", "final", "fn", "for", "gen", "if",
    "impl", "in", "let", "loop", "macro", "match", "mod", "move", "mut", "override", "priv", "pub",
    "ref", "return", "self", "static", "struct", "super", "trait", "true", "try", "type", "typeof",
    "union", "unsafe", "unsized", "use", "virtual", "where", "while", "yield"
  ]);
  return reserved.has(identifier) ? `n_${identifier}` : identifier;
}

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
    executionIr={...executionIr,operations:executionIr.operations.map(op=>({...op,
      nativeFunctions:(op.nativeFunctions??[]).map(functionRecord)}))};
    const functions = loweredFunctions(executionIr);
    const implementations = emitFunctions(executionIr.operations.flatMap(op=>op.nativeFunctions??[]));
    const functionModules = new Set(functions.map((record) => record.modulePath));
    const nativeModules = classification.modules.filter((module) => ["native", "native-adapter"].includes(module.mode));
    const unsupported = classification.modules.filter((module) => module.mode === "unsupported"
      || (["native", "native-adapter"].includes(module.mode) && !functionModules.has(module.modulePath)));
    const operations = executionIr.operations.map((operation) => ({
      id: operation.id,
      modulePath: operation.modulePath,
      capabilities: operation.capabilities
    }));
    const source = `pub const NEXUS_BUILD_ABI_VERSION: u32 = 1;\n\n#[derive(Debug, Clone, Copy)]\npub struct NexusOperation { pub id: &'static str, pub module: &'static str }\n\npub static OPERATIONS: &[NexusOperation] = &[\n${operations.map((operation) => `    NexusOperation { id: ${rustString(operation.id)}, module: ${rustString(operation.modulePath)} },`).join("\n")}\n];\n\n#[no_mangle]\npub extern "C" fn nexus_validate_package() -> u32 { NEXUS_BUILD_ABI_VERSION }\n\n${implementations}\n\n${functions.map((record) => record.source).join("\n\n")}\n`;
    const payload = {
      schema: "nexusengine.rust-lowering/1",
      sourceExecutionIrHash: executionIr.contentHash,
      semanticParity: (nativeModules.length > 0 || executionIr.document?.native.available===true) && unsupported.length === 0 && (executionIr.document?.native.available!==false),
      unsupportedModules: unsupported.map((module) => module.modulePath),
      semanticProofs: Object.freeze(nativeModules.map((module) => Object.freeze({
        modulePath: module.modulePath,
        sourceAstHash: module.sourceAstHash,
        status: functionModules.has(module.modulePath) ? "compiler-validated" : "unsupported"
      }))),
      exports: Object.freeze(functions.map(({ source: _source, ...record }) => record)),
      sourceIntegrity: contentIntegrity(source)
    };
    return Object.freeze({ ...payload, source, contentHash: contentIntegrity(stableJson(payload)) });
  }

  async function write(stage, result, bundle) {
    const sourceRoot = path.join(stage, "generated-runtime", "src");
    await mkdir(sourceRoot, { recursive: true });
    await writeFile(path.join(stage, "generated-runtime", "Cargo.toml"), `[package]\nname = "nexus_generated_runtime"\nversion = "0.0.4"\nedition = "2021"\n\n[lib]\ncrate-type = ["cdylib", "rlib", "staticlib"]\npath = "src/lib.rs"\n\n[workspace]\n`);
    await writeFile(path.join(stage, "generated-runtime", "Cargo.lock"), `# This file is automatically @generated by Cargo.\n# It is not intended for manual editing.\nversion = 4\n\n[[package]]\nname = "nexus_generated_runtime"\nversion = "0.0.4"\n`);
    const extra=bundle?.xr ? (await readFile(new URL("./values.rs",import.meta.url),"utf8"))+"\n"+bundle.native+"\n"+bundle.xr+"\n" : "";
    await writeFile(path.join(sourceRoot, "lib.rs"), extra+result.source);
    await writeFile(path.join(stage, "generated-runtime", "exports.json"), `${JSON.stringify(result.exports, null, 2)}\n`);
    return path.join(stage, "generated-runtime");
  }

  return Object.freeze({ lower, write });
}

export default createRustLoweringService;
