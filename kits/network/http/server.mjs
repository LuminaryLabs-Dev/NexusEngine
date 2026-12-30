import { randomUUID } from "node:crypto";
import { createEngine } from "nexusengine";
import { createNetworkDomain } from "nexusengine/domains/network";

const unchanged = state => state;
function reply(res, status, body) {
  if (res.destroyed || res.writableEnded) return;
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

// One local, same-origin session. Only the HTTP provider holds streams and keys.
function createTransport(maxPeers, enqueue) {
  let streams, nextId = 0;
  const provider = {
    id: "http-event-stream",
    capabilities: { control: "reliable", realtime: "latest-snapshot" },
    initialize() { streams ??= new Map(); },
    createSession(path) {
      if (typeof path !== "string" || !path.startsWith("/") || path.endsWith("/"))
        throw new TypeError("Use a session path such as /network/room");
      return { events: path + "/events", input: path + "/input" };
    },
    joinSession(res) {
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store" });
      if (streams.size >= maxPeers) return res.end("event: full\ndata: {}\n\n");
      const peerId = "p" + ++nextId;
      const key = randomUUID();
      streams.set(peerId, { res, key });
      res.once("close", () => {
        if (streams.delete(peerId)) enqueue(peerId, "control", "leave");
      });
      enqueue(peerId, "control", "join");
      provider.sendControl(peerId, { peerId, key });
    },
    sendControl(peerId, welcome) {
      streams.get(peerId).res.write("event: welcome\ndata: " + JSON.stringify(welcome) + "\n\n");
    },
    sendRealtime(peers, snapshot) {
      const message = "data: " + JSON.stringify(snapshot) + "\n\n";
      for (const id of peers) {
        const res = streams.get(id)?.res;
        // Every frame is complete. Skip slow readers instead of accumulating frames.
        if (res && !res.writableNeedDrain) res.write(message);
      }
    },
    async receive(req, res) {
      const connection = [...streams].find(([, stream]) => req.headers.authorization === "Bearer " + stream.key);
      if (!connection) return reply(res, 403, { ok: false, reason: "session" });
      const [peerId] = connection;
      const chunks = [];
      let size = 0;
      try {
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 8192) return reply(res, 413, { ok: false, reason: "size" });
          chunks.push(chunk);
        }
        const inputs = JSON.parse(Buffer.concat(chunks).toString());
        if (!Array.isArray(inputs) || !inputs.length || inputs.length > 16 ||
            inputs.some(p => p?.type !== "input" || typeof p.peerId !== "string" || !p.peerId.trim() ||
              !Number.isSafeInteger(p.sequence) || p.sequence < 0 || !Number.isSafeInteger(p.tick) ||
              p.tick < 0 || p.input === undefined)) throw new TypeError("Invalid input batch");
        if (!streams.has(peerId)) return reply(res, 403, { ok: false, reason: "session" });
        enqueue(peerId, "realtime", inputs, res);
      } catch {
        reply(res, 400, { ok: false, reason: "input" });
      }
    },
    getStats() { return { connected: streams.size }; },
    close(peerId) { streams.get(peerId)?.res.end(); },
    reset() {
      for (const id of streams.keys()) provider.close(id);
      streams.clear();
    },
    dispose() { provider.reset(); }
  };
  return provider;
}

export function createMultiplayerHost({
  path = "/network", initialState = {}, sequence, inputs = {}, applyInput, join = unchanged, leave = unchanged,
  tick = unchanged, tickRate = 20, maxPeers = 8, onError = console.error
}) {
  if (!Number.isSafeInteger(maxPeers) || maxPeers < 1 || !Number.isFinite(tickRate) || tickRate <= 0 ||
      (sequence ? typeof sequence.run !== "function" || applyInput !== undefined ||
        tick !== unchanged || join !== unchanged || leave !== unchanged : typeof applyInput !== "function")) throw new TypeError("Invalid network host configuration");
  const engine = createEngine({ domainKits: createNetworkDomain(), tick: { maxDelta: 1 / tickRate } });
  const { multiplayerContracts: protocol, multiplayerAuthority: authority,
    multiplayerReplication: replication, networkTransport } = engine.n;
  const host = authority.assignAuthority(authority.createAuthorityRecord(), {
    peerId: "host", role: "host", stateKeys: ["state"]
  });
  const members = new Map(), requests = new Map();
  let queue = protocol.createInboundQueue(), running = false, closed = false;
  let frame = { state: networkTransport.assertPortableMessage(initialState), peers: [], tick: 0, revision: 0,
    hostPeerId: host.owners.state, acknowledgements: {} };
  const transport = createTransport(maxPeers, (peerId, channel, payload, res) => {
    if (res && requests.size >= 64) return reply(res, 429, { ok: false, reason: "busy" });
    const order = queue.nextOrder;
    queue = protocol.enqueueInbound(queue, { peerId, channel, payload });
    if (res) requests.set(order, res);
  });
  networkTransport.validateProvider(transport);
  transport.initialize();
  const routes = transport.createSession(path);

  // Detach the arrivals before awaiting a native Sequence. New arrivals belong
  // to the following tick and may not change the frame being committed.
  async function advance() {
    if (running || (!members.size && !queue.messages.length)) return;
    running = true;
    try {
      const drained = protocol.drainInbound(queue);
      queue = drained.queue;
      const receipts = [], commands = [];
      let state = structuredClone(frame.state);
      function deliver(type, peerId, input) {
        if (sequence) {
          commands.push(type === "input" ? { type, peerId, input } : { type, peerId });
        } else if (type === "input") state = applyInput(state, input, peerId);
        else state = (type === "join" ? join : leave)(state, peerId);
      }
      for (const { order, peerId, channel, payload } of drained.messages) {
        if (channel === "control") {
          if (payload === "join") {
            const grant = authority.assignAuthority(host, { peerId, role: "client" });
            members.set(peerId, { grant, record: replication.createReplicationRecord() });
            deliver("join", peerId);
          } else if (members.delete(peerId)) deliver("leave", peerId);
          continue;
        }
        const member = members.get(peerId);
        const results = payload.map(packet => {
          if (member?.grant.roles[peerId] !== "client") return { ok: false, reason: "peer" };
          const result = replication.acceptInputEnvelope(member.record, packet, {
            peerId, contiguous: true, minTick: Math.max(0, frame.tick - Math.ceil(2 * tickRate)), maxTick: frame.tick
          });
          member.record = result.record;
          if (!result.accepted) return { ok: false, reason: result.reason };
          deliver("input", peerId, result.envelope.input);
          return { ok: true, sequence: packet.sequence };
        });
        receipts.push({ order, results });
      }
      const peers = [...members.keys()];
      const dt = 1 / tickRate;
      state = sequence ? (await sequence.run({ ...inputs, state, commands, dt })).state : await tick(state, dt);
      if (closed) return;
      engine.tick(dt);
      const acknowledgements = Object.fromEntries(peers.map(id =>
        [id, members.get(id).record.acknowledgedInputByPeer[id] ?? -1]));
      const snapshot = replication.createSnapshotEnvelope({
        sequence: frame.revision + 1, tick: engine.clock.frame, acknowledgements,
        state: { peers, state, hostPeerId: host.owners.state }
      });
      frame = { ...snapshot.state, tick: snapshot.tick, revision: snapshot.sequence, acknowledgements };
      transport.sendRealtime(peers, snapshot);
      for (const { order, results } of receipts) {
        reply(requests.get(order), 200, { results });
        requests.delete(order);
      }
    } catch (error) {
      close();
      onError(error);
    } finally {
      running = false;
    }
  }
  const timer = setInterval(advance, 1000 / tickRate);
  function close() {
    if (closed) return;
    closed = true;
    clearInterval(timer);
    transport.dispose();
    for (const res of requests.values()) reply(res, 503, { ok: false, reason: "closed" });
    requests.clear();
    members.clear();
  }
  function handle(req, res) {
    const events = req.url === routes.events && req.method === "GET";
    if (!events && !(req.url === routes.input && req.method === "POST")) return false;
    const origin = (req.socket.encrypted ? "https://" : "http://") + req.headers.host;
    if (closed) reply(res, 503, { ok: false, reason: "closed" });
    else if (req.headers.origin && req.headers.origin !== origin)
      reply(res, 403, { ok: false, reason: "origin" });
    else if (events) transport.joinSession(res);
    else void transport.receive(req, res);
    return true;
  }
  return { handle, close, snapshot: () => structuredClone(frame), getStats: transport.getStats };
}
