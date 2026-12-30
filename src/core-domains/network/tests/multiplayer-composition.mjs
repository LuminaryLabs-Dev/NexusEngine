import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { createMultiplayerHost } from "nexusengine/kits/network/http/server";
import { createEngine } from "../../../index.js";
import { createNetworkDomain } from "../index.js";

const engine = createEngine({ domainKits: createNetworkDomain() });
assert.equal(engine.n.ownerOf("n:network"), "network-contract-kit");
assert.equal(engine.n.ownerOf("n:network:transport"), "network-transport-contract-kit");
assert.equal(engine.n.ownerOf("n:network:multiplayer"), "multiplayer-contract-kit");
assert.equal(engine.n.ownerOf("n:network:multiplayer:session"), "multiplayer-session-kit");
assert.equal(engine.n.ownerOf("n:network:multiplayer:authority"), "multiplayer-authority-kit");
assert.equal(engine.n.ownerOf("n:network:multiplayer:tick-sync"), "multiplayer-tick-sync-kit");
assert.equal(engine.n.ownerOf("n:network:multiplayer:replication"), "multiplayer-replication-kit");
assert.equal(engine.n.multiplayerContracts.protocolVersion, 1);
assert.equal(typeof engine.n.multiplayerReplication.acceptSnapshotEnvelope, "function");

const snapshot = Object.fromEntries(engine.n.apis().map(({ name }) => [name, engine.n[name].getSnapshot()]));
const restored = createEngine({ domainKits: createNetworkDomain() });
for (const [name, value] of Object.entries(snapshot)) restored.n[name].loadSnapshot(value);
assert.deepEqual(Object.fromEntries(restored.n.apis().map(({ name }) => [name, restored.n[name].getSnapshot()])), snapshot);

// Exercise the installed services over two independent streams. Hold a
// simulation tick open while the second player joins the session.
const signal = AbortSignal.timeout(8000);
let release, entered;
const paused = new Promise(resolve => { entered = resolve; });
const resume = new Promise(resolve => { release = resolve; });
let hold = true;
const host = createMultiplayerHost({
  path: "/room", tickRate: 40, maxPeers: 2, initialState: { total: 0, left: [] },
  applyInput(state, amount, id) { return { ...state, total: state.total + amount, last: id }; },
  leave(state, id) { return { ...state, left: [...state.left, id] }; },
  async tick(state) {
    if (hold && state.total === 3) {
      hold = false;
      entered();
      await resume;
    }
    return state;
  }
});
const server = createServer((req, res) => {
  if (!host.handle(req, res)) res.writeHead(404).end();
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const url = "http://127.0.0.1:" + server.address().port + "/room";
async function connect(room = url) {
  const response = await fetch(room + "/events", { signal });
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  async function next(matches = () => true) {
    for (;;) {
      while (!buffer.includes("\n\n")) {
        const { done, value } = await reader.read();
        assert.equal(done, false);
        buffer += value;
      }
      const end = buffer.indexOf("\n\n");
      const packet = JSON.parse(buffer.slice(0, end).split("data: ")[1]);
      buffer = buffer.slice(end + 2);
      if (matches(packet)) return packet;
    }
  }
  const { peerId, key } = await next();
  return {
    peerId, next, close: () => reader.cancel(),
    async send(inputs) {
      const reply = await fetch(room + "/input", {
        signal, method: "POST", headers: { Authorization: "Bearer " + key }, body: JSON.stringify(inputs)
      });
      return reply.json();
    }
  };
}

try {
  const a = await connect();
  const { tick } = await a.next();
  const first = { type: "input", peerId: a.peerId, tick, sequence: 0, input: 3 };
  const pending = a.send([first, first, { ...first, sequence: 2 }, { ...first, peerId: "host" }]);
  await Promise.race([paused, once(signal, "abort").then(() => signal.throwIfAborted())]);
  const b = await connect();
  assert.notEqual(a.peerId, b.peerId);
  assert.equal(host.snapshot().state.total, 0);
  release();
  assert.deepEqual((await pending).results.map(r => r.reason ?? r.ok), [true, "stale", "gap", "peer"]);
  const [one, two] = await Promise.all([a, b].map(client => client.next(p => p.state.peers.length === 2)));
  assert.deepEqual(one, two);
  assert.equal(two.state.state.total, 3);
  assert.equal(two.acknowledgements[a.peerId], 0);
  const second = { ...first, peerId: b.peerId, tick: two.tick, input: 5 };
  assert.equal((await a.send([second])).results[0].reason, "peer");
  assert.equal((await b.send([second])).results[0].ok, true);
  const shared = await a.next(p => p.state.state.total === 8);
  assert.equal(shared.state.state.last, b.peerId);
  await a.close();
  const remaining = await b.next(p => p.state.peers.length === 1 && p.state.state.left.length === 1);
  assert.deepEqual(remaining.state.state.left, [a.peerId]);
  assert.equal((await a.send([first])).reason, "session");
  const c = await connect();
  assert.notEqual(c.peerId, a.peerId);
  const recovered = await c.next();
  assert.equal(recovered.state.state.total, 8);
  assert.deepEqual(recovered.state.peers, [b.peerId, c.peerId]);
  await Promise.all([b.close(), c.close()]);
} finally {
  release();
  host.close();
  server.close();
  server.closeAllConnections();
}

// Exercise the same transport with a prepared composition and no game callbacks.
const session = await createEngine().open(new URL("../../../../examples/portable/sequences/Play.nexus", import.meta.url),
  { mount: false, inputs: { commands: [] } });
const room = createMultiplayerHost({ sequence: session.prepared, maxPeers: 2 });
const listener = createServer((req, res) => {
  if (!room.handle(req, res)) res.writeHead(404).end();
});
listener.listen(0, "127.0.0.1");
await once(listener, "listening");
try {
  const endpoint = "http://127.0.0.1:" + listener.address().port + "/network";
  const [a, b] = await Promise.all([connect(endpoint), connect(endpoint)]);
  const first = await a.next(p => p.state.peers.length === 2);
  const packet = { type: "input", peerId: a.peerId, sequence: 0, tick: first.tick };
  await a.send([{ ...packet, input: { type: "move", position: [6, 0, 0] } },
    { ...packet, sequence: 1, input: { type: "go", peerId: b.peerId, node: "post" } }]);
  const [one, two] = await Promise.all([a, b].map(client => client.next(p => p.acknowledgements[a.peerId] === 1)));
  assert.deepEqual(one, two);
  assert.deepEqual(one.state.state.players[b.peerId].position, [0, 0, 0]);
  assert.ok(Math.abs(one.state.state.players[a.peerId].position[0] - 3 / 20) < 1e-9);
  await Promise.all([a.close(), b.close()]);
} finally {
  room.close();
  listener.close();
  listener.closeAllConnections();
  session.dispose();
}

console.log("multiplayer-composition ok");
