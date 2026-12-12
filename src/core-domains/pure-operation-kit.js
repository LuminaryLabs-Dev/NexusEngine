import { stableStringify } from "../foundation/stable-values.js";
import { createDomainKit } from "./domain-kit.js";

// Immutable operations keep their inputs and results outside Engine state.
export function createPureOperationKit(manifest, methods, config = {}) {
  const domain = manifest.id.slice(0, -4);
  const contract = Object.freeze({ id: manifest.id, responsibility: manifest.responsibility,
    methods: Object.freeze(Object.keys(methods)), deterministic: true, querySideEffects: false });
  function rejectMutation() { throw new TypeError(domain + " does not support raw mutation"); }
  return createDomainKit({
    id: manifest.id, domain, apiName: manifest.apiName, domainPath: manifest.domainPath,
    parentDomainPath: manifest.parentDomainPath, requires: manifest.requires, provides: manifest.provides,
    config, purpose: manifest.responsibility,
    createApi({ baseApi }) {
      return {
        ...methods, getContract: () => contract,
        configure: rejectMutation, update: rejectMutation, setDescriptor: rejectMutation, applyCommand: rejectMutation,
        loadSnapshot(value) {
          if (stableStringify(value) !== stableStringify(baseApi.getSnapshot())) rejectMutation();
          return baseApi.getSnapshot();
        }
      };
    }
  });
}
