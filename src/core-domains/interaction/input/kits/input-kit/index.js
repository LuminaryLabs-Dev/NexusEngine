import { stableStringify } from "../../../../../foundation/stable-values.js";
import { createDomainKit } from "../../../../domain-kit.js";

export * from "./actions.js";
export * from "./bindings.js";
export * from "./contexts.js";
export * from "./intent.js";
export * from "./adapters.js";

export function createInputKit(config = {}) {
  return createDomainKit({
    ...config,

    manifestId: "input-contract-kit",
    id: config.id ?? "input-contract-kit",

    domainPath: config.domainPath ?? "n:interaction:input",

    parentDomainPath: config.parentDomainPath ?? "n:interaction",
    domain: "input",

    apiName: config.apiName ?? "input",
    purpose: "Semantic input actions, axes, contexts, bindings, dead zones, and adapter boundaries.",
    owns: ["action sets", "actions", "axes", "bindings", "contexts", "pressed/held/released state", "device adapter boundaries"],
    doesNotOwn: ["movement policy", "interaction results", "platform-specific input UI"],
    descriptors: {
      actions: config.actions ?? {},
      bindings: config.bindings ?? {},
      contexts: config.contexts ?? {},
      ...(config.descriptors ?? {})
    },
    createApi(context) {
      const { baseApi } = context;
      return {
        ...config.createApi?.(context),
        registerActionSet({ id, priority = 0, actions = [] } = {}) {
          if (typeof id !== "string" || !id.trim() || !Number.isSafeInteger(priority) ||
              priority < 0 || priority > 0xffffffff || !Array.isArray(actions))
            throw new TypeError("Invalid input action set.");
          id = id.trim();
          const seen = new Set();
          const entries = Array.from(actions, ({ id, type, subactionPaths = [] }) => {
            if (typeof id !== "string" || !id.trim() || seen.has(id) || typeof type !== "string" ||
                !type.trim() || !Array.isArray(subactionPaths) ||
                Array.from(subactionPaths).some(path => typeof path !== "string" || !path.trim()))
              throw new TypeError("Invalid or duplicate input action.");
            seen.add(id);
            return { id, type, subactionPaths: [...subactionPaths].sort() };
          }).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
          const record = { id, priority, actions: entries };
          const sets = baseApi.getDescriptors("actionSets") ?? {};
          if (Object.hasOwn(sets, id)) {
            if (stableStringify(sets[id]) !== stableStringify(record))
              throw new TypeError(`Input action set content conflict: ${id}.`);
            return sets[id];
          }
          baseApi.setDescriptor("actionSets", id, record);
          return record;
        }
      };
    },
    metadata: {
      ...(config.metadata ?? {}),
      piecesFirst: true
    }
  });
}
