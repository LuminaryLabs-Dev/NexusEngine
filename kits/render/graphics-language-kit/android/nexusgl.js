import {readFileSync,readdirSync} from 'node:fs';

// This is the native implementation of the Graphics Language Kit ABI. Match
// the library's complete factory boundary, including its version guard, even
// after a bundler has renamed its local identifiers.
export function linkFactory(declaration){
  if(!declaration.includes('_nx_get_abi_version')||!declaration.includes('_nx_device_create')||
     !declaration.includes('_ng_render')||!declaration.includes('_nx_scene_commit')||
     !declaration.includes('nexusgl.wasm')||!declaration.includes('NexusGL runtime ABI mismatch'))return;
  if(!/\._nx_get_abi_version\(\)\s*!==?\s*2\b/.test(declaration))throw Error('Unsupported NexusGL Android ABI');
  return {capability:'graphics:nexusgl-2',operation:'nexusGL',body:'{return globalThis.__nx.nexusGL()}'};
}

export function nativeSources(){
  const root=new URL('../runtime/',import.meta.url);
  const result={'nexus.inc':readFileSync(new URL('./nexus.inc',import.meta.url),'utf8'),
    'runtime/bridge.cpp':readFileSync(new URL('bridge.cpp',root),'utf8')};
  function walk(relative){
    for(const item of readdirSync(new URL(relative,root),{withFileTypes:true})){
      const file=relative+item.name;
      if(item.isDirectory())walk(file+'/');
      else if(item.isFile()&&/\.(?:hpp|h|cpp|inc|inl)$/.test(file))
        result['runtime/'+file]=readFileSync(new URL(file,root),'utf8');
    }
  }
  walk('source/');
  return result;
}

export const globals={};
export function install(N){
  if(nxGL('abi')!==2)throw Error('NexusGL runtime ABI mismatch');
  N.nexusGL=()=>{
    const names=['abiVersion','sceneRevision','meshUploads','uploadedBytes','copiedBytes','validatedVertices',
      'transformedVertices','committedTransactions','abortedTransactions','residentBytes','stagingBytes',
      'renderAllocations','shadowCacheHits','shadowCacheMisses','shadowCacheBypasses','shadowCacheBytes','fragmentCapacity'];
    const api={backend:'native',
      defaults:k=>{const out=new Float64Array(k===0?21:k===1?45:9);nxGL('defaults',k,out);return out},
      texture:(d,s,...a)=>nxGL('textureResource',d,s,0n,...a),
      material:(d,s,...a)=>nxGL('materialResource',d,s,0n,...a),
      instanceOrder:(d,s,h)=>nxGL('instanceOrder',d,s,new BigUint64Array(h)),
      releaseResource:(d,s,k,h)=>nxGL(({geometry:'releaseMesh',material:'releaseMaterial',texture:'releaseTexture'})[k],d,s,h),
      statistics:(d,s)=>{const out=new Float64Array(names.length);nxGL('statistics',d,s,out);return Object.fromEntries(names.map((n,i)=>[n,out[i]]))},
      render:(d,s,w,h,q)=>{
        if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>4096||h>4096)throw RangeError('Invalid frame extent');
        const data=new Uint8ClampedArray(w*h*4);nxGL('renderInto',d,s,w,h,q,data);return data;
      }};
    for(const method of ['abi','deviceCreate','deviceDestroy','sceneCreate','sceneDestroy','sceneRevision','beginUpdate',
      'commitUpdate','abortUpdate','materialResource','textureResource','limits','shadowCacheLimit','background','clearGeometry',
      'view','light','mesh','instance','releaseInstance','draw','renderInto'])
      api[method]=(...args)=>nxGL(method,...args);
    return api;
  };
}
