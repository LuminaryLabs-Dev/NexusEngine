import { createDomainKit } from "./domain-kit.js";

// A calculation exposes its existing functions directly. Only a port contract
// with a different public result or name needs an explicit projection.
export function defineCalculation(manifest, methods, projections = []) {
  const contract = Object.freeze({ id: manifest.id, responsibility: manifest.responsibility,
    methods: Object.freeze(Object.keys(methods)), deterministic: true, querySideEffects: false });
  const operations = projections.map(({ id, version = "1", method, inputs, output, type }) => {
    const call = methods[method], names = Object.keys(inputs);
    if (!Object.hasOwn(methods, method) || typeof call !== "function")
      throw TypeError("Unknown calculation " + method);
    return {
      id, version, method, pure: true, inputs, outputs: { [output]: type },
      revision: Function.prototype.toString.call(call),
      execute: values => ({ [output]: call(...names.map(name => values[name])) }),
    };
  });
  return (config = {}) => createDomainKit({
    id: manifest.id, domain: manifest.id.slice(0,-4), config,
    ...(operations.length && {operations}), purpose: manifest.responsibility,
    createApi: () => ({ ...methods, getContract: () => contract })
  });
}
