// Reusable for an installed backend with the metre / right-handed runtime profile.
// Inject factories from the consumer so this suite never resolves a source-tree engine.
import assert from "node:assert/strict";

export async function verifyPhysicsRuntime({
  makeEngine, buildScene, addBody, createProvider, createAdapter,
  fallback = "reject", fixedDelta = 1/120, memoryBytes
}) {
  const engine = makeEngine(), {n} = engine;
  buildScene(engine, {gravity:[0,-9.81,0]});
  addBody(engine,{id:"floor",type:"static",position:[0,-0.5,0],
    shape:{type:"box",halfExtents:[8,0.5,8]}});
  addBody(engine,{id:"sensor",type:"static",position:[0,1.75,0],sensor:true,
    shape:{type:"box",halfExtents:[2,0.05,2]}});
  addBody(engine,{id:"ball",position:[0,2.75,0],shape:{type:"sphere",radius:0.5},sleep:false});
  const raw = await createProvider(engine);
  const provider = n.physicsProviderContract.createRuntimeProvider(raw,{fixedDelta,fallback,queries:["raycast"]});
  let runtime;
  try {
    const receipt = provider.initialize();
    n.physicsInstallation.install({operationId:"install",providerId:provider.id});
    n.physicsStartup.begin({operationId:"start"});
    n.physicsStartup.complete({operationId:"ready",providerReceipt:receipt});
    runtime = createAdapter({engine,provider,worldId:"world",fixedDelta});
    const ball = ()=>n.physicsBodyRegistry.getBody("ball");
    const tick = ()=>engine.tick(fixedDelta);
    const events = [], times = [], memory = [];
    const checkpoint = runtime.getSnapshot();
    assert.throws(()=>engine.tick(fixedDelta/2));
    assert.deepEqual(runtime.getSnapshot(),checkpoint);
    tick();
    assert.ok(Math.abs(ball().velocity.linear[1]+9.81*fixedDelta)<1e-5);
    const first = ball();
    // Compare steady-state allocation after warmup, not initial module allocation.
    for (let i=0;i<40;i++) {
      runtime.reset();
      tick();
      assert.deepEqual(ball(),first);
      if (i%10===9 && memoryBytes) memory.push(memoryBytes());
    }
    if (memory.length) {
      assert.ok(memory.every(Number.isSafeInteger));
      assert.ok(memory.at(-1) <= memory[0]+65536,"backend storage grew by more than one WASM page");
    }
    runtime.reset();
    let mid;
    for (let i=0;i<180;i++) {
      const begin = performance.now();
      tick();
      times.push(performance.now()-begin);
      events.push(...runtime.getFrame().events.map(e=>e.type));
      assert.equal(provider.getFrame().stepId,i);
      if (i===59) mid = JSON.parse(JSON.stringify(runtime.getSnapshot()));
    }
    for (const type of ["sensor.enter","sensor.exit","contact.enter"])
      assert.equal(events.filter(e=>e===type).length,1,type);
    assert.ok(events.indexOf("sensor.enter")<events.indexOf("sensor.exit"));
    assert.ok(Math.abs(ball().pose.position[1]-0.5)<0.015);
    assert.ok(Math.abs(ball().velocity.linear[1])<0.01);
    assert.deepEqual(runtime.getTransforms().ball.position,ball().pose.position);
    const ray = runtime.query({type:"raycast",origin:[0,5,0],direction:[0,-1,0],maxDistance:8});
    assert.equal(ray.bodyId,"ball");
    const expected = {state:ball(), frame:provider.getFrame()};
    const damaged = structuredClone(mid);
    damaged.provider.bodies.pop();
    assert.throws(()=>runtime.loadSnapshot(damaged));
    assert.deepEqual({state:ball(),frame:provider.getFrame()},expected);
    runtime.loadSnapshot(mid);
    for (let i=60;i<180;i++) tick();
    assert.deepEqual({state:ball(),frame:provider.getFrame()},expected);
    times.sort((a,b)=>a-b);
    return {profile:provider.getProfile(),ticks:180,replayTicks:120,resets:40,
      events:events.filter(t=>!t.endsWith(".stay")),backendBytes:memory,
      hostTickMedianMs:times[89],hostTickP95Ms:times[170]};
  } finally {
    if (runtime) {
      assert.equal(runtime.dispose(),true);
      assert.equal(runtime.dispose(),false);
      assert.throws(()=>provider.getFrame());
    } else provider.dispose();
  }
}
