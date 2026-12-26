import assert from "node:assert/strict";
import { createEngine } from "nexusengine";
import { createDiagnosticsKit } from "nexusengine/domains/diagnostics";

const engine = createEngine({ kits:[createDiagnosticsKit()] });
const { sequence, realtime } = engine.n;
const wait = () => new Promise(resolve => setImmediate(resolve));
const spec = { id:"collect", version:"1", inputs:{ report:"string" }, flow:"Linear",
  steps:[
    { id:"start", use:"realtime.watch", config:{ event:"PlayerMoved" } },
    { id:"cargo", use:"realtime.watch", config:{ event:"CargoPickedUp",
      write:{ count:"+1", last:"$event.payload.id" }, until:{ path:"state.count", gte:3 } } },
    { id:"log", use:"diagnostics.mark", bind:{ entry:"cargo.state" } },
    { id:"finish", use:"realtime.emit", bind:{ type:"input.report", payload:"cargo.state" } },
  ], outputs:{ cargo:"cargo.state" } };
const received = [];
const off = sequence.subscribe("GameFinished", e => received.push(e.payload));
const session = sequence.prepare(spec);
const history = [];
const unlisten = session.subscribe(e => history.push(e.status));
const first = session.run({ report:"GameFinished" });
await wait();
sequence.dispatch("PlayerMoved");
await wait();
sequence.dispatch("CargoPickedUp", {id:"one"});
const snapshot = session.snapshot();
session.cancel();
await assert.rejects(first);
const second = session.restore(snapshot);
await wait();
for (const id of ["two","three","extra"]) sequence.dispatch("CargoPickedUp", {id});
assert.deepEqual(await second, {cargo:{count:3,last:"three"}});
assert.deepEqual(received,[{ count:3,last:"three" }]);
assert.equal(engine.n.diagnostics.getState().lastMark.count,3);
assert.equal(engine.clock.frame, 0);
assert(history.includes("cancelled"));
assert.equal(history.at(-1), "finished");
off();
unlisten();
assert.equal(realtime.events.listenerCount(),0);
