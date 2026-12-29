import { jsonChunks } from './json-chunks.js';
import { openProjectPackage } from './package-reader.js';
import { createProviderRegistry } from '../contracts/provider-registry.js';
import { createMemoryAuthoringStorageProvider } from './providers/memory/index.js';
import { createFilesystemAuthoringStorageProvider } from './providers/filesystem/index.js';
import { createIndexedDBAuthoringStorageProvider } from './providers/indexeddb/index.js';
import { encodeProjectPackage, decodeProjectPackage, streamProjectPackage } from './project-package.js';
import { requireFields, requireText, requireInteger } from '../contracts/value.js';
import { abort, record, fail } from '../contracts/io.js';
export const installPackage=()=>({encode:encodeProjectPackage,decode:decodeProjectPackage,stream:streamProjectPackage,open:openProjectPackage,serialize:(value,{chunkBytes=1024*1024}={})=>jsonChunks(value,chunkBytes)});
export const installStorageRegistry=ctx=>createProviderRegistry(ctx.kitId,[createMemoryAuthoringStorageProvider(),createFilesystemAuthoringStorageProvider(),createIndexedDBAuthoringStorageProvider()],['read','write'],ctx);
function target(value){requireFields(value,['storage','path','providerId'],'storage target');requireText(value.storage,'storage');requireText(value.path,'path');return record(value);}
export function installSave({project,engine}){return {async save(input){
  requireFields(input,['requestId','target','expectedGeneration','signal','packageVersion','documentChunkBytes'],'save request');requireText(input.requestId,'requestId');requireInteger(input.expectedGeneration??0,'generation');
  const destination=target(input.target),source=project.context();abort(input.signal);
  const provider=engine.n.authoringStorageRegistry.get(destination.storage,destination.providerId);
  const streaming=typeof provider.writeStream==='function';
  if(input.packageVersion!==undefined&&![1,2].includes(input.packageVersion))throw fail('AUTHORING_PACKAGE','Unknown package version.');
  if(input.packageVersion===2&&!streaming)throw fail('AUTHORING_STORAGE_UNAVAILABLE','Chunked packages require a streaming storage provider.');
  const bundle=streaming
    ? engine.n.authoringProjectPackage.stream(project.getPortableSnapshotStream(),{packageVersion:input.packageVersion,documentChunkBytes:input.documentChunkBytes})
    : engine.n.authoringProjectPackage.encode(project.getSnapshot({immutable:true}));
  // Persistence writes are generation-guarded. A save is a snapshot, not a document mutation.
  const result=await (streaming?provider.writeStream:provider.write).call(provider,destination,bundle,{expectedGeneration:input.expectedGeneration??0,signal:input.signal});
  return record({schema:'nexusengine.authoring-save-receipt/1',requestId:input.requestId,source,target:destination,generation:result.generation,checkpoint:bundle.root.hash,current:JSON.stringify(project.context())===JSON.stringify(source)});
}};}
export function installLoad({project,engine}){return {async load(input){
  requireFields(input,['source','signal','onProgress','cacheBytes'],'load request');const source=target(input.source),before=project.context();abort(input.signal);
  const provider=engine.n.authoringStorageRegistry.get(source.storage,source.providerId);
  const bundle=await (provider.open??provider.read).call(provider,source,{signal:input.signal});abort(input.signal);
  const reader=await engine.n.authoringProjectPackage.open(bundle,{signal:input.signal,cacheBytes:input.cacheBytes,onProgress:input.onProgress});
  let snapshot;
  try { snapshot=await reader.materialize(); } finally { reader.close(); }
  abort(input.signal); // loadSnapshot validates atomically after the source guard.
  if(JSON.stringify(before)!==JSON.stringify(project.context()))throw fail('AUTHORING_STALE_SOURCE','Project changed while a saved project was loading.');
  const context=project.loadSnapshot(snapshot);
  return record({schema:'nexusengine.authoring-load-receipt/1',source,generation:bundle.generation,context,checkpoint:bundle.root.hash});
}};}
export const installPersistence=({engine})=>({
  providers:()=>engine.n.authoringStorageRegistry.list(),
  registerProvider:p=>engine.n.authoringStorageRegistry.register(p),
  save:input=>engine.n.authoringSave.save(input),load:input=>engine.n.authoringLoad.load(input)
});
