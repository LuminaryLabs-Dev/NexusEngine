import { createDomainKit } from "../../domain-kit.js";

export function createDetectionContract({ schema, responsibility, methods, inputs, outputs }) {
  return Object.freeze({
    schema,
    responsibility,
    methods: Object.freeze([...methods]),
    inputs: Object.freeze([...inputs]),
    outputs: Object.freeze([...outputs]),
    deterministic: true,
    querySideEffects: false,
    providerExecutionOwnedExternally: false
  });
}

export function createPureDetectionKit(config = {}) {
  const domain = config.domain;
  const methods = config.methods ?? {};
  return createDomainKit({
    ...config,
    domain,
    domainPath: "n:physics:detection",
    parentDomainPath: "n:physics",
    createApi({ baseApi, engine }) {
      const boundMethods = Object.fromEntries(Object.entries(methods).map(([name, method]) => [
        name,
        (...args) => method({ engine }, ...args)
      ]));
      return {
        ...baseApi,
        getContract: () => config.contract,
        ...boundMethods
      };
    }
  });
}
