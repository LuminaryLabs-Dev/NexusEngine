import { abort, asBytes, digest, fail, hex, safePath, text, jsonBytes } from '../contracts/io.js';
import { freeze } from '../contracts/value.js';

/** Indexed access to an immutable v1/v2 checkpoint. Does not mutate a Project writer.
 * Providers may supply readObject(path); legacy in-memory bundles remain readable.
 * cacheBytes limits decoded-document retention, not the size of a valid project.
 */
export async function openProjectPackage(bundle, options = {}) {
  try { return await createPackageReader(bundle, options); }
  catch(error) { bundle?.close?.(); throw error; }
}
async function createPackageReader(bundle, { signal, cacheBytes = 32 * 1024 * 1024, onProgress } = {}) {
  if (!['nexusengine.authoring-package/1','nexusengine.authoring-package/2'].includes(bundle?.schema) || (!bundle.files && !bundle.readObject))
    throw fail('AUTHORING_PACKAGE', 'Invalid indexed project package.');
  if (!Number.isSafeInteger(cacheBytes) || cacheBytes < 0)
    throw fail('AUTHORING_PACKAGE', 'cacheBytes must be a nonnegative safe integer.');
  const cache = new Map();
  let retainedBytes = 0, objectsRead = 0, bytesRead = 0, closed = false;
  const active = () => { abort(signal); if (closed) throw fail('AUTHORING_PACKAGE_CLOSED', 'Package reader is closed.'); };
  async function read(ref) {
    active();
    if (!ref || typeof ref.path !== 'string' || !/^sha256:[0-9a-f]{64}$/.test(ref.hash))
      throw fail('AUTHORING_PACKAGE', 'Malformed object reference.');
    safePath(ref.path);
    if (bundle.manifest && bundle.manifest.files?.[ref.path] !== ref.hash)
      throw fail('AUTHORING_STORAGE_CORRUPT', 'Object is absent from the pinned manifest.');
    const value = bundle.readObject ? await bundle.readObject(ref.path, { signal }) : bundle.files[ref.path];
    active();
    if (!value) throw fail('AUTHORING_STORAGE_CORRUPT', `Missing ${ref.path}.`);
    const bytes = asBytes(value);
    if (digest(bytes) !== ref.hash) throw fail('AUTHORING_STORAGE_CORRUPT', `Corrupt ${ref.path}.`);
    objectsRead++; bytesRead += bytes.byteLength;
    onProgress?.({ stage: 'read', path: ref.path, objectsRead, bytesRead });
    active(); return bytes;
  }
  const parse = bytes => {
    try { return JSON.parse(text(bytes)); }
    catch { throw fail('AUTHORING_STORAGE_CORRUPT', 'Malformed checkpoint or document JSON.'); }
  };
  const checkpoint = freeze(parse(await read(bundle.root)));
  const isPaged = value => bundle.schema==='nexusengine.authoring-package/2' && value?.schema==='nexusengine.authoring-record-pages/1';
  if (checkpoint.projectId !== bundle.projectId || !checkpoint.documents ||
      (!Array.isArray(checkpoint.undo)&&!isPaged(checkpoint.undo)) || (!Array.isArray(checkpoint.redo)&&!isPaged(checkpoint.redo)))
    throw fail('AUTHORING_PACKAGE', 'Malformed checkpoint or project identity differs.');
  for(const type of ['receipts','undo','redo']) {
    const value=checkpoint[type];if(!isPaged(value))continue;
    if(value.type!==type||!Array.isArray(value.pages)||!Number.isSafeInteger(value.count)||value.count<0||
       value.pages.some(p=>!Number.isSafeInteger(p?.count)||p.count<1)||value.pages.reduce((n,p)=>n+p.count,0)!==value.count)
      throw fail('AUTHORING_STORAGE_CORRUPT','Malformed checkpoint metadata index.');
  }
  async function records(type,offset=0,limit=128) {
    active();
    if(!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(limit)||limit<0)
      throw fail('AUTHORING_PACKAGE','Expected a nonnegative metadata window.');
    const value=checkpoint[type];
    if(!isPaged(value))return (type==='receipts'?Object.entries(value):value).slice(offset,offset+limit);
    const result=[];let cursor=0;
    for(const ref of value.pages) {
      if(cursor>=offset+limit)break;
      const start=cursor;cursor+=ref.count;if(cursor<=offset)continue;
      const page=parse(await read(ref));
      if(page.schema!=='nexusengine.authoring-record-page/1'||page.type!==type||!Array.isArray(page.items)||page.items.length!==ref.count)
        throw fail('AUTHORING_STORAGE_CORRUPT','Malformed checkpoint metadata page.');
      result.push(...page.items.slice(Math.max(0,offset-start),Math.min(ref.count,offset+limit-start)));
    }
    active();return result;
  }
  const count = type => isPaged(checkpoint[type])?checkpoint[type].count:type==='receipts'?Object.keys(checkpoint.receipts).length:checkpoint[type].length;
  async function document(ref) {
    active(); if (ref === null) return null;
    // Both path and hash are part of the identity, including on cache hits.
    const key = JSON.stringify([ref?.path, ref?.hash]);
    if (cache.has(key)) { const hit = cache.get(key); cache.delete(key); cache.set(key, hit); return hit.value; }
    const bytes = await read(ref); let value = parse(bytes), size = bytes.byteLength;
    if(!value||typeof value!=='object'||Array.isArray(value))throw fail('AUTHORING_STORAGE_CORRUPT','Malformed document.');
    if(bundle.schema==='nexusengine.authoring-package/2'&&value.schema==='nexusengine.authoring-document-chunks/1') {
      const descriptor=value,decoder=new TextDecoder('utf-8',{fatal:true}),parts=[];let length=0;
      if(!Array.isArray(descriptor.chunks)||!Number.isSafeInteger(descriptor.byteLength)||descriptor.byteLength<0)
        throw fail('AUTHORING_STORAGE_CORRUPT','Malformed chunked document.');
      for(const ref of descriptor.chunks) {
        const chunk=await read(ref);length+=chunk.length;
        if(length>descriptor.byteLength)throw fail('AUTHORING_STORAGE_CORRUPT','Chunked document exceeds declared length.');
        try {parts.push(decoder.decode(chunk,{stream:true}));}
        catch {throw fail('AUTHORING_STORAGE_CORRUPT','Malformed UTF-8 document chunk.');}
      }
      if(length!==descriptor.byteLength)throw fail('AUTHORING_STORAGE_CORRUPT','Chunked document length differs.');
      try {parts.push(decoder.decode());value=JSON.parse(parts.join(''));}
      catch {throw fail('AUTHORING_STORAGE_CORRUPT','Malformed chunked document JSON.');}
      if(!value||typeof value!=='object'||Array.isArray(value)||value.id!==descriptor.id)throw fail('AUTHORING_STORAGE_CORRUPT','Chunked document identity differs.');
      size+=length;
    }
    if (value.kind === 'image') {
      for (const layer of value.content.layers) {
        const tiles = {};
        for (const [name, tile] of Object.entries(layer.tiles)) {
          const data = await read(tile); tiles[name] = hex(data); size += data.byteLength * 2;
        }
        layer.tiles = tiles;
      }
    }
    freeze(value); active();
    // Do not retain a single oversized document. Callers own returned references.
    if (size <= cacheBytes) {
      while (retainedBytes + size > cacheBytes && cache.size) {
        const oldest = cache.keys().next().value; retainedBytes -= cache.get(oldest).size; cache.delete(oldest);
      }
      const prior = cache.get(key); if (prior) retainedBytes -= prior.size;
      cache.set(key, { value, size }); retainedBytes += size;
    }
    return value;
  }
  async function history(stack) {
    const result = [];
    for (const entry of stack) {
      active(); const deltas = [];
      for (const delta of entry.deltas) deltas.push({ ...delta, before: await document(delta.before), after: await document(delta.after) });
      result.push({ ...entry, deltas });
    }
    return result;
  }
  return Object.freeze({
    projectId: bundle.projectId, generation: bundle.generation, checkpoint,
    listDocuments() { active(); return Object.keys(checkpoint.documents); },
    historyCounts() {active();return {undo:count('undo'),redo:count('redo'),receipts:count('receipts')};},
    async readHistory(stack,{offset=0,limit=128}={}) {
      if(!['undo','redo'].includes(stack))throw fail('AUTHORING_PACKAGE','Unknown history stack.');
      return freeze(await history(await records(stack,offset,limit)));
    },
    async getReceipt(id) {
      active();
      for(let offset=0;offset<count('receipts');offset+=128)for(const [key,value] of await records('receipts',offset,128))if(key===id)return freeze(value);
      return null;
    },
    async getDocument(id) {
      active(); if (!Object.hasOwn(checkpoint.documents, id)) throw fail('AUTHORING_DOCUMENT_MISSING', `Missing document ${id}.`);
      const value = await document(checkpoint.documents[id]);
      if (!value || value.id !== id) throw fail('AUTHORING_STORAGE_CORRUPT', 'Document identity differs from checkpoint.');
      const expected = checkpoint.documents[id].summary;
      if (expected) {
        const actual = {id:value.id,kind:value.kind,schemaVersion:value.schemaVersion,revision:value.revision,hash:value.hash,dependencies:value.dependencies};
        if(digest(jsonBytes(actual))!==digest(jsonBytes(expected)))throw fail('AUTHORING_STORAGE_CORRUPT','Document differs from its indexed summary.');
      }
      return value;
    },
    async planRead(ids) {
      active();if(!Array.isArray(ids))throw fail('AUTHORING_PACKAGE','Expected document IDs.');
      const summaries = new Map(), order = [], visited = new Set(), visiting = new Set();
      const summary = async id => {
        if(summaries.has(id))return summaries.get(id);
        if(!Object.hasOwn(checkpoint.documents,id))throw fail('AUTHORING_DOCUMENT_MISSING',`Missing document ${id}.`);
        let value=checkpoint.documents[id].summary;
        if(!value) {const doc=await this.getDocument(id);value={id:doc.id,kind:doc.kind,schemaVersion:doc.schemaVersion,revision:doc.revision,hash:doc.hash,dependencies:doc.dependencies};}
        if(value.id!==id||typeof value.kind!=='string'||!Array.isArray(value.dependencies)||!Number.isSafeInteger(value.revision)||value.revision<1)
          throw fail('AUTHORING_STORAGE_CORRUPT','Malformed document summary.');
        summaries.set(id,value);return value;
      };
      // Iterative traversal also supports deeply nested dependency graphs.
      const stack=ids.map(id=>({id,exit:false})).reverse();
      while(stack.length) {
        active();const step=stack.pop();
        if(step.exit){visiting.delete(step.id);visited.add(step.id);order.push(step.id);continue;}
        if(visited.has(step.id))continue;
        if(visiting.has(step.id))throw fail('AUTHORING_DEPENDENCY_CYCLE',`Document dependency cycle at ${step.id}.`);
        const value=await summary(step.id);visiting.add(step.id);stack.push({id:step.id,exit:true});
        for(const ref of [...value.dependencies].reverse()) {
          if(typeof ref?.id!=='string'||typeof ref.kind!=='string'||(ref.revision!=='latest'&&(!Number.isSafeInteger(ref.revision)||ref.revision<1)))throw fail('AUTHORING_STORAGE_CORRUPT','Malformed indexed dependency.');
          const target=await summary(ref.id);
          if(target.kind!==ref.kind||(ref.revision!=='latest'&&target.revision!==ref.revision))throw fail('AUTHORING_STALE_REFERENCE','Indexed dependency kind or revision differs.');
          stack.push({id:ref.id,exit:false});
        }
      }
      return freeze({ids:order,documents:order.map(id=>summaries.get(id)),source:'package-index',documentsVerified:false});
    },
    async readDocuments(ids) {
      const plan=await this.planRead(ids),documents=Object.create(null);
      for(const id of plan.ids)documents[id]=await this.getDocument(id);
      return freeze({...documents});
    },
    async materialize() {
      const documents = Object.create(null);
      for (const id of this.listDocuments()) documents[id] = await this.getDocument(id);
      const undo = await history(await records('undo',0,count('undo'))), redo = await history(await records('redo',0,count('redo')));
      const receipts=Object.fromEntries(await records('receipts',0,count('receipts')));
      active(); return { ...checkpoint, documents: { ...documents }, receipts, undo, redo };
    },
    diagnostics: () => ({ objectsRead, bytesRead, retainedBytes, cachedDocuments: cache.size, cacheBytes, closed }),
    close() { if(closed)return; closed = true; cache.clear(); retainedBytes = 0; bundle.close?.(); },
  });
}
