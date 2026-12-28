// A transition owns its new loads until commit. Existing leases survive failed
// or superseded transitions. A single queue also bounds non-cooperative loads.
export function createAssetResidency({load,release=value=>value?.dispose?.(),concurrency=4,onError}={}) {
  if(typeof load!=="function"||!Number.isSafeInteger(concurrency)||concurrency<1||concurrency>64)
    throw TypeError("Expected an asset loader and 1–64 lanes");
  let resident=new Map(),generation=0,active,closed=false,queue=Promise.resolve();
  const stats={started:0,reused:0,released:0,cancelled:0,inFlight:0,peak:0,commits:0};
  const abort=()=>new DOMException("Transition superseded","AbortError");
  async function drop(items) {
    const errors=[];
    for(const [id,value] of items) {
      try {await release(value,id);stats.released++;}
      catch(e){errors.push(e);}
    }
    if(errors.length) {
      const error=new AggregateError(errors,"Asset release failed");
      if(onError)onError(error);else throw error;
    }
  }
  function cancel(){generation++;active?.abort(abort());}
  function inspect(){return {...stats,keys:[...resident.keys()],closed};}
  function transition(requests,{signal}={}) {
    if(closed)throw Error("Residency manager disposed");
    const wanted=new Map();
    const ordered=requests.map(r=>typeof r==="string"?{id:r}:{...r})
      .sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.distance??0)-(b.distance??0)||
        (a.id<b.id?-1:a.id>b.id?1:0));
    for(const r of ordered) {
      if(typeof r.id!=="string"||!r.id||![r.distance??0,r.priority??0].every(Number.isFinite))
        throw TypeError("Invalid asset residency request");
      if(!wanted.has(r.id))wanted.set(r.id,r);
    }
    signal?.throwIfAborted();
    cancel();
    const token=generation,controller=new AbortController();
    active=controller;
    const stop=()=>controller.abort(signal.reason);
    signal?.addEventListener("abort",stop,{once:true});
    async function apply(){
      const staged=new Map(), pending=[];
      for(const r of wanted.values()) {
        if(resident.has(r.id))stats.reused++;else pending.push(r);
      }
      let cursor=0;
      async function work() {
        while(!controller.signal.aborted && cursor<pending.length) {
          const r=pending[cursor++];
          stats.started++;stats.inFlight++;stats.peak=Math.max(stats.peak,stats.inFlight);
          try {staged.set(r.id,await load(r,{signal:controller.signal}));}
          catch(e){controller.abort(e);}
          finally{stats.inFlight--;}
        }
      }
      await Promise.all(Array.from({length:Math.min(concurrency,pending.length)},work));
      if(controller.signal.aborted || generation!==token) {
        stats.cancelled++;
        await drop(pending.filter(r=>staged.has(r.id)).map(r=>[r.id,staged.get(r.id)]));
        throw controller.signal.reason??abort();
      }
      const expired=[...resident].filter(([id])=>!wanted.has(id));
      resident=new Map([...wanted.keys()].map(id=>[id,resident.has(id)?resident.get(id):staged.get(id)]));
      stats.commits++;
      await drop(expired.reverse());
      return inspect();
    }
    const result=queue.then(apply).finally(()=>{
      signal?.removeEventListener("abort",stop);
      if(active===controller)active=null;
    });
    queue=result.catch(()=>{});
    return result;
  }
  return Object.freeze({transition,cancel,inspect,get:id=>resident.get(id),
    dispose(){
      if(!closed) {
        closed=true;cancel();
        queue=queue.then(()=>{const items=[...resident].reverse();resident.clear();return drop(items);});
      }
      return queue;
    }
  });
}
