import {Worker,isMainThread,parentPort,threadId,workerData} from "node:worker_threads";
import {answerPhysicsJob} from "nexusengine/domains/physics/execution/worker-runtime";
if (!isMainThread) parentPort.on("message",message=>{
  const reply=answerPhysicsJob(message,threadId);
  if (workerData.delay) setTimeout(()=>parentPort.postMessage(reply),workerData.delay);
  else parentPort.postMessage(reply);
});
export function workerFactory(delay=0,observe=()=>{}) {
  return i=>{
    const worker=new Worker(new URL(import.meta.url),{workerData:{delay:delay/(i+1)}});
    const wrappers=new Map();
    observe(()=>wrappers.size);
    return {
      addEventListener(type,fn){
        const wrapper=type==="message"?data=>fn({data}):fn;
        wrappers.set(fn,wrapper);
        worker.on(type,wrapper);
      },
      removeEventListener(type,fn){worker.off(type,wrappers.get(fn));wrappers.delete(fn);},
      postMessage:data=>worker.postMessage(data),
      terminate:()=>worker.terminate()
    };
  };
}
