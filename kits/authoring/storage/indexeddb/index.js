import { fail, abort, asBytes, digest, safePath, concat } from '../../../../src/core-domains/authoring/contracts/io.js';

/** Immutable objects are staged separately; a generation-checked manifest commits last.
 * Old v1 whole-bundle records remain readable and are replaced only on explicit save.
 */
export function createIndexedDBAuthoringStorageProvider(){
  async function db(){
    if(!globalThis.indexedDB)throw fail('AUTHORING_STORAGE_UNAVAILABLE','IndexedDB requires a supported browser context.');
    return new Promise((resolve,reject)=>{
      const r=indexedDB.open('nexusengine-authoring',2);let blocked=false;
      r.onupgradeneeded=()=>{
        for(const name of ['projects','objects'])if(!r.result.objectStoreNames.contains(name))r.result.createObjectStore(name);
      };
      r.onsuccess=()=>blocked?r.result.close():resolve(r.result);r.onerror=()=>reject(r.error);
      r.onblocked=()=>{blocked=true;reject(fail('AUTHORING_STORAGE_UNAVAILABLE','Close other project storage connections before upgrading.'));};
    });
  }
  async function readRecord(database,store,key){
    return new Promise((resolve,reject)=>{
      const t=database.transaction(store,'readonly'),r=t.objectStore(store).get(key);let value;
      r.onsuccess=()=>{value=r.result;};t.oncomplete=()=>resolve(value);t.onabort=()=>reject(t.error);t.onerror=()=>{};
    });
  }
  async function stageBatch(database,entries,signal){
    if(!entries.length)return;abort(signal);
    await new Promise((resolve,reject)=>{
      const t=database.transaction('objects','readwrite'),store=t.objectStore('objects');let error;
      const stop=()=>t.abort();signal?.addEventListener('abort',stop,{once:true});
      for(const {path,bytes,hash} of entries) {
        const request=store.get(path);
        request.onsuccess=()=>{
          try {abort(signal);if(request.result&&digest(request.result)!==hash)throw fail('AUTHORING_STORAGE_CORRUPT','Existing immutable object differs.');if(!request.result)store.put(bytes,path);}
          catch(e){error=e;t.abort();}
        };
      }
      const clean=()=>signal?.removeEventListener('abort',stop);
      t.oncomplete=()=>{clean();resolve();};t.onabort=()=>{clean();reject(error??(signal?.aborted?fail('AUTHORING_CANCELLED','Save cancelled.'):t.error));};t.onerror=()=>{};
    });
  }
  return {id:'authoring-indexeddb-storage/1',version:'1',format:'indexeddb',profile:'indexeddb-cas/1',capabilities:{persistent:true,atomic:true},
    async open(target,{signal}={}){
      abort(signal);const database=await db();let value;
      try {
        value=await readRecord(database,'projects',target.path);abort(signal);
        if(!value)throw fail('AUTHORING_STORAGE_MISSING','No saved project at this key.');
        if(value.files){database.close();return value;}
        const m=value.manifest;
        if(!m||!['nexusengine.authoring-package/1','nexusengine.authoring-package/2'].includes(m.schema)||!Number.isSafeInteger(m.generation)||m.generation<1||!m.files||!m.root||m.files[m.root.path]!==m.root.hash)throw fail('AUTHORING_STORAGE_CORRUPT','Malformed project manifest.');
        for(const [p,hash] of Object.entries(m.files)){safePath(p);if(!/^sha256:[0-9a-f]{64}$/.test(hash))throw fail('AUTHORING_STORAGE_CORRUPT','Malformed object hash.');}
        let closed=false;
        return {schema:m.schema,projectId:m.projectId,root:m.root,generation:m.generation,manifest:m,
          close(){if(!closed){closed=true;database.close();}},
          async readObject(p,{signal:requestSignal=signal}={}){
            abort(signal);abort(requestSignal);safePath(p);
            if(closed)throw fail('AUTHORING_PACKAGE_CLOSED','Storage reader is closed.');
            if(!Object.hasOwn(m.files,p))throw fail('AUTHORING_STORAGE_CORRUPT','Object is outside the pinned manifest.');
            const bytes=await readRecord(database,'objects',p);abort(signal);abort(requestSignal);
            if(!bytes||digest(bytes)!==m.files[p])throw fail('AUTHORING_STORAGE_CORRUPT',`Missing/corrupt ${p}.`);
            return bytes;
          }};
      }catch(error){database.close();throw error;}
    },
    async read(target,options={}){
      const bundle=await this.open(target,options);if(bundle.files)return bundle;
      try {
        const files=Object.create(null);for(const p of Object.keys(bundle.manifest.files))files[p]=await bundle.readObject(p,options);
        const {readObject,close,...header}=bundle;return {...header,files};
      }finally{bundle.close?.();}
    },
    async writeStream(...args){return this.write(...args);},
    async write(target,bundle,{expectedGeneration=0,signal}={}){
      abort(signal);const database=await db();
      try {
        const prior=await readRecord(database,'projects',target.path);
        if((prior?.generation??0)!==expectedGeneration)throw fail('AUTHORING_STORAGE_CONFLICT','Saved generation changed.');
        if(prior&&prior.projectId!==bundle.projectId)throw fail('AUTHORING_STORAGE_CONFLICT','Cannot overwrite a different project.');
        const hashes=Object.create(null);let batch=[],batchBytes=0;
        const flush=async()=>{await stageBatch(database,batch,signal);batch=[];batchBytes=0;};
        const entries=bundle.entries?bundle.entries():(function*(){for(const [path,bytes] of Object.entries(bundle.files))yield {path,bytes};})();
        for await(const entry of entries){
          abort(signal);
          // At most one encoded object is assembled. Whole-project buffering is avoided.
          const parts=[];for await(const part of entry.chunks??[entry.bytes]){abort(signal);parts.push(typeof part==='string'?new TextEncoder().encode(part):asBytes(part));}
          const bytes=parts.length===1?parts[0]:concat(parts),hash=digest(bytes);
          const p=entry.checkpoint?`checkpoints/${hash.slice(7)}.json`:safePath(entry.path);
          // Only content-addressed names may enter the shared immutable object store.
          if(!/^(documents|checkpoints|metadata|blobs|chunks)\/[0-9a-f]{64}(\.json)?$/.test(p)||!p.includes(hash.slice(7)))throw fail('AUTHORING_PACKAGE','Object path differs from content identity.');
          batch.push({path:p,bytes,hash});batchBytes+=bytes.length;
          if(batch.length>=64||batchBytes>=4*1024*1024)await flush();
          hashes[p]=hash;if(entry.checkpoint)bundle.root={path:p,hash};
        }
        await flush();
        if(!bundle.root||hashes[bundle.root.path]!==bundle.root.hash)throw fail('AUTHORING_PACKAGE','Checkpoint is missing or corrupt.');
        abort(signal);
        const generation=expectedGeneration+1,manifest={schema:bundle.schema,projectId:bundle.projectId,root:bundle.root,generation,files:hashes};
        await new Promise((resolve,reject)=>{
          const t=database.transaction('projects','readwrite'),store=t.objectStore('projects'),r=store.get(target.path);let error;
          const stop=()=>t.abort();signal?.addEventListener('abort',stop,{once:true});const clean=()=>signal?.removeEventListener('abort',stop);
          r.onsuccess=()=>{
            try {abort(signal);if((r.result?.generation??0)!==expectedGeneration)throw fail('AUTHORING_STORAGE_CONFLICT','Saved generation changed.');store.put({schema:bundle.schema,projectId:bundle.projectId,generation,manifest},target.path);}
            catch(e){error=e;t.abort();}
          };
          t.oncomplete=()=>{clean();resolve();};t.onabort=()=>{clean();reject(error??(signal?.aborted?fail('AUTHORING_CANCELLED','Save cancelled.'):t.error));};t.onerror=()=>{};
        });
        return {generation};
      } finally {database.close();}
    }
  };
}
