// Terminal input and time sampling only. All choices and outcomes are authored.
import {createInterface} from "node:readline";
import {createEngine} from "nexusengine";

const scene=await createEngine().open(process.argv[2]??new URL("Crossing.nexus",import.meta.url));
const terminal=createInterface({input:process.stdin,output:process.stdout});
const targets=Object.entries(scene.scene.components).filter(([,c])=>c.interactive).map(([id])=>id);
console.log(scene.message,targets.join(", "),"or quit.");
let last=performance.now();
const clock=setInterval(()=>{
  const now=performance.now();
  let remaining=(now-last)/1000;
  last=now;
  while(remaining>0){
    const dt=Math.min(.05,remaining);
    scene.step(dt);
    remaining-=dt;
  }
},1000/60);
terminal.on("line",line=>{
  const command=line.trim().toLowerCase();
  if(command==="quit")scene.cancel();
  else if(targets.includes(command))scene.activate(command);
  else console.log(targets.join(", "),"or quit.");
});
terminal.on("SIGINT",()=>scene.cancel());
try {
  await scene.completion;
  console.log(scene.message);
} catch(error) {
  if(error.name!=="AbortError")throw error;
  console.log(scene.message);
} finally {
  clearInterval(clock);
  terminal.close();
  scene.dispose();
}
