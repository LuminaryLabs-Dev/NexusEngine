import { jsonChunks } from './json-chunks.js';
import { jsonBytes, digest, text, unhex, hex, fail, record, asBytes } from '../contracts/io.js';
import { freeze } from '../contracts/value.js';
/** All current and historical documents reference content-addressed image tile blobs. */
export function encodeProjectPackage(snapshot) {
  const files=Object.create(null),seen=new WeakMap();
  const add=(prefix,bytes,extension='')=>{const hash=digest(bytes),path=`${prefix}/${hash.slice(7)}${extension}`;files[path]=bytes;return {hash,path};};
  function document(doc){
    if(doc===null)return null;if(seen.has(doc))return seen.get(doc);
    let content=doc.content;
    if(doc.kind==='image') content={...content,layers:content.layers.map(layer=>({...layer,tiles:Object.fromEntries(
      Object.entries(layer.tiles).map(([key,value])=>[key,add('blobs',unhex(value))])
    )}))};
    const ref=add('documents',jsonBytes({...doc,content}),'.json');seen.set(doc,ref);return ref;
  }
  const history=stack=>stack.map(entry=>({...entry,deltas:entry.deltas.map(d=>({...d,before:document(d.before),after:document(d.after)}))}));
  const checkpoint={...snapshot,documents:Object.fromEntries(Object.entries(snapshot.documents).map(([id,doc])=>[id,document(doc)])),undo:history(snapshot.undo),redo:history(snapshot.redo)};
  const root=add('checkpoints',jsonBytes(checkpoint),'.json');
  return {schema:'nexusengine.authoring-package/1',projectId:snapshot.projectId,root,files};
}
export function decodeProjectPackage(bundle, { maxDecodedBytes = Infinity } = {}) {
  if(maxDecodedBytes!==Infinity&&(!Number.isSafeInteger(maxDecodedBytes)||maxDecodedBytes<1))throw fail('AUTHORING_BYTE_BUDGET','Invalid decode byte budget.');
  if(!['nexusengine.authoring-package/1','nexusengine.authoring-package/2'].includes(bundle?.schema)||!bundle.files)throw fail('AUTHORING_PACKAGE','Invalid project package.');
  let budget=0;const cache=new Map(),contents=new Map();
  function read(ref){
    if(!ref||typeof ref.path!=='string'||!/^sha256:[0-9a-f]{64}$/.test(ref.hash))throw fail('AUTHORING_PACKAGE','Malformed object reference.');
    const bytes=bundle.files[ref.path];if(!bytes||digest(asBytes(bytes))!==ref.hash)throw fail('AUTHORING_STORAGE_CORRUPT',`Missing/corrupt ${ref.path}.`);
    if((budget+=bytes.length)>maxDecodedBytes)throw fail('AUTHORING_BYTE_BUDGET','Decoded package exceeds budget.');return bytes;
  }
  function document(ref){
    if(ref===null)return null;if(cache.has(ref.hash))return cache.get(ref.hash);
    let doc=JSON.parse(text(read(ref)));
    if(bundle.schema==='nexusengine.authoring-package/2'&&doc.schema==='nexusengine.authoring-document-chunks/1') {
      const decoder=new TextDecoder('utf-8',{fatal:true}),parts=[];let size=0;
      for(const chunk of doc.chunks){const bytes=read(chunk);size+=bytes.length;parts.push(decoder.decode(bytes,{stream:true}));}
      parts.push(decoder.decode());if(size!==doc.byteLength)throw fail('AUTHORING_STORAGE_CORRUPT','Chunked document length differs.');
      doc=JSON.parse(parts.join(''));
    }
    if(doc.kind==='image')doc.content.layers=doc.content.layers.map(layer=>({...layer,tiles:Object.fromEntries(Object.entries(layer.tiles).map(([k,r])=>[k,hex(read(r))]))}));
    // Different document revisions may contain identical geometry. Verify each
    // file above, then share only payloads with identical canonical bytes.
    freeze(doc.content);const contentKey=digest(jsonBytes(doc.content));
    if(contents.has(contentKey))doc.content=contents.get(contentKey);else contents.set(contentKey,doc.content);
    freeze(doc);cache.set(ref.hash,doc);return doc;
  }
  const checkpoint=JSON.parse(text(read(bundle.root)));
  if(checkpoint.projectId!==bundle.projectId)throw fail('AUTHORING_PACKAGE','Project identity differs.');
  function records(value,type) {
    if(bundle.schema!=='nexusengine.authoring-package/2'||value?.schema!=='nexusengine.authoring-record-pages/1')return value;
    if(value.type!==type||!Array.isArray(value.pages)||!Number.isSafeInteger(value.count)||value.count<0)throw fail('AUTHORING_STORAGE_CORRUPT','Malformed metadata index.');
    const items=[];
    for(const ref of value.pages){const page=JSON.parse(text(read(ref)));if(page.schema!=='nexusengine.authoring-record-page/1'||page.type!==type||!Array.isArray(page.items)||page.items.length!==ref.count)throw fail('AUTHORING_STORAGE_CORRUPT','Malformed metadata page.');items.push(...page.items);}
    if(items.length!==value.count)throw fail('AUTHORING_STORAGE_CORRUPT','Metadata count differs.');
    return type==='receipts'?Object.fromEntries(items):items;
  }
  const history=(stack,type)=>records(stack,type).map(entry=>({...entry,deltas:entry.deltas.map(d=>({...d,before:document(d.before),after:document(d.after)}))}));
  return {...checkpoint,documents:Object.fromEntries(Object.entries(checkpoint.documents).map(([id,ref])=>[id,document(ref)])),receipts:records(checkpoint.receipts,'receipts'),undo:history(checkpoint.undo,'undo'),redo:history(checkpoint.redo,'redo')};
}
export function packageManifest(bundle,generation){return record({schema:bundle.schema,projectId:bundle.projectId,root:bundle.root,generation,files:Object.fromEntries(Object.entries(bundle.files).map(([p,b])=>[p,digest(b)]))});}

/** Pull-based v1/v2 encoder. V2 splits documents into content-addressed chunks. Retains references, never the encoded project or full history.
 * The writer hashes the final checkpoint chunks and assigns bundle.root before commit.
 */
export function streamProjectPackage(source, { packageVersion = 1, documentChunkBytes = 1024 * 1024 } = {}) {
  if (![1,2].includes(packageVersion)) throw fail('AUTHORING_PACKAGE','Unknown project package version.');
  if(!Number.isSafeInteger(documentChunkBytes)||documentChunkBytes<1||documentChunkBytes>16*1024*1024)throw fail('AUTHORING_PACKAGE','Invalid document chunk size.');
  const references = new Map();
  const key = doc => JSON.stringify([doc.id, doc.kind, doc.revision, doc.hash]);
  const ref = doc => doc === null ? null : references.get(key(doc));
  const bundle = {schema:`nexusengine.authoring-package/${packageVersion}`, projectId:source.projectId, root:null};
  function* document(doc) {
    if (doc === null || references.has(key(doc))) return;
    let content = doc.content;
    if (doc.kind === 'image') {
      const layers = [];
      for (const layer of content.layers) {
        const tiles = {};
        for (const [name, value] of Object.entries(layer.tiles)) {
          const bytes = unhex(value), hash = digest(bytes), path = `blobs/${hash.slice(7)}`;
          yield {path, bytes}; tiles[name] = {path, hash};
        }
        layers.push({...layer, tiles});
      }
      content = {...content, layers};
    }
    let bytes;
    if(packageVersion===2) {
      const chunks=[];let byteLength=0;
      for(const bytes of jsonChunks({...doc,content},documentChunkBytes)) {
        const hash=digest(bytes),path=`chunks/${hash.slice(7)}`;
        chunks.push({path,hash});byteLength+=bytes.length;yield {path,bytes};
      }
      bytes=jsonBytes({schema:'nexusengine.authoring-document-chunks/1',id:doc.id,byteLength,chunks});
    } else bytes=jsonBytes({...doc,content});
    const hash = digest(bytes), path = `documents/${hash.slice(7)}.json`;
    references.set(key(doc), {path, hash, ...(packageVersion === 2 ? {summary: {
      id: doc.id, kind: doc.kind, schemaVersion: doc.schemaVersion,
      revision: doc.revision, hash: doc.hash, dependencies: doc.dependencies,
    }} : {})});
    yield {path, bytes};
  }
  const historyEntry = entry => ({...entry, deltas:entry.deltas.map(delta => ({...delta, before:ref(delta.before), after:ref(delta.after)}))});
  const paged = {};
  function* metadata(type, entries) {
    const pages=[];let items=[],count=0,size=0;
    function emit(){
      const bytes=jsonBytes({schema:'nexusengine.authoring-record-page/1',type,items});
      const hash=digest(bytes),path=`metadata/${hash.slice(7)}.json`;
      pages.push({path,hash,count:items.length});items=[];size=0;return{path,bytes};
    }
    for(const entry of entries) {
      const value=type==='receipts'?entry:historyEntry(entry),length=jsonBytes(value).length;
      if(items.length&&(items.length>=128||size+length>1024*1024))yield emit();
      items.push(value);size+=length;count++;
    }
    if(items.length)yield emit();
    paged[type]={schema:'nexusengine.authoring-record-pages/1',type,count,pages};
  }
  function* object(entries) {
    yield '{'; let comma = '';
    for (const [name, value] of entries) { yield comma; yield JSON.stringify(name); yield ':'; yield jsonBytes(value); comma = ','; }
    yield '}';
  }
  function* history(entries) {
    yield '['; let comma = '';
    for (const entry of entries) { yield comma; yield jsonBytes(historyEntry(entry)); comma = ','; }
    yield ']';
  }
  function* checkpoint() {
    yield '{'; let comma = '';
    for (const name of ['clock','documents','epoch','projectId','receipts','redo','schema','undo']) {
      yield comma; yield JSON.stringify(name); yield ':';
      if (name === 'documents') yield* object((function*(){for(const [id,doc] of source.documents()) yield [id,ref(doc)];})());
      else if (name === 'receipts') {if(packageVersion===2)yield jsonBytes(paged[name]);else yield* object(source.receipts());}
      else if (name === 'redo' || name === 'undo') {if(packageVersion===2)yield jsonBytes(paged[name]);else yield* history(source[name]());}
      else yield jsonBytes(source[name]);
      comma = ',';
    }
    yield '}';
  }
  bundle.entries = function* () {
    for (const [,doc] of source.documents()) yield* document(doc);
    for (const stack of ['undo','redo']) for (const entry of source[stack]())
      for (const delta of entry.deltas) { yield* document(delta.before); yield* document(delta.after); }
    if(packageVersion===2)for(const type of ['receipts','undo','redo'])yield* metadata(type,source[type]());
    yield {checkpoint:true, chunks:checkpoint()};
  };
  return bundle;
}
