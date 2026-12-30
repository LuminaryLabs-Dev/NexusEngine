import {
  acceptSnapshotEnvelope, assertPortableMessage, createInputEnvelope, createReplicationRecord, createSessionRecord, transitionSession
} from "nexusengine/domains/network";

export function connectMultiplayer({ path = "/network", onSnapshot = () => {}, onStatus = () => {} }) {
  const events = new EventSource(path + "/events");
  let session = transitionSession(createSessionRecord({ sessionId: path }), "connecting");
  let current = null;
  onStatus("connecting");

  function detach() {
    if (!current) return;
    current.controller.abort();
    for (const entry of current.queue) entry.resolve({ ok: false, reason: "disconnected" });
    current = null;
  }
  function close(status = "closed") {
    if (session.phase === "closed") return;
    events.close();
    detach();
    session = transitionSession(session, "closed");
    onStatus(status);
  }
  events.addEventListener("full", () => close("full"));
  events.onerror = () => {
    if (session.phase === "closed") return;
    if (events.readyState === EventSource.CLOSED) return close("disconnected");
    detach();
    if (session.phase !== "connection-lost") {
      session = transitionSession(session, "connection-lost");
      onStatus("disconnected");
    }
  };
  events.addEventListener("welcome", event => {
    const { peerId, key } = JSON.parse(event.data);
    if (session.phase === "connection-lost") session = transitionSession(session, "connecting");
    session = transitionSession(session, "syncing", { localPeerId: peerId });
    current = { peerId, key, controller: new AbortController(), record: createReplicationRecord(),
      sequence: 0, tick: 0, queue: [], sending: false };
  });
  events.onmessage = event => {
    if (!current) return;
    const result = acceptSnapshotEnvelope(current.record, JSON.parse(event.data));
    current.record = result.record;
    if (!result.accepted) return;
    const { state, tick, sequence, acknowledgements } = result.envelope;
    current.tick = tick;
    if (session.phase === "syncing") {
      session = transitionSession(session, "ready");
      onStatus("connected");
    }
    if (current) onSnapshot({ ...state, tick, revision: sequence, acknowledgements }, current.peerId);
  };

  // One request in flight per peer. Batch bursts while a native tick completes.
  async function flush(peer) {
    if (peer.sending) return;
    peer.sending = true;
    while (current === peer && peer.queue.length) {
      const batch = peer.queue.splice(0, 16);
      try {
        const packets = batch.map(({ input, tick }, i) =>
          createInputEnvelope({ peerId: peer.peerId, sequence: peer.sequence + i, tick, input }));
        const response = await fetch(path + "/input", {
          method: "POST", signal: peer.controller.signal,
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + peer.key },
          body: JSON.stringify(packets)
        });
        const body = await response.json();
        if (response.ok) peer.sequence += body.results.filter(r => r.ok).length;
        batch.forEach(({ resolve }, i) => resolve(response.ok ? body.results[i] : body));
      } catch {
        for (const { resolve } of batch) resolve({ ok: false, reason: "disconnected" });
        // An interrupted POST might already have committed. Never reuse that identity.
        if (current === peer) close("disconnected");
      }
    }
    peer.sending = false;
  }
  function send(input) {
    if (session.phase !== "ready") return Promise.resolve({ ok: false, reason: "disconnected" });
    if (current.queue.length >= 64) return Promise.resolve({ ok: false, reason: "busy" });
    try { input = assertPortableMessage(input); }
    catch { return Promise.resolve({ ok: false, reason: "input" }); }
    return new Promise(resolve => {
      current.queue.push({ input, tick: current.tick, resolve });
      void flush(current);
    });
  }
  return { send, close: () => close(), get peerId() { return current?.peerId ?? null; } };
}
