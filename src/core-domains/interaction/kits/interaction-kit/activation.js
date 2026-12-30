export function createActivationProgress(config = {}) {
  const target = Math.max(1, Number(config.target ?? config.required ?? 1));
  const progress = Math.max(0, Number(config.progress ?? 0));
  return Object.freeze({
    id: config.id ?? "activation",
    targetId: config.targetId ?? null,
    progress,
    target,
    complete: progress >= target,
    metadata: Object.freeze({ ...(config.metadata ?? {}) })
  });
}

// The host supplies identity and lifecycle commands. Only named input fields
// cross from a peer into the actions selected by the composition.
export function resolveCommands({ commands, bindings }) {
  const result = [], claimed = new Map();
  for (const command of commands) {
    if (command.type !== "input") {
      result.push(structuredClone(command));
      continue;
    }
    const { peerId, input } = command;
    if (typeof input?.type !== "string" || !Object.hasOwn(bindings, input.type)) continue;
    const { action, fields = [], group } = bindings[input.type];
    if (group != null) {
      if (!claimed.has(peerId)) claimed.set(peerId, new Set());
      if (claimed.get(peerId).has(group)) continue;
      claimed.get(peerId).add(group);
    }
    const args = fields.filter(key => Object.hasOwn(input, key)).map(key => [key, structuredClone(input[key])]);
    result.push({ ...Object.fromEntries(args), type: action, peerId });
  }
  return result;
}
