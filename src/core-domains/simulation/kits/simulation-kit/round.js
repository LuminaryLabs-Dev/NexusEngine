import { booleanValue, requireNumber, requireNonemptyText } from "../../../../foundation/contract-fields.js";
import { createCooldownTimer } from "./timers.js";

// The composition carries route cursors alongside the portable round state.
export function roundInputs({ state, commands, config }) {
  const { navigation, spawn, items, exit, seconds } = config;
  const points = new Map();
  for (const { id, position } of navigation.nodes) {
    requireNonemptyText(id, "node id");
    if (points.has(id)) throw TypeError("Duplicate node " + id);
    if (!Array.isArray(position) || position.length !== 3 || !position.every(Number.isFinite))
      throw TypeError("Expected a finite position for " + id);
    points.set(id, position.slice());
  }
  function locate(id) {
    if (!points.has(id)) throw TypeError("Missing route node " + id);
    return points.get(id);
  }
  locate(spawn);
  const targets = items.map(({ id, node }) => ({ id, node, position: locate(node) }));
  const { players = {}, phase = "ready", remaining = seconds, collected = [] } = state;
  requireNumber(seconds, "seconds", { minimum: 0, exclusiveMinimum: true });
  requireNumber(remaining, "remaining", { minimum: 0, maximum: seconds });
  if (!["ready", "playing", "won", "lost"].includes(phase)) throw TypeError("Invalid round phase");
  const terminal = phase === "won" || phase === "lost";
  // A restart starts a clean tick. Continue to deliver membership changes
  // after a result, but never carry a late move or action into the new round.
  for (const command of commands) {
    requireNonemptyText(command?.peerId, "peerId");
    if (Object.hasOwn(Object.prototype, command.peerId) || command.peerId === "prototype")
      throw TypeError("Invalid peerId");
  }
  const reset = terminal && commands.some(c => c.type === "restart" && Object.hasOwn(players, c.peerId));
  const routes = terminal ? {} : structuredClone(state.routes ?? {});
  const members = new Set(Object.keys(players)), interrupted = new Set();
  const requests = [], transitions = [];
  for (const command of commands) {
    const { type, peerId } = command;
    if (type === "join") members.add(peerId);
    else if (type === "leave") members.delete(peerId);
    else if (type === "restart") continue;
    else if (type === "go" || type === "step") {
      if (!terminal && members.has(peerId))
        requests.push({ ...command, from: players[peerId]?.checkpoint ?? spawn });
      continue;
    } else if (!["move", "act", "respawn"].includes(type)) throw TypeError("Unknown round command");
    else if (terminal) continue;
    if (type === "leave" || type === "respawn" || type === "move") {
      delete routes[peerId];
      interrupted.add(peerId);
    }
    transitions.push(command);
  }
  return {
    navigation, routes, requests: requests.filter(c => !interrupted.has(c.peerId)),
    speed: requireNumber(config.speed ?? 1, "speed", { minimum: 0 }),
    players: structuredClone(players), commands: transitions, reset, spawn,
    points: Object.fromEntries(points), targets, exit: locate(exit),
    phase: reset ? "ready" : phase, remaining: reset ? seconds : remaining,
    collected: reset ? [] : collected.slice(), running: !reset && phase === "playing",
    radius: requireNumber(config.radius ?? 1, "radius", { minimum: 0 }),
    ordered: booleanValue(config.ordered, "ordered", false),
    checkpoint: booleanValue(config.checkpoint, "checkpoint", false)
  };
}

export function countdown({ remaining, dt, running }) {
  requireNumber(remaining, "remaining", { minimum: 0 });
  requireNumber(dt, "dt", { minimum: 0 });
  const clock = createCooldownTimer({ remainingSeconds: remaining });
  const left = clock.tick(running ? dt : 0).remainingSeconds;
  // A fixed step such as 0.05 s must expire on its deadline, not a tick later.
  const next = running && dt > 0 && left < 1e-9 ? 0 : left;
  return { remaining: next, expired: remaining > 0 && next === 0 };
}

export function markCheckpoints({ players, marks }) {
  const next = structuredClone(players);
  for (const { peerId, node } of marks) {
    if (Object.hasOwn(next, peerId))
      next[peerId].checkpoint = requireNonemptyText(node, "checkpoint");
  }
  return next;
}

export function withinReach({ actions, target, radius }) {
  requireNumber(radius, "radius", { minimum: 0 });
  return actions.some(({ position }) => Math.hypot(
    target[0] - position[0], target[1] - position[1], target[2] - position[2]
  ) <= radius);
}

export function resolveRound({ state, phase, running, won, expired }) {
  // Actions occur at the start of the interval. A valid finish therefore
  // takes precedence over expiry in the same tick.
  if (phase === "ready" || phase === "playing")
    phase = won ? "won" : expired ? "lost" : running ? "playing" : phase;
  const next = { ...structuredClone(state), phase };
  if (next.routes && (phase === "won" || phase === "lost" || !Object.keys(next.routes).length))
    delete next.routes;
  return next;
}

export const roundOperations = [
  {
    id: "simulation.roundInputs", service: "simulation", method: "roundInputs", version: "1", revision: "2", pure: true,
    inputs: { state: "object", config: "object", commands: "array" },
    outputs: {
      navigation: "object", routes: "object", requests: "array", speed: "number",
      players: "object", commands: "array", reset: "boolean", spawn: "string",
      points: "object", targets: "array", exit: "vector3", phase: "string",
      remaining: "number", collected: "array", running: "boolean", radius: "number",
      ordered: "boolean", checkpoint: "boolean"
    },
    execute: (input, run) => run.engine.n.simulation.roundInputs(input)
  },
  {
    id: "simulation.countdown", service: "simulation", method: "countdown", version: "1", revision: "1", pure: true,
    inputs: { remaining: "number", dt: "number", running: "boolean" },
    outputs: { remaining: "number", expired: "boolean" },
    execute: (input, run) => run.engine.n.simulation.countdown(input)
  }
];
