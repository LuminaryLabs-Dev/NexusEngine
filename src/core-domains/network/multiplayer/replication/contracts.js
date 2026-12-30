import { clonePortable, nonNegativeInteger, textId } from "../../portable.js";
export function createReplicationRecord() { return { lastInputByPeer: {}, lastSnapshotSequence: -1, acknowledgedInputByPeer: {}, rejected: 0 }; }
export function createInputEnvelope({ peerId, sequence, tick, input }) { return { type: "input", peerId: textId(peerId, "Input peer"), sequence: nonNegativeInteger(sequence, "Input sequence"), tick: nonNegativeInteger(tick, "Input tick"), input: clonePortable(input, "Input payload") }; }
export function createSnapshotEnvelope({ sequence, tick, acknowledgements = {}, state, hash = null }) { return { type: "snapshot", sequence: nonNegativeInteger(sequence, "Snapshot sequence"), tick: nonNegativeInteger(tick, "Snapshot tick"), acknowledgements: clonePortable(acknowledgements, "Snapshot acknowledgements"), state: clonePortable(state, "Snapshot state"), hash: hash == null ? null : textId(hash, "Snapshot hash") }; }

// A reliable host can bind input to its transport peer and current simulation
// window. Unreliable channels can still accept gaps in sequence numbers.
export function acceptInputEnvelope(record, envelope, { peerId, minTick, maxTick, contiguous = false } = {}) {
  const current = clonePortable(record, "Replication record");
  const input = createInputEnvelope(envelope);
  const reject = reason => ({ accepted: false, reason, record: { ...current, rejected: current.rejected + 1 } });
  if (peerId !== undefined && input.peerId !== textId(peerId, "Transport peer")) return reject("peer");
  const last = Object.hasOwn(current.lastInputByPeer, input.peerId) ? current.lastInputByPeer[input.peerId] : -1;
  if (input.sequence <= last) return reject("stale");
  if (contiguous && input.sequence !== last + 1) return reject("gap");
  if (minTick !== undefined && input.tick < nonNegativeInteger(minTick, "Earliest input tick")) return reject("stale");
  if (maxTick !== undefined && input.tick > nonNegativeInteger(maxTick, "Latest input tick")) return reject("future");
  return {
    accepted: true,
    envelope: input,
    record: {
      ...current,
      lastInputByPeer: { ...current.lastInputByPeer, [input.peerId]: input.sequence },
      acknowledgedInputByPeer: { ...current.acknowledgedInputByPeer, [input.peerId]: input.sequence }
    }
  };
}

export function acceptSnapshotEnvelope(record, envelope) { const current = clonePortable(record, "Replication record"); const snapshot = createSnapshotEnvelope(envelope); if (snapshot.sequence <= current.lastSnapshotSequence) return { accepted: false, reason: "stale", record: { ...current, rejected: current.rejected + 1 } }; return { accepted: true, envelope: snapshot, record: { ...current, lastSnapshotSequence: snapshot.sequence, acknowledgedInputByPeer: { ...current.acknowledgedInputByPeer, ...snapshot.acknowledgements } } }; }
