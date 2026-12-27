import { operationRequestHash } from "./idempotency-ledger.js";

// Data only. Executable functions can enter a composition only via an installed
// kit or a trusted resolver. Namespaces apply to operation IDs, never port paths.
// Object and text inputs share the same declarative boundary. Keep old
// document metadata in the identity so existing receipt locks remain valid.
export function parseNexusDocument(source) {
  const text = typeof source === "string" ? source : JSON.stringify(source, (key, value) => {
    if (typeof value === "function" || typeof value === "symbol" ||
        (typeof value === "number" && !Number.isFinite(value)))
      throw TypeError("Unsupported document value " + key);
    return value;
  });
  if (typeof text !== "string" || text.length > 2_000_000)
    throw TypeError("Expected a bounded Nexus document");
  const doc = JSON.parse(text, (key, value) => {
    if (["__proto__", "prototype", "constructor", "execute"].includes(key))
      throw TypeError("Unsupported document field " + key);
    return value;
  });
  if (!Array.isArray(doc?.steps) || (doc.kind !== undefined && doc.kind !== "producer"))
    throw TypeError("Expected a Nexus composition");
  return doc;
}

export function isOperationId(id) {
  return typeof id === "string" && id.length <= 256 &&
    id.split(".").every(part => /^[A-Za-z][\w-]*$/.test(part) &&
      part !== "prototype" && !Object.hasOwn(Object.prototype, part));
}

const finiteTuple = (v,n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite);
const record = v => v !== null && typeof v === "object" && !Array.isArray(v);
const identified = v => record(v) && typeof v.id === "string" && v.id.length > 0;
const builtins = new Map(Object.entries({
  number: Number.isFinite, integer: Number.isSafeInteger, string: v=>typeof v==="string",
  boolean: v=>typeof v==="boolean", array: Array.isArray, object: record,
  vector2: v=>finiteTuple(v,2), vector3: v=>finiteTuple(v,3), vector4: v=>finiteTuple(v,4),
  rotation: v=>finiteTuple(v,4) && v.some(x=>x!==0),
  color: v=>finiteTuple(v,3)||finiteTuple(v,4), handle: identified,
  transform: v=>record(v) && ["translation","scale","rotation"].every(k=>v[k]===undefined||finiteTuple(v[k],k==="rotation"?4:3)),
  objectRef: identified, entityRef: identified, assetRef: identified, documentRef: identified,
  mesh: v=>record(v)&&Array.isArray(v.vertices)&&Array.isArray(v.faces),
  geometry: v=>record(v)&&(Array.isArray(v.vertices)||Array.isArray(v.pieces)),
  material: record, simulation: identified, curve: v=>Array.isArray(v)&&v.length>0&&v.every(pair=>Array.isArray(pair)&&Number.isFinite(pair[0])),
  data: v=>v!==undefined && typeof v!=="function" && typeof v!=="symbol" && (typeof v!=="number"||Number.isFinite(v))
}));
export const isPortType = (type, registry) => builtins.has(type) || registry?.type(type) !== undefined;
export function accepts(actual, expected) {
  if (actual===expected || expected==="data" || actual==="data") return true;
  if (expected==="object") return ["mesh","geometry","material","transform","objectRef","entityRef","assetRef","documentRef","simulation"].includes(actual);
  if (expected==="array") return ["vector2","vector3","vector4","color","rotation","curve"].includes(actual);
  return expected==="number" && actual==="integer";
}
export const isTypeParameter = type => typeof type === "string" && /^\$[A-Za-z]\w*$/.test(type);

export const check = (ok, message) => {
  if (!ok) throw new TypeError(message);
};
export const portName = (id) =>
  check(
    typeof id === "string" &&
      /^[A-Za-z][\w-]*$/.test(id) &&
      !Object.hasOwn(Object.prototype, id),
    "Invalid identifier " + id,
  );
export function ports(schema, values, registry) {
  check(
    values && typeof values === "object" && !Array.isArray(values),
    "Expected port object",
  );
  for (const key of Object.keys(values))
    check(Object.hasOwn(schema, key), "Unknown port " + key);
  for (const [key, type] of Object.entries(schema)) {
    const value = values[key];
    check(
      Object.hasOwn(values, key) && (builtins.get(type) ?? registry?.type(type)?.validate)?.(value),
      "Invalid " + type + " input or output " + key,
    );
  }
  return values;
}

// A version or a provider-supplied fingerprint alone cannot identify the code.
// Keep function text out of receipts. Providers declare captured data and
// external dependencies through fingerprint, revision or a kit content stamp.
export function operationFingerprint(op) {
  const code = {};
  for (const key of ["execute", "schedule", "validateConfig", "play"]) {
    if (typeof op[key] !== "function") continue;
    const source = Function.prototype.toString.call(op[key]);
    if (/\{\s*\[native code\]\s*\}$/.test(source) &&
        !op.fingerprint && !op.revision && !op.kitFingerprint) return null;
    code[key] = source;
  }
  const players = op.players?.map(operationFingerprint) ?? [];
  if (players.includes(null)) return null;
  return operationRequestHash({
    id: op.id, version: op.version, owner: op.owner ?? null, code,
    kit: op.kitFingerprint ?? null, kitVersion: op.kitVersion ?? null,
    declared: op.fingerprint ?? null, revision: op.revision ?? null,
    inputs: op.inputs, optionalInputs: op.optionalInputs ?? {}, outputs: op.outputs,
    pure: op.pure === true, effect: op.effect ?? null, players,
  });
}

function validatePorts(op, registry) {
  for (const key of Object.keys(op.optionalInputs ?? {}))
    if (Object.hasOwn(op.inputs, key)) throw TypeError("Repeated port " + key);
  const parameters = new Set(Object.values(op.inputs).filter(isTypeParameter));
  for (const schema of [op.inputs, op.optionalInputs ?? {}, op.outputs]) {
    if (typeof schema !== "object" || Array.isArray(schema))
      throw TypeError("Invalid operation schema " + op.id);
    for (const [name, type] of Object.entries(schema))
      if (!isOperationId(name) || name.includes(".") || !(isPortType(type, registry) || parameters.has(type)))
        throw TypeError("Invalid operation port " + op.id + "." + name);
  }
}

const registries = new WeakMap();

export function operationsFor(engine) {
  if (registries.has(engine)) return registries.get(engine);
  const providers = new Map();
  const effects = new Map(), registered = new Map();
  const api = Object.freeze({
    // Stage all registrations before the installer mutates the world.
    type: name => registered.get(name),
    types: () => [...builtins.keys(), ...registered.keys()],
    prepare(kit, kitFingerprint) {
      const additions = new Map();
      for (const type of kit.dataTypes ?? []) {
        if (!isOperationId(type?.id) || !type.id.includes(".") || typeof type.validate !== "function" ||
            typeof type.version !== "string" || !type.version || additions.has(type.id) || registered.has(type.id))
          throw TypeError("Invalid or duplicate data type " + type?.id);
        additions.set(type.id,Object.freeze({...type, owner:kit.id, lock:operationRequestHash({
          kitFingerprint, id:type.id, version:type.version, validate:Function.prototype.toString.call(type.validate)
        })}));
      }
      const available = {type:name=>additions.get(name) ?? registered.get(name)};
      const staged = new Map(), players = new Map();
      for (const op of kit.operations ?? []) {
        if (!isOperationId(op.id) || typeof op.version !== "string" || !op.version ||
            typeof op.execute !== "function" || !op.inputs || !op.outputs ||
            providers.has(op.id) || staged.has(op.id))
          throw TypeError("Invalid or duplicate operation " + op.id);
        validatePorts(op, available);
        if (op.effect !== undefined) {
          if (!isOperationId(op.effect) || typeof op.play !== "function" ||
              players.has(op.effect) || effects.has(op.effect))
            throw TypeError("Invalid or duplicate effect " + op.effect);
          players.set(op.effect, op.play);
        }
        staged.set(op.id, Object.freeze({
          ...op, owner: kit.id, kitFingerprint, kitVersion: kit.metadata?.version,
          inputs: Object.freeze({ ...op.inputs }),
          optionalInputs: Object.freeze({ ...op.optionalInputs }),
          outputs: Object.freeze({ ...op.outputs }),
        }));
      }
      return () => {
        // Services are installed after preflight. Pin the actual implementation
        // before publishing any port, including operations with identical output.
        for (const [id, op] of staged) {
          if (!op.service) continue;
          const service = engine.n[op.service], call = service?.[op.method];
          if (!service || !Object.hasOwn(service,op.method) || typeof call !== "function")
            throw TypeError("Missing installed service method " + id);
          const revision = operationRequestHash([op.revision, Function.prototype.toString.call(call)]);
          staged.set(id, Object.freeze({...op, revision}));
        }
        for (const [id, type] of additions) registered.set(id,type);
        for (const [id, op] of staged) providers.set(id, op);
        for (const [kind, play] of players) effects.set(kind, play);
      };
    },
    resolve(id) {
      const op = providers.get(id);
      // Playback can select any installed player at run time. Pin the available
      // implementations at preparation, independently of installation order.
      if (!op?.usesEffects) return op;
      const players = [...providers.values()].filter(item => item.effect)
        .sort((a, b) => a.effect < b.effect ? -1 : 1);
      return { ...op, players };
    },
    discover: () => Array.from(providers.values(), ({ id, version, owner, inputs, optionalInputs, outputs, effect, contract, method }) =>
      ({ id, version, owner, ...(method && {method}), ...(contract && {contract:structuredClone(contract)}), inputs: { ...inputs }, ...(Object.keys(optionalInputs).length && { optionalInputs: { ...optionalInputs } }), outputs: { ...outputs }, ...(effect && {effect}) })),
    play(effect, target, context) {
      const kind = effect.kind ?? (effect.emitters ? "particles" : undefined);
      const player = effects.get(kind);
      if (!player) throw TypeError("Unregistered effect " + kind);
      return player(effect, target, context);
    },
  });
  registries.set(engine, api);
  return api;
}

// Precedence is local to each input. Records in a domain context can override
// individual fields. Arrays and explicit port values are always atomic.
export function nexusInputs(defaults, supplied, mergeDomains = false) {
  if (supplied !== undefined) check(record(supplied), "Expected port object");
  const values = {...defaults, ...supplied};
  if (mergeDomains) for (const [key,value] of Object.entries(supplied ?? {})) {
    if (record(defaults?.[key]) && record(value)) values[key] = {...defaults[key], ...value};
  }
  return values;
}

// Bind a value tree in one pass. The compiler supplies a type lookup and the
// executor supplies a value lookup. Both walk exactly the same references.
export function nexusBinding(ref, lookup, type = "data", key = "input", registry, depth = 0) {
  check(depth <= 32, "Binding nesting limit");
  if (record(ref) && Object.keys(ref).length === 1) {
    if (Object.hasOwn(ref,"value")) {
      if (type !== "data" || registry) ports({[key]:type},{[key]:ref.value},registry);
      return structuredClone(ref.value);
    }
    const child = item => nexusBinding(item,lookup,"data",key,registry,depth+1);
    if (Array.isArray(ref.items) && accepts(type,"array")) return ref.items.map(child);
    if (record(ref.fields) && !["string","boolean","number","integer","array","handle"].includes(type))
      return Object.fromEntries(Object.entries(ref.fields).map(([field,value])=>[field,child(value)]));
  }
  check(typeof ref === "string" && ref.split(".").length===2,"Invalid binding " + key);
  const [source,port] = ref.split(".");
  return lookup(source,port,type,key);
}

export function resolveNexusBindings(bindings, sources, defaults) {
  const lookup = (source,port) => {
    const row = sources.get(source);
    check(row != null && Object.hasOwn(row,port), "Unavailable binding " + source + "." + port);
    return row[port];
  };
  const read = (ref,key) => nexusBinding(ref,lookup,"data",key);
  const values = Object.fromEntries(Object.entries(bindings ?? {}).map(([key,ref])=>[key,read(ref,key)]));
  return nexusInputs(defaults,values);
}

export function nexusReference(kind, ref, options, engine) {
  check(typeof ref === "string" && ref.length && ref.length <= 512, "Invalid " + kind + " reference");
  const table = kind === "document" ? options.documents : options.assets;
  const reader = kind === "document" ? options.resolveDocument : options.resolveAsset;
  const supplied = table instanceof Map ? table.get(ref) : table && Object.hasOwn(table,ref) ? table[ref] : undefined;
  return supplied ?? reader?.(ref) ?? engine?.n.asset?.getValue(ref);
}

// Resolve only data supplied by the host. Storage providers and file access
// stay outside the compiler, even for transitive references.
export function linkNexusDocument(source, options, engine) {
  const cache = new Map(), active = new Set();
  let count = 0, size = 0;
  function load(kind, entry) {
    const ref = entry?.ref;
    check(typeof ref === "string" && ref.length && ref.length <= 512, "Invalid " + kind + " reference");
    const key = kind + ":" + ref;
    if (!cache.has(key)) {
      const value = nexusReference(kind,ref,options,engine);
      check(value != null && !value.then, "Missing or unloaded " + key);
      const parsed = kind === "document" ? parseNexusDocument(value) : structuredClone(value);
      cache.set(key,parsed);
    }
    const data = cache.get(key);
    size += JSON.stringify(data).length;
    check(size <= 16000000 && ++count <= 1024,"Linked data budget exceeded");
    const hash = operationRequestHash(data);
    check(entry.hash === undefined || entry.hash===hash,"Changed " + key);
    return {data,hash};
  }
  function visit(doc,depth) {
    check(depth<32,"Reference nesting limit reached");
    check(Array.isArray(doc.definitions??[]) && Array.isArray(doc.imports??[]),"Expected definitions and imports");
    const linked = {...doc};
    if(doc.definitions) linked.definitions=doc.definitions.map(item=>visit(item,depth+1));
    if(doc.imports) {
      linked.imports=doc.imports.map(entry=>{
        const {data,hash}=load("document",entry);
        check(!active.has(entry.ref),"Circular document reference " + entry.ref);
        active.add(entry.ref);
        const bundle=visit(data,depth+1);
        active.delete(entry.ref);
        const member=entry.name ? bundle.definitions?.find(x=>x.id===entry.name) : bundle;
        check(member && (entry.version===undefined || entry.version===member.version),"Missing or incompatible definition " + entry.ref);
        const id=entry.as??member.id;
        check(isOperationId(id),"Invalid definition name");
        const definition={...member,id};
        // A named export retains access to its sibling definitions.
        if (entry.name) definition.definitions=[...(member.definitions??[]),...bundle.definitions.filter(x=>x!==member)];
        (linked.definitions??=[]).push(definition);
        return {...entry,hash};
      });
    }
    if (doc.context!==undefined) check(record(doc.context),"Expected a data context");
    if (doc.assets) {
      const values=new Map();
      linked.assets=Object.fromEntries(Object.entries(doc.assets).map(([id,entry])=>{
        portName(id);
        const {data,hash}=load("asset",entry);
        if(entry.version!==undefined) check(data.version===entry.version,"Incompatible asset "+entry.ref);
        values.set(id,data);
        return [id,{...entry,hash}];
      }));
      const inject=b=>{
        if(!record(b)) return b;
        if(Object.hasOwn(b,"asset")){
          check(values.has(b.asset)&&Object.keys(b).length===1,"Unknown asset "+b.asset);
          return {value:values.get(b.asset)};
        }
        if(Array.isArray(b.items))return {items:b.items.map(inject)};
        return b.fields ? {fields:map(b.fields)} : b;
      };
      const map=bindings=>Object.fromEntries(Object.entries(bindings).map(([k,b])=>[k,inject(b)]));
      // The same pinned asset may supply a whole input or a configuration
      // value. Literal values stay opaque. Never interpret the asset itself.
      for(const field of ["defaults","context"]) if(doc[field])
        linked[field]=Object.fromEntries(Object.entries(doc[field]).map(([key,value])=>{
          const ref=record(value) && Object.keys(value).length===1 && typeof value.asset==="string";
          return [key, ref && values.has(value.asset) ? structuredClone(values.get(value.asset)) : value];
        }));
      linked.steps=doc.steps.map(s=>s.bind?{...s,bind:map(s.bind)}:s);
    }
    return linked;
  }
  return visit(structuredClone(source),0);
}
