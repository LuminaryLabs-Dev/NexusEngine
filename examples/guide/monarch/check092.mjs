import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {start,decide,game} from "./092.mjs";
const run = game(await readFile(new URL("Bellwake.nexus",import.meta.url),"utf8"));
const c = (n,tick,channel="left") => ({id:"R"+n,tick,channel});
const log = [c(15,20,"right"),c(16,90),c(17,120),c(18,240,"right")];
for (const tick of [115,116,4,5]) {
  const cmd=c(1,tick), out=await run.run({state:start(),cmd});
  assert.deepEqual(out,decide(start(),cmd,true));
  assert.equal(out.reply,[116,4].includes(tick) ? "crossed":"mistimed");
}
for (const extra of [{grip:[0.8,2.5,0]},{grip:[2,1.5,0]},{rail:true}]) {
  const r=await run.run({state:start(),cmd:log[2],...extra});
  assert.equal(r.reply,"too far");
  assert.equal(r.state.flames,3);
}
const first=await run.run({state:start(),cmd:log[2]});
const saved=JSON.parse(JSON.stringify(first.state));
const retry=await run.run({state:saved,cmd:log[2],rail:true});
assert.deepEqual(retry.state,saved);
assert.equal(retry.cue,null);
assert.equal(retry.reply,"crossed");
await assert.rejects(
  run.run({state:saved,cmd:c(17,120,"right")}),/identity conflict/);
assert.equal((await run.run({state:saved,cmd:log[3]})).state.mode,"dawn");
for (const hz of [30,60,144]) {
  let state=start(), tick=0;
  for (let frame=1;frame<=4*hz;frame++) {
    while (tick<Math.floor(60*frame/hz)) {
      tick++;
      for (const cmd of log.filter(x=>x.tick===tick)) {
        const r=await run.run({state,cmd});
        assert.deepEqual(r,decide(state,cmd,true));
        state=r.state;
      }
    }
  }
  assert.deepEqual([tick,state.lights,state.flames,
    state.receipts.length,state.mode],[240,2,1,4,"dawn"]);
}
let state=start();
for (let i=1;i<=3;i++) {
  state=(await run.run({state,cmd:c(i,i,"right")})).state;
}
assert.equal(state.mode,"dark");
console.log("Bellwake checks passed");
