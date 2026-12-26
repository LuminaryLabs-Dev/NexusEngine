import assert from "node:assert/strict";
import { createEngine } from "nexusengine";
const settle = () => new Promise(resolve => setImmediate(resolve));
const engine = createEngine();
const {sequence, realtime} = engine.n;
const frames = config => ({ id:"frames", version:"1", inputs:{}, outputs:{state:"frame.state"},
  steps:[{ id:"frame", use:"realtime.watch", config:{
    ...config, write:{ count:"+1", last:"$event.payload.frame" }, until:{path:"state.count",gte:3} } }] });
const clock = [];
const lifecycle = engine.lifecycleSurface({topics:["tick"]});
const detach = lifecycle.subscribe((batch, { clock: time, tickContext, world, engine: host }) => {
  assert.equal(host,engine);
  assert.equal(world,engine.world);
  clock.push(structuredClone({frame:time.frame, delta:tickContext.delta}));
});
const auto = sequence.run(frames({surface:"tick"}));
const manual = sequence.prepare(frames({event:"advance"}));
const result = manual.run();
await settle();
for (let i=0;i<3;i++) engine.tick(1/120);
assert.deepEqual(await auto,{state:{count:3,last:3}});
assert.deepEqual(clock[0],{frame:1,delta:1/120});
assert.equal(manual.inspect().state,"running");
for (let frame=1;frame<=3;frame++) sequence.dispatch("advance",{frame});
assert.deepEqual(await result,{state:{count:3,last:3}});
detach();
engine.unregisterSurface(lifecycle);
assert.equal(realtime.getSurfaceCounts().lifecycle,0);
const interrupt = sequence.prepare(frames({surface:"tick"}));
const job = interrupt.run();
await settle();
interrupt.cancel();
await assert.rejects(job);
assert.equal(realtime.getSurfaceCounts().lifecycle,0);
