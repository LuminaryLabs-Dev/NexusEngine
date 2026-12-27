import { parseNexusDocument } from "nexusengine/domains/runtime/sequence";

const limit = 16_000_000;
function relative(ref) {
  if (typeof ref !== "string" || ref.length > 512 ||
      !ref.split("/").every(part => /^[\w.-][\w. -]*$/.test(part) && part !== ".." && part !== "."))
    throw Error("Invalid local reference " + ref);
  return ref;
}

async function locationReader(source) {
  if (source instanceof URL && /^https?:$/.test(source.protocol)) {
    const base = new URL(".", source);
    if (globalThis.location && base.origin !== location.origin) throw Error("Expected same-origin document");
    return async ref => {
      const response = await fetch(ref == null ? source : new URL(relative(ref),base), {redirect:"error"});
      if (!response.ok || Number(response.headers.get("content-length")) > limit)
        throw Error("Cannot load " + (ref ?? source));
      let result = "";
      const decode = new TextDecoder();
      for await (const data of response.body) {
        result += decode.decode(data,{stream:true});
        if(result.length > limit) throw Error("Reference too large");
      }
      return result + decode.decode();
    };
  }
  const fs = await import("node:fs/promises"), path = await import("node:path");
  const root = await fs.realpath(source), directory = path.dirname(root);
  return async (ref, companion = false) => {
    // Only a local root may opt into a sibling presentation. Resolve the
    // real path under exactly the same directory boundary as linked assets.
    if (companion) {
      if (!root.endsWith(".nexus")) return null;
      const adjacent = root.slice(0,-6)+".play.json";
      try { ref = await fs.realpath(adjacent); }
      catch (error) { if (error.code==="ENOENT") return null; throw error; }
    }
    const name = companion ? ref : ref == null ? root : await fs.realpath(path.resolve(directory, relative(ref)));
    if (path.relative(directory, name).split(path.sep)[0] === "..") throw Error("Reference outside document directory");
    const stat = await fs.stat(name);
    if (!stat.isFile() || stat.size > limit) throw Error("Invalid resource " + name);
    return fs.readFile(name, "utf8");
  };
}

// All logical names are relative to the root bundle. The Foundation linker
// remains responsible for hashes, versions, named members and port validation.
function withPresentation(document, profile) {
  if (!profile) return document;
  if (profile.id!==document.id || profile.version!==document.version ||
      Object.keys(profile).some(key=>!["id","version","defaults","context","playback","display","definitions","imports","assets"].includes(key)))
    throw TypeError("Incompatible presentation for " + document.id);
  const value = {...document};
  for (const key of ["defaults","context","playback","assets"]) {
    if (profile[key]!==undefined) value[key]={...profile[key], ...document[key]};
  }
  for (const key of ["definitions","imports"])
    if (profile[key]) value[key]=[...(document[key]??[]),...profile[key]];
  if (profile.display && !value.display) value.display=profile.display;
  return parseNexusDocument(value);
}

export async function readBundle(source, options, host) {
  const read = source instanceof URL || (typeof source === "string" && !source.trimStart().startsWith("{"))
    ? await locationReader(source) : null;
  const root = parseNexusDocument(read ? await read(null) : source);
  const local = read && !(source instanceof URL && /^https?:$/.test(source.protocol));
  const profile = options.presentation ?? (local ? JSON.parse(await read(null,true)) : null);
  const document = withPresentation(root, profile);
  const documents = new Map(), assets = new Map(), uses = new Set(), pending = new Set();
  let count = 0, bytes = 0;
  async function resolve(entry, isDoc) {
    const ref = entry?.ref;
    if (typeof ref !== "string" || !ref || ref.length > 512) throw Error("Invalid resource reference");
    const table = isDoc ? documents : assets;
    if (pending.has(ref) && isDoc) throw Error("Circular document reference " + ref);
    if (table.has(ref)) return;
    const values = isDoc ? options.documents : options.assets;
    const loader = isDoc ? options.resolveDocument : options.resolveAsset;
    let data = (values instanceof Map ? values.get(ref) : values && Object.hasOwn(values,ref) ? values[ref] : undefined)
      ?? await loader?.(ref) ?? host.n.asset?.getValue(ref);
    if (data == null && read) data = JSON.parse(await read(ref));
    if (data == null) throw Error("Missing " + (isDoc ? "document " : "asset ") + ref);
    const value = isDoc ? parseNexusDocument(data) : structuredClone(data);
    if ((bytes += JSON.stringify(value).length) > limit || ++count > 1024) throw Error("Linked data budget exceeded");
    table.set(ref, value);
    return value;
  }
  async function visit(doc, depth) {
    if (depth >= 32) throw Error("Reference nesting limit reached");
    for (const step of doc.steps ?? []) if (step.use) uses.add(step.use);
    for (const entry of doc.imports ?? []) {
      const child = await resolve(entry,true);
      if (!child) continue;
      pending.add(entry.ref);
      await visit(child, depth + 1);
      pending.delete(entry.ref);
    }
    for (const entry of Object.values(doc.assets ?? {})) await resolve(entry,false);
    for (const child of doc.definitions ?? []) await visit(child,depth+1);
  }
  await visit(document,0);
  return {document,documents,assets,uses};
}
