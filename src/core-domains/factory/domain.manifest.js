import { defineCoreDomainManifest } from "../domain-manifest.js";
import { atomicKit, domainNode, manifestShell } from "../manifest-input.js";
const shared = {
  domainPath: "n:factory",
  requires: ["n:runtime:sequence", "n:runtime:data"],
  provides: ["n:factory"],
  responsibility:
    "Resolve production sequences, collect typed outputs and verify replay receipts.",
  proofReferences: ["tests/sequence-production.mjs"],
};
export const factoryDomainManifest = defineCoreDomainManifest(
  manifestShell({
    root: domainNode({
      ...shared,
      id: "factory-domain",
      label: "Factory",
      owns: ["Producer contracts and production receipts"],
      forbiddenResponsibilities: [
        "Generator implementations",
        "Execution clocks",
        "Viewer controls",
      ],
    }),
    publicEntry: {
      subpath: "./domains/factory",
      module: "./src/core-domains/factory/index.js",
    },
    subdomains: [],
    publicKits: [
      atomicKit({
        ...shared,
        id: "factory-kit",
        apiName: "factory",
        version: "0.1.0",
        module: "./src/core-domains/factory/kits/factory-kit/index.js",
        exportName: "createFactoryKit",
        publicSubpath: "./domains/factory/producer",
      }),
    ],
  }),
);
export default factoryDomainManifest;
