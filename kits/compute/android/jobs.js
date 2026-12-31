export const globals={Worker:'job',postMessage:'reply'};
export function install(N){
  const views=N.nativeMessages?null:[ArrayBuffer,Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,
    Int32Array,Uint32Array,Float32Array,Float64Array,globalThis.BigInt64Array,globalThis.BigUint64Array,DataView];
  function post(id,data,transfer){
    if(N.nativeMessages)return nxSend(id,data);
    const buffers=Array.isArray(transfer)?transfer:transfer?.transfer;
    if(!buffers?.length)return nxSend(id,data);
    const ix=new Map(buffers.map((b,i)=>[b,i]));
    if(ix.size!==buffers.length||buffers.length>1024||buffers.some(b=>!(b instanceof ArrayBuffer)))
      throw TypeError('Invalid worker transfer list');
    const slots=[],seen=new Map();
    function pack(v){
      if(!v||typeof v!=='object')return v;
      if(seen.has(v))return seen.get(v);
      const typed=ArrayBuffer.isView(v),k=ix.get(typed?v.buffer:v);
      if(k!==undefined){
        const kind=typed?views.indexOf(v.constructor):0;
        if(kind<0)throw TypeError('Unsupported transferred view');
        const token={};seen.set(v,token);
        slots.push([token,k,kind,v.byteOffset||0,v instanceof DataView?v.byteLength:v.length]);
        return token;
      }
      const proto=Object.getPrototypeOf(v);
      if(!Array.isArray(v)&&proto!==Object.prototype&&proto!==null)return v;
      const copy=Array.isArray(v)?new Array(v.length):Object.create(null);
      seen.set(v,copy);
      for(const key of Object.keys(v))copy[key]=pack(v[key]);
      return copy;
    }
    nxSend(id,[pack(data),slots],...buffers);
  }
  function unpack(data){
    if(N.nativeMessages)return data;
    if(!data[1].length)return data[0];
    const [payload,buffers]=data;
    const [root,slots]=payload,replacements=new Map(),seen=new Set();
    for(const [token,k,kind,offset,len] of slots)
      replacements.set(token,kind?new views[kind](buffers[k],offset,len):buffers[k]);
    function restore(v){
      if(!v||typeof v!=='object')return v;
      if(replacements.has(v))return replacements.get(v);
      if(seen.has(v)||ArrayBuffer.isView(v))return v;
      seen.add(v);
      for(const key of Object.keys(v))v[key]=restore(v[key]);
      return v;
    }
    return restore(root);
  }

  if(!N.main){
    N.app.postMessage=N.reply=(data,transfer)=>post(0,data,transfer);
    globalThis.nxReceive=data=>N.emit(new N.event('message',{data:unpack(data)}));
    return;
  }
  const jobs=new Map();
  N.job=class{
    constructor(url){
      const ref=new N.resourceURL(url);
      if(ref.protocol!=='asset:')throw Error('Worker requires packaged script');
      N.target(this);this.id=nxLaunch(ref.pathname.slice(1));jobs.set(this.id,this);
    }
    postMessage(data,transfer){post(this.id,data,transfer)}
    terminate(){nxSend(this.id);jobs.delete(this.id)}
  };
  globalThis.nxResult=(id,data)=>jobs.get(id)?.dispatchEvent(new N.event(data===undefined?'error':'message',{data:data===undefined?undefined:unpack(data)}));
}

// The compiler supplies checked numeric expressions and generated slot names.
// Reuse identical kernels across entry points and workers.
export function nativeCalculations(){
  const cases=[], ids=new Map();
  let buffers=0;
  function emit({arity,lines,result,native}){
    const scalar=native??('double x[8];for(int i=1;i<argc;i++)if(!nxNumber(c,argv[i],x[i-1]))return JS_UNDEFINED;\n'+
      lines.join('\n')+'\nreturn JS_NewFloat64(c,'+result+');');
    const src='if(argc!='+(1+arity)+')break;\n'+scalar;
    if(ids.has(src))return ids.get(src);
    if(cases.length>=512)return null;
    if(native)buffers++;
    const id=cases.length;
    ids.set(src,id);cases.push('case '+id+':{\n'+src+'\n}');return id;
  }
  return {emit,source:()=>cases.join('\n'),size:()=>cases.length,bufferCount:()=>buffers};
}

export const compiledJobs={
  globals,
  functions:{
    nxMain:'Ok(Value::Bool(WORKER_REPLY.with(|tx|tx.borrow().is_none())))',
    nxLaunch:'start_worker(&String::from_utf16_lossy(&to_text(heap,argument(args,0))?))',
    nxSend:'worker_send(heap,args)'
  },
  source:`
    N.nativeMessages=true;
    (${install.toString()})(N);
    export const workerResult=globalThis.nxResult,workerReceive=globalThis.nxReceive;
  `
};
