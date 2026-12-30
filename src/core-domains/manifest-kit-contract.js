import { stableStringify } from "../foundation/stable-values.js";
import { CORE_DOMAIN_CATALOG, CORE_REGISTRY_SHA256 } from "./catalog.js";

const contractsById = new Map(CORE_DOMAIN_CATALOG.kits.map((record) => [record.id, record]));

function assertMatching(value, expected, label) {
  if (value !== undefined && value !== null && value !== expected) {
    throw new TypeError(`${label} must match its Core manifest: expected ${expected}, received ${value}.`);
  }
}

export function getManifestKitContract(id) {
  return contractsById.get(String(id ?? "")) ?? null;
}

// The owning kit declares public inputs in call order. A trailing ? lets the
// service supply its own default. Record inputs stay structured throughout.
function serviceOperation(kit, method, signature) {
  const record = signature.record;
  const fields = record ? Object.keys(record) : signature;
  const inputs = {}, optionalInputs = {};
  const names = fields.map(field => {
    const optional = field.endsWith("?");
    const name = optional ? field.slice(0, -1) : field;
    if (Object.hasOwn(inputs,name) || Object.hasOwn(optionalInputs,name))
      throw TypeError("Repeated service input " + kit.id + "." + name);
    (optional ? optionalInputs : inputs)[name] = record?.[field] ?? "data";
    return name;
  });
  const project = value => ({
    value: typeof value?.sample === "function" && value.descriptor ? value.descriptor : value ?? null
  });
  return {
    id: kit.apiName + "." + method, version: "1", method, service: kit.apiName,
    inputs, optionalInputs, outputs: {value: signature.returns ?? "data"},
    pure: Boolean(kit.stateless), revision: JSON.stringify(signature),
    execute(values, {engine}) {
      const service = engine.n[kit.apiName];
      let end = names.length;
      while (end && !Object.hasOwn(values, names[end - 1])) end--;
      const result = record ? service[method](values)
        : service[method](...names.slice(0,end).map(key => values[key]));
      return typeof result?.then === "function" ? result.then(project) : project(result);
    }
  };
}

export function applyManifestKitContract(config = {}) {
  const contract = getManifestKitContract(config.manifestId ?? config.id);
  if (!contract) return config;

  assertMatching(config.id, contract.id, `${contract.id}.id`);
  assertMatching(config.domainPath, contract.domainPath, `${contract.id}.domainPath`);
  assertMatching(config.parentDomainPath, contract.parentDomainPath, `${contract.id}.parentDomainPath`);
  assertMatching(config.apiName, contract.apiName, `${contract.id}.apiName`);

  const methods = Object.entries(contract.methods ?? {}).map(([method, fields]) =>
    serviceOperation(contract, method, fields));
  return {
    ...config,
    stateless: contract.stateless === true,
    ...(methods.length && { operations: [...config.operations ?? [], ...methods] }),
    id: contract.id,
    version: contract.version,
    stability: contract.status,
    domainPath: contract.domainPath,
    parentDomainPath: contract.parentDomainPath ?? undefined,
    apiName: contract.apiName,
    requires: [...contract.requires],
    provides: [...contract.provides],
    metadata: {
      ...(config.metadata ?? {}),
      manifestSchema: contract.schema,
      manifestKind: contract.kind,
      manifestEnvironments: [...contract.environments],
      manifestSource: { ...contract.source },
      manifestFingerprint: `sha256:${CORE_REGISTRY_SHA256}`
    }
  };
}

// A catalog edit changes the global stamp even for unchanged state schemas.
// Only migrate known catalog baselines. Callers still validate the full record.
const priorCatalogs = new Set([
  "sha256:6e24fee7c44e0d0bd258f647d02f70ccfbf083a4f00b08765e2a6c537efd5ee9",
  "6e24fee7c44e0d0bd258f647d02f70ccfbf083a4f00b08765e2a6c537efd5ee9",
  "sha256:282a6b2fc87185a80b7a0ef95ded85a69525336867d999dd8badf9a8f8f3921d",
  "282a6b2fc87185a80b7a0ef95ded85a69525336867d999dd8badf9a8f8f3921d",
  "sha256:7e4758c03a0dad945ed6dbf4a7e0a89f425e4f491c8a276f3e6a790828d50e38",
  "7e4758c03a0dad945ed6dbf4a7e0a89f425e4f491c8a276f3e6a790828d50e38",
  "sha256:37853949690e95d9d887e117db1d23d75dc66b6e2e3fa50414a02cc8b411a593",
  "37853949690e95d9d887e117db1d23d75dc66b6e2e3fa50414a02cc8b411a593",
  "sha256:31be8c66bf283bdca39078c18a2e08a255364eace591c5b9befc10cfc4659aa4",
  "31be8c66bf283bdca39078c18a2e08a255364eace591c5b9befc10cfc4659aa4",
  "sha256:c5a5b78e473fff975c1fbc80a14ea6ea3cb8c371064b84f38a8ce54447a3f8b3",
  "sha256:9c793e8fbeb3bafe0afd9f975f8970ad1a4e6c279822fab2f72db0c83b987c8e",
  "13a6bcf22307f4e8b4633ee0e074be368cc9162913e8fb11251f54a3a4ce8afd",
  "sha256:1a595ea63876751c937044dc8335c1b36aba6e1b1bc93209312cde9ad46827b5",
  "sha256:5dc23fcbd3a8aff885b83a5dc9ad757622c761f7f6fa7d2294101ab598890e12",
  "sha256:de4ec28f8e7137e7bf9fdbc91835a9eb7b0f24caeefba733a8ea6a97777dccf9",
  "sha256:c2706e9353f3f3045d25d486c045be78823088f3f280c71b7463a77acca7cbb7",
  "sha256:522a5e5462e92680224ba9936da4a8dc3405dc175a2d39e50911121520f7318a",
]);

export function migrateSnapshotCatalog(value, installed) {
  if (!priorCatalogs.has(value?.metadata?.manifestFingerprint) ||
      value.id !== installed.id || value.version !== installed.version ||
      value.domain !== installed.domain ||
      installed.metadata?.manifestFingerprint !== "sha256:" + CORE_REGISTRY_SHA256)
    return value;
  return { ...value, metadata: { ...value.metadata, manifestFingerprint: installed.metadata.manifestFingerprint } };
}

// A historical calculation snapshot represents only its installed settings.
// Do not introduce a state resource or mutate the installed calculation.
export function recoverCalculationConfig(snapshot, api) {
  const {id,domain,version,metadata}=api.descriptor;
  if (!contractsById.get(id)?.stateless) throw TypeError("Expected a calculation");
  const expected={id,domain,version,config:api.getConfig(),descriptors:{},policies:{},
    adapters:[],metadata,sequence:0,lastEvent:null};
  const prior=migrateSnapshotCatalog(snapshot,expected);
  if (stableStringify(prior)!==stableStringify(expected)) throw TypeError("Incompatible calculation identity");
  return structuredClone(expected.config);
}
