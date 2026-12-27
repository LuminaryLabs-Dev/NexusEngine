import { stableStringify } from "../foundation/stable-values.js";
import { migrateSnapshotCatalog } from "./manifest-kit-contract.js";
import { createDomainKit } from "./domain-kit.js";

// Immutable operations keep their inputs and results outside Engine state.
export function createPureOperationKit(manifest, methods, config = {}, bindings = []) {
  // Only explicitly contracted methods enter portable documents.
  const operations = bindings.map(({ id, version = "1", method, inputs, output, type }) => {
    const call = methods[method], names = Object.keys(inputs);
    if (!Object.hasOwn(methods, method) || typeof call !== "function")
      throw TypeError("Unknown public method " + method);
    return {
      id, version, pure: true, inputs, outputs: { [output]: type },
      execute: values => ({ [output]: call(...names.map(name => values[name])) }),
    };
  });
  // The immutable contract already lists the complete callable math surface.
  // Keep named bindings in preference to an equivalent positional call.
  for (const [method,call] of Object.entries(methods)) {
    if (typeof call !== "function" || bindings.some(binding=>binding.method===method)) continue;
    operations.push({
      id: manifest.apiName+"."+method, version:"1", pure:true,
      inputs:{args:"array"}, outputs:{value:"data"}, revision: Function.prototype.toString.call(call),
      execute:({args})=>({value:call(...args) ?? null}),
    });
  }
  const domain = manifest.id.slice(0, -4);
  const contract = Object.freeze({ id: manifest.id, responsibility: manifest.responsibility,
    methods: Object.freeze(Object.keys(methods)), deterministic: true, querySideEffects: false });
  function rejectMutation() { throw new TypeError(domain + " does not support raw mutation"); }
  return createDomainKit({
    id: manifest.id, domain, apiName: manifest.apiName, domainPath: manifest.domainPath,
    parentDomainPath: manifest.parentDomainPath, requires: manifest.requires, provides: manifest.provides,
    ...(operations.length && { operations }),
    config, purpose: manifest.responsibility,
    createApi({ baseApi }) {
      return {
        ...methods, getContract: () => contract,
        configure: rejectMutation, update: rejectMutation, setDescriptor: rejectMutation, applyCommand: rejectMutation,
        loadSnapshot(value) {
          const installed = baseApi.getSnapshot();
          if (stableStringify(migrateSnapshotCatalog(value, installed)) !== stableStringify(installed)) rejectMutation();
          return installed;
        }
      };
    }
  });
}
