import { createDomainKit } from "../../../domain-kit.js";

export function createRuntimeLifecycleKit(config = {}) {
  return createDomainKit({
    ...config,
    operations: [{
      id: "runtime.installKit", version: "1", inputs: {}, outputs: { id: "string" },
      validateConfig({ id }) {
        if (typeof id !== "string" || !Object.hasOwn(config.providers ?? {}, id) ||
            typeof config.providers[id] !== "function") throw TypeError("Unavailable kit " + id);
      },
      execute(_, { config: { id, options }, engine }) {
        if (!engine.kits.some(kit => kit.id === id)) {
          const kit = config.providers[id](options ?? {});
          if (kit.id !== id) throw TypeError("Kit identity mismatch " + id);
          engine.installKit(kit);
        }
        return { id };
      },
    }, ...(config.operations ?? [])],
    manifestId: "runtime-lifecycle-kit",
    id: "runtime-lifecycle-kit",
    domain: "runtime",
    domainPath: "n:runtime",
    apiName: "runtime",
    provides: ["n:runtime", "runtime:lifecycle", "runtime:kit-installation"],
    purpose: "Own deterministic runtime lifecycle and Kit installation receipts.",
    initialState: {
      status: "ready",
      installationReceipts: []
    },
    createApi({ baseApi, engine }) {
      return {
        commitOperation: options => engine.commitOperation(options),
        operationDiagnostics: () => engine.getOperationDiagnostics(),
        getStatus: () => baseApi.getState().status,
        recordInstallation(receipt = {}) {
          const state = baseApi.getState();
          const normalized = structuredClone(receipt);
          const receipts = [...state.installationReceipts];
          const existing = receipts.find((entry) => entry.id === normalized.id);
          if (existing) {
            if (JSON.stringify(existing) === JSON.stringify(normalized)) return structuredClone(existing);
            throw new Error(`Runtime installation receipt ${normalized.id} already exists with different content.`);
          }
          receipts.push(normalized);
          receipts.sort((left, right) => String(left.id).localeCompare(String(right.id)));
          baseApi.update({ installationReceipts: receipts }, "updated");
          return structuredClone(normalized);
        },
        listInstallations: () => structuredClone(baseApi.getState().installationReceipts)
      };
    }
  });
}

export default createRuntimeLifecycleKit;
