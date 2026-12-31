// Host-neutral lifecycle and packaged resource contracts.
export const globals={
  AbortController:'abort',AbortSignal:'signal',window:'app',self:'app',navigator:'device',location:'location',performance:'time',
  requestAnimationFrame:'nextFrame',cancelAnimationFrame:'cancel',structuredClone:'clone',
  URL:'resourceURL',URLSearchParams:'query',fetch:'load',console:'logger',
  setTimeout:'later',clearTimeout:'cancel',setInterval:'interval',clearInterval:'cancel',
  TextEncoder:'encoder',TextDecoder:'decoder',queueMicrotask:'enqueue',matchMedia:'media',
  innerWidth:'width',innerHeight:'height',devicePixelRatio:'scale',Event:'event',
  CustomEvent:'event',addEventListener:'listen',removeEventListener:'unlisten',dispatchEvent:'emit'
};
export function install(N){
  const env=globalThis,main=N.main;
  const [w,h,d]=N.resolution;
  const logger={log:nxPrint,warn:nxPrint,error:nxPrint,debug:nxPrint,info:nxPrint,
    time(){},timeEnd(){},assert(test,...a){if(!test)nxPrint(...a)}};
  const escape=s=>encodeURIComponent(String(s));
  const decode=s=>decodeURIComponent(s.replace(/\+/g,' '));
  class Query {
    constructor(s=''){this.valuesList=String(s).replace(/^\?/,'').split('&').filter(Boolean).map(t=>{
      const [k,...v]=t.split('=');return [decode(k),decode(v.join('='))]})}
    get(k){return this.valuesList.find(a=>a[0]===k)?.[1]??null}
    getAll(k){return this.valuesList.filter(a=>a[0]===k).map(a=>a[1])}
    has(k){return this.valuesList.some(a=>a[0]===k)}
    set(k,v){this.delete(k);this.append(k,v)}
    delete(k){this.valuesList=this.valuesList.filter(a=>a[0]!==k)}
    append(k,v){this.valuesList.push([String(k),String(v)])}
    entries(){return this.valuesList.values()}
    [Symbol.iterator](){return this.entries()}
    toString(){return this.valuesList.map(([a,b])=>escape(a)+'='+escape(b)).join('&')}
  }
  class Asset {
    constructor(input,base='asset:///'){
      const raw=String(input),absolute=raw.startsWith('asset:///');
      const [p,search]=raw.split('?');
      const stack=absolute||p.startsWith('/')?[]:String(base).split('?')[0].replace(/^asset:\/\/\//,'').split('/').slice(0,-1);
      for(const part of p.replace(/^asset:\/\/\//,'').split('/')){
        if(!part||part==='.')continue;
        if(part==='..'){if(!stack.length)throw Error('Asset outside package');stack.pop()}else stack.push(part);
      }
      this.pathname='/'+stack.filter(Boolean).join('/');
      this.search=search?'?'+search:'';
      this.searchParams=new Query(this.search);
      this.protocol=raw.match(/^[a-z]+:/i)?.[0]??'asset:';
      this.origin=this.protocol+'//';this.href=this.origin+this.pathname+this.search;
    }
    toString(){return this.href}
  }
  function makeTarget(t){
    const callbacks=new Map();
    t.addEventListener=(k,fn,opt)=>{const a=callbacks.get(k)??[];callbacks.set(k,a);if(!a.some(e=>e.fn===fn))a.push({fn,once:opt?.once})};
    t.removeEventListener=(k,fn)=>callbacks.set(k,(callbacks.get(k)??[]).filter(e=>e.fn!==fn));
    t.dispatchEvent=evt=>{
      evt.target??=t;evt.currentTarget=t;
      for(const e of callbacks.get(evt.type)??[]){e.fn.call(t,evt);if(e.once)t.removeEventListener(evt.type,e.fn)}
      t['on'+evt.type]?.(evt);
      if(evt.bubbles&&!evt.stopped)t.parentNode?.dispatchEvent(evt);
      return !evt.defaultPrevented;
    };return t;
  }
  class Notice{
    constructor(type,data={}){this.type=type;Object.assign(this,data)}
    preventDefault(){this.defaultPrevented=true}
    stopPropagation(){this.stopped=true}
  }
  let serial=0;const frames=new Map(),timers=new Map();
  const delay=(fn,ms,repeat,args)=>{const id=++serial;timers.set(id,{fn,at:nxNow()+(ms||0),repeat,args});return id};
  N.signal=class{
    constructor(){makeTarget(this);this.aborted=false}
    throwIfAborted(){if(this.aborted)throw this.reason}
    static abort(reason){const c=new N.abort();c.abort(reason);return c.signal}
  };
  N.abort=class{
    constructor(){this.signal=new N.signal()}
    abort(reason=Object.assign(new Error('Cancelled'),{name:'AbortError'})){
      if(this.signal.aborted)return;
      Object.assign(this.signal,{aborted:true,reason});this.signal.dispatchEvent(new Notice('abort'));
    }
  };
  const app=main?makeTarget({}):makeTarget(env);
  N.adaptive=N.quality==='auto';
  if(N.quality==='auto'&&main&&N.budget==='low')N.quality='low';
  const location=new Asset('asset:///index.html?quality='+N.quality);
  const device={maxTouchPoints:10,hardwareConcurrency:4,userAgent:'Nexus Android',platform:'Android',language:'en-US'};
  Object.assign(N,{width:w,height:h,scale:1,density:d,device,main,app,event:Notice,target:makeTarget,
    listen:app.addEventListener,unlisten:app.removeEventListener,emit:app.dispatchEvent,
    query:Query,resourceURL:Asset,location,time:{now:nxNow},logger,clone:nxClone,enqueue:fn=>Promise.resolve().then(fn),
    media:q=>makeTarget({matches:/pointer:\s*coarse|hover:\s*none/.test(q)}),
    nextFrame:fn=>{frames.set(++serial,fn);return serial},
    later:(fn,ms,...args)=>delay(fn,ms,0,args),interval:(fn,ms,...args)=>delay(fn,ms,Math.max(1,ms),args),
    cancel:id=>{frames.delete(id);timers.delete(id)},
    encoder:class{encode(s=''){const b=encodeURIComponent(s).replace(/%([a-f\d]{2})/gi,(_,v)=>String.fromCharCode(parseInt(v,16)));return Uint8Array.from(b,v=>v.charCodeAt(0))}},
    decoder:class{decode(a){let s='';const b=new Uint8Array(a.buffer??a,a.byteOffset??0,a.byteLength);for(let i=0;i<b.length;i+=4096)s+=String.fromCharCode(...b.subarray(i,i+4096));return decodeURIComponent(escapeBytes(s))}},
    async load(input){
      const uri=new Asset(input);if(uri.protocol!=='asset:')throw Error('Remote request unavailable offline');
      const path=decodeURIComponent(uri.pathname.slice(1)),buffer=nxRead(path,true);
      return {ok:!!buffer,status:buffer?200:404,arrayBuffer:async()=>buffer,text:async()=>nxRead(path),json:async()=>JSON.parse(nxRead(path))};
    }});
  function escapeBytes(s){return s.replace(/[%\x80-\xff]/g,v=>'%'+v.charCodeAt(0).toString(16))}
  Object.assign(app,{window:app,location,navigator:device,performance:N.time,innerWidth:w,innerHeight:h,
    devicePixelRatio:1,requestAnimationFrame:N.nextFrame,cancelAnimationFrame:N.cancel,matchMedia:N.media,console:logger});
  let lastFrame=0;
  env.nxFrame=()=>{
    const now=nxNow();
    for(const [id,t] of [...timers])if(now>=t.at){if(t.repeat)t.at=now+t.repeat;else timers.delete(id);t.fn(...t.args)}
    const current=[...frames];
    for(const [id,fn] of current)if(frames.delete(id))fn(now);
    N.flushGraphics?.();
    N.present?.();
    if(current.length&&lastFrame++===0)nxPrint('First native animation frame');
  };
}

// Compile the same timing, URL, event and offline resource services into the
// application. Typed device operations are supplied by the Android linker.
export const compiledRuntime={
  globals:{...globals,globalThis:'app',atob:'decode64',encodeURIComponent:'encodePart',decodeURIComponent:'decodePart',
    Blob:'blob',process:'nodeProcess'},
  functions:{
    nxNow:'Ok(Value::Number(unsafe{crate::nx_clock()}))',
    nxWidth:'Ok(Value::Number(unsafe{crate::nx_width()} as f64))',
    nxHeight:'Ok(Value::Number(unsafe{crate::nx_height()} as f64))',
    nxPrint:`let mut items=Vec::new();
      for v in args{let primitive=to_primitive(heap,v,true)?;items.push(String::from_utf16_lossy(&text(&primitive)?));}
      crate::android_log(&items.join(" "));Ok(Value::Undefined)`,
    nxRead:`
      extern "C" {fn nx_asset(name:*const u8,len:usize,bytes:*mut u8,cap:usize)->isize;}
      let key=String::from_utf16_lossy(&to_text(heap,argument(args,0))?);
      if key.split('/').any(|s|s.is_empty()||s==".."||s==".")||key.contains('\\0')||key.contains('\\\\'){return Err(Value::string("Invalid packaged asset"))}
      let size=unsafe{nx_asset(key.as_ptr(),key.len(),std::ptr::null_mut(),0)};
      if size<0{return Ok(Value::Null)}
      check_byte_length(size as usize)?;
      let mut bytes=vec![0u8;size as usize];
      if unsafe{nx_asset(key.as_ptr(),key.len(),bytes.as_mut_ptr(),bytes.len())}!=size{return Err(Value::string("Asset changed during read"))}
      if argument(args,1).truthy(){make_buffer(heap,environment,bytes,None)}else{Ok(Value::string(&String::from_utf8_lossy(&bytes)))}
    `,
    nxEncode:`
      let value=String::from_utf16(&to_text(heap,argument(args,0))?).map_err(|_|Value::string("Invalid component"))?;
      let mut out=String::new();
      for byte in value.bytes(){if byte.is_ascii_alphanumeric()||b"-_.!~*'()".contains(&byte){out.push(byte as char)}else{out.push_str(&format!("%{:02X}",byte));}}
      Ok(Value::string(&out))
    `,
    nxDecode:`
      let value=String::from_utf16_lossy(&to_text(heap,argument(args,0))?);let mut bytes=value.bytes();let mut out=Vec::new();
      while let Some(b)=bytes.next(){
        if b!=37{out.push(b);continue}
        let mut digit=||bytes.next().and_then(|ch|(ch as char).to_digit(16)).ok_or_else(||Value::string("Invalid URL escape"));
        out.push((digit()?*16+digit()?)as u8);
      }
      Ok(Value::string(std::str::from_utf8(&out).map_err(|_|Value::string("Invalid encoded text"))?))
    `,
    nxAtob:`
      let mut units=Vec::new();let mut bits=0;let mut data=0u32;let mut pad=0;
      for unit in to_text(heap,argument(args,0))?{
        match unit{9|10|12|13|32=>continue,61=>{pad+=1;continue},_=>()}
        if pad>0{return Err(Value::string("Invalid base64 padding"))}
        let v=match unit{65..=90=>unit-65,97..=122=>unit-71,48..=57=>unit+4,43=>62,47=>63,_=>return Err(Value::string("Invalid base64"))};
        data=(data<<6)|v as u32;bits+=6;
        if bits>=8{bits-=8;units.push(((data>>bits)&255) as u16)}
      }
      if bits==6||pad>2||pad!=0&&bits!=pad*2{return Err(Value::string("Invalid base64 length"))}
      Ok(Value::utf16(units))
    `
  },
  source:`
    const globalThis={},nxClone=structuredClone,encodeURIComponent=nxEncode,decodeURIComponent=nxDecode;
    const N={main:nxMain(),resolution:[nxWidth(),nxHeight(),1],quality:androidQuality,nodeProcess:undefined};
    (${install.toString()})(N);
    N.decode64=nxAtob;N.encodePart=nxEncode;N.decodePart=nxDecode;
    N.blob=class{
      constructor(parts=[],options={}){
        this.type=String(options.type??'').toLowerCase();
        const chunks=parts.map(v=>v instanceof N.blob?v.data:v instanceof ArrayBuffer?new Uint8Array(v):
          ArrayBuffer.isView(v)?new Uint8Array(v.buffer,v.byteOffset,v.byteLength):new TextEncoder().encode(String(v)));
        this.size=chunks.reduce((n,v)=>n+v.length,0);this.data=new Uint8Array(this.size);
        let offset=0;for(const chunk of chunks){this.data.set(chunk,offset);offset+=chunk.length}
      }
      async arrayBuffer(){return this.data.slice().buffer}
      async text(){return new N.decoder().decode(this.data)}
    };
    export const frame=globalThis.nxFrame;
  `
};
