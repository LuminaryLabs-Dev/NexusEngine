import { documentMethods } from "./document-operations.js";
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

export function applyManifestKitContract(config = {}) {
  const contract = getManifestKitContract(config.manifestId ?? config.id);
  if (!contract) return config;

  assertMatching(config.id, contract.id, `${contract.id}.id`);
  assertMatching(config.domainPath, contract.domainPath, `${contract.id}.domainPath`);
  assertMatching(config.parentDomainPath, contract.parentDomainPath, `${contract.id}.parentDomainPath`);
  assertMatching(config.apiName, contract.apiName, `${contract.id}.apiName`);

  const named = new Set(config.operations?.map(op => op.id));
  const methods = documentMethods(contract).filter(op => !named.has(op.id));
  return {
    ...config,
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
// Only migrate known 0.0.6 baselines. Callers still validate the full record.
const priorCatalogs = new Set([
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
