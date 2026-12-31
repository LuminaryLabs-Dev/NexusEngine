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
  const env=globalThis,main=typeof nxPlatform==='function';
  const [w,h,d]=main?JSON.parse(nxPlatform('surface','')):[1,1,1];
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
  if(N.quality==='auto'&&main&&nxPlatform('budget','')==='low')N.quality='low';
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
    const current=[...frames.values()];frames.clear();
    for(const fn of current)fn(now);
    N.flushGraphics?.();
    N.present?.();
    if(current.length&&lastFrame++===0)nxPrint('First native animation frame');
  };
}

// Compiled with the application. Keep lifecycle state in the same heap as the
// callbacks so closing one player releases its subscriptions and pending jobs.
export const compiledRuntime={
  globals:{performance:'clock',console:'logger',requestAnimationFrame:'scheduleFrame',cancelAnimationFrame:'cancel',
    addEventListener:'listen',removeEventListener:'unlisten',innerWidth:'width',innerHeight:'height',
    setTimeout:'timeout',clearTimeout:'cancel',setInterval:'interval',clearInterval:'cancel'},
  functions:{nxNow:'Ok(Value::Number(unsafe{crate::nx_clock()}))',
    nxWidth:'Ok(Value::Number(unsafe{crate::nx_width()} as f64))',
    nxHeight:'Ok(Value::Number(unsafe{crate::nx_height()} as f64))',
    nxLog:`let mut items=Vec::new();
      for v in args{let primitive=to_primitive(heap,v,true)?;items.push(String::from_utf16_lossy(&text(&primitive)?));}
      crate::android_log(&items.join(" "));Ok(Value::Undefined)`},
  source:`
    export const clock={now:nxNow},logger={log:nxLog,info:nxLog,debug:nxLog,error:nxLog,warn:nxLog};
    export let width=nxWidth(),height=nxHeight();
    let serial=0;
    const frames=new Map(),timers=new Map(),listeners=new Map();
    export function scheduleFrame(fn){const id=++serial;frames.set(id,fn);return id}
    export function cancel(id){frames.delete(id);timers.delete(id)}
    function timer(fn,ms,repeat,args){
      const id=++serial;timers.set(id,{fn,at:nxNow()+ms,repeat,args});return id
    }
    export function timeout(fn,delay=0,...args){return timer(fn,Math.max(0,delay),0,args)}
    export function interval(fn,delay=0,...args){const t=Math.max(1,delay);return timer(fn,t,t,args)}
    export function frame(now){
      for(const [id,item] of [...timers]){
        if(item.at>now||!timers.has(id))continue;
        if(item.repeat)item.at=now+item.repeat;else timers.delete(id);
        item.fn(...item.args);
      }
      for(const [id,fn] of [...frames])if(frames.delete(id))fn(now);
    }
    export function listen(type,fn,options){
      if(!listeners.has(type))listeners.set(type,new Map());
      const handlers=listeners.get(type);
      if(!handlers.has(fn))handlers.set(fn,!!options?.once);
    }
    export function unlisten(type,fn){listeners.get(type)?.delete(fn)}
    function deliver(e){
      const handlers=listeners.get(e.type);
      if(!handlers)return;
      for(const [fn,once] of [...handlers]){
        if(!handlers.has(fn))continue;
        if(once)handlers.delete(fn);
        fn(e);
      }
    }
    export function event(type,pointerId,x,y,keyCode){
      if(type==='resize'){width=x;height=y}
      deliver({type,pointerId,x,y,clientX:x,clientY:y,keyCode});
    }
    export function controllers(lx,ly,rx,ry,trigger,a,b,x,y,tracked){
      deliver({type:'controllers',lx,ly,rx,ry,trigger,a,b,x,y,tracked});
    }
  `
};
