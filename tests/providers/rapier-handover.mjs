// Executed in the isolated Kits installation, never from a sibling checkout.
import assert from "node:assert/strict";
export async function verifyRapierHandover(Rapier, { makeEngine, buildScene, addBody, attach }) {
  await Rapier.init();
  function createHost() {
    const engine = makeEngine();
    buildScene(engine, { gravity: [0, -9.81, 0] });
    addBody(engine, { id: "floor", type: "static", position: [0,-0.5,0],
      shape: {type: "box", halfExtents: [100,0.5,100]} });
    addBody(engine, { id: "box", position: [0,3,0] });
    return { engine, runtime: attach(engine,Rapier).runtime };
  }

  function advance(host, ticks) {
    for (let i=0; i<ticks; i++) host.engine.tick(1/60);
    const { physicsStep, physicsBodyRegistry } = host.engine.n;
    return { frame: physicsStep.getLastCompleted(), bodies: physicsBodyRegistry.listBodies() };
  }

  const live = createHost();
  const candidate = createHost();
  try {
    const expected = advance(live,4);
    for (let i=0; i<100; i++) {
      live.runtime.reset();
      assert.deepEqual(advance(live,4),expected);
    }
    // Stage on a separate host so registration and failed restore cannot disturb the live clock.
    const checkpoint = live.runtime.getSnapshot();
    const damaged = structuredClone(checkpoint);
    damaged.provider.nextStepId++;
    const before = candidate.runtime.getSnapshot();
    assert.throws(() => candidate.runtime.loadSnapshot(damaged));
    assert.deepEqual(candidate.runtime.getSnapshot(),before);
    assert.deepEqual(live.runtime.getSnapshot(),checkpoint);
    candidate.runtime.loadSnapshot(checkpoint);
    const control = advance(live,60);
    assert.deepEqual(advance(candidate,60),control);
    assert.equal(live.runtime.dispose(),true);
    assert.equal(live.runtime.dispose(),false);
    assert.throws(() => live.runtime.reset(),/disposed/);
    advance(candidate,1);
    console.log("Rapier 100 resets, rejected restore, 60 matching ticks and isolated handover passed.");
  } finally {
    live.runtime.dispose();
    candidate.runtime.dispose();
  }
}
