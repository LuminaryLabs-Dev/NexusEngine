// Host owns ordering and cancellation. The child is pure, receives only
// declared scalar overrides and cannot mutate the caller's state.
import {execFile} from "node:child_process";
import {fileURLToPath} from "node:url";
const binary=fileURLToPath(new URL("../nexus-native",import.meta.url));
let tail=Promise.resolve();
function run(inputs={}, {signal}={}) {
  const args=Object.entries(inputs).map(([key,value])=>{
    if(typeof value!==schema[key] && !(schema[key]==="integer" && Number.isSafeInteger(value)))
      throw TypeError("Expected scalar port "+key+" of type "+schema[key]);
    if(typeof value==="number"&&!Number.isFinite(value))throw TypeError("Expected finite number");
    return key+"="+value;
  });
  const result=tail.then(()=>new Promise((resolve,reject)=>{
    signal?.throwIfAborted();
    execFile(binary,args,{signal,timeout:15000,maxBuffer:16_000_000},(error,stdout)=>{
      if(error)return reject(error);
      try {signal?.throwIfAborted();resolve(JSON.parse(stdout));} catch(e){reject(e);}
    });
  }));
  tail=result.catch(()=>{});
  return result;
}
globalThis.nexus=Object.freeze({run});
