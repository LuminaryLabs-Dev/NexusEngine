import { requireNonemptyText } from "../../../../../../foundation/contract-fields.js";
import { createSoftRespawnResult } from "./contracts.js";

// The supplied snapshot is the sole owner. Capture the position at the time
// of each action, even when a later command moves the same subject.
function spawnSubjects({ players, commands, points, spawn, reset }) {
  function vector(value) {
    if (!Array.isArray(value) || value.length !== 3 || !value.every(Number.isFinite))
      throw TypeError("Expected a finite subject position");
    return value.slice();
  }
  function place(subjectId, checkpoint) {
    if (!Object.hasOwn(points, checkpoint)) throw TypeError("Unknown checkpoint " + checkpoint);
    const [x, y, z] = vector(points[checkpoint]);
    const result = createSoftRespawnResult({}, { subjectId, pointId: checkpoint, point: { x, y, z } });
    const p = result.position;
    return { position: [p.x, p.y, p.z], checkpoint };
  }
  const next = structuredClone(players), actions = [];
  for (const [id, player] of Object.entries(next)) {
    if (reset) next[id] = place(id, spawn);
    else {
      vector(player.position);
      if (!Object.hasOwn(points, player.checkpoint)) throw TypeError("Unknown checkpoint");
    }
  }
  let engaged = false;
  for (const { type, peerId, position } of commands) {
    requireNonemptyText(peerId, "peerId");
    if (Object.hasOwn(Object.prototype, peerId) || peerId === "prototype") throw TypeError("Invalid peerId");
    const subject = Object.hasOwn(next, peerId) ? next[peerId] : null;
    switch (type) {
      case "join":
        if (!subject) next[peerId] = place(peerId, spawn);
        break;
      case "leave":
        delete next[peerId];
        break;
      case "respawn":
        if (subject) next[peerId] = place(peerId, subject.checkpoint);
        break;
      case "move": {
        const point = vector(position);
        if (subject && point.some((v, i) => subject.position[i] !== v)) {
          subject.position = point;
          engaged = true;
        }
        break;
      }
      case "act":
        if (subject) {
          actions.push({ peerId, position: subject.position.slice() });
          engaged = true;
        }
        break;
      default: throw TypeError("Unknown subject command");
    }
  }
  return { players: next, actions, engaged };
}

export function createSoftRespawnServices(baseApi) {
  return {
    spawnSubjects,
    recover(command = {}) {
      return baseApi.applyCommand(command, (state, request) => {
        const recovery = createSoftRespawnResult(state, request);
        return {
          patch: { recoveries: recovery.recoveryNumber, subjects: { ...(state.subjects ?? {}), [recovery.subjectId]: recovery }, lastRecovery: recovery },
          result: recovery,
          events: [{ name: "recovered", payload: { recovery } }]
        };
      });
    },
    getSubject: (subjectId) => baseApi.getState().subjects?.[String(subjectId)] ?? null
  };
}
