import {test} from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,readFile,writeFile,readdir,rm,symlink} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {execFileSync} from 'node:child_process';
import {building,newEngine,operations} from '../fixtures/authoring-assets.mjs';
import {authoringDomainManifest} from 'nexusengine/domains/authoring';
import {canonical,freeze} from '../../src/core-domains/authoring/contracts/value.js';
import {digest,record,jsonBytes} from '../../src/core-domains/authoring/contracts/io.js';
import {encodeUSDZ,decodeUSDZ} from '../../src/core-domains/authoring/publishing/export/codecs/zip.js';
import {encodePNG,decodePNG} from '../../src/core-domains/authoring/publishing/export/codecs/png.js';
const copy=x=>structuredClone(x);
const makeFile=()=>mkdtemp(join(tmpdir(),'authoring-proof-'));
test('all public kits retain declared owners and duplicate installs do not alter source',async()=>{
 const e=building(),p=e.n.authoringProject,snapshot=p.getSnapshot();assert.equal(authoringDomainManifest.publicKits.length,46);
 for(const m of authoringDomainManifest.publicKits){const module=await import('nexusengine/'+m.source.publicSubpath.slice(2)),kit=module[m.source.exportName]();e.installKit(kit);assert.ok(e.n.ownersOf(m.domainPath).includes(m.id));assert.equal(e.n.api(m.apiName).ownerKitId,m.id);}
 assert.deepEqual(p.getSnapshot(),snapshot);
});
test('registry reset/load restores portable selections, never executable functions',()=>{
 const e=newEngine(),r=e.n.authoringImportRegistry,original=r.getSnapshot(),provider={id:'proof-import/1',version:'1',format:'proof',profile:'proof/1',capabilities:{},decode:async()=>({})};
 r.register(provider);assert.equal(r.list().length,5);assert.equal(JSON.stringify(r.getSnapshot()).includes('decode'),false);assert.throws(()=>r.register({...provider,version:'2'}));
 r.reset();assert.equal(r.list().length,4);r.loadSnapshot(original);assert.deepEqual(r.getSnapshot(),original);assert.throws(()=>r.loadSnapshot({...original,kitId:'wrong'}));
});
test('cancelled, stale and altered packets leave no export success receipt',async()=>{
 const e=building(),p=e.n.authoringProject,packet=e.n.authoringPublishing.prepare({assemblyId:'scene'}),before=e.n.authoringExportReceipt.getSnapshot();
 const aborter=new AbortController();aborter.abort();await assert.rejects(e.n.authoringExport.export({requestId:'cancelled',packet,format:'glb',signal:aborter.signal}));assert.deepEqual(e.n.authoringExportReceipt.getSnapshot(),before);
 const altered=copy(packet);altered.meshes[0].positions[0]+=1;await assert.rejects(e.n.authoringExport.export({requestId:'altered',packet:altered}),{code:'AUTHORING_PACKET_HASH'});
 let changed=false;await assert.rejects(e.n.authoringExport.export({requestId:'stale',packet,onProgress:progress=>{if(progress.stage==='validate'&&!changed){changed=true;operations(e).edit('material.set',{id:'roof',content:{baseColor:[.9,.1,.1,1]}});}}}),{code:'AUTHORING_STALE_SOURCE'});
 assert.deepEqual(e.n.authoringExportReceipt.getSnapshot(),before);assert.equal(p.getDocument('roof').content.baseColor[0],.9);
});
test('filesystem failure does not record a success receipt; publication retry returns stable identity',async()=>{
 const e=building(),dir=await makeFile();try{
 const file=join(dir,'not-directory');await writeFile(file,'sentinel');await assert.rejects(e.n.authoringExport.export({requestId:'failed',assemblyId:'scene',target:{storage:'filesystem',path:file}}));assert.equal(e.n.authoringExportReceipt.get('failed'),null);
 const request={requestId:'published',format:'glb',assemblyId:'scene',target:{storage:'filesystem',path:join(dir,'exports')}};
 const a=await e.n.authoringExport.export(request),b=await e.n.authoringExport.export(request);assert.equal(a.directory,b.directory);assert.equal(digest(new Uint8Array(await readFile(a.artifact))),a.hash);assert.equal((await readdir(join(dir,'exports'))).filter(n=>n.startsWith('pending-')).length,0);
 const altered={...request,format:'fbx'};await assert.rejects(e.n.authoringExport.export(altered),{code:'AUTHORING_REQUEST_CONFLICT'});
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('filesystem package reloads in a fresh process with source, image tiles and history',async()=>{
 const e=building(undefined,{animated:true}),dir=await makeFile();try{
 const saved=await e.n.authoringPersistence.save({requestId:'disk',target:{storage:'filesystem',path:dir},expectedGeneration:0});assert.equal(saved.generation,1);
 const code=`import{createEngine}from'nexusengine';import{createAuthoringDomain}from'nexusengine/domains/authoring';const e=createEngine({kits:createAuthoringDomain()});await e.n.authoringPersistence.load({source:{storage:'filesystem',path:process.argv[1]}});console.log(JSON.stringify({documents:e.n.authoringProject.getSnapshot().documents,undo:e.n.authoringProject.getSnapshot().undo.length,errors:e.n.authoringValidation.project().errors}));`;
 const result=JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',code,dir],{cwd:process.cwd(),encoding:'utf8'}));for(const d of e.n.authoringProject.listDocuments())assert.deepEqual(result.documents[d.id].content,e.n.authoringProject.getDocument(d.id).content);assert.equal(result.errors,0);assert.equal(result.undo,e.n.authoringProject.getSnapshot().undo.length);
 await assert.rejects(e.n.authoringPersistence.save({requestId:'bad-gen',target:{storage:'filesystem',path:dir},expectedGeneration:0}),{code:'AUTHORING_STORAGE_CONFLICT'});
 const m=JSON.parse(await readFile(join(dir,'authoring-project.json'),'utf8')),victim=Object.keys(m.files).find(k=>k.startsWith('documents/'));await writeFile(join(dir,victim),'corrupt');const fresh=newEngine(),before=fresh.n.authoringProject.getSnapshot();await assert.rejects(fresh.n.authoringPersistence.load({source:{storage:'filesystem',path:dir}}),{code:'AUTHORING_STORAGE_CORRUPT'});assert.deepEqual(fresh.n.authoringProject.getSnapshot(),before);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('filesystem rejects manifest symlinks and cancelled saves preserve prior manifest',async()=>{
 const e=building(),dir=await makeFile();try{const target={storage:'filesystem',path:dir};await e.n.authoringPersistence.save({requestId:'one',target,expectedGeneration:0});const old=await readFile(join(dir,'authoring-project.json'));const controller=new AbortController();controller.abort();await assert.rejects(e.n.authoringPersistence.save({requestId:'cancel',target,expectedGeneration:1,signal:controller.signal}));assert.deepEqual(await readFile(join(dir,'authoring-project.json')),old);
 await rm(join(dir,'authoring-project.json'));await writeFile(join(dir,'manifest-copy'),old);await symlink(join(dir,'manifest-copy'),join(dir,'authoring-project.json'));await assert.rejects(e.n.authoringPersistence.load({source:target}),{code:'AUTHORING_UNSAFE_PATH'});
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('import collision and source mutation after preview reject before any document changes',async()=>{
 const bytes=new TextEncoder().encode('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n'),e=newEngine(),request={requestId:'import',format:'obj',prefix:'object',bytes};
 const first=await e.n.authoringImport.import(request),before=e.n.authoringProject.getSnapshot();assert.deepEqual(await e.n.authoringImport.import(request),first);assert.deepEqual(e.n.authoringProject.getSnapshot(),before);
 await assert.rejects(e.n.authoringImport.import({...request,requestId:'collision'}));assert.deepEqual(e.n.authoringProject.getSnapshot(),before);
 const plan=await e.n.authoringImport.plan({...request,requestId:'planned',prefix:'second'});e.n.authoringCreate.create({requestId:'new',kind:'material',id:'new',content:{}});const changed=e.n.authoringProject.getSnapshot();assert.throws(()=>e.n.authoringImport.commit(plan),{code:'AUTHORING_STALE_SOURCE'});assert.deepEqual(e.n.authoringProject.getSnapshot(),changed);
});
test('PNG and USDZ bytes are deterministic, CRC checked, truncated input rejected',async()=>{
 const pixels={width:2,height:1,data:new Uint8Array([22,45,99,255,0,1,2,3])},png=encodePNG(pixels);assert.deepEqual((await decodePNG(png)).data,pixels.data);const zip=encodeUSDZ({'scene.usda':new TextEncoder().encode('#usda 1.0\n'),'Textures/a.png':png});assert.deepEqual(zip,encodeUSDZ({'scene.usda':new TextEncoder().encode('#usda 1.0\n'),'Textures/a.png':png}));assert.equal(Object.keys((await decodeUSDZ(zip)).entries).length,2);
 await assert.rejects(decodeUSDZ(zip.subarray(0,zip.length-10)));const bad=png.slice();bad[45]^=1;await assert.rejects(decodePNG(bad));
});

test('I/O records share only validated immutable content without changing canonical bytes',()=>{
 const original={vertices:[{id:'v',position:[1,2,3]}]};const frozen=freeze(canonical(original));const input={request:{content:frozen},documents:[{content:frozen}]};const result=record(input);assert.equal(result.request.content,frozen);assert.equal(result.documents[0].content,frozen);assert.deepEqual(jsonBytes(result),new TextEncoder().encode(JSON.stringify(canonical(input))));assert.throws(()=>{result.request.content.vertices[0].position[0]=99;});
 const mutable={position:[1,2,3]};const copy=record({mutable});mutable.position[0]=99;assert.equal(copy.mutable.position[0],1);
 const unsafe=Object.freeze({get value(){throw Error('must not evaluate accessor');}});assert.throws(()=>record(unsafe),/Accessors/);
});

import {createProductionStorage} from '../../kits/agent/production/storage.mjs';
test('history storage reuses only deeply immutable live content and still checks disk hashes',async()=>{
 const dir=await makeFile();try{const storage=createProductionStorage(dir),content=record({vertices:[{id:'v',position:[1,2,3]}]}),doc=record({id:'mesh',kind:'mesh',hash:'sha256:fixture',content,dependencies:[]});const key=storage.put(doc);assert.equal(storage.get(key).content,content);const graphKey=storage.put({current:doc,history:[doc]});const reopened=createProductionStorage(dir),graph=reopened.get(graphKey);assert.equal(graph.current.content,graph.history[0].content);assert.ok(Object.isFrozen(graph.current.content.vertices[0].position));assert.equal(reopened.get(graphKey).current.content,graph.current.content);
 assert.equal(storage.put(doc),key);assert.equal(reopened.put(graph.current),key);
 const shallow=Object.freeze({id:'shallow',kind:'mesh',hash:'sha256:fixture',content:Object.freeze({position:[1,2,3]}),dependencies:[]}),shallowKey=storage.put(shallow);shallow.content.position[0]=9;const changedKey=storage.put(shallow);assert.notEqual(changedKey,shallowKey);assert.equal(storage.get(changedKey).content.position[0],9);
 const mutable={id:'other',kind:'mesh',hash:'sha256:fixture',content:{position:[1,2,3]},dependencies:[]},other=storage.put(mutable);mutable.content.position[0]=99;assert.equal(storage.get(other).content.position[0],1);
 const ref=JSON.parse(await readFile(join(dir,'objects',key+'.json'),'utf8')).$nexusDocument,meta=JSON.parse(await readFile(join(dir,'objects',ref+'.json'),'utf8')),file=join(dir,'objects',meta.content.$nexusContent+'.json');await writeFile(file,'{}');assert.throws(()=>storage.get(key),/integrity mismatch/);assert.throws(()=>storage.put(doc),/integrity mismatch/);assert.throws(()=>reopened.put(graph.current),/integrity mismatch/);
 }finally{await rm(dir,{recursive:true,force:true});}
});

import {createFilesystemAuthoringStorageProvider} from '../../src/core-domains/authoring/persistence/providers/filesystem/index.js';
test('filesystem streaming rejects unreadable oversized objects before publishing a manifest',async()=>{
 const directory=await makeFile();try{const provider=createFilesystemAuthoringStorageProvider(),chunk=new Uint8Array(1024*1024);const bundle={schema:'nexusengine.authoring-package/1',projectId:'budget',entries:function*(){yield {path:'documents/oversized.json',chunks:(function*(){for(let i=0;i<257;i++)yield chunk;})()};}};await assert.rejects(()=>provider.write({path:directory},bundle),e=>e.code==='AUTHORING_BYTE_BUDGET');assert.equal((await readdir(directory)).includes('authoring-project.json'),false);assert.equal((await readdir(directory)).some(p=>p.startsWith('.authoring-')),false);}
 finally{await rm(directory,{recursive:true,force:true});}
});
test('indexed package opening reads only checkpoint and requested documents with bounded retention',async()=>{
 const e=building(),snapshot=e.n.authoringProject.getSnapshot(),bundle=e.n.authoringProjectPackage.encode(snapshot),reads=[];
 const indexed={schema:bundle.schema,projectId:bundle.projectId,root:bundle.root,manifest:{files:Object.fromEntries(Object.entries(bundle.files).map(([p,b])=>[p,digest(b)]))},async readObject(path){reads.push(path);return bundle.files[path];}};
 const reader=await e.n.authoringProjectPackage.open(indexed,{cacheBytes:0});
 assert.deepEqual(reads,[bundle.root.path]);assert.deepEqual(reader.listDocuments(),Object.keys(snapshot.documents));
 const id=reader.listDocuments().find(id=>snapshot.documents[id].kind!=='image');
 assert.deepEqual(await reader.getDocument(id),snapshot.documents[id]);assert.equal(reads.length,2);assert.equal(reader.diagnostics().retainedBytes,0);
 assert.deepEqual(await reader.materialize(),snapshot);reader.close();assert.equal(reader.diagnostics().closed,true);await assert.rejects(reader.getDocument(id),{code:'AUTHORING_PACKAGE_CLOSED'});
});
test('indexed reader defers unrelated corrupt data but atomic load rejects it without replacing source',async()=>{
 const e=building(),dir=await makeFile();try{
  const target={storage:'filesystem',path:dir};await e.n.authoringPersistence.save({requestId:'indexed',target});
  const provider=e.n.authoringStorageRegistry.get('filesystem'),bundle=await provider.open(target),reader=await e.n.authoringProjectPackage.open(bundle);
  assert.equal(reader.diagnostics().objectsRead,1);
  const id=reader.listDocuments()[0],ref=reader.checkpoint.documents[id];await writeFile(join(dir,ref.path),'corrupt');
  await assert.rejects(reader.getDocument(id),{code:'AUTHORING_STORAGE_CORRUPT'});reader.close();
  const fresh=newEngine(),before=fresh.n.authoringProject.getSnapshot();await assert.rejects(fresh.n.authoringPersistence.load({source:target}),{code:'AUTHORING_STORAGE_CORRUPT'});assert.deepEqual(fresh.n.authoringProject.getSnapshot(),before);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('indexed loads honor cancellation and source changes during object reads',async()=>{
 const e=building(),dir=await makeFile();try{
  const source={storage:'filesystem',path:dir};await e.n.authoringPersistence.save({requestId:'source',target:source});
  const fresh=newEngine(),before=fresh.n.authoringProject.getSnapshot(),controller=new AbortController();
  await assert.rejects(fresh.n.authoringPersistence.load({source,signal:controller.signal,onProgress:()=>controller.abort()}),{code:'AUTHORING_CANCELLED'});assert.deepEqual(fresh.n.authoringProject.getSnapshot(),before);
  let changed=false;await assert.rejects(fresh.n.authoringPersistence.load({source,onProgress:()=>{if(!changed){changed=true;fresh.n.authoringCreate.create({requestId:'during-load',kind:'material',id:'keep',content:{}});}}}),{code:'AUTHORING_STALE_SOURCE'});assert.equal(fresh.n.authoringProject.getDocument('keep').kind,'material');
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('indexed reader checks manifest membership and document identities',async()=>{
 const e=building(),bundle=e.n.authoringProjectPackage.encode(e.n.authoringProject.getSnapshot());
 await assert.rejects(e.n.authoringProjectPackage.open({...bundle,manifest:{files:{}}}),{code:'AUTHORING_STORAGE_CORRUPT'});
 const reader=await e.n.authoringProjectPackage.open(bundle,{cacheBytes:1024});await assert.rejects(reader.getDocument('does-not-exist'),{code:'AUTHORING_DOCUMENT_MISSING'});reader.close();
 const controller=new AbortController();controller.abort();await assert.rejects(e.n.authoringProjectPackage.open(bundle,{signal:controller.signal}),{code:'AUTHORING_CANCELLED'});
 await assert.rejects(e.n.authoringProjectPackage.open(bundle,{cacheBytes:Infinity}));
});
test('compact history summary preserves creation guard without copying snapshot documents',()=>{
 const e=building(),p=e.n.authoringProject,before=p.getSnapshot(),summary=p.historySummary();
 assert.equal(summary.undo,before.undo.length);assert.equal(summary.redo,before.redo.length);
 assert.deepEqual(summary.latestUndoDocuments,before.undo.at(-1).deltas.map(d=>({id:d.id,created:d.before===null})));
 assert.deepEqual(p.getSnapshot(),before);assert.ok(JSON.stringify(summary).length<JSON.stringify(before).length);
});
test('v2 chunked filesystem packages preserve documents, image tiles and history',async()=>{
 const e=building(undefined,{animated:true}),dir=await makeFile();try{
  const target={storage:'filesystem',path:dir},original=e.n.authoringProject.getSnapshot();
  await e.n.authoringPersistence.save({requestId:'chunks',target,packageVersion:2,documentChunkBytes:128});
  const provider=e.n.authoringStorageRegistry.get('filesystem'),bundle=await provider.open(target);
  assert.equal(bundle.schema,'nexusengine.authoring-package/2');assert.ok(Object.keys(bundle.manifest.files).some(p=>p.startsWith('chunks/')));
  const reader=await e.n.authoringProjectPackage.open(bundle,{cacheBytes:0});assert.equal(reader.diagnostics().objectsRead,1);assert.deepEqual(await reader.materialize(),original);reader.close();
  const loaded=newEngine();await loaded.n.authoringPersistence.load({source:target});for(const d of loaded.n.authoringProject.listDocuments())assert.deepEqual(loaded.n.authoringProject.getDocument(d.id).content,original.documents[d.id].content);
  const materialized=await provider.read(target);assert.deepEqual(e.n.authoringProjectPackage.decode(structuredClone(materialized)),original);
  assert.throws(()=>e.n.authoringProjectPackage.decode(materialized,{maxDecodedBytes:1}),{code:'AUTHORING_BYTE_BUDGET'});
  const manifest=await readFile(join(dir,'authoring-project.json'));await e.n.authoringPersistence.save({requestId:'chunks-next',target,expectedGeneration:1,packageVersion:2,documentChunkBytes:128});assert.notDeepEqual(await readFile(join(dir,'authoring-project.json')),manifest);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('v2 corrupt chunks reject load without replacing active project',async()=>{
 const e=building(),dir=await makeFile();try{
  const target={storage:'filesystem',path:dir};await e.n.authoringPersistence.save({requestId:'chunks-corrupt',target,packageVersion:2,documentChunkBytes:128});
  const m=JSON.parse(await readFile(join(dir,'authoring-project.json'),'utf8')),chunk=Object.keys(m.files).find(p=>p.startsWith('chunks/'));await writeFile(join(dir,chunk),'damaged');
  const next=newEngine(),before=next.n.authoringProject.getSnapshot();await assert.rejects(next.n.authoringPersistence.load({source:target}),{code:'AUTHORING_STORAGE_CORRUPT'});assert.deepEqual(next.n.authoringProject.getSnapshot(),before);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('streaming JSON matches canonical encoding across Unicode and byte boundaries',async()=>{
 const {jsonChunks}=await import('../../src/core-domains/authoring/persistence/json-chunks.js');
 const {jsonBytes,concat}=await import('../../src/core-domains/authoring/contracts/io.js');
 const value={nested:[null,true,false,-0,7.5,'quoted " slash \\ newline\n'],source:('a'.repeat(8191)+'🙂héllo').repeat(3)};
 for(const size of [1,7,128,1024])assert.deepEqual(concat([...jsonChunks(value,size)]),jsonBytes(value));
 assert.throws(()=>[...jsonChunks(value,0)]);assert.throws(()=>[...jsonChunks({bad:NaN},128)]);
});
test('default project retains more than 128 undo records without silently truncating history',()=>{
 const e=newEngine(),p=e.n.authoringProject;
 for(let i=0;i<140;i++)e.n.authoringCreate.create({requestId:`retained-${i}`,kind:'material',id:`retained-${i}`,content:{}});
 assert.equal(p.historySummary().undo,140);const snapshot=p.getSnapshot();assert.equal(Object.keys(snapshot.receipts).length,140);
 const fresh=newEngine();fresh.n.authoringProject.loadSnapshot(snapshot);assert.equal(fresh.n.authoringProject.historySummary().undo,140);
});

test('short JSON chunks do not retain full transfer-sized backing buffers',async()=>{
 const {jsonChunks}=await import('../../src/core-domains/authoring/persistence/json-chunks.js');
 const chunks=[...jsonChunks({small:true},1024*1024)];assert.equal(chunks.length,1);
 assert.equal(chunks[0].buffer.byteLength,chunks[0].byteLength);assert.ok(chunks[0].byteLength<64);
});
test('v2 dependency plans use verified index without eagerly decoding unrelated documents',async()=>{
 const e=building(),dir=await makeFile();try {
  const target={storage:'filesystem',path:dir};await e.n.authoringPersistence.save({requestId:'index-plan',target,packageVersion:2});
  const bundle=await e.n.authoringStorageRegistry.get('filesystem').open(target),reader=await e.n.authoringProjectPackage.open(bundle,{cacheBytes:0});
  const id=e.n.authoringProject.listDocuments().find(d=>!e.n.authoringProject.getDocument(d.id).dependencies.length).id;
  const plan=await reader.planRead([id]);assert.deepEqual(plan.ids,[id]);assert.equal(reader.diagnostics().objectsRead,1);assert.equal(plan.documentsVerified,false);
  const documents=await reader.readDocuments([id]);assert.deepEqual(Object.keys(documents),[id]);assert.deepEqual(documents[id],e.n.authoringProject.getDocument(id));
  await assert.rejects(reader.planRead(['absent']),{code:'AUTHORING_DOCUMENT_MISSING'});reader.close();
 }finally {await rm(dir,{recursive:true,force:true});}
});
test('portable scene stream captures original state before iteration',async()=>{
 const {SceneProject}=await import('../../kits/simulation/configured-scene-runtime-kit/project.js');
 const scene=new SceneProject();scene.create('Original 🙂');const expected=scene.snapshot(),chunks=scene.portableChunks({chunkBytes:31});
 scene.updateMeta(m=>m.title='Edited after capture');const pieces=[...chunks];
 assert.ok(pieces.every(p=>p.length<=31));assert.deepEqual(JSON.parse(Buffer.concat(pieces).toString('utf8')),expected);
});
test('durable archives retain unbounded history and retries with bounded hot payloads',async()=>{
 const {createEngine}=await import('nexusengine');const {createAuthoringDomain}=await import('nexusengine/domains/authoring');
 const {createProductionStorage}=await import('../../kits/agent/production/storage.mjs');
 const dir=await makeFile();try {
  const storage=createProductionStorage(join(dir,'archive'),{maxCacheBytes:0,maxCacheEntries:0});
  const e=createEngine({kits:createAuthoringDomain({project:{maxHistory:null,maxReceipts:null,maxHistoryBytes:512,maxReceiptBytes:512,historyArchive:storage.historyArchive,receiptArchive:storage.historyArchive}})}),p=e.n.authoringProject;
  let first;
  for(let i=0;i<150;i++){const receipt=e.n.authoringCreate.create({requestId:`durable-${i}`,kind:'material',id:`durable-${i}`,content:{}});if(!i)first=receipt;}
  const d=p.historyDiagnostics();assert.equal(d.entries,150);assert.ok(d.archived>128);assert.ok(d.hotBytes<=512);
  assert.deepEqual(e.n.authoringCreate.create({requestId:'durable-0',kind:'material',id:'durable-0',content:{}}),first);
  p.undo({requestId:'durable-undo',epoch:p.context().epoch});assert.throws(()=>p.getDocument('durable-149'));
  p.redo({requestId:'durable-redo',epoch:p.context().epoch});assert.equal(p.getDocument('durable-149').kind,'material');
  const target={storage:'filesystem',path:join(dir,'package')};await e.n.authoringPersistence.save({requestId:'durable-save',target,packageVersion:2});
  const fresh=newEngine();await fresh.n.authoringPersistence.load({source:target});assert.equal(fresh.n.authoringProject.historySummary().undo,150);assert.equal(fresh.n.authoringProject.getDocument('durable-149').kind,'material');
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('package reader owns storage connection cleanup on close and failed opening',async()=>{
 const e=building(),bundle=e.n.authoringProjectPackage.encode(e.n.authoringProject.getSnapshot());let closed=0;
 const reader=await e.n.authoringProjectPackage.open({...bundle,close(){closed++;}});reader.close();reader.close();assert.equal(closed,1);
 await assert.rejects(e.n.authoringProjectPackage.open({...bundle,close(){closed++;}},{cacheBytes:-1}));assert.equal(closed,2);
});
test('asset folder library accepts more than 250 folders and still rejects cycles',async()=>{
 const {validateLibrary}=await import('../../kits/simulation/configured-scene-runtime-kit/asset-library.js');
 const library={folders:Array.from({length:1000},(_,i)=>({id:`folder-${i}`,name:`Folder ${i}`,parent:i?`folder-${i-1}`:'assets'})),locations:{}};
 validateLibrary(library);library.folders[0].parent='folder-999';assert.throws(()=>validateLibrary(library),/cyclic/);
});
test('snapshot canonicalization preserves shared versions without accepting cycles or wrong identities',async()=>{
 const {canonicalGraph}=await import('../../src/core-domains/authoring/contracts/value.js');
 const shared={value:1},value=canonicalGraph({a:shared,b:shared});assert.equal(value.a,value.b);assert.notEqual(value.a,shared);
 const cyclic={};cyclic.self=cyclic;assert.throws(()=>canonicalGraph(cyclic));
 const accessor={get value(){throw Error('getter must not run');}};assert.throws(()=>canonicalGraph(accessor),/Accessors/);
 const e=building(),snapshot=e.n.authoringProject.getSnapshot();snapshot.documents.zzAlias=snapshot.documents.roof;
 assert.throws(()=>newEngine().n.authoringProject.loadSnapshot(snapshot),{code:'AUTHORING_INVALID_SNAPSHOT'});
});
test('paged checkpoint metadata opens and windows history without loading all records',async()=>{
 const e=building();for(let i=0;i<140;i++)e.n.authoringCreate.create({requestId:'page-'+i,kind:'material',id:'page-'+i});
 const bundle=e.n.authoringProjectPackage.stream(e.n.authoringProject.getPortableSnapshotStream(),{packageVersion:2,documentChunkBytes:256});
 const files={};for(const entry of bundle.entries()){
  if(entry.checkpoint){const parts=[...entry.chunks].map(v=>typeof v==='string'?new TextEncoder().encode(v):v);const bytes=Buffer.concat(parts);bundle.root={path:'checkpoints/'+digest(bytes).slice(7)+'.json',hash:digest(bytes)};files[bundle.root.path]=bytes;}
  else files[entry.path]=entry.bytes;
 }
 const portable={schema:bundle.schema,projectId:bundle.projectId,root:bundle.root,files};
 let reads=0;const reader=await e.n.authoringProjectPackage.open({...portable,files:undefined,readObject:async path=>{reads++;return files[path];}});
 assert.equal(reads,1);const counts=reader.historyCounts();assert.ok(counts.undo>128);assert.equal(reads,1);
 const before=reads;assert.equal((await reader.readHistory('undo',{offset:128,limit:1})).length,1);assert.ok(reads-before<counts.undo);
 assert.ok(await reader.getReceipt('page-139'));const materialized=await reader.materialize();assert.deepEqual(materialized,e.n.authoringProject.getSnapshot());
 assert.deepEqual(e.n.authoringProjectPackage.decode(portable),materialized);reader.close();
});
test('deep document dependencies validate iteratively and cyclic edits remain atomic',async()=>{
 const {createAuthoringProjectStore}=await import('../../src/core-domains/authoring/project/store.js');let value;const p=createAuthoringProjectStore({read:()=>value,write:v=>value=v});
 p.registerKind({id:'link',version:1,normalize:c=>c,dependencies:c=>c.parent?[{id:c.parent,kind:'link',revision:'latest'}]:[]});
 p.registerOperation({id:'link.batch',domainPath:'n:authoring:project',execute(tx,args){for(let i=0;i<args.count;i++)tx.put({id:'d'+i,kind:'link',content:{parent:i+1<args.count?'d'+(i+1):null}});}});
 p.registerOperation({id:'link.close',domainPath:'n:authoring:project',execute(tx){const d=tx.get('d11999');tx.put({...d,content:{parent:'d0'}},d.revision);}});
 p.execute({requestId:'deep',epoch:p.context().epoch,operations:[{id:'link.batch',args:{count:12000}}]});assert.equal(p.listDocuments().length,12000);
 const before=p.context();assert.throws(()=>p.execute({requestId:'cycle',epoch:before.epoch,operations:[{id:'link.close',args:{}}]}),{code:'AUTHORING_DEPENDENCY_CYCLE'});assert.deepEqual(p.context(),before);
});
test('static game directory uses hashed chunks, exact Unicode and index-last readiness',async()=>{
 const {exportGameFiles}=await import('../../kits/simulation/configured-scene-runtime-kit/export.js');
 const data={title:'Lightkeeper </script> 海 🌊',packet:{values:Array.from({length:500},(_,i)=>i)},settings:{},bindings:{}};
 const entries=[...exportGameFiles(data,'globalThis.NexusSceneGame={boot(){}}',{chunkBytes:127,licenses:[{name:'nexusengine',text:'license'}]})];
 assert.equal(entries.at(-1).path,'index.html');const manifest=JSON.parse(new TextDecoder().decode(entries.at(-2).bytes));const files=new Map(entries.map(e=>[e.path,e.bytes]));
 const parts=manifest.chunks.map(ref=>{assert.equal(digest(files.get(ref.path)).slice(7),ref.sha256);return files.get(ref.path);});
 assert.deepEqual(JSON.parse(Buffer.concat(parts).toString('utf8')),data);for(const[path,ref]of Object.entries(manifest.files))assert.equal(digest(files.get(path)).slice(7),ref.sha256);
 assert.ok(new TextDecoder().decode(files.get('index.html')).includes('Integrity check failed'));assert.throws(()=>exportGameFiles(data,'',{}));
});
test('runtime composition accepts key-order roundtrips but rejects changed capabilities',async()=>{
 const {compositionFor}=await import('../../kits/simulation/configured-scene-runtime-kit/composition.js');
 const {createSceneRuntime}=await import('../../kits/simulation/configured-scene-runtime-kit/runtime.js');
 const {jsonChunks}=await import('../../src/core-domains/authoring/persistence/json-chunks.js');
 const data={title:'Portable runtime',settings:{bounds:12,goal:1,seconds:60,mode:'proximity'},bindings:{},kits:[],composition:compositionFor({}).tree};
 const roundtrip=JSON.parse(Buffer.concat([...jsonChunks(data,256)]).toString('utf8'));
 assert.doesNotThrow(()=>createSceneRuntime(roundtrip,{}));roundtrip.composition.nodes[0].config={unexpected:true};
 assert.throws(()=>createSceneRuntime(roundtrip,{}),/Saved capabilities differ/);
});
test('scene projects exceed former aggregate ceilings without rewriting unchanged compositions',async()=>{
 const {SceneProject}=await import('../../kits/simulation/configured-scene-runtime-kit/project.js');
 const p=new SceneProject();p.create('Larger project');const id=p.addObject('box');p.savePrefab(id);
 p.updateMeta(m=>{const item=m.prefabs[0];m.prefabs=Array.from({length:120},(_,i)=>({...structuredClone(item),id:'prefab-'+i}));});
 const main=p.sceneId,assembly=structuredClone(p.project.getDocument(main).content),seed=assembly.nodes[0];
 assembly.nodes=Array.from({length:900},(_,i)=>({...structuredClone(seed),id:'object-'+i,name:'Placement '+i}));p.execute([p.assemblyOperation(assembly)]);
 for(let i=1;i<40;i++)p.addScene('Region '+i);
 assert.equal(p.meta.scenes.length,40);assert.equal(p.meta.prefabs.length,120);assert.equal(p.nodes(main).length,900);
 const before=p.project.getDocument('composition-'+main).revision,m=structuredClone(p.meta);m.title='Renamed large project';const receipt=p.execute([p.metaOperation(m)]);assert.equal(receipt.results.length,1);assert.equal(p.project.getDocument('composition-'+main).revision,before);
 const composition=p.project.getDocument('composition-'+main),bad=structuredClone(composition.content);bad.nodes[0].registryId='missing-kit';assert.throws(()=>p.execute([{id:'domain-composition.set',args:{id:composition.id,expectedRevision:composition.revision,content:bad}}]),{code:'AUTHORING_INVALID_COMPOSITION'});
 const restored=new SceneProject();await restored.load(p.snapshot());assert.equal(restored.nodes(main).length,900);assert.equal(restored.meta.scenes.length,40);assert.equal(restored.meta.prefabs.length,120);
});

test("linked prefabs preserve nested references, independent overrides, history and activation",async()=>{
  const {SceneProject}=await import("../../kits/simulation/configured-scene-runtime-kit/project.js");
  const p=new SceneProject();p.create("Links");
  const root=p.addObject("empty"),leaf=p.addObject("box");
  p.editNode(leaf,{parent:root});
  const inner=p.savePrefab(root),placed=p.instantiate(inner);
  const group=p.addObject("empty");
  p.editNode(placed,{parent:group});
  const outer=p.savePrefab(group),copy=p.instantiate(outer);
  const first=p.nodes().find(n=>n.parent===placed);
  p.editNode(first.id,{name:"Only this one"});
  p.updatePrefab(inner,{name:"Shared edit"},leaf);
  assert.equal(p.nodes().find(n=>n.id===first.id).name,"Only this one");
  assert(p.nodes().find(n=>n.name==="Shared edit"));
  const before=p.nodes().length;
  p.setInstanceActive(copy,false);
  assert.equal(p.nodes().find(n=>n.id===copy).visible,false);
  const restored=new SceneProject();await restored.load(p.snapshot());
  restored.setInstanceActive(copy,true);
  assert.equal(restored.nodes().find(n=>n.id===copy).visible,true);
  restored.disposeInstance(copy);
  assert.equal(restored.nodes().length,before-3);
  restored.project.undo({requestId:"bring-back",epoch:restored.project.context().epoch});
  assert.equal(restored.nodes().length,before);
});
