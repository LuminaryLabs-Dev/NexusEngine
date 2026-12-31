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
  const gpu={};
  for(const method of ['abi','deviceCreate','deviceDestroy','sceneCreate','sceneDestroy','sceneRevision','beginUpdate','commitUpdate','abortUpdate','materialResource','textureResource','limits','shadowCacheLimit','background','clearGeometry','view','light','mesh','instance','releaseInstance','draw','renderInto','releaseMaterial','releaseTexture','releaseMesh','defaults','statistics'])gpu[method]=(...args)=>nxGL(method,...args);
  gpu.instanceOrder=(d,s,ids)=>nxGL('instanceOrder',d,s,new BigUint64Array(ids));
  N.connectGraphics(N,gpu);
}

export function connectGraphics(N,gpu){
  if(gpu.abi()!==2)throw Error('NexusGL runtime ABI mismatch');
  N.nexusGL=()=>{
    const names=['abiVersion','sceneRevision','meshUploads','uploadedBytes','copiedBytes','validatedVertices',
      'transformedVertices','committedTransactions','abortedTransactions','residentBytes','stagingBytes',
      'renderAllocations','shadowCacheHits','shadowCacheMisses','shadowCacheBypasses','shadowCacheBytes','fragmentCapacity'];
    const api={backend:'native',
      defaults:k=>{const out=new Float64Array(k===0?21:k===1?45:9);gpu.defaults(k,out);return out},
      texture:(d,s,...a)=>gpu.textureResource(d,s,0n,...a),
      material:(d,s,...a)=>gpu.materialResource(d,s,0n,...a),
      instanceOrder:(d,s,h)=>gpu.instanceOrder(d,s,h),
      releaseResource:(d,s,k,h)=>gpu[({geometry:'releaseMesh',material:'releaseMaterial',texture:'releaseTexture'})[k]](d,s,h),
      statistics:(d,s)=>{const out=new Float64Array(names.length);gpu.statistics(d,s,out);return Object.fromEntries(names.map((n,i)=>[n,out[i]]))},
      render:(d,s,w,h,q)=>{
        if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>4096||h>4096)throw RangeError('Invalid frame extent');
        const data=new Uint8ClampedArray(w*h*4);gpu.renderInto(d,s,w,h,q,data);return data;
      }};
    for(const method of ['abi','deviceCreate','deviceDestroy','sceneCreate','sceneDestroy','sceneRevision','beginUpdate',
      'commitUpdate','abortUpdate','materialResource','textureResource','limits','shadowCacheLimit','background','clearGeometry',
      'view','light','mesh','instance','releaseInstance','draw','renderInto'])
      api[method]=gpu[method];
    return api;
  };
}

// Generate typed calls into the same C API used by the Graphics Language Kit.
// Each method has a fixed native symbol. JS authoring never receives a pointer.
const resources={
  abi:['nx_get_abi_version','','u32'],
  deviceCreate:['nx_device_create','','handle'],deviceDestroy:['ng_device_destroy','h'],
  limits:['nx_device_set_limits','hnn'],shadowCacheLimit:['nx_device_set_shadow_cache_limit','hn'],
  sceneCreate:['nx_scene_create','h','handle'],sceneDestroy:['nx_scene_destroy','hh'],
  sceneRevision:['nx_scene_revision','hh','revision'],beginUpdate:['nx_scene_begin','hhh'],
  commitUpdate:['nx_scene_commit','hh'],abortUpdate:['nx_scene_abort','hh'],
  clearGeometry:['nx_scene_clear_geometry','hh'],background:['nx_scene_set_background','hhbbbb'],
  releaseMesh:['nx_mesh_release','hhh'],releaseTexture:['nx_texture_release','hhh'],
  releaseMaterial:['nx_material_release','hhh'],releaseInstance:['nx_instance_release','hhh']
};
const bindings={};
for(const [name,[symbol,layout,result='ok']] of Object.entries(resources)){
  const args=[...layout],declaration=args.map((kind,i)=>'v'+i+':'+(kind==='b'?'u8':'u64'));
  const call=args.map((kind,i)=>kind==='h'?'ng_id(args,'+i+')?':
    kind==='b'?'ng_unsigned(heap,args,'+i+',255)? as u8':'ng_unsigned(heap,args,'+i+',9007199254740991)?');
  const type=result==='ok'?'i32':result==='u32'?'u32':'u64';
  const finish={ok:'ng_success(v)',u32:'Ok(Value::Number(v as f64))',handle:'ng_handle(v)',revision:'Ok(ng_integer(v))'};
  bindings[name]=`extern "C"{fn ${symbol}(${declaration})->${type};}
    let v=unsafe{${symbol}(${call})};${finish[result]}`;
}
const handles='let d=ng_id(args,0)?;let s=ng_id(args,1)?;';
for(const [key,length] of Object.entries({view:45,light:9,statistics:17})){
  bindings[key]=`extern "C"{fn ng_${key}(d:u64,s:u64,v:*mut f64)->i32;}
    ${handles}let mut values=ng_values(heap,args,2,${length})?;
    ng_success(unsafe{ng_${key}(d,s,values.as_mut_ptr())})?;
    ${key==='statistics'?'ng_write(heap,args,2,&values)?;':''}
    Ok(Value::Bool(true))`;
}
bindings.defaults=`extern "C"{fn ng_defaults(kind:i32,v:*mut f64);}
 let kind=ng_unsigned(heap,args,0,2)? as i32;
 let mut v=vec![0.;[21,45,9][kind as usize]];
 unsafe{ng_defaults(kind,v.as_mut_ptr())}
 ng_write(heap,args,1,&v)?;Ok(Value::Bool(true))`;
bindings.mesh=`extern "C"{fn ng_mesh(d:u64,s:u64,h:u64,v:*const f64,count:usize,indices:*const u32,n:usize)->u64;}
 ${handles}
 let v=ng_values(heap,args,3,0)?;
 if v.len()%12!=0{return Err(Value::string("Invalid mesh stride"))}
 let indices=ng_view_data(heap,args,4,ViewKind::U32,0)?;
 let ix=(0..indices.length).map(|i|indices.read(i) as u32).collect::<Vec<_>>();
 ng_handle(unsafe{ng_mesh(d,s,ng_id(args,2)?,v.as_ptr(),v.len()/12,ix.as_ptr(),ix.len())})`;
bindings.instance=`extern "C"{fn ng_instance(d:u64,s:u64,h:u64,m:u64,t:u64,v:*const f64,c:u32,casts:i32,two:i32)->u64;}
 ${handles}let v=ng_values(heap,args,5,16)?;
 ng_handle(unsafe{ng_instance(d,s,ng_id(args,2)?,ng_id(args,3)?,ng_id(args,4)?,v.as_ptr(),
   ng_unsigned(heap,args,6,4294967295)? as u32,ng_unsigned(heap,args,7,1)? as i32,ng_unsigned(heap,args,8,1)? as i32)})`;
bindings.draw=`extern "C"{fn ng_draw(d:u64,s:u64,v:*const f64,n:usize,c:u32,h:u64,casts:i32,two:i32)->i32;}
 ${handles}let count=ng_unsigned(heap,args,3,4294967295)? as usize;
 let v=ng_values(heap,args,2,count*36)?;
 ng_success(unsafe{ng_draw(d,s,v.as_ptr(),count,ng_unsigned(heap,args,4,4294967295)? as u32,ng_id(args,5)?,
  ng_unsigned(heap,args,6,1)? as i32,ng_unsigned(heap,args,7,1)? as i32)})`;
bindings.instanceOrder=`extern "C"{fn nx_instance_order(d:u64,s:u64,ids:*const u64,count:usize)->i32;}
 ${handles}let array=reference(argument(args,2))?;
 let length=read_property(heap,array,&Key::text("length"))?;
 let n=native_index(heap,&length)?;heap.check_array_length(n).map_err(fault)?;
 let mut ids=Vec::with_capacity(n);
 for i in 0..n{ids.push(ng_id(&[read_property(heap,array,&Key::text(&i.to_string()))?],0)?)}
 ng_success(unsafe{nx_instance_order(d,s,ids.as_ptr(),ids.len())})`;
bindings.materialResource=`extern "C"{fn ng_material_update(d:u64,s:u64,h:u64,v:*const f64,c:u64,n:u64)->u64;}
 ${handles}let v=ng_values(heap,args,3,21)?;
 ng_handle(unsafe{ng_material_update(d,s,ng_id(args,2)?,v.as_ptr(),ng_id(args,4)?,ng_id(args,5)?)})`;
bindings.textureResource=`extern "C"{
 fn nx_texture_create(d:u64,s:u64,w:i32,h:i32,v:*const u8,stride:usize,f:i32,n:i32)->u64;
 fn nx_texture_update(d:u64,s:u64,t:u64,w:i32,h:i32,v:*const u8,stride:usize,f:i32,n:i32)->i32;}
 ${handles}let t=ng_id(args,2)?;let w=ng_unsigned(heap,args,3,8192)? as usize;let h=ng_unsigned(heap,args,4,8192)? as usize;
 if w==0||h==0{return Err(Value::string("Empty texture"))}
 let f=ng_unsigned(heap,args,6,2)? as i32;let n=ng_unsigned(heap,args,7,1)? as i32;
 let v=ng_view_data(heap,args,5,ViewKind::U8,w*h*4)?;
 let bytes=v.bytes.borrow();let ptr=bytes[v.offset..].as_ptr();
 if t==0{ng_handle(unsafe{nx_texture_create(d,s,w as i32,h as i32,ptr,w*4,f,n)})}
 else{ng_success(unsafe{nx_texture_update(d,s,t,w as i32,h as i32,ptr,w*4,f,n)})?;ng_handle(t)}`;
bindings.renderInto=`extern "C"{fn ng_render_into(d:u64,s:u64,w:i32,h:i32,q:i32,dest:*mut u8,len:usize)->i32;}
 ${handles}let w=ng_unsigned(heap,args,2,4096)? as usize;let h=ng_unsigned(heap,args,3,4096)? as usize;
 if w==0||h==0{return Err(Value::string("Empty frame"))}
 let q=ng_unsigned(heap,args,4,2)? as i32;
 let v=ng_view_data(heap,args,5,ViewKind::Clamped,w*h*4)?;
 let mut bytes=v.bytes.borrow_mut();
 ng_success(unsafe{ng_render_into(d,s,w as i32,h as i32,q,bytes[v.offset..].as_mut_ptr(),w*h*4)})`;

export const compiledNexusGL={
  functions:Object.fromEntries(Object.entries(bindings).map(([name,body])=>['nx_'+name,body])),
  native:`
    fn ng_id(args:&[Value],index:usize)->Result<u64,Value>{
      match argument(args,index){
       Value::BigInt(n) if !n.negative()&&n.words().len()<=2=>Ok(n.words().first().copied().unwrap_or(0) as u64|
          ((n.words().get(1).copied().unwrap_or(0)as u64)<<32)),
       _=>Err(Value::string("Expected a graphics handle"))
      }
    }
    fn ng_unsigned(heap:&mut Heap,args:&[Value],i:usize,limit:u64)->Result<u64,Value>{
      let v=to_number(heap,argument(args,i))?;
      if v<0.||v>limit as f64||v.fract()!=0.{return Err(Value::string("Invalid graphics integer"))}
      Ok(v as u64)
    }
    fn ng_integer(h:u64)->Value{Value::bigint(false,vec![h as u32,(h>>32)as u32])}
    fn ng_handle(h:u64)->Result<Value,Value>{if h==0{Err(Value::string("NexusGL rejected resource"))}else{Ok(ng_integer(h))}}
    fn ng_success(ok:i32)->Result<Value,Value>{if ok!=0{Ok(Value::Bool(true))}else{Err(Value::string("NexusGL rejected operation"))}}
    fn ng_values(heap:&Heap,args:&[Value],i:usize,n:usize)->Result<Vec<f64>,Value>{
      let v=ng_view_data(heap,args,i,ViewKind::F64,n)?;Ok((0..v.length).map(|i|v.read(i)).collect())
    }
    fn ng_write(heap:&Heap,args:&[Value],i:usize,data:&[f64])->Result<(),Value>{
      let v=ng_view_data(heap,args,i,ViewKind::F64,data.len())?;
      for (i,x) in data.iter().enumerate(){v.store(i,*x)}Ok(())
    }
  `,
  source:`
    const gpu={${Object.keys(bindings).map(name=>name+':nx_'+name).join(',')}};
    (${connectGraphics.toString()})(N,gpu);
    export const nexusGL=N.nexusGL;
  `
};
