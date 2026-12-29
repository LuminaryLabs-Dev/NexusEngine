// Asset cache provider. Keep at most the configured payload per origin.
// Access-denied and quota failures leave the live presentation usable.
export function lightingStorage(limit) {
  let opened,closed=false;
  function open(){
    if(!opened)opened=new Promise((resolve,reject)=>{
      const r=indexedDB.open("nexus-lighting",2);
      r.onupgradeneeded=()=>{
        const s=r.result.objectStoreNames.contains("regions")?r.transaction.objectStore("regions"):
          r.result.createObjectStore("regions",{keyPath:"key"});
        // Walk keys only for eviction. Avoid copying every lightmap into JS
        // each time a small probe finishes.
        s.createIndex("usage",["age","record.rgb.length"]);
      };
      r.onerror=()=>reject(r.error);
      r.onblocked=()=>reject(Error("Lighting storage blocked"));
      r.onsuccess=()=>{if(closed)r.result.close();resolve(r.result);};
    });
    return opened;
  }
  async function transaction(write,fn){
    const db=await open();
    if(closed)return;
    return new Promise((resolve,reject)=>{
      const t=db.transaction("regions",write?"readwrite":"readonly");
      const result=fn(t.objectStore("regions"));
      t.oncomplete=()=>resolve(result?.result?.record);
      t.onabort=()=>reject(t.error);
    });
  }
  return {id:"browser-lighting",
    get:key=>transaction(false,s=>s.get(key)),
    delete:key=>transaction(true,s=>s.delete(key)),
    put:(key,record)=>transaction(true,s=>{
      s.put({key,record,age:Date.now()});
      let used=0;
      s.index("usage").openKeyCursor(null,"prev").onsuccess=e=>{
        const c=e.target.result;
        if(!c)return;
        used+=c.key[1]*8+128;
        if(used>limit)s.delete(c.primaryKey);
        c.continue();
      };
    }),
    close(){closed=true;opened?.then(db=>db.close(),()=>{});}
  };
}
