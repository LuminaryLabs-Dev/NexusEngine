import { canonicalPortable, requireObject, optionalText, requireText, rejectUnknownFields } from "../../../foundation/lifecycle-contracts.js";
export {
  canonicalPortable,
  requireObject,
  optionalText,
  requireNonnegativeInteger,
  normalizeOperationCommand,
  normalizeFailure,
  normalizeLifecycleState,
  requirePhase,
  derivedOperationId,
  samePortableValue,
  rollbackSnapshots,
  requireText,
  rejectUnknownFields
} from "../../../foundation/lifecycle-contracts.js";

export function normalizeProviderReceipt(value, { ready } = {}) {
  requireObject(value, "providerReceipt");
  rejectUnknownFields(value, ["schema", "providerId", "providerVersion", "ready", "details"], "providerReceipt");
  const normalized = canonicalPortable(value, "providerReceipt");
  normalized.schema = normalized.schema ?? "nexusengine.render-provider-readiness/1";
  if (normalized.schema !== "nexusengine.render-provider-readiness/1") {
    throw new TypeError("providerReceipt.schema is unsupported.");
  }
  normalized.providerId = requireText(normalized.providerId, "providerReceipt.providerId");
  normalized.providerVersion = optionalText(normalized.providerVersion, "providerReceipt.providerVersion");
  if (typeof normalized.ready !== "boolean") throw new TypeError("providerReceipt.ready must be boolean.");
  if (ready !== undefined && normalized.ready !== ready) {
    throw new TypeError(`providerReceipt.ready must be ${ready}.`);
  }
  normalized.details = canonicalPortable(normalized.details ?? {}, "providerReceipt.details");
  return normalized;
}

export function assertProviderReceiptMatchesInstallation(installation, providerReceipt) {
  if (installation?.providerId !== providerReceipt.providerId) {
    throw new TypeError(
      `Provider receipt ${providerReceipt.providerId} does not match installed provider ${installation?.providerId ?? "none"}.`
    );
  }
  if (
    installation.providerVersion !== null
    && installation.providerVersion !== providerReceipt.providerVersion
  ) {
    throw new TypeError(
      `Provider receipt version ${providerReceipt.providerVersion ?? "none"} does not match installed provider version ${installation.providerVersion}.`
    );
  }
}
