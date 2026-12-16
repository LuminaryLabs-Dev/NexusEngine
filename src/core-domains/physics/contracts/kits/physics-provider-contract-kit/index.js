import { canonicalizePortableValue } from "../../portable-value.js";
import { createRuntimeProvider, negotiateRuntime } from "./runtime.js";
import { createDomainKit } from "../../../../domain-kit.js";
import { getPhysicsProviderContract, inspectPhysicsProvider, validatePhysicsProvider } from "./contracts.js";

export {
  PHYSICS_PROVIDER_CONTRACT_SCHEMA,
  PHYSICS_PROVIDER_OPTIONAL_METHODS,
  PHYSICS_PROVIDER_REQUIRED_METHODS,
  getPhysicsProviderContract,
  inspectPhysicsProvider,
  inspectPhysicsProviderContract,
  validatePhysicsProvider
} from "./contracts.js";

export function createPhysicsProviderContractKit(config = {}) {
  return createDomainKit({
    ...config,
    manifestId: "physics-provider-contract-kit",
    id: config.id ?? "physics-provider-contract-kit",
    domain: "physics-provider-contract",
    domainPath: "n:physics:contracts",
    parentDomainPath: "n:physics",
    apiName: config.apiName ?? "physicsProviderContract",
    requires: ["n:physics"],
    provides: ["physics:provider-contract"],
    purpose: "Describe and validate backend Physics providers without owning a concrete solver.",
    owns: ["provider method contract", "provider capability inspection", "provider validation"],
    doesNotOwn: ["provider installation", "physics solver implementation", "renderer integration"],
    initialState: { contractRevision: 1 },
    services: ["provider-contract"],
    createApi({ baseApi }) {
      return {
        ...baseApi,
        getContract: getPhysicsProviderContract,
        loadSnapshot(value) {
          const snapshot=canonicalizePortableValue(value);
          const base=baseApi.getSnapshot();
          if (snapshot?.contractRevision!==1 || snapshot.id!==base.id || snapshot.domain!==base.domain ||
            !Number.isSafeInteger(snapshot.sequence) || snapshot.sequence<0 ||
            Object.keys(snapshot).some(key=>!Object.hasOwn(base,key))) throw new TypeError("Invalid provider contract snapshot");
          return baseApi.loadSnapshot(snapshot);
        },
        inspectProvider: inspectPhysicsProvider,
        negotiateRuntime,
        createRuntimeProvider,
        validateProvider: validatePhysicsProvider
      };
    },
    metadata: { rendererAgnostic: true, providerNeutral: true }
  });
}

export default createPhysicsProviderContractKit;
