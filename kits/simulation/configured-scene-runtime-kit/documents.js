import { inheritAppearance } from "nexusengine/domains/render/pipeline/quality";
import { parseNexusDocument, nexusReference } from "nexusengine/domains/runtime/sequence";

const limit = 16_000_000;

// Appearance can travel with a portable draw stream. All other playback
// settings still require the live session, including future unknown keys.
const staticAppearance=new Set(["camera","view","center","fov","distance","radius","near","far",
  "lights","probe","lighting","material","quality","backgroundColor","exposure","weather","fog"]);
export function requiresLivePlayback(document) {
  return !!document.playback && (!document.graphics ||
    Object.keys(document.playback).some(key=>!staticAppearance.has(key)));
}
function relative(ref) {
  if (typeof ref !== "string" || ref.length > 512 ||
      !ref.split("/").every(part => /^[\w.-][\w. -]*$/.test(part) && part !== ".." && part !== "."))
    throw Error("Invalid local reference " + ref);
  return ref;
}

async function locationReader(source) {
  if ((typeof URL==="function" && source instanceof URL) && /^https?:$/.test(source.protocol)) {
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
  return async ref => {
    const name = ref == null ? root : await fs.realpath(path.resolve(directory, relative(ref)));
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
  if (profile.playback && document.playback) {
    for (const key of ["camera","probe","lighting","material","quality","fog","weather","textures"]) {
      if (Object.hasOwn(profile.playback,key) && Object.hasOwn(document.playback,key))
        value.playback[key]=inheritAppearance(profile.playback[key],document.playback[key]);
    }
    // Top-level camera fields predate playback.camera. Keep layer priority.
    for(const key of ["fov","center","view","distance","radius","near","far","controller"])
      if(Object.hasOwn(document.playback,key) && !Object.hasOwn(document.playback.camera??{},key))
        value.playback.camera={...value.playback.camera,[key]:document.playback[key]};
  }
  for (const key of ["definitions","imports"])
    if (profile[key]) value[key]=[...(document[key]??[]),...profile[key]];
  if (profile.display && !value.display) value.display=profile.display;
  return parseNexusDocument(value);
}

export async function readBundle(source, options, host) {
  const read = (typeof URL==="function" && source instanceof URL) || (typeof source === "string" && !source.trimStart().startsWith("{"))
    ? await locationReader(source) : null;
  const root = parseNexusDocument(read ? await read(null) : source);
  const document = withPresentation(root, options.presentation);
  const documents = new Map(), assets = new Map(), uses = new Set(), pending = new Set();
  let count = 0, bytes = 0;
  async function resolve(entry, isDoc) {
    const ref = entry?.ref;
    if (typeof ref !== "string" || !ref || ref.length > 512) throw Error("Invalid resource reference");
    const table = isDoc ? documents : assets;
    if (pending.has(ref) && isDoc) throw Error("Circular document reference " + ref);
    if (table.has(ref)) return;
    let data = await nexusReference(isDoc?"document":"asset",ref,options,host);
    if (data == null && read) data = isDoc ? await read(ref) : JSON.parse(await read(ref));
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
